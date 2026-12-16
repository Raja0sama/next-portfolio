import * as THREE from "three";
import type { IntroStage, SceneHandle, SceneOptions } from "../types";
import { createApartment } from "./apartment";
import { createAudioEngine } from "./audio";
import {
  isInsideApartment,
  MONITOR_VIEW_POSITION,
  MONITOR_VIEW_TARGET,
  sampleCameraPath,
  sampleOrbit,
} from "./cameraPath";
import { addPalms, addStreetLamps, createCity } from "./city";
import { createPostFx } from "./postfx";
import { createClouds, createMotes, createSky } from "./sky";
import { createTraffic } from "./traffic";
import { createSceneUniforms, FOG_DENSITY } from "./uniforms";

const BACKGROUND = 0x02040a;
const FOG_WIREFRAME = new THREE.Color(0x02040a);
const FOG_LIT = new THREE.Color(0x0e1222);
const MAX_PIXEL_RATIO = 1.5;
const INTRO_DELAY_MS = 900;
// Seconds into the intro at which a late start() drops in: wireframe done, materials filling.
const LATE_START_INTRO_TIME = 6.5;
const UI_SELECTOR = "[data-ui],button,a,input";

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const ease = (x: number) => x * x * (3 - 2 * x);

function disposeObjects(root: THREE.Object3D): void {
  root.traverse((object) => {
    const { geometry, material } = object as Partial<THREE.Mesh>;
    geometry?.dispose();
    const materials = Array.isArray(material) ? material : material ? [material] : [];
    materials.forEach((item) => {
      (item as THREE.MeshBasicMaterial).map?.dispose();
      item.dispose();
    });
  });
}

function createInertScene(options: SceneOptions): SceneHandle {
  const readyTimeout = window.setTimeout(() => options.onIntroReady?.(), 0);
  return {
    start() {},
    setComputerOpen() {},
    glitch() {},
    chime() {},
    boom() {},
    toggleRave: () => false,
    toggleSound: () => Promise.reject(new Error("Scene is unavailable")),
    dispose: () => window.clearTimeout(readyTimeout),
  };
}

export function createScene(
  canvas: HTMLCanvasElement,
  options: SceneOptions
): SceneHandle {
  const { reducedMotion } = options;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
    });
  } catch {
    // No WebGL: let the page skip straight to its title instead of waiting for a build that never runs.
    return createInertScene(options);
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(BACKGROUND, FOG_DENSITY);
  scene.background = new THREE.Color(BACKGROUND);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(
    62,
    window.innerWidth / window.innerHeight,
    0.1,
    4000
  );

  // Creation order matters: the point and line layers all sit at the origin, so three.js
  // falls back to object id to order their blending.
  const uniforms = createSceneUniforms(fog.color);
  const sky = createSky(scene, uniforms);
  const city = createCity(scene, uniforms);
  const moteCamera = new THREE.Vector3();
  const motes = createMotes(uniforms, moteCamera);
  scene.add(motes);
  const traffic = createTraffic(scene, uniforms);
  const clouds = createClouds(uniforms);
  scene.add(clouds);
  addPalms(scene);
  const apartment = createApartment(uniforms.t);
  scene.add(apartment.group);
  addStreetLamps(scene, uniforms);

  const hiddenUntilMaterials: THREE.Object3D[] = [...traffic, clouds, apartment.group];

  const postFx = createPostFx(
    renderer,
    scene,
    camera,
    window.innerWidth,
    window.innerHeight
  );
  const audio = createAudioEngine();

  let disposed = false;
  let frameId = 0;
  let introTimeout: number | undefined;

  let targetProgress = 0;
  let progress = 0;
  let pointerX = 0;
  let pointerY = 0;
  const pointerNdc = new THREE.Vector2(9, 9);
  const raycaster = new THREE.Raycaster();

  let glitch = 1;
  let rave = 0;
  let raveTarget = 0;

  let introRunning = false;
  let introStart = 0;
  let introReady = false;
  let lastIntroKey = "";
  let started = false;
  let pathBlend = reducedMotion ? 1 : 0;

  let computerOpen = false;
  let monitorFocus = 0;
  let inRoom = false;

  let lastTime = 0;
  const clock = new THREE.Clock();
  const position = new THREE.Vector3();
  const target = new THREE.Vector3();
  const orbitPosition = new THREE.Vector3();
  const orbitTarget = new THREE.Vector3();

  function readScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    targetProgress = max > 0 ? window.scrollY / max : 0;
  }

  function setPointer(event: MouseEvent) {
    pointerX = event.clientX / window.innerWidth - 0.5;
    pointerY = event.clientY / window.innerHeight - 0.5;
    pointerNdc.set(pointerX * 2, -pointerY * 2);
  }

  function onClick(event: MouseEvent) {
    if (computerOpen || !inRoom) return;
    const element = event.target instanceof Element ? event.target : null;
    if (element?.closest(UI_SELECTOR)) return;
    setPointer(event);
    raycaster.setFromCamera(pointerNdc, camera);
    if (raycaster.intersectObject(apartment.monitorScreen).length) {
      options.onScreenClick?.();
    }
  }

  function onResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    postFx.setSize(width, height);
    readScroll();
  }

  function advanceIntro(time: number) {
    if (!introRunning) return;
    const elapsed = reducedMotion ? 99 : time - introStart;
    uniforms.build.value = Math.min(1, elapsed / 4.5);
    uniforms.mat.value = clamp((elapsed - 4.6) / 3.4, 0, 1);
    uniforms.lit.value = clamp((elapsed - 7.6) / 1.6, 0, 1);
    if (introReady) return;

    const build = uniforms.build.value;
    const materials = uniforms.mat.value;
    const lit = uniforms.lit.value;
    let stage: IntroStage;
    if (build < 1) {
      stage = { step: "01", label: "SCAFFOLDING WIREFRAME", progress: build };
    } else if (materials < 1) {
      stage = { step: "02", label: "COMPILING MATERIALS", progress: materials };
    } else if (lit < 1) {
      stage = { step: "03", label: "LIGHTING THE CITY", progress: lit };
    } else {
      stage = { step: "04", label: "DEPLOYED TO PRODUCTION ✓", progress: 1 };
    }
    const key = `${stage.step}:${Math.round(stage.progress * 100)}`;
    if (key !== lastIntroKey) {
      lastIntroKey = key;
      options.onIntroProgress?.(stage);
    }
    if (lit >= 1) {
      introReady = true;
      options.onIntroReady?.();
    }
  }

  function placeCamera(time: number, delta: number) {
    progress += (targetProgress - progress) * (reducedMotion ? 1 : 0.07);
    sampleCameraPath(clamp(progress, 0, 0.999), position, target);

    // Parallax is damped at apartment height so the room does not swim around the pointer.
    const parallax = position.y > 28 && position.y < 50 ? 0.15 : 1;
    position.x += pointerX * 2.5 * parallax;
    position.y -= pointerY * 1.5 * parallax;
    target.x += pointerX * 4 * parallax;
    target.y -= pointerY * 2 * parallax;

    if (started) pathBlend = Math.min(1, pathBlend + (reducedMotion ? 1 : delta * 0.42));
    const onPath = ease(pathBlend);
    if (onPath < 1) {
      sampleOrbit(time, orbitPosition, orbitTarget);
      position.lerpVectors(orbitPosition, position, onPath);
      target.lerpVectors(orbitTarget, target, onPath);
    }

    const nowInRoom = isInsideApartment(position);
    if (nowInRoom !== inRoom) {
      inRoom = nowInRoom;
      options.onRoomChange?.(inRoom);
    }

    const focusTarget = computerOpen && inRoom ? 1 : 0;
    monitorFocus +=
      (focusTarget - monitorFocus) * (reducedMotion ? 1 : Math.min(1, delta * 2.2));
    if (monitorFocus > 0.001) {
      const focus = ease(monitorFocus);
      position.lerp(MONITOR_VIEW_POSITION, focus);
      target.lerp(MONITOR_VIEW_TARGET, focus);
    }

    camera.position.copy(position);
    camera.lookAt(target);
  }

  function frame() {
    const time = clock.getElapsedTime();
    const delta = Math.min(0.1, time - lastTime);
    lastTime = time;
    uniforms.t.value = time;
    postFx.uniforms.t.value = time;

    advanceIntro(time);
    placeCamera(time, delta);

    const materials = uniforms.mat.value;
    const materialsVisible = materials > 0.7;
    hiddenUntilMaterials.forEach((object) => {
      object.visible = materialsVisible;
    });
    moteCamera.copy(camera.position);

    glitch *= reducedMotion ? 0 : 0.93;
    rave += (raveTarget - rave) * 0.05;
    postFx.uniforms.g.value = glitch;
    postFx.uniforms.rv.value = rave;
    postFx.bloom.strength = (materials < 1 ? 1.3 - materials * 0.5 : 0.85) + rave * 0.5;
    postFx.bloom.threshold = materials < 1 ? 0.1 + materials * 0.38 : 0.48;

    const altitude = smoothstep(camera.position.y, 90, 420);
    const fogDensity = lerp(lerp(FOG_DENSITY, 0.0038, materials), 0.0008, altitude);
    uniforms.alt.value = altitude;
    uniforms.fogD.value = fogDensity;
    fog.density = fogDensity;
    fog.color.copy(FOG_WIREFRAME).lerp(FOG_LIT, materials);

    sky.dome.position.copy(camera.position);
    sky.planet.rotation.y = time * 0.03;
    sky.updateShootingStars(time, camera.position, materials > 0.9);
    motes.visible = materialsVisible && altitude < 0.6;

    const scrollSpeed = Math.abs(targetProgress - progress);
    audio.update({
      altitude,
      inside: isInsideApartment(camera.position),
      street: camera.position.y < 22,
      scrollSpeed,
    });
    postFx.uniforms.wp.value = reducedMotion
      ? 0
      : Math.min(0.6, scrollSpeed * 20) * smoothstep(camera.position.y, 60, 200);

    apartment.tvLight.intensity = 0.55 + 0.2 * Math.sin(time * 7) * Math.sin(time * 2.3);
    const haloPhase = (time * 0.6) % 1;
    city.towerBeacon.scale.setScalar(1 + 0.25 * Math.sin(time * 4));
    city.towerHalo.scale.setScalar(1 + haloPhase * 2.5);
    city.towerHalo.material.opacity = 1 - haloPhase;

    postFx.render();
    frameId = window.requestAnimationFrame(frame);
  }

  window.addEventListener("scroll", readScroll, { passive: true });
  window.addEventListener("resize", onResize);
  window.addEventListener("pointermove", setPointer);
  window.addEventListener("click", onClick);
  readScroll();

  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  fontsReady.then(() => {
    if (disposed) return;
    introTimeout = window.setTimeout(
      () => {
        if (introRunning) return;
        introRunning = true;
        introStart = clock.getElapsedTime();
      },
      reducedMotion ? 0 : INTRO_DELAY_MS
    );
  });

  frameId = window.requestAnimationFrame(frame);

  return {
    start() {
      if (started || disposed) return;
      started = true;
      if (!introRunning) {
        introRunning = true;
        introStart = clock.getElapsedTime() - LATE_START_INTRO_TIME;
      }
      glitch = 1;
      readScroll();
    },
    setComputerOpen(open) {
      computerOpen = open;
    },
    glitch() {
      glitch = 1;
      audio.whoosh(0, 0.07);
    },
    chime: () => audio.chime(),
    boom: () => audio.boom(),
    toggleRave() {
      raveTarget = raveTarget ? 0 : 1;
      glitch = 1;
      audio.whoosh(0, 0.07);
      return raveTarget === 1;
    },
    toggleSound: () => audio.toggle(),
    dispose() {
      if (disposed) return;
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(introTimeout);
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", setPointer);
      window.removeEventListener("click", onClick);
      audio.dispose();
      disposeObjects(scene);
      postFx.dispose();
      renderer.dispose();
    },
  };
}
