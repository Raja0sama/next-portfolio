import * as THREE from "three";

type Point = [number, number, number];

// [scroll progress, camera position, look-at target]
const KEYFRAMES: [number, Point, Point][] = [
  [0, [0, 150, 140], [0, 10, -60]],
  [0.083, [0, 12, 40], [0, 9, -40]],
  [0.167, [0, 7, -10], [0, 7, -80]],
  [0.25, [0, 6, -60], [0, 6, -120]],
  [0.333, [0, 6, -104], [3, 6, -165]],
  [0.385, [1.5, 6, -135], [30, 6, -152]],
  [0.417, [14, 6, -150], [80, 6, -150]],
  [0.5, [40, 6, -150], [120, 8, -150]],
  [0.583, [64, 8, -150], [140, 14, -152]],
  [0.625, [80, 16, -153], [90, 36, -178]],
  [0.667, [90, 31, -156], [90, 39, -178]],
  [0.75, [90, 39, -162.5], [90, 39, -180]],
  [0.833, [87.6, 39.5, -171.5], [85, 38.6, -181.6]],
  [0.917, [93, 39.3, -187], [93, 41, -260]],
  [0.945, [93, 46, -216], [85, 60, -330]],
  // Out of the window, then turn around over the far end of the avenue to look back at the city.
  [0.965, [80, 110, -330], [-60, 60, -340]],
  [0.985, [78, 180, -440], [0, 40, -250]],
  [1, [84, 215, -545], [0, 34, -150]],
];

const positionCurve = new THREE.CatmullRomCurve3(
  KEYFRAMES.map((keyframe) => new THREE.Vector3(...keyframe[1])),
);
const targetCurve = new THREE.CatmullRomCurve3(
  KEYFRAMES.map((keyframe) => new THREE.Vector3(...keyframe[2])),
);

export const MONITOR_VIEW_POSITION = new THREE.Vector3(85, 38.6, -179.1);
export const MONITOR_VIEW_TARGET = new THREE.Vector3(85, 38.55, -181.6);

function toCurveParameter(progress: number): number {
  const last = KEYFRAMES.length - 1;
  for (let j = 0; j < last; j++) {
    const from = KEYFRAMES[j][0];
    const to = KEYFRAMES[j + 1][0];
    if (progress <= to) return (j + (progress - from) / (to - from)) / last;
  }
  return 1;
}

export function sampleCameraPath(
  progress: number,
  position: THREE.Vector3,
  target: THREE.Vector3,
): void {
  const u = toCurveParameter(progress);
  positionCurve.getPoint(u, position);
  targetCurve.getPoint(u, target);
}

export function sampleOrbit(
  time: number,
  position: THREE.Vector3,
  target: THREE.Vector3,
): void {
  const angle = time * 0.07 + 0.6;
  position.set(
    Math.sin(angle) * 300,
    140 + Math.sin(time * 0.2) * 20,
    -120 + Math.cos(angle) * 300,
  );
  target.set(0, 40, -160);
}

export function isInsideApartment(point: THREE.Vector3): boolean {
  return (
    point.x > 78 &&
    point.x < 102 &&
    point.z < -166 &&
    point.z > -203 &&
    point.y > 34 &&
    point.y < 44
  );
}
