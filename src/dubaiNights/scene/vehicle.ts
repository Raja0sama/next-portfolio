import * as THREE from "three";

// How far ahead of the camera the car drives, in route units.
const LEAD = 22;
const AVENUE_START_Z = 40;
const TURN_START = 180;
const TURN_END = 200;
const TURN_RADIUS = 10;
// Parked in front of the apartment tower.
const ROUTE_END = 264;
const HOVER_HEIGHT = 0.3;

export interface Vehicle {
  group: THREE.Group;
  // `routeDistance` is how far the camera has travelled along the avenue and cross street.
  // `lateral` is the steering offset in units to the car's right, `boost` is 0..1.
  update(
    routeDistance: number,
    time: number,
    lateral: number,
    boost: number,
  ): void;
  setGold(on: boolean): void;
}

function trail(x: number): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(0.34, 7, 1, 1);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(x, 0.5, 6);
  // Fades out towards the back.
  const alpha = new Float32Array(
    [1, 1, 0, 0].flatMap((a) => [a, 0.12 * a, 0.08 * a]),
  );
  geometry.setAttribute("color", new THREE.BufferAttribute(alpha, 3));
  return new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

// The visitor's car: the camera follows it down the avenue and it parks at the tower.
export function createVehicle(): Vehicle {
  const group = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({
    color: 0x1a2130,
    metalness: 0.85,
    roughness: 0.3,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x05070c,
    metalness: 0.9,
    roughness: 0.1,
  });
  const tailLight = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const headLight = new THREE.MeshBasicMaterial({ color: 0xfff1d6 });

  const add = (
    size: [number, number, number],
    position: [number, number, number],
    material: THREE.Material,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    group.add(mesh);
  };

  // Built facing -z.
  add([2.2, 0.55, 5], [0, 0.55, 0], paint);
  add([1.9, 0.5, 2.4], [0, 1.05, 0.3], glass);
  add([2.0, 0.12, 0.08], [0, 0.72, 2.52], tailLight);
  add([0.5, 0.1, 0.08], [-0.75, 0.6, -2.52], headLight);
  add([0.5, 0.1, 0.08], [0.75, 0.6, -2.52], headLight);
  const trails = [trail(-0.85), trail(0.85)];
  group.add(...trails);

  const underglow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.4),
    new THREE.MeshBasicMaterial({
      color: 0x3a6cff,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  underglow.rotation.x = -Math.PI / 2;
  underglow.position.y = 0.12;
  group.add(underglow);

  return {
    group,
    setGold(on) {
      paint.color.set(on ? 0xd9a441 : 0x1a2130);
      underglow.material.color.set(on ? 0xffb347 : 0x3a6cff);
    },
    update(routeDistance, time, lateral, boost) {
      const s = Math.min(routeDistance + LEAD + boost * 9, ROUTE_END);
      const parked = s >= ROUTE_END;
      const hover = parked ? 0 : Math.sin(time * 2.2) * 0.05;
      group.position.y = HOVER_HEIGHT + hover;

      if (s <= TURN_START) {
        group.position.x = 0;
        group.position.z = AVENUE_START_Z - s;
        group.rotation.y = 0;
      } else if (s < TURN_END) {
        const angle =
          ((s - TURN_START) / (TURN_END - TURN_START)) * (Math.PI / 2);
        group.position.x = TURN_RADIUS - TURN_RADIUS * Math.cos(angle);
        group.position.z =
          AVENUE_START_Z - TURN_START - TURN_RADIUS * Math.sin(angle);
        group.rotation.y = -angle;
      } else {
        group.position.x = TURN_RADIUS + (s - TURN_END);
        group.position.z = AVENUE_START_Z - TURN_START - TURN_RADIUS;
        group.rotation.y = -Math.PI / 2;
      }
      if (!parked) {
        const yaw = group.rotation.y;
        group.position.x += Math.cos(yaw) * lateral;
        group.position.z -= Math.sin(yaw) * lateral;
      }
      trails.forEach((mesh) => mesh.scale.setZ(1 + boost * 1.6));
    },
  };
}
