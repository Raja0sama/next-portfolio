import * as THREE from "three";

interface SignSpec {
  title: string;
  subtitle: string;
  position: [number, number, number];
  // Signs face +z by default; the cross-street ones are turned to face the oncoming car.
  rotationY: number;
  width: number;
  // Scroll progress at which the chapter this sign belongs to is on screen.
  at: number;
}

const VISITOR_SIGN: SignSpec = {
  title: "",
  subtitle: "visiting tonight",
  position: [8, 13, -62],
  rotationY: 0,
  width: 9,
  at: 0,
};
const OPEN_SOURCE_SIGN = 2;
const HOVER_SCALE = 1.08;

const FACING_WEST = -Math.PI / 2;

// Buildings start about 11.5 from the centre line of each street, so every sign is sized and
// placed to hang clear of the facades.
// One sign per career chapter, placed where the camera is looking when that chapter is read.
const SIGNS: SignSpec[] = [
  {
    title: "DFM",
    subtitle: "2017 – 2020",
    position: [-6.5, 13, -100],
    rotationY: 0,
    width: 9,
    at: 0.26,
  },
  {
    title: "ATOMPOINT",
    subtitle: "2020 – 2022",
    position: [8, 13, -136],
    rotationY: 0,
    width: 9,
    at: 0.33,
  },
  {
    title: "OPEN SOURCE",
    subtitle: "750+ stars",
    position: [34, 13, -143.5],
    rotationY: FACING_WEST,
    width: 9,
    at: 0.41,
  },
  {
    title: "RN-FOREGROUND",
    subtitle: "since 2020",
    position: [56, 13, -157],
    rotationY: FACING_WEST,
    width: 9,
    at: 0.48,
  },
  {
    title: "ALBATHA NEXT",
    subtitle: "2022 – 2023",
    position: [76, 13, -143.5],
    rotationY: FACING_WEST,
    width: 9,
    at: 0.55,
  },
  {
    title: "RAKBANK",
    subtitle: "2023 – 2024",
    position: [86, 23, -167.3],
    rotationY: 0,
    width: 13,
    at: 0.63,
  },
  {
    title: "HUDDEX · LYNQET",
    subtitle: "2024 – 2025",
    position: [71, 41, -258.5],
    rotationY: 0,
    width: 17,
    at: 0.7,
  },
  {
    title: "FUELPASS",
    subtitle: "2025 – now",
    position: [90, 41, -258.5],
    rotationY: 0,
    width: 17,
    at: 0.77,
  },
  {
    title: "VIBEX",
    subtitle: "2026",
    position: [109, 41, -258.5],
    rotationY: 0,
    width: 17,
    at: 0.84,
  },
];

const TEXTURE_WIDTH = 1024;
const TEXTURE_HEIGHT = 384;
const ASPECT = TEXTURE_HEIGHT / TEXTURE_WIDTH;
const UNLIT_OPACITY = 0.1;

function drawSign(
  canvas: HTMLCanvasElement,
  { title, subtitle }: SignSpec,
): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  context.fillStyle = "rgba(10,16,32,.72)";
  context.fillRect(10, 10, width - 20, height - 20);
  context.strokeStyle = "#a9c8ff";
  context.lineWidth = 6;
  context.strokeRect(10, 10, width - 20, height - 20);

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#ffffff";
  const size = Math.min(150, (width - 120) / (title.length * 0.74));
  context.font = `700 ${size}px "Unbounded", sans-serif`;
  context.fillText(title, width / 2, height * 0.44);
  context.fillStyle = "#f6d98b";
  context.font = '500 44px "IBM Plex Mono", monospace';
  context.fillText(subtitle.toUpperCase(), width / 2, height * 0.78);
}

export interface Signs {
  group: THREE.Group;
  // Canvas text needs the web fonts, so the faces are drawn once those have loaded.
  draw(): void;
  update(progress: number, time: number): void;
  // The index of the lit chapter sign under the ray, or null.
  pick(raycaster: THREE.Raycaster): number | null;
  setHover(index: number | null): void;
  title(index: number): string;
  setStars(count: number): void;
  // An empty name takes the visitor's sign down.
  setVisitor(name: string): void;
}

export function createSigns(): Signs {
  const group = new THREE.Group();
  const entries = [...SIGNS, VISITOR_SIGN].map((source, index) => {
    const spec = { ...source };
    const canvas = document.createElement("canvas");
    canvas.width = TEXTURE_WIDTH;
    canvas.height = TEXTURE_HEIGHT;
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 4;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: UNLIT_OPACITY,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.width, spec.width * ASPECT),
      material,
    );
    mesh.position.set(...spec.position);
    mesh.rotation.y = spec.rotationY;
    mesh.userData.sign = index;
    group.add(mesh);
    return { spec, canvas, texture, material, mesh, seed: index * 7.3, on: 0 };
  });
  const visitor = entries[entries.length - 1];
  visitor.mesh.visible = false;
  const chapterMeshes = entries.slice(0, SIGNS.length).map(({ mesh }) => mesh);
  let hovered: number | null = null;
  const redraw = (entry: (typeof entries)[number]) => {
    drawSign(entry.canvas, entry.spec);
    entry.texture.needsUpdate = true;
  };

  return {
    group,
    draw() {
      entries.forEach(redraw);
    },
    pick(raycaster) {
      const [first] = raycaster.intersectObjects(
        chapterMeshes.filter((_, index) => entries[index].on > 0.6),
      );
      return first ? (first.object.userData.sign as number) : null;
    },
    setHover(index) {
      hovered = index;
    },
    title: (index) => entries[index].spec.title,
    setStars(count) {
      entries[OPEN_SOURCE_SIGN].spec.subtitle = `${count} stars`;
      redraw(entries[OPEN_SOURCE_SIGN]);
    },
    setVisitor(name) {
      visitor.spec.title = name;
      visitor.mesh.visible = name !== "";
      redraw(visitor);
    },
    update(progress, time) {
      entries.forEach((entry, index) => {
        const { spec, material, seed, mesh } = entry;
        const scale = index === hovered ? HOVER_SCALE : 1;
        mesh.scale.setScalar(mesh.scale.x + (scale - mesh.scale.x) * 0.2);
        const on = THREE.MathUtils.smoothstep(
          progress,
          spec.at - 0.045,
          spec.at - 0.015,
        );
        entry.on = on;
        // A neon tube catching: it stutters while it comes on, then holds steady.
        const catching =
          on > 0 && on < 1 && Math.sin(time * 40 + seed) > 0.2 ? 0.4 : 1;
        material.opacity = UNLIT_OPACITY + (1 - UNLIT_OPACITY) * on * catching;
      });
    },
  };
}
