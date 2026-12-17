import * as THREE from "three";
import { hash } from "./uniforms";

// High over the south end of the avenue, flying towards the finished skyline.
export const RUNNER_ORIGIN = new THREE.Vector3(0, 175, 480);
const HALF_WIDTH = 11;
const SHIP_HALF_WIDTH = 1.5;
const SPAWN_Z = -420;
const DESPAWN_Z = 14;
const POOL = 48;
const START_SPEED = 48;
const MAX_SPEED = 190;
// Units per second gained every second.
const ACCELERATION = 1.5;
const STEER_SPEED = 20;
const GRID_STEP = 12;

interface Obstacle {
  mesh: THREE.Mesh;
  halfWidth: number;
  halfDepth: number;
  live: boolean;
}

export interface Runner {
  group: THREE.Group;
  readonly active: boolean;
  readonly over: boolean;
  readonly score: number;
  readonly speed: number;
  // The ship's position across the track, and its speed relative to the start.
  readonly shipX: number;
  readonly pace: number;
  start(): void;
  stop(): void;
  // `steer` is -1..1. Returns true on the frame the ship crashes.
  update(delta: number, steer: number): boolean;
}

function createTrack(): THREE.LineSegments {
  const points: number[] = [];
  for (let x = -HALF_WIDTH; x <= HALF_WIDTH; x += HALF_WIDTH / 2) {
    points.push(x, 0, SPAWN_Z, x, 0, DESPAWN_Z + GRID_STEP);
  }
  for (let z = SPAWN_Z; z <= DESPAWN_Z; z += GRID_STEP) {
    points.push(-HALF_WIDTH, 0, z, HALF_WIDTH, 0, z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  return new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({
      color: 0x7fb4ff,
      transparent: true,
      opacity: 0.9,
    }),
  );
}

export function createRunner(): Runner {
  const group = new THREE.Group();
  group.position.copy(RUNNER_ORIGIN);
  group.visible = false;
  const track = createTrack();
  track.position.y = -1.6;
  group.add(track);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const edges = new THREE.EdgesGeometry(box);
  const body = new THREE.MeshBasicMaterial({ color: 0x8a2233 });
  const outline = new THREE.LineBasicMaterial({ color: 0xffc9a3 });
  const obstacles: Obstacle[] = Array.from({ length: POOL }, () => {
    const mesh = new THREE.Mesh(box, body);
    mesh.add(new THREE.LineSegments(edges, outline));
    mesh.visible = false;
    group.add(mesh);
    return { mesh, halfWidth: 0, halfDepth: 0, live: false };
  });

  let active = false;
  let over = false;
  let speed = START_SPEED;
  let distance = 0;
  let shipX = 0;
  let nextRow = 0;
  let rows = 0;

  function place(x: number, width: number, height: number, depth: number) {
    const obstacle = obstacles.find((item) => !item.live);
    if (!obstacle) return;
    obstacle.live = true;
    obstacle.halfWidth = width / 2;
    obstacle.halfDepth = depth / 2;
    obstacle.mesh.visible = true;
    obstacle.mesh.scale.set(width, height, depth);
    obstacle.mesh.position.set(x, height / 2 - 1.6, SPAWN_Z);
  }

  // A wall across the track with one opening the ship fits through.
  function spawnRow() {
    rows += 1;
    const seed = rows * 3.7 + distance * 0.013;
    const gap = Math.max(5.2, 9 - rows * 0.04);
    const gapCentre = (hash(seed) * 2 - 1) * (HALF_WIDTH - gap / 2);
    const height = 4 + hash(seed + 1) * 9;
    const depth = 2 + hash(seed + 2) * 4;
    const left = gapCentre - gap / 2 + HALF_WIDTH;
    const right = HALF_WIDTH - (gapCentre + gap / 2);
    // Early rows leave one side open so the first seconds are forgiving.
    const single = rows < 6 || hash(seed + 3) < 0.3;
    const leftOnly = single && left >= right;
    const rightOnly = single && !leftOnly;
    if (left > 0.6 && !rightOnly)
      place(-HALF_WIDTH + left / 2, left, height, depth);
    if (right > 0.6 && !leftOnly)
      place(HALF_WIDTH - right / 2, right, height, depth);
  }

  function reset() {
    obstacles.forEach((obstacle) => {
      obstacle.live = false;
      obstacle.mesh.visible = false;
    });
    speed = START_SPEED;
    distance = 0;
    shipX = 0;
    rows = 0;
    nextRow = 60;
    over = false;
  }

  return {
    group,
    get active() {
      return active;
    },
    get over() {
      return over;
    },
    get score() {
      return Math.floor(distance / 10);
    },
    get speed() {
      return speed;
    },
    get shipX() {
      return shipX;
    },
    get pace() {
      return (speed - START_SPEED) / (MAX_SPEED - START_SPEED);
    },
    start() {
      reset();
      active = true;
      group.visible = true;
    },
    stop() {
      active = false;
      group.visible = false;
    },
    update(delta, steer) {
      if (!active || over) return false;
      speed = Math.min(MAX_SPEED, speed + ACCELERATION * delta);
      const travel = speed * delta;
      distance += travel;
      shipX = THREE.MathUtils.clamp(
        shipX + steer * STEER_SPEED * delta,
        -HALF_WIDTH + SHIP_HALF_WIDTH,
        HALF_WIDTH - SHIP_HALF_WIDTH,
      );
      track.position.z = distance % GRID_STEP;

      nextRow -= travel;
      if (nextRow <= 0) {
        spawnRow();
        // Rows arrive at a steady rhythm in time, so they spread out as the ship speeds up.
        nextRow = speed * Math.max(0.75, 1.5 - rows * 0.012);
      }

      let crashed = false;
      obstacles.forEach((obstacle) => {
        if (!obstacle.live) return;
        const { position } = obstacle.mesh;
        position.z += travel;
        if (position.z > DESPAWN_Z) {
          obstacle.live = false;
          obstacle.mesh.visible = false;
          return;
        }
        // The slice of track the ship's 5-unit hull swept through this frame.
        const reachesShip =
          position.z + obstacle.halfDepth > -2.8 &&
          position.z - obstacle.halfDepth - travel < 2.8;
        if (
          reachesShip &&
          Math.abs(position.x - shipX) <
            obstacle.halfWidth + SHIP_HALF_WIDTH * 0.8
        )
          crashed = true;
      });
      if (crashed) over = true;
      return crashed;
    },
  };
}
