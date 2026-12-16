import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass";
import { fxFragmentShader, fxVertexShader } from "./shaders/postfx";

export interface FxUniforms {
  [name: string]: THREE.IUniform;
  t: THREE.IUniform<number>;
  g: THREE.IUniform<number>;
  rv: THREE.IUniform<number>;
  wp: THREE.IUniform<number>;
  res: THREE.IUniform<THREE.Vector2>;
}

export interface PostFx {
  bloom: UnrealBloomPass;
  uniforms: FxUniforms;
  render(): void;
  setSize(width: number, height: number): void;
  dispose(): void;
}

export function createPostFx(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number
): PostFx {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.75, 0.6, 0.55);
  composer.addPass(bloom);

  const fx = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      t: { value: 0 },
      g: { value: 0 },
      rv: { value: 0 },
      wp: { value: 0 },
      res: { value: new THREE.Vector2(width, height) },
    },
    vertexShader: fxVertexShader,
    fragmentShader: fxFragmentShader,
  });
  composer.addPass(fx);
  const uniforms = fx.uniforms as FxUniforms;

  return {
    bloom,
    uniforms,
    render: () => composer.render(),
    setSize(nextWidth, nextHeight) {
      composer.setSize(nextWidth, nextHeight);
      uniforms.res.value.set(nextWidth, nextHeight);
    },
    dispose() {
      composer.renderTarget1.dispose();
      composer.renderTarget2.dispose();
      bloom.dispose();
      fx.material.dispose();
    },
  };
}
