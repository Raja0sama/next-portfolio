import * as THREE from "three";

export interface SceneUniforms {
  [name: string]: THREE.IUniform;
  t: THREE.IUniform<number>;
  fogC: THREE.IUniform<THREE.Color>;
  fogD: THREE.IUniform<number>;
  alt: THREE.IUniform<number>;
  build: THREE.IUniform<number>;
  mat: THREE.IUniform<number>;
  lit: THREE.IUniform<number>;
  head: THREE.IUniform<number>;
  reach: THREE.IUniform<number>;
  dusk: THREE.IUniform<number>;
  dawn: THREE.IUniform<number>;
  rain: THREE.IUniform<number>;
}

export const FOG_DENSITY = 0.0055;

export function createSceneUniforms(fogColor: THREE.Color): SceneUniforms {
  return {
    t: { value: 0 },
    fogC: { value: fogColor },
    fogD: { value: FOG_DENSITY },
    alt: { value: 0 },
    build: { value: 0 },
    mat: { value: 0 },
    lit: { value: 0 },
    head: { value: 0 },
    reach: { value: 70 },
    dusk: { value: 1 },
    dawn: { value: 0 },
    rain: { value: 0 },
  };
}

export function hash(x: number): number {
  const s = Math.sin(x * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}
