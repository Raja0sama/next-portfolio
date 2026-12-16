import * as THREE from "three";
import {
  cloudFragmentShader,
  cloudVertexShader,
  moteFragmentShader,
  moteVertexShader,
  planetFragmentShader,
  planetVertexShader,
  skyFragmentShader,
  skyVertexShader,
} from "./shaders/sky";
import { hash, SceneUniforms } from "./uniforms";

const SHOOTING_STAR_COUNT = 6;
const MOTE_COUNT = 1800;
const CLOUD_COUNT = 260;
const STEP = 1 / 60;

interface ShootingStar {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
}

export interface Sky {
  dome: THREE.Mesh;
  planet: THREE.Mesh;
  updateShootingStars(time: number, camera: THREE.Vector3, visible: boolean): void;
}

function createDome(uniforms: SceneUniforms): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.SphereGeometry(2500, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: skyVertexShader,
      fragmentShader: skyFragmentShader,
    })
  );
}

function createPlanet(uniforms: SceneUniforms): THREE.Mesh {
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(70, 48, 32),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      vertexShader: planetVertexShader,
      fragmentShader: planetFragmentShader,
    })
  );
  planet.scale.setScalar(1.9);
  planet.position.set(-260, 620, -1500);
  return planet;
}

export function createClouds(uniforms: SceneUniforms): THREE.Points {
  const positions = new Float32Array(CLOUD_COUNT * 3);
  const seeds = new Float32Array(CLOUD_COUNT);
  for (let i = 0; i < CLOUD_COUNT; i++) {
    positions.set(
      [(hash(i * 1.1) - 0.5) * 700, 150 + hash(i * 2.3) * 90, -150 - hash(i * 3.7) * 700],
      i * 3
    );
    seeds[i] = hash(i * 4.9);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("r", new THREE.BufferAttribute(seeds, 1));
  const clouds = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: cloudVertexShader,
      fragmentShader: cloudFragmentShader,
    })
  );
  clouds.frustumCulled = false;
  return clouds;
}

// `camera` is the vector the shader wraps the motes around; the caller keeps it updated.
export function createMotes(
  uniforms: SceneUniforms,
  camera: THREE.Vector3
): THREE.Points {
  const positions = new Float32Array(MOTE_COUNT * 3);
  const seeds = new Float32Array(MOTE_COUNT);
  for (let i = 0; i < MOTE_COUNT; i++) {
    positions.set(
      [(Math.random() - 0.5) * 90, Math.random() * 60, (Math.random() - 0.5) * 90],
      i * 3
    );
    seeds[i] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("c", new THREE.BufferAttribute(seeds, 1));
  const motes = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { t: uniforms.t, cam: { value: camera } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: moteVertexShader,
      fragmentShader: moteFragmentShader,
    })
  );
  motes.frustumCulled = false;
  return motes;
}

export function createSky(scene: THREE.Scene, uniforms: SceneUniforms): Sky {
  const dome = createDome(uniforms);
  const planet = createPlanet(uniforms);

  const trailPositions = new THREE.BufferAttribute(
    new Float32Array(SHOOTING_STAR_COUNT * 6),
    3
  );
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute("position", trailPositions);
  const trailMaterial = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
  });
  // three 0.134 fogs line materials by default; @types/three 0.141 no longer declares the flag.
  Object.assign(trailMaterial, { fog: false });
  const trails = new THREE.LineSegments(trailGeometry, trailMaterial);
  trails.frustumCulled = false;

  const stars: ShootingStar[] = [];
  for (let i = 0; i < SHOOTING_STAR_COUNT; i++) {
    stars.push({
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      life: -hash(i) * 4,
    });
  }
  const tail = new THREE.Vector3();

  scene.add(dome, planet, trails);

  return {
    dome,
    planet,
    updateShootingStars(time, camera, visible) {
      trails.visible = visible;
      if (!visible) return;
      const array = trailPositions.array as Float32Array;
      stars.forEach((star, i) => {
        star.life -= STEP;
        if (star.life <= 0) {
          star.life = 1.2 + hash(time + i) * 1.5;
          star.position.set(
            camera.x + (hash(time * 3 + i) - 0.5) * 1600,
            camera.y + 300 + hash(time * 5 + i) * 500,
            camera.z - 500 - hash(time * 7 + i) * 600
          );
          star.velocity.set(
            -(200 + hash(i + time) * 300),
            -(120 + hash(i * 2 + time) * 120),
            0
          );
        }
        star.position.addScaledVector(star.velocity, STEP);
        tail.copy(star.position).addScaledVector(star.velocity, -0.12);
        array.set(
          [star.position.x, star.position.y, star.position.z, tail.x, tail.y, tail.z],
          i * 6
        );
      });
      trailPositions.needsUpdate = true;
    },
  };
}
