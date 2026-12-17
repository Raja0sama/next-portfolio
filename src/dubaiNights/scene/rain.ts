import * as THREE from "three";
import { hash } from "./uniforms";

const DROPS = 1600;
const BOX = [90, 70, 90];

const vertexShader = `
uniform float t;
attribute float tail,seed;
varying float vA;
const vec3 BOX=vec3(${BOX.map((n) => n.toFixed(1)).join(",")});
void main(){
 vec3 p=position;
 p.y-=t*(52.+seed*26.);
 // Wrapped around the camera so the same drops rain wherever it goes.
 vec3 rel=mod(p-cameraPosition+BOX*.5,BOX)-BOX*.5;
 rel.y+=tail*1.7;
 rel.x+=tail*.2;
 vA=(1.-tail)*(1.-smoothstep(30.,45.,length(rel.xz)));
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+rel,1.);
}`;

const fragmentShader = `
uniform float amount;
varying float vA;
void main(){gl_FragColor=vec4(.62,.74,1.,vA*amount*.5);}`;

export interface Rain {
  lines: THREE.LineSegments;
  update(time: number, amount: number): void;
}

export function createRain(): Rain {
  const positions = new Float32Array(DROPS * 6);
  const tails = new Float32Array(DROPS * 2);
  const seeds = new Float32Array(DROPS * 2);
  for (let i = 0; i < DROPS; i++) {
    const point = BOX.map((size, axis) => hash(i * 3 + axis + 0.5) * size);
    positions.set([...point, ...point], i * 6);
    tails[i * 2 + 1] = 1;
    seeds[i * 2] = seeds[i * 2 + 1] = hash(i + 91.7);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("tail", new THREE.BufferAttribute(tails, 1));
  geometry.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
  const uniforms = { t: { value: 0 }, amount: { value: 0 } };
  const lines = new THREE.LineSegments(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  lines.frustumCulled = false;
  lines.visible = false;

  return {
    lines,
    update(time, amount) {
      lines.visible = amount > 0.01;
      uniforms.t.value = time;
      uniforms.amount.value = amount;
    },
  };
}
