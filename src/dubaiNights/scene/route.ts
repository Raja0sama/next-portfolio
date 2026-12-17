import * as THREE from "three";

const COLOR = 0xf6d98b;
const WIDTH = 4;
const APARTMENT_Y = 39;

interface Leg {
  mesh: THREE.Mesh;
  axis: "x" | "y" | "z";
}

export interface Route {
  group: THREE.Group;
  // `amount` 0..1 draws the route from the first block to the apartment.
  update(amount: number, time: number): void;
}

// The path the visitor took, traced over the city for the closing shot.
export function createRoute(): Route {
  const material = new THREE.MeshBasicMaterial({
    color: COLOR,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    // Drawn over the towers like a route on a map, so the canyon walls never hide it.
    depthTest: false,
    fog: false,
  });

  const group = new THREE.Group();
  group.renderOrder = 10;
  group.visible = false;

  const leg = (
    size: [number, number, number],
    start: [number, number, number],
    axis: Leg["axis"],
    direction: 1 | -1,
  ): Leg => {
    const geometry = new THREE.BoxGeometry(...size);
    const length = size[axis === "x" ? 0 : axis === "y" ? 1 : 2];
    const offset: [number, number, number] = [0, 0, 0];
    offset[axis === "x" ? 0 : axis === "y" ? 1 : 2] = (direction * length) / 2;
    geometry.translate(...offset);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...start);
    mesh.renderOrder = 10;
    group.add(mesh);
    return { mesh, axis };
  };

  const legs = [
    leg([WIDTH, 0.4, 190], [0, 1, 40], "z", -1),
    leg([90, 0.4, WIDTH], [0, 1, -150], "x", 1),
    leg([WIDTH, 0.4, 18], [90, 1, -150], "z", -1),
    leg([WIDTH, APARTMENT_Y, WIDTH], [90, 1, -168], "y", 1),
  ];

  const marker = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14), material);
  marker.position.set(90, APARTMENT_Y + 1, -168);
  marker.renderOrder = 10;
  group.add(marker);

  return {
    group,
    update(amount, time) {
      group.visible = amount > 0.001;
      if (!group.visible) return;
      material.opacity = 0.75 + 0.2 * Math.sin(time * 3);
      const drawn = amount * (legs.length + 0.5);
      legs.forEach(({ mesh, axis }, index) => {
        mesh.scale[axis] = Math.max(0.0001, Math.min(1, drawn - index));
      });
      const arrived = Math.max(0, Math.min(1, (drawn - legs.length) * 2));
      marker.scale.setScalar(arrived * (1 + 0.2 * Math.sin(time * 4)) + 0.0001);
    },
  };
}
