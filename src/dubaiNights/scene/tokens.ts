import * as THREE from "three";

// Tucked beside the route: avenue, avenue, cross street, apartment, outside the window.
const POSITIONS: [number, number, number][] = [
  [-5, 5, -42],
  [6, 9, -118],
  [48, 4.5, -146],
  [94, 40.3, -176],
  [99, 44, -215],
];

export const TOKEN_COUNT = POSITIONS.length;

export interface Tokens {
  group: THREE.Group;
  // The id of the uncollected token under the ray, or null.
  pick(raycaster: THREE.Raycaster): number | null;
  collect(id: number): void;
  update(time: number, delta: number): void;
}

export function createTokens(collected: number[]): Tokens {
  const group = new THREE.Group();
  const gem = new THREE.OctahedronGeometry(0.8);
  const hit = new THREE.SphereGeometry(2.4, 8, 6);
  const glow = new THREE.SphereGeometry(1.5, 16, 12);
  const hidden = new THREE.MeshBasicMaterial({ visible: false });

  const entries = POSITIONS.map((position, id) => {
    const holder = new THREE.Group();
    holder.position.set(...position);
    const body = new THREE.Mesh(
      gem,
      new THREE.MeshBasicMaterial({ color: 0xffd36b, toneMapped: false }),
    );
    const halo = new THREE.Mesh(
      glow,
      new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const target = new THREE.Mesh(hit, hidden);
    target.userData.token = id;
    holder.add(body, halo, target);
    holder.visible = !collected.includes(id);
    group.add(holder);
    return { holder, body, halo, target, taken: !holder.visible, burst: 0 };
  });
  const targets = entries.map((entry) => entry.target);

  return {
    group,
    pick(raycaster) {
      const [first] = raycaster.intersectObjects(
        targets.filter((_, id) => !entries[id].taken),
      );
      return first ? (first.object.userData.token as number) : null;
    },
    collect(id) {
      const entry = entries[id];
      if (!entry || entry.taken) return;
      entry.taken = true;
      entry.burst = 1;
    },
    update(time, delta) {
      entries.forEach((entry, id) => {
        if (!entry.holder.visible) return;
        entry.body.rotation.y = time * 1.4 + id;
        entry.body.position.y = Math.sin(time * 1.8 + id * 2) * 0.25;
        if (!entry.taken) return;
        entry.burst = Math.max(0, entry.burst - delta * 2.5);
        entry.holder.scale.setScalar(1 + (1 - entry.burst) * 3);
        entry.halo.material.opacity = 0.5 * entry.burst;
        entry.body.visible = false;
        if (entry.burst === 0) entry.holder.visible = false;
      });
    },
  };
}
