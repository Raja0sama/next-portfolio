import * as THREE from "three";

// How far ahead of the camera the ship flies, in route units.
const LEAD = 22;
const AVENUE_START_Z = 40;
const TURN_START = 180;
const TURN_END = 200;
const TURN_RADIUS = 10;
// Docked in front of the apartment tower.
const ROUTE_END = 264;
const HOVER_HEIGHT = 1.5;
const DOCKED_HEIGHT = 0.7;
const MAX_BANK = 0.55;
const HULL = 0x1a2130;
const GOLD = 0xd9a441;

export interface Vehicle {
  group: THREE.Group;
  // `routeDistance` is how far the camera has travelled along the avenue and cross street,
  // `lateral` the steering offset in units to the ship's right, `boost` is 0..1.
  update(
    routeDistance: number,
    time: number,
    lateral: number,
    boost: number,
  ): void;
  // Free flight for the skyline run: world position, heading down -z.
  fly(position: THREE.Vector3, time: number, bank: number, boost: number): void;
  setGold(on: boolean): void;
}

function trail(x: number): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(0.5, 8, 1, 1);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(x, 0.05, 7.1);
  // Fades out towards the back.
  const alpha = new Float32Array(
    [1, 1, 0, 0].flatMap((a) => [0.25 * a, 0.6 * a, a]),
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

// The visitor's hover ship: the camera follows it down the avenue and it docks at the tower.
export function createVehicle(): Vehicle {
  const group = new THREE.Group();
  // Banks and bobs inside the group so the group itself only carries position and heading.
  const ship = new THREE.Group();
  group.add(ship);

  const paint = new THREE.MeshStandardMaterial({
    color: HULL,
    metalness: 0.85,
    roughness: 0.3,
    flatShading: true,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x0a1626,
    metalness: 0.9,
    roughness: 0.08,
    emissive: 0x0f2a44,
  });
  const engineGlow = new THREE.MeshBasicMaterial({ color: 0x9fdcff });
  const navLight = new THREE.MeshBasicMaterial({ color: 0xff3b3b });

  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: [number, number, number],
    rotation: [number, number, number] = [0, 0, 0],
  ) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    ship.add(mesh);
    return mesh;
  };

  // Built facing -z: a flattened four-sided wedge with swept wings and twin engines.
  const hull = new THREE.ConeGeometry(1, 5.6, 4);
  hull.rotateY(Math.PI / 4);
  hull.rotateX(-Math.PI / 2);
  hull.scale(1.25, 0.36, 1);
  add(hull, paint, [0, 0, 0]);
  const canopy = new THREE.SphereGeometry(0.55, 14, 10);
  canopy.scale(0.9, 0.55, 1.9);
  add(canopy, glass, [0, 0.2, 0.9]);

  const wing = new THREE.BoxGeometry(2.6, 0.08, 1.3);
  const fin = new THREE.BoxGeometry(0.08, 0.6, 1.1);
  const engine = new THREE.CylinderGeometry(0.3, 0.38, 1.7, 10);
  const nozzle = new THREE.CircleGeometry(0.27, 12);
  const light = new THREE.BoxGeometry(0.1, 0.1, 0.3);
  [-1, 1].forEach((side) => {
    add(
      wing,
      paint,
      [side * 1.75, -0.02, 1.9],
      [0, side * -0.38, side * -0.06],
    );
    add(fin, paint, [side * 2.95, 0.18, 2.35]);
    add(engine, paint, [side * 0.8, 0.02, 2.5], [Math.PI / 2, 0, 0]);
    add(nozzle, engineGlow, [side * 0.8, 0.02, 3.36]);
    add(light, navLight, [side * 2.95, 0.5, 2.6]);
  });
  const trails = [trail(-0.8), trail(0.8)];
  ship.add(...trails);

  const underglow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 6),
    new THREE.MeshBasicMaterial({
      color: 0x3a6cff,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  underglow.rotation.x = -Math.PI / 2;
  group.add(underglow);

  let lastLateral = 0;
  let lastTime = 0;
  let bank = 0;

  const pose = (
    time: number,
    targetBank: number,
    boost: number,
    bob: number,
  ) => {
    bank += (targetBank - bank) * 0.12;
    ship.rotation.z = bank;
    ship.rotation.x = -0.05 * boost;
    ship.position.y = Math.sin(time * 2.2) * bob;
    trails.forEach((mesh) => mesh.scale.setZ(1 + boost * 1.6));
  };

  return {
    group,
    setGold(on) {
      paint.color.set(on ? GOLD : HULL);
      underglow.material.color.set(on ? 0xffb347 : 0x3a6cff);
    },
    fly(position, time, targetBank, boost) {
      group.position.copy(position);
      group.rotation.y = 0;
      underglow.visible = false;
      pose(time, targetBank, boost, 0.12);
    },
    update(routeDistance, time, lateral, boost) {
      const s = Math.min(routeDistance + LEAD + boost * 9, ROUTE_END);
      const docked = s >= ROUTE_END;
      // Settles onto the pad over the last stretch.
      const settle = THREE.MathUtils.smoothstep(s, ROUTE_END - 14, ROUTE_END);
      group.position.y = THREE.MathUtils.lerp(
        HOVER_HEIGHT,
        DOCKED_HEIGHT,
        settle,
      );
      underglow.visible = true;
      underglow.position.y = 0.12 - group.position.y;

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
      if (!docked) {
        const yaw = group.rotation.y;
        group.position.x += Math.cos(yaw) * lateral;
        group.position.z -= Math.sin(yaw) * lateral;
      }

      const elapsed = Math.max(time - lastTime, 1e-3);
      const sideSpeed = (lateral - lastLateral) / elapsed;
      lastLateral = lateral;
      lastTime = time;
      const turning = s > TURN_START && s < TURN_END ? -0.35 : 0;
      pose(
        time,
        docked
          ? 0
          : THREE.MathUtils.clamp(
              -sideSpeed * 0.07 + turning,
              -MAX_BANK,
              MAX_BANK,
            ),
        boost,
        docked ? 0 : 0.12,
      );
    },
  };
}
