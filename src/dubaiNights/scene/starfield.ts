import * as THREE from "three";
import { hash } from "./uniforms";

const MAX_POINTS = 2500;
// Inside the sky dome (2500) so the dome never hides it.
const RADIUS = 2000;

export interface Starfield {
  points: THREE.Points;
  update(camera: THREE.Vector3, time: number, brightness: number): void;
}

// One gold light per GitHub star, in a band arching over the avenue.
export function createStarfield(count: number): Starfield {
  const total = Math.max(0, Math.min(MAX_POINTS, Math.round(count)));
  const positions = new Float32Array(total * 3);
  const direction = new THREE.Vector3();
  for (let i = 0; i < total; i++) {
    const along = (0.12 + 0.76 * hash(i + 0.3)) * Math.PI;
    direction.set(Math.cos(along), 0.25 + Math.sin(along) * 0.75, -0.75);
    direction.x += (hash(i * 2.7 + 1) - 0.5) * 0.22;
    direction.y += hash(i * 3.9 + 4) * 0.16;
    direction.z += (hash(i * 5.1 + 2) - 0.5) * 0.3;
    direction.normalize().multiplyScalar(RADIUS);
    positions.set([direction.x, direction.y, direction.z], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xffd98a,
    size: 2.4,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  Object.assign(material, { fog: false });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;

  return {
    points,
    update(camera, time, brightness) {
      points.position.copy(camera);
      material.opacity = brightness * (0.8 + 0.2 * Math.sin(time * 1.7));
      points.visible = total > 0 && brightness > 0.01;
    },
  };
}
