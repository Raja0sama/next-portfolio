import * as THREE from "three";
import type {
  IntroStage,
  SceneHandle,
  SceneOptions,
  TimeOfDay,
} from "../types";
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
import { createRain } from "./rain";
import { createRoute } from "./route";
import { createRunner, RUNNER_ORIGIN } from "./runner";
import { createSigns } from "./signs";
import { createClouds, createMotes, createSky } from "./sky";
import { createStarfield } from "./starfield";
import { createTokens } from "./tokens";
import { createTraffic } from "./traffic";
import { createSceneUniforms, FOG_DENSITY } from "./uniforms";
import { createVehicle } from "./vehicle";

const BACKGROUND = 0x02040a;
const FOG_WIREFRAME = new THREE.Color(0x02040a);
const FOG_LIT = new THREE.Color(0x0e1222);
const FOG_DUSK = new THREE.Color(0x160d18);
const FOG_DAWN = new THREE.Color(0x141826);
const MAX_PIXEL_RATIO = 1.5;
const INTRO_DELAY_MS = 900;
// Seconds into the intro at which a late start() drops in: wireframe done, materials filling.
const LATE_START_INTRO_TIME = 6.5;
const BASE_FOV = 62;
const SPEED_FOV = 9;
const UI_SELECTOR = "[data-ui],button,a,input";
const LANE_OFFSET = 4.2;
// Page pixels per second while the throttle is held.
const DRIVE_SPEED = 1100;
const MAX_LOOK_PITCH = 0.9;
const TIME_OF_DAY: Record<Exclude<TimeOfDay, "auto">, [number, number]> = {
  dusk: [1, 0],
  night: [0, 0],
  dawn: [0, 1],
};
const STEER_KEYS: Record<string, number> = {
  arrowleft: -1,
  a: -1,
  arrowright: 1,
  d: 1,
};
const THROTTLE_KEYS = ["w", "shift"];

const isUi = (target: EventTarget | null) =>
  target instanceof Element && target.closest(UI_SELECTOR) !== null;

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const ease = (x: number) => x * x * (3 - 2 * x);

function disposeObjects(root: THREE.Object3D): void {
  root.traverse((object) => {
    const { geometry, material } = object as Partial<THREE.Mesh>;
    geometry?.dispose();
    const materials = Array.isArray(material)
      ? material
      : material
        ? [material]
        : [];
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
    setRain() {},
    setTimeOfDay() {},
    setVisitorName() {},
    setPhotoMode() {},
    capture: () => null,
    enableTilt: () => Promise.resolve(false),
    setGoldShip() {},
    startRun() {},
    stopRun() {},
    setRunSteer() {},
    dispose: () => window.clearTimeout(readyTimeout),
  };
}

export function createScene(
  canvas: HTMLCanvasElement,
  options: SceneOptions,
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
    BASE_FOV,
    window.innerWidth / window.innerHeight,
    0.1,
    4000,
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
  const route = createRoute();
  const vehicle = createVehicle();
  const signs = createSigns();
  const tokens = createTokens(options.collected ?? []);
  const rain = createRain();
  const runner = createRunner();
  const starfield = createStarfield(options.stars ?? 0);
  scene.add(
    route.group,
    vehicle.group,
    signs.group,
    tokens.group,
    runner.group,
    rain.lines,
    starfield.points,
  );

  const hiddenUntilMaterials: THREE.Object3D[] = [
    ...traffic,
    clouds,
    apartment.group,
    vehicle.group,
    signs.group,
    tokens.group,
  ];

  const postFx = createPostFx(
    renderer,
    scene,
    camera,
    window.innerWidth,
    window.innerHeight,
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

  const held = new Set<string>();
  let lateral = 0;
  let boost = 0;
  let pointerOverScene = false;
  let hoverLabel: string | null = null;

  let rainTarget = 0;
  let rainAmount = 0;
  let timeOfDay: TimeOfDay = "auto";
  let timeBlend = 0;
  let forcedDusk = 0;
  let forcedDawn = 0;

  let photoMode = false;
  let dragging = false;
  let dragX = 0;
  let dragY = 0;
  let lookYaw = 0;
  let lookPitch = 0;
  let lookYawTarget = 0;
  let lookPitchTarget = 0;
  let tiltOn = false;
  let tiltSteer = 0;
  let tiltYaw = 0;
  let tiltPitch = 0;
  let tiltBase: number | null = null;
  const lookDirection = new THREE.Vector3();
  const lookAxis = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  let runBlend = 0;
  let runSteer = 0;
  let lastRunScore = -1;
  const runShip = new THREE.Vector3();
  const runCamera = new THREE.Vector3();
  const runTarget = new THREE.Vector3();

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
    pointerOverScene = !isUi(event.target);
    if (dragging) {
      lookYawTarget += (event.clientX - dragX) * 0.004;
      lookPitchTarget = clamp(
        lookPitchTarget + (event.clientY - dragY) * 0.004,
        -MAX_LOOK_PITCH,
        MAX_LOOK_PITCH,
      );
      dragX = event.clientX;
      dragY = event.clientY;
    }
  }

  function onPointerDown(event: PointerEvent) {
    if (!photoMode || isUi(event.target)) return;
    dragging = true;
    dragX = event.clientX;
    dragY = event.clientY;
  }

  function onPointerUp() {
    dragging = false;
  }

  function onClick(event: MouseEvent) {
    if (computerOpen || photoMode || runner.active || !started) return;
    if (isUi(event.target)) return;
    setPointer(event);
    raycaster.setFromCamera(pointerNdc, camera);
    if (inRoom && raycaster.intersectObject(apartment.monitorScreen).length) {
      options.onScreenClick?.();
      return;
    }
    const token = tokens.pick(raycaster);
    if (token !== null) {
      tokens.collect(token);
      audio.chime();
      options.onCollect?.(token);
      return;
    }
    const sign = signs.pick(raycaster);
    if (sign !== null) options.onSignClick?.(sign);
  }

  function onKey(event: KeyboardEvent) {
    const key = event.key.toLowerCase();
    if (event.type === "keyup") {
      held.delete(key);
      return;
    }
    const typing =
      event.target instanceof Element &&
      event.target.closest("input, textarea") !== null;
    if (typing || computerOpen || !started) return;
    if (key in STEER_KEYS || THROTTLE_KEYS.includes(key)) held.add(key);
  }

  function onBlur() {
    held.clear();
    dragging = false;
  }

  function onTilt(event: DeviceOrientationEvent) {
    if (event.gamma === null || event.beta === null) return;
    tiltBase ??= event.beta;
    tiltSteer = clamp(event.gamma / 25, -1, 1);
    tiltYaw = clamp(-event.gamma / 90, -0.5, 0.5);
    tiltPitch = clamp((event.beta - tiltBase) / 120, -0.35, 0.35);
  }

  function updateHover() {
    let label: string | null = null;
    let sign: number | null = null;
    if (
      pointerOverScene &&
      started &&
      !computerOpen &&
      !photoMode &&
      !runner.active
    ) {
      raycaster.setFromCamera(pointerNdc, camera);
      if (tokens.pick(raycaster) !== null) {
        label = "Hidden token · click to collect";
      } else {
        sign = signs.pick(raycaster);
        if (sign !== null) label = `${signs.title(sign)} · click to open`;
      }
    }
    signs.setHover(sign);
    if (label === hoverLabel) return;
    hoverLabel = label;
    document.documentElement.style.cursor = label ? "pointer" : "";
    options.onHover?.(label);
  }

  function drive(delta: number) {
    let steer = tiltSteer;
    held.forEach((key) => {
      steer += STEER_KEYS[key] ?? 0;
    });
    if (runner.active) steer += runSteer;
    const throttle = THROTTLE_KEYS.some((key) => held.has(key)) ? 1 : 0;
    const response = 1 - Math.exp(-delta * 5);
    lateral += (clamp(steer, -1, 1) * LANE_OFFSET - lateral) * response;
    boost += (throttle - boost) * response;
    if (runner.active) {
      const crashed = runner.update(delta, clamp(steer, -1, 1));
      if (crashed) {
        glitch = 1;
        audio.boom();
      }
      if (crashed || runner.score !== lastRunScore) {
        lastRunScore = runner.score;
        options.onRunUpdate?.({
          score: runner.score,
          speed: runner.speed,
          over: runner.over,
        });
      }
      return;
    }
    if (throttle && !reducedMotion) {
      window.scrollTo(0, window.scrollY + DRIVE_SPEED * delta);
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
      stage = { step: "01", label: "DRAWING THE CITY", progress: build };
    } else if (materials < 1) {
      stage = {
        step: "02",
        label: "BUILDING THE FIRST BLOCK",
        progress: materials,
      };
    } else if (lit < 1) {
      stage = { step: "03", label: "TURNING ON THE LIGHTS", progress: lit };
    } else {
      stage = { step: "04", label: "READY", progress: 1 };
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
    // Time-based so a slow frame rate does not make the camera lag behind the scroll.
    progress +=
      (targetProgress - progress) *
      (reducedMotion ? 1 : 1 - Math.exp(-delta * 4.3));
    sampleCameraPath(clamp(progress, 0, 0.999), position, target);
    uniforms.head.value =
      clamp(40 - position.z, 0, 190) + clamp(position.x, 0, 90);

    // Parallax is damped at apartment height so the room does not swim around the pointer.
    const parallax = position.y > 28 && position.y < 50 ? 0.15 : 1;
    position.x += pointerX * 2.5 * parallax;
    position.y -= pointerY * 1.5 * parallax;
    target.x += pointerX * 4 * parallax;
    target.y -= pointerY * 2 * parallax;

    if (started)
      pathBlend = Math.min(1, pathBlend + (reducedMotion ? 1 : delta * 0.42));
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
      (focusTarget - monitorFocus) *
      (reducedMotion ? 1 : Math.min(1, delta * 2.2));
    if (monitorFocus > 0.001) {
      const focus = ease(monitorFocus);
      position.lerp(MONITOR_VIEW_POSITION, focus);
      target.lerp(MONITOR_VIEW_TARGET, focus);
    }

    const response = reducedMotion ? 1 : 1 - Math.exp(-delta * 6);
    lookYaw += (lookYawTarget + tiltYaw - lookYaw) * response;
    lookPitch += (lookPitchTarget + tiltPitch - lookPitch) * response;
    if (
      monitorFocus < 0.5 &&
      (Math.abs(lookYaw) > 1e-4 || Math.abs(lookPitch) > 1e-4)
    ) {
      lookDirection.subVectors(target, position);
      lookAxis.crossVectors(lookDirection, UP).normalize();
      lookDirection
        .applyAxisAngle(lookAxis, lookPitch)
        .applyAxisAngle(UP, lookYaw);
      target.addVectors(position, lookDirection);
    }

    runBlend +=
      ((runner.active ? 1 : 0) - runBlend) *
      (reducedMotion ? 1 : 1 - Math.exp(-delta * 2.4));
    if (runBlend > 0.001) {
      runShip.set(runner.shipX, 0, 0).add(RUNNER_ORIGIN);
      runCamera.set(runner.shipX * 0.7, 4.2, 11).add(RUNNER_ORIGIN);
      runTarget.set(runner.shipX * 0.85, 0.5, -40).add(RUNNER_ORIGIN);
      const blend = ease(runBlend);
      position.lerp(runCamera, blend);
      target.lerp(runTarget, blend);
    }

    camera.position.copy(position);
    camera.lookAt(target);
    // Lean into the lane change.
    if (!reducedMotion && position.y < 22)
      camera.rotateZ((-lateral / LANE_OFFSET) * 0.035);
  }

  function frame() {
    const time = clock.getElapsedTime();
    const delta = Math.min(0.1, time - lastTime);
    lastTime = time;
    uniforms.t.value = time;
    postFx.uniforms.t.value = time;

    advanceIntro(time);
    drive(delta);
    placeCamera(time, delta);
    updateHover();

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
    postFx.bloom.strength =
      (materials < 1 ? 1.3 - materials * 0.5 : 0.85) + rave * 0.5;
    postFx.bloom.threshold = materials < 1 ? 0.1 + materials * 0.38 : 0.48;

    // The city is built block by block along the route, then all of it for the closing shot.
    const journey = clamp(progress, 0, 1);
    const lookBack = smoothstep(journey, 0.95, 1);
    uniforms.reach.value =
      lerp(70, 80, smoothstep(journey, 0.2, 0.6)) +
      270 * smoothstep(journey, 0.6, 0.86) +
      600 * smoothstep(journey, 0.86, 0.95);
    timeBlend += ((timeOfDay === "auto" ? 0 : 1) - timeBlend) * 0.04;
    uniforms.dusk.value = lerp(
      1 - smoothstep(journey, 0.04, 0.3),
      forcedDusk,
      timeBlend,
    );
    uniforms.dawn.value = lerp(
      smoothstep(journey, 0.94, 1),
      forcedDawn,
      timeBlend,
    );
    rainAmount += (rainTarget - rainAmount) * 0.03;
    uniforms.rain.value = rainAmount;
    route.update(lookBack, time);
    if (runner.active) {
      const steer = clamp((lateral / LANE_OFFSET) * 1.2, -1, 1);
      vehicle.fly(runShip, time, runner.over ? 0 : -steer * 0.42, runner.pace);
    } else {
      vehicle.update(uniforms.head.value, time, lateral, boost);
    }
    signs.update(journey, time);
    tokens.update(time, delta);

    const altitude = smoothstep(camera.position.y, 90, 420);
    const fogDensity =
      lerp(
        lerp(lerp(FOG_DENSITY, 0.0038, materials), 0.0008, altitude),
        0.0006,
        lookBack,
      ) *
      (1 + 0.5 * rainAmount);
    uniforms.alt.value = altitude;
    // The run happens above the fog bank, with the whole skyline ahead.
    const density = lerp(fogDensity, 0.0011, ease(runBlend));
    uniforms.fogD.value = density;
    fog.density = density;
    fog.color
      .copy(FOG_WIREFRAME)
      .lerp(FOG_LIT, materials)
      .lerp(FOG_DUSK, uniforms.dusk.value * materials * 0.6)
      .lerp(FOG_DAWN, uniforms.dawn.value * 0.7);

    sky.dome.position.copy(camera.position);
    sky.planet.rotation.y = time * 0.03;
    sky.updateShootingStars(time, camera.position, materials > 0.9);
    motes.visible = materialsVisible && altitude < 0.6;

    const scrollSpeed = Math.abs(targetProgress - progress);
    const insideApartment = isInsideApartment(camera.position);
    audio.update({
      altitude,
      inside: insideApartment,
      street: camera.position.y < 22,
      scrollSpeed,
      built: journey,
    });
    rain.update(time, insideApartment ? 0 : rainAmount);
    starfield.update(
      camera.position,
      time,
      materials > 0.9
        ? 1 - 0.7 * Math.max(uniforms.dusk.value, uniforms.dawn.value)
        : 0,
    );
    const speed = Math.min(
      1,
      scrollSpeed * 30 + boost * 0.5 + (runner.active ? 0.3 + runner.pace : 0),
    );
    // Speed reads as a wider lens and streaking, on the street as well as in the air.
    const streak = insideApartment
      ? 0
      : Math.max(smoothstep(camera.position.y, 60, 200), 0.4);
    postFx.uniforms.wp.value = reducedMotion
      ? 0
      : Math.min(0.6, scrollSpeed * 20) * streak;
    const fov =
      BASE_FOV + (reducedMotion || insideApartment ? 0 : SPEED_FOV * speed);
    if (Math.abs(fov - camera.fov) > 0.01) {
      camera.fov += (fov - camera.fov) * 0.08;
      camera.updateProjectionMatrix();
    }

    apartment.tvLight.intensity =
      0.55 + 0.2 * Math.sin(time * 7) * Math.sin(time * 2.3);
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
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  window.addEventListener("blur", onBlur);
  readScroll();

  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  fontsReady.then(() => {
    if (disposed) return;
    if (options.stars) signs.setStars(options.stars);
    if (options.visitorName) signs.setVisitor(options.visitorName);
    signs.draw();
    introTimeout = window.setTimeout(
      () => {
        if (introRunning) return;
        introRunning = true;
        introStart =
          clock.getElapsedTime() -
          (options.quickIntro ? LATE_START_INTRO_TIME : 0);
      },
      reducedMotion || options.quickIntro ? 0 : INTRO_DELAY_MS,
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
    setRain(on) {
      rainTarget = on ? 1 : 0;
    },
    setTimeOfDay(mode) {
      timeOfDay = mode;
      if (mode !== "auto") [forcedDusk, forcedDawn] = TIME_OF_DAY[mode];
    },
    setVisitorName: (name) => signs.setVisitor(name),
    setPhotoMode(on) {
      photoMode = on;
      dragging = false;
      if (!on) lookYawTarget = lookPitchTarget = 0;
    },
    capture() {
      // Read back in the same task as the render, before the drawing buffer is cleared.
      postFx.render();
      const card = document.createElement("canvas");
      card.width = canvas.width;
      card.height = canvas.height;
      const context = card.getContext("2d");
      if (!context) return null;
      context.drawImage(canvas, 0, 0);
      const unit = card.height / 100;
      const shade = context.createLinearGradient(
        0,
        card.height - unit * 22,
        0,
        card.height,
      );
      shade.addColorStop(0, "rgba(2,4,10,0)");
      shade.addColorStop(1, "rgba(2,4,10,.85)");
      context.fillStyle = shade;
      context.fillRect(0, card.height - unit * 22, card.width, unit * 22);
      context.textBaseline = "alphabetic";
      context.fillStyle = "#f6d98b";
      context.font = `300 ${unit * 4.2}px "Unbounded", sans-serif`;
      context.fillText("DUBAI NIGHTS", unit * 4, card.height - unit * 7.5);
      context.fillStyle = "#d6deef";
      context.font = `500 ${unit * 1.7}px "IBM Plex Mono", monospace`;
      context.fillText(
        "A CITY BUILT BY RAJA OSAMA",
        unit * 4,
        card.height - unit * 4,
      );
      try {
        return card.toDataURL("image/jpeg", 0.92);
      } catch {
        return null;
      }
    },
    async enableTilt() {
      if (tiltOn) return true;
      if (reducedMotion || typeof DeviceOrientationEvent === "undefined")
        return false;
      // iOS only hands out orientation data after an explicit prompt.
      const source = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<string>;
      };
      if (source.requestPermission) {
        const answer = await source.requestPermission().catch(() => "denied");
        if (answer !== "granted") return false;
      }
      if (disposed) return false;
      window.addEventListener("deviceorientation", onTilt);
      tiltOn = true;
      return true;
    },
    setGoldShip: (on) => vehicle.setGold(on),
    startRun() {
      runner.start();
      runSteer = 0;
      lastRunScore = -1;
      glitch = 1;
      audio.whoosh(0, 0.07);
    },
    stopRun() {
      runner.stop();
      glitch = 1;
    },
    setRunSteer(steer) {
      runSteer = steer;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(introTimeout);
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", setPointer);
      window.removeEventListener("click", onClick);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("deviceorientation", onTilt);
      document.documentElement.style.cursor = "";
      audio.dispose();
      disposeObjects(scene);
      postFx.dispose();
      renderer.dispose();
    },
  };
}
