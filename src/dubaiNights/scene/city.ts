import * as THREE from "three";
import {
  buildingFragmentShader,
  buildingVertexShader,
  lampGlowFragmentShader,
  lampGlowVertexShader,
  rooftopBeaconFragmentShader,
  rooftopBeaconVertexShader,
} from "./shaders/building";
import { groundFragmentShader, groundVertexShader } from "./shaders/ground";
import { hash, SceneUniforms } from "./uniforms";

// [x, z, width, height, depth, base y]
type Block = [number, number, number, number, number, number];

export interface City {
  towerBeacon: THREE.Mesh;
  towerHalo: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
}

function layOutBlocks(): { blocks: Block[]; beaconPositions: number[] } {
  const blocks: Block[] = [];
  const beaconPositions: number[] = [];

  for (let x = -170; x <= 170; x += 9) {
    for (let z = -420; z <= 90; z += 9) {
      const absX = Math.abs(x);
      if (absX < 12) continue;
      if (Math.abs(z + 150) < 14 && x > -12) continue;
      if (x > 66 && x < 114 && z < -155 && z > -200) continue;
      if (x > 56 && x < 124 && z <= -200 && z > -265) continue;
      if (z < -340 && z > -380 && absX < 30) continue;
      const r = hash(x * 7.1 + z * 3.3);
      if (r < 0.12) continue;

      const near = Math.max(0, 1 - absX / 120);
      const height = 10 + r * r * (60 + 80 * near) + (absX < 30 ? 20 : 0);
      const width = 6 + hash(x + z) * 3;
      const depth = 6 + hash(x - z) * 3;
      const blockX = x + (hash(z) - 0.5) * 2;
      const blockZ = z + (hash(x) - 0.5) * 2;
      blocks.push([blockX, blockZ, width, height, depth, 0]);

      if (height <= 55) continue;
      const tier2 = height * (0.18 + hash(x * 3 + z) * 0.2);
      blocks.push([blockX, blockZ, width * 0.72, tier2, depth * 0.72, height]);
      if (height > 95) {
        const tier3 = tier2 * 0.5;
        const spire = 18 + hash(z * 5) * 20;
        const top = height + tier2 + tier3;
        blocks.push([
          blockX,
          blockZ,
          width * 0.45,
          tier3,
          depth * 0.45,
          height + tier2,
        ]);
        blocks.push([blockX, blockZ, 0.35, spire, 0.35, top]);
        beaconPositions.push(blockX, top + 20 + hash(z * 5) * 18, blockZ);
      } else {
        beaconPositions.push(blockX, height + tier2 + 0.6, blockZ);
      }
    }
  }

  // The apartment tower: podium, upper floors, crown and the two fins framing the open floor.
  blocks.push(
    [90, -185, 24, 36, 34, 0],
    [90, -185, 24, 58, 34, 42],
    [90, -185, 17, 8, 25, 100],
    [78.6, -182, 1.2, 6, 28, 36],
    [101.4, -182, 1.2, 6, 28, 36],
  );

  return { blocks, beaconPositions };
}

function createBuildings(
  uniforms: SceneUniforms,
  blocks: Block[],
): THREE.InstancedMesh {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  geometry.translate(0, 0.5, 0);
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: buildingVertexShader(true),
    fragmentShader: buildingFragmentShader,
  });
  const buildings = new THREE.InstancedMesh(geometry, material, blocks.length);
  const matrix = new THREE.Matrix4();
  blocks.forEach(([x, z, width, height, depth, baseY], i) => {
    matrix.makeScale(width, height, depth);
    matrix.setPosition(x, baseY, z);
    buildings.setMatrixAt(i, matrix);
  });
  return buildings;
}

function createRooftopBeacons(
  uniforms: SceneUniforms,
  positions: number[],
): THREE.Points {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  const beacons = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: rooftopBeaconVertexShader,
      fragmentShader: rooftopBeaconFragmentShader,
    }),
  );
  beacons.frustumCulled = false;
  return beacons;
}

function createGround(uniforms: SceneUniforms): THREE.Mesh {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 6000),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: groundVertexShader,
      fragmentShader: groundFragmentShader,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -150;
  return ground;
}

function addLights(scene: THREE.Scene): void {
  const sun = new THREE.DirectionalLight(0xffd6f0, 1.4);
  sun.position.set(300, 900, 200);
  scene.add(sun);

  scene.add(new THREE.HemisphereLight(0x2a3a55, 0x050505, 0.6));

  const coolStreetLight = new THREE.PointLight(0x9ab8ff, 1.5, 60);
  coolStreetLight.position.set(-8, 10, -30);
  const warmStreetLight = new THREE.PointLight(0xffd2a0, 1.2, 60);
  warmStreetLight.position.set(8, 10, -60);
  scene.add(coolStreetLight, warmStreetLight);
}

function addKerbStrips(scene: THREE.Scene): void {
  const material = new THREE.MeshBasicMaterial({ color: 0xbcd4ff });
  [-11, 11].forEach((x) => {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.05, 380),
      material,
    );
    strip.position.set(x, 0.03, -150);
    scene.add(strip);
  });
}

// [width, height] of each setback, from the podium up.
const LANDMARK_TIERS: [number, number][] = [
  [44, 62],
  [38, 56],
  [32, 52],
  [26, 48],
  [20, 46],
  [15, 44],
  [10, 42],
  [6, 40],
  [3, 36],
];
const LANDMARK_X = 0;
const LANDMARK_Z = -490;
const NEEDLE_HEIGHT = 60;

// The tallest tower in the city, closing the view down the avenue. It is the last thing built.
function addLandmark(scene: THREE.Scene, uniforms: SceneUniforms): City {
  const tierGeometry = new THREE.BoxGeometry(1, 1, 1);
  tierGeometry.translate(0, 0.5, 0);
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: buildingVertexShader(false),
    // It has to read from the far end of the avenue, so the haze only half reaches it.
    fragmentShader: buildingFragmentShader.replace(
      "fogD*fogD*vD*vD",
      "fogD*fogD*vD*vD*.1",
    ),
  });

  let top = 0;
  LANDMARK_TIERS.forEach(([width, height], i) => {
    const tier = new THREE.Mesh(tierGeometry, material);
    tier.scale.set(width, height, width);
    tier.position.set(LANDMARK_X + ((i % 3) - 1) * 1.5, top, LANDMARK_Z);
    scene.add(tier);
    top += height;
  });
  const needle = new THREE.Mesh(tierGeometry, material);
  needle.scale.set(0.8, NEEDLE_HEIGHT, 0.8);
  needle.position.set(LANDMARK_X, top, LANDMARK_Z);
  top += NEEDLE_HEIGHT;

  const annexGeometry = new THREE.BoxGeometry(1, 1, 1);
  annexGeometry.translate(0, 0.5, 0);
  const annex = new THREE.Mesh(
    annexGeometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: buildingVertexShader(false),
      fragmentShader: buildingFragmentShader,
    }),
  );
  annex.scale.set(40, 60, 30);
  annex.position.set(28, 0, -318);

  const towerBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xdde8ff, fog: false }),
  );
  towerBeacon.position.set(LANDMARK_X, top + 2, LANDMARK_Z);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 3, 260, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xbcd4ff,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  beam.position.set(LANDMARK_X, top + 132, LANDMARK_Z);

  const towerHalo = new THREE.Mesh(
    new THREE.TorusGeometry(6, 0.1, 6, 64),
    new THREE.MeshBasicMaterial({
      color: 0xdde8ff,
      transparent: true,
      fog: false,
    }),
  );
  towerHalo.position.copy(towerBeacon.position);
  towerHalo.rotation.x = Math.PI / 2;

  scene.add(needle, annex, towerBeacon, beam, towerHalo);
  return { towerBeacon, towerHalo };
}

export function createCity(scene: THREE.Scene, uniforms: SceneUniforms): City {
  const { blocks, beaconPositions } = layOutBlocks();
  scene.add(
    createBuildings(uniforms, blocks),
    createRooftopBeacons(uniforms, beaconPositions),
    createGround(uniforms),
  );
  addLights(scene);
  addKerbStrips(scene);
  return addLandmark(scene, uniforms);
}

export function addPalms(scene: THREE.Scene): void {
  const material = new THREE.MeshBasicMaterial({
    color: 0x07040d,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1;
    const palm = new THREE.Group();
    const height = 8 + hash(i * 3.9) * 4;

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.32, height, 6),
      material,
    );
    trunk.position.y = height / 2;
    palm.add(trunk);

    for (let f = 0; f < 8; f++) {
      const frondGeometry = new THREE.PlaneGeometry(0.7, 4.8);
      frondGeometry.translate(0, 2.4, 0);
      const frond = new THREE.Mesh(frondGeometry, material);
      frond.rotation.x = 1.05 + hash(i + f) * 0.4;
      const pivot = new THREE.Group();
      pivot.position.y = height;
      pivot.rotation.y = (f / 8) * Math.PI * 2 + i;
      pivot.add(frond);
      palm.add(pivot);
    }

    palm.position.set(side * 10.6, 0, 16 - Math.floor(i / 2) * 12);
    palm.rotation.z = side * (0.05 + hash(i) * 0.08);
    scene.add(palm);
  }
}

export function addStreetLamps(
  scene: THREE.Scene,
  uniforms: SceneUniforms,
): void {
  // [x, z, rotation y]
  const placements: [number, number, number][] = [];
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    placements.push([
      side * 9.4,
      -8 - Math.floor(i / 2) * 20 + (side > 0 ? 10 : 0),
      side > 0 ? Math.PI : 0,
    ]);
  }
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    placements.push([
      14 + Math.floor(i / 2) * 16 + (side > 0 ? 8 : 0),
      -150 + side * 10.4,
      side > 0 ? Math.PI / 2 : -Math.PI / 2,
    ]);
  }

  const poleMaterial = new THREE.MeshStandardMaterial({
    color: 0x30343c,
    roughness: 0.4,
    metalness: 0.7,
  });
  const up = new THREE.Vector3(0, 1, 0);
  const glowPositions: number[] = [];

  placements.forEach(([x, z, rotationY]) => {
    const lamp = new THREE.Group();

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.13, 7, 8),
      poleMaterial,
    );
    pole.position.y = 3.5;
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.08, 0.08),
      poleMaterial,
    );
    arm.position.set(0.8, 7, 0);
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.12, 0.3),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.7,
        metalness: 0.05,
        emissive: 0xdfe8ff,
        emissiveIntensity: 2.5,
      }),
    );
    head.position.set(1.5, 6.92, 0);
    lamp.add(pole, arm, head);

    lamp.position.set(x, 0, z);
    lamp.rotation.y = rotationY;
    scene.add(lamp);

    const glow = new THREE.Vector3(1.5, 6.85, 0)
      .applyAxisAngle(up, rotationY)
      .add(lamp.position);
    glowPositions.push(glow.x, glow.y, glow.z);
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(glowPositions, 3),
  );
  const glowPoints = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: lampGlowVertexShader,
      fragmentShader: lampGlowFragmentShader,
    }),
  );
  glowPoints.frustumCulled = false;
  scene.add(glowPoints);
}
