import * as THREE from "three";
import { wallArtFragmentShader, wallArtVertexShader } from "./shaders/wallArt";
import { hash } from "./uniforms";

const FLOOR_Y = 36;

export interface Apartment {
  group: THREE.Group;
  monitorScreen: THREE.Mesh;
  tvLight: THREE.PointLight;
}

function standard(
  color: number,
  overrides: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.7,
    metalness: 0.05,
    ...overrides,
  });
}

function createMonitorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, 0, 1024, 576);
  ctx.fillStyle = "#15203a";
  ctx.fillRect(0, 0, 1024, 40);
  ctx.fillStyle = "#9fc3ff";
  ctx.font = "500 20px monospace";
  ctx.fillText("vibex · architecture.html", 20, 27);

  const entities: [number, number, string][] = [
    [60, 90, "User"],
    [330, 90, "Order"],
    [600, 90, "Airport"],
    [200, 300, "Supplier"],
    [470, 300, "Pricing"],
    [740, 300, "Invoice"],
  ];
  const relations = [
    [0, 1],
    [1, 2],
    [1, 4],
    [3, 4],
    [4, 5],
    [2, 4],
  ];

  ctx.strokeStyle = "#6f8fd8";
  ctx.lineWidth = 3;
  relations.forEach(([from, to]) => {
    ctx.beginPath();
    ctx.moveTo(entities[from][0] + 100, entities[from][1] + 50);
    ctx.lineTo(entities[to][0] + 100, entities[to][1] + 50);
    ctx.stroke();
  });

  entities.forEach(([x, y, name]) => {
    ctx.fillStyle = "#16223d";
    ctx.fillRect(x, y, 200, 100);
    ctx.strokeStyle = "#9fc3ff";
    ctx.strokeRect(x, y, 200, 100);
    ctx.fillStyle = "#e8efff";
    ctx.font = "700 24px sans-serif";
    ctx.fillText(name, x + 16, y + 38);
    ctx.fillStyle = "#7d8db0";
    ctx.font = "16px monospace";
    ctx.fillText("id · uuid", x + 16, y + 66);
    ctx.fillText("created_at", x + 16, y + 86);
  });

  ctx.fillStyle = "#7d8db0";
  ctx.font = "18px monospace";
  ["$ npx vibex ./prisma/schema.prisma", "✓ ERD · C4 · API · lifecycle generated"].forEach(
    (line, i) => ctx.fillText(line, 40, 470 + i * 32)
  );

  return new THREE.CanvasTexture(canvas);
}

export function createApartment(time: THREE.IUniform<number>): Apartment {
  const group = new THREE.Group();

  const box = (
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    rotationY = 0
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotationY;
    group.add(mesh);
    return mesh;
  };

  const roundedBox = (
    width: number,
    height: number,
    depth: number,
    radius: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    rotationX = 0,
    rotationY = 0,
    rotationZ = 0
  ) => {
    const segments = 7;
    const geometry = new THREE.BoxGeometry(1, 1, 1, segments, segments, segments);
    const positions = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const vertex = new THREE.Vector3();
    const inner = [width / 2 - radius, height / 2 - radius, depth / 2 - radius];
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i);
      const signX = Math.sign(vertex.x);
      const signY = Math.sign(vertex.y);
      const signZ = Math.sign(vertex.z);
      vertex.normalize();
      normals.setXYZ(i, vertex.x, vertex.y, vertex.z);
      positions.setXYZ(
        i,
        vertex.x * radius + signX * inner[0],
        vertex.y * radius + signY * inner[1],
        vertex.z * radius + signZ * inner[2]
      );
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rotationX, rotationY, rotationZ);
    group.add(mesh);
    return mesh;
  };

  const cylinder = (
    radiusTop: number,
    radiusBottom: number,
    height: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    radialSegments = 20
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments),
      material
    );
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  const sphere = (
    radius: number,
    widthSegments: number,
    heightSegments: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, widthSegments, heightSegments),
      material
    );
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  const pointLight = (
    color: number,
    intensity: number,
    distance: number,
    x: number,
    y: number,
    z: number
  ) => {
    const light = new THREE.PointLight(color, intensity, distance, 2);
    light.position.set(x, y, z);
    group.add(light);
    return light;
  };

  const foliage = (x: number, y: number, z: number, radius: number) => {
    const leaf = new THREE.Mesh(
      new THREE.IcosahedronGeometry(radius, 0),
      standard(0x2f6b45, { flatShading: true })
    );
    leaf.position.set(x, y, z);
    group.add(leaf);
  };

  // Shell: floor, rug, ceiling, balcony slab and railing
  box(21.6, 0.06, 33.6, 90, FLOOR_Y + 0.03, -185, standard(0x2a1f18, { roughness: 0.6 }));
  box(9, 0.03, 7, 90, FLOOR_Y + 0.08, -178, standard(0x2b3550, { roughness: 1 }));
  box(21.6, 0.1, 33.6, 90, FLOOR_Y + 5.9, -185, standard(0x3a3a40, { roughness: 0.9 }));
  box(16, 0.25, 4.5, 90, FLOOR_Y - 0.1, -165.8, standard(0x8a8d96, { metalness: 0.4, roughness: 0.4 }));
  for (let i = 0; i < 9; i++) {
    box(0.06, 1.1, 0.06, 82.5 + i * 1.9, FLOOR_Y + 0.6, -163.7, standard(0xb8c0cc, { metalness: 0.8, roughness: 0.3 }));
  }
  box(16, 0.06, 0.06, 90, FLOOR_Y + 1.15, -163.7, standard(0xb8c0cc, { metalness: 0.8, roughness: 0.3 }));

  // Desk, monitor, keyboard and chair
  const deskWood = standard(0x6b4a33, { roughness: 0.5 });
  box(4.2, 0.12, 1.6, 85, FLOOR_Y + 1.5, -181, deskWood);
  box(0.12, 1.5, 1.5, 83, FLOOR_Y + 0.75, -181, deskWood);
  box(0.12, 1.5, 1.5, 87, FLOOR_Y + 0.75, -181, deskWood);
  box(2.6, 1.55, 0.08, 85, FLOOR_Y + 2.55, -181.6, standard(0x111216, { metalness: 0.5, roughness: 0.3 }));
  const monitorScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.45, 1.38),
    new THREE.MeshBasicMaterial({ map: createMonitorTexture(), toneMapped: false })
  );
  monitorScreen.position.set(85, FLOOR_Y + 2.55, -181.55);
  group.add(monitorScreen);
  box(0.1, 0.7, 0.1, 85, FLOOR_Y + 1.85, -181.65, standard(0x111216));
  box(1.4, 0.04, 0.45, 85, FLOOR_Y + 1.58, -180.6, standard(0x1c1d22));
  box(0.9, 0.1, 0.9, 85, FLOOR_Y + 0.9, -179.4, standard(0x23252c));
  box(0.9, 1, 0.1, 85, FLOOR_Y + 1.4, -178.95, standard(0x23252c));

  // Sofa
  const fabric = new THREE.MeshPhysicalMaterial({
    color: 0x4a5368,
    roughness: 0.95,
    sheen: 1,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0x8c9cc4),
  });
  const fabricDark = new THREE.MeshPhysicalMaterial({
    color: 0x3d4558,
    roughness: 1,
    sheen: 0.8,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0x7d8cb2),
  });
  const sofaLegWood = standard(0x2a1d14, { roughness: 0.45 });
  [
    [92.25, -175.05],
    [97.75, -175.05],
    [92.25, -176.95],
    [97.75, -176.95],
  ].forEach(([x, z]) => cylinder(0.07, 0.045, 0.25, x, FLOOR_Y + 0.125, z, sofaLegWood, 10));
  roundedBox(6.2, 0.45, 2.3, 0.08, 95, FLOOR_Y + 0.475, -176, fabricDark);
  roundedBox(6.2, 1.05, 0.38, 0.12, 95, FLOOR_Y + 1.225, -176.96, fabricDark);
  roundedBox(0.46, 0.78, 2.32, 0.16, 92.13, FLOOR_Y + 1.09, -176, fabric);
  roundedBox(0.46, 0.78, 2.32, 0.16, 97.87, FLOOR_Y + 1.09, -176, fabric);
  for (let i = 0; i < 3; i++) {
    const x = 95 + (i - 1) * 1.66;
    const jitter = hash(i * 4.7);
    roundedBox(1.62, 0.4, 1.78, 0.16, x, FLOOR_Y + 0.89, -175.78, fabric, 0, (jitter - 0.5) * 0.03, (jitter - 0.5) * 0.02);
    roundedBox(1.6, 0.98, 0.46, 0.2, x, FLOOR_Y + 1.56, -176.55, fabric, -0.2, (jitter - 0.5) * 0.04, 0);
  }
  roundedBox(0.78, 0.78, 0.22, 0.14, 92.95, FLOOR_Y + 1.46, -176.15, standard(0xc9a06a, { roughness: 1 }), -0.3, 0.25, 0.22);
  roundedBox(0.72, 0.72, 0.22, 0.14, 97.05, FLOOR_Y + 1.44, -176.15, standard(0x7f8fb8, { roughness: 1 }), -0.3, -0.25, -0.2);
  roundedBox(1.2, 0.06, 1.5, 0.03, 97.1, FLOOR_Y + 1.11, -175.7, standard(0xd8cfc0, { roughness: 1 }), 0, 0.12, 0);

  const wood = standard(0x6b4a33, { roughness: 0.45 });
  const woodDark = standard(0x3a2a1e, { roughness: 0.6 });
  const metal = standard(0x1c1d22, { metalness: 0.7, roughness: 0.35 });
  const marble = standard(0xe9e5de, { roughness: 0.25 });

  // Dining area: rug, table, four chairs, pendant lamp and fruit bowl
  box(5.2, 0.03, 3.8, 84, FLOOR_Y + 0.07, -193, standard(0x5a4636, { roughness: 1 }));
  roundedBox(3.4, 0.1, 1.8, 0.04, 84, FLOOR_Y + 1.5, -193, wood);
  [
    [-1.5, -0.75],
    [1.5, -0.75],
    [-1.5, 0.75],
    [1.5, 0.75],
  ].forEach(([dx, dz]) => box(0.08, 1.45, 0.08, 84 + dx, FLOOR_Y + 0.725, -193 + dz, metal));
  [
    [83.1, -191.5, 1],
    [84.9, -191.5, 1],
    [83.1, -194.5, -1],
    [84.9, -194.5, -1],
  ].forEach(([x, z, facing]) => {
    roundedBox(0.85, 0.1, 0.85, 0.04, x, FLOOR_Y + 0.9, z, woodDark);
    [
      [-0.36, -0.36],
      [0.36, -0.36],
      [-0.36, 0.36],
      [0.36, 0.36],
    ].forEach(([dx, dz]) => box(0.05, 0.88, 0.05, x + dx, FLOOR_Y + 0.44, z + dz, metal));
    roundedBox(0.85, 0.95, 0.08, 0.04, x, FLOOR_Y + 1.42, z + facing * 0.4, woodDark);
  });
  box(0.02, 1.5, 0.02, 84, FLOOR_Y + 5.1, -193, metal);
  sphere(0.38, 20, 14, 84, FLOOR_Y + 4.2, -193, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffbb77, emissiveIntensity: 1.8 }));
  pointLight(0xffb870, 0.9, 9, 84, FLOOR_Y + 3.8, -193);
  cylinder(0.32, 0.32, 0.12, 83.4, FLOOR_Y + 1.6, -193, standard(0xd8d2c8, { roughness: 0.3 }));
  [0xd9822b, 0xc0392b, 0xe8c547, 0x7fae3f].forEach((color, i) =>
    sphere(0.12, 12, 10, 83.4 + ((i % 2) - 0.5) * 0.16, FLOOR_Y + 1.72, -193 + (i >> 1) * 0.16 - 0.08, standard(color))
  );

  // Kitchen island, stools and the light bar above
  const stoolXs = [96.6, 98, 99.4];
  roundedBox(4.2, 1.45, 1.6, 0.06, 98, FLOOR_Y + 0.725, -196.2, standard(0x22252c, { roughness: 0.5 }));
  roundedBox(4.4, 0.08, 1.8, 0.03, 98, FLOOR_Y + 1.49, -196.2, marble);
  stoolXs.forEach((x) => {
    cylinder(0.32, 0.3, 0.1, x, FLOOR_Y + 1.05, -194.7, woodDark);
    cylinder(0.04, 0.06, 1, x, FLOOR_Y + 0.5, -194.7, metal);
    cylinder(0.3, 0.3, 0.03, x, FLOOR_Y + 0.02, -194.7, metal);
  });
  box(4.4, 0.05, 0.6, 98, FLOOR_Y + 5.3, -196.2, metal);
  stoolXs.forEach((x) =>
    cylinder(0.12, 0.22, 0.3, x, FLOOR_Y + 4.9, -196.2, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffb066, emissiveIntensity: 0.8 }), 16)
  );

  // Armchair
  roundedBox(1.6, 0.45, 1.5, 0.08, 98.5, FLOOR_Y + 0.45, -170.8, fabricDark);
  roundedBox(1.15, 0.3, 1.15, 0.12, 98.5, FLOOR_Y + 0.82, -170.95, fabric);
  roundedBox(1.6, 1.05, 0.32, 0.12, 98.5, FLOOR_Y + 1.15, -170.2, fabric, 0.12);
  roundedBox(0.26, 0.62, 1.5, 0.1, 97.83, FLOOR_Y + 0.92, -170.8, fabric);
  roundedBox(0.26, 0.62, 1.5, 0.1, 99.17, FLOOR_Y + 0.92, -170.8, fabric);

  // Side table with a cup
  cylinder(0.42, 0.42, 0.05, 91.3, FLOOR_Y + 1.1, -176.3, wood);
  cylinder(0.04, 0.04, 1.05, 91.3, FLOOR_Y + 0.55, -176.3, metal);
  cylinder(0.25, 0.28, 0.04, 91.3, FLOOR_Y + 0.02, -176.3, metal);
  cylinder(0.08, 0.07, 0.18, 91.3, FLOOR_Y + 1.22, -176.2, standard(0xf2efe8));

  // Tall plant by the kitchen
  cylinder(0.5, 0.38, 1, 100, FLOOR_Y + 0.5, -199.6, standard(0x2b2b2b, { roughness: 0.6 }));
  for (let i = 0; i < 10; i++) {
    foliage(100 + (hash(i * 7) - 0.5) * 1.1, FLOOR_Y + 1.4 + i * 0.32, -199.6 + (hash(i * 9) - 0.5) * 1.1, 0.6);
  }

  // Coffee table, bookshelf and books
  box(2.6, 0.45, 1.3, 95, FLOOR_Y + 0.25, -173.5, standard(0x6b4a33, { roughness: 0.4 }));
  box(0.5, 4.6, 7, 100.2, FLOOR_Y + 2.3, -186, standard(0x2a221c));
  const bookColors = [0x9fc3ff, 0xe8e2d4, 0x7a5c8a, 0x3f6b5c, 0xc9a06a, 0x8a3d3d];
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 12; k++) {
      const n = row * 12 + k;
      box(0.35, 0.7 + hash(n) * 0.35, 0.32, 99.8, FLOOR_Y + 0.7 + row * 1.12, -189.2 + k * 0.55, standard(bookColors[n % 6]));
    }
  }

  // Ceiling spot and floor lamp
  box(0.3, 0.03, 0.3, 93, FLOOR_Y + 5.8, -181, standard(0x222222, { emissive: 0xffd2a0, emissiveIntensity: 1.2 }));
  sphere(0.35, 16, 12, 98.5, FLOOR_Y + 3.2, -179.5, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffcf9a, emissiveIntensity: 1.6 }));
  box(0.06, 3.2, 0.06, 98.5, FLOOR_Y + 1.6, -179.5, standard(0x222222));

  // Small plant by the balcony
  cylinder(0.45, 0.35, 0.8, 81, FLOOR_Y + 0.4, -170.5, standard(0xd8d2c8), 16);
  for (let i = 0; i < 7; i++) {
    foliage(81 + (hash(i) - 0.5) * 0.9, FLOOR_Y + 1.2 + i * 0.28, -170.5 + (hash(i * 3) - 0.5) * 0.9, 0.55);
  }

  // TV wall: panel, console, glow and the animated artwork
  box(0.12, 2.62, 4.3, 79.2, FLOOR_Y + 3, -184, standard(0x0a0a0c, { metalness: 0.6, roughness: 0.3 }));
  box(0.7, 0.5, 4.6, 79.7, FLOOR_Y + 0.25, -184, standard(0x2a221c, { roughness: 0.5 }));
  const tvLight = pointLight(0xff7ab8, 0.6, 9, 81, FLOOR_Y + 3, -184);
  const wallArt = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 2.4),
    new THREE.ShaderMaterial({
      uniforms: { t: time },
      toneMapped: false,
      vertexShader: wallArtVertexShader,
      fragmentShader: wallArtFragmentShader,
    })
  );
  wallArt.position.set(79.3, FLOOR_Y + 3, -184);
  wallArt.rotation.y = Math.PI / 2;
  group.add(wallArt);

  // Window walls and mullions
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xaac4ff,
    transparent: true,
    opacity: 0.1,
    roughness: 0.05,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const northGlass = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 5.8), glass);
  northGlass.position.set(90, FLOOR_Y + 2.95, -168.05);
  const southGlass = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 5.8), glass.clone());
  southGlass.position.set(90, FLOOR_Y + 2.95, -201.95);
  group.add(northGlass, southGlass);
  for (let i = 0; i < 7; i++) {
    box(0.1, 5.8, 0.1, 79.2 + i * 3.6, FLOOR_Y + 2.95, -168.05, standard(0x22252c, { metalness: 0.6 }));
    box(0.1, 5.8, 0.1, 79.2 + i * 3.6, FLOOR_Y + 2.95, -201.95, standard(0x22252c, { metalness: 0.6 }));
  }

  // Room lighting and the ceiling cove strips
  pointLight(0xffc488, 1.1, 24, 93, FLOOR_Y + 4.6, -180);
  pointLight(0xffa860, 1.4, 11, 98.5, FLOOR_Y + 3.2, -179.5);
  pointLight(0xffbe78, 0.7, 10, 95, FLOOR_Y + 3.4, -174.5);
  const cove = standard(0x000000, { emissive: 0xffb066, emissiveIntensity: 2.2 });
  box(0.12, 0.05, 33, 79.4, FLOOR_Y + 5.82, -185, cove);
  box(0.12, 0.05, 33, 100.6, FLOOR_Y + 5.82, -185, cove);
  box(21, 0.05, 0.12, 90, FLOOR_Y + 5.82, -201.6, cove);
  pointLight(0x9fb8ff, 0.5, 8, 85, FLOOR_Y + 2.6, -180);

  group.visible = false;
  return { group, monitorScreen, tvLight };
}
