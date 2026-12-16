import * as THREE from "three";
import {
  avenueTrafficFragmentShader,
  avenueTrafficVertexShader,
  crossTrafficFragmentShader,
  crossTrafficVertexShader,
} from "./shaders/traffic";
import { hash, SceneUniforms } from "./uniforms";

const AVENUE_CAR_COUNT = 900;
const CROSS_CAR_COUNT = 500;
const AVENUE_LANES_X = [-9, -5, 5, 9, -7, 7, -3, 3];
const CROSS_LANES_Z = [-35, -75, -146, -154, -320];

function createStreaks(
  count: number,
  uniforms: SceneUniforms,
  vertexShader: string,
  fragmentShader: string,
  fill: (
    i: number,
    positions: Float32Array,
    speeds: Float32Array,
    colours: Float32Array
  ) => void
): THREE.LineSegments {
  const positions = new Float32Array(count * 6);
  const speeds = new Float32Array(count * 2);
  const colours = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) fill(i, positions, speeds, colours);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("sp", new THREE.BufferAttribute(speeds, 1));
  geometry.setAttribute("k", new THREE.BufferAttribute(colours, 1));
  const streaks = new THREE.LineSegments(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader,
    })
  );
  streaks.frustumCulled = false;
  return streaks;
}

export function createTraffic(
  scene: THREE.Scene,
  uniforms: SceneUniforms
): THREE.LineSegments[] {
  const avenue = createStreaks(
    AVENUE_CAR_COUNT,
    uniforms,
    avenueTrafficVertexShader,
    avenueTrafficFragmentShader,
    (i, positions, speeds, colours) => {
      const lane = i % 8;
      const x = AVENUE_LANES_X[lane];
      const y = lane > 5 ? 0.9 : 26 + (i % 5) * 9 + (hash(i) - 0.5) * 3;
      const z = hash(i * 3.3) * 520;
      const direction = lane % 2 ? 1 : -1;
      positions.set([x, y, z, x, y, z + direction * 4], i * 6);
      speeds[i * 2] = speeds[i * 2 + 1] = direction * (18 + hash(i * 7.7) * 22);
      colours[i * 2] = colours[i * 2 + 1] = direction > 0 ? 0 : 1;
    }
  );

  const cross = createStreaks(
    CROSS_CAR_COUNT,
    uniforms,
    crossTrafficVertexShader,
    crossTrafficFragmentShader,
    (i, positions, speeds, colours) => {
      const lane = i % 5;
      const onGround = lane === 2 || lane === 3;
      const z = CROSS_LANES_Z[lane] + (onGround ? 0 : (hash(i * 4.4) - 0.5) * 4);
      const y = onGround ? 0.9 : 30 + hash(i * 1.9) * 45;
      const x = hash(i * 6.6) * 420;
      const direction = hash(i * 8.8) > 0.5 ? 1 : -1;
      positions.set([x, y, z, x + direction * 5, y, z], i * 6);
      speeds[i * 2] = speeds[i * 2 + 1] = direction * (25 + hash(i * 3.7) * 30);
      colours[i * 2] = colours[i * 2 + 1] = direction > 0 ? 0 : 1;
    }
  );

  scene.add(avenue, cross);
  return [avenue, cross];
}
