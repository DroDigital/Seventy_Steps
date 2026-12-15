/**
 * Bloom over several scales (2026-12-12; docs/DECISIONS.md). The post pass's bloom was twelve taps in two rings, seven low-res pixels out, of
 * whatever was brighter than 0.58: a pale wall in lamplight spilled as a flame did, and no light had more of a glow than a few pixels. The
 * scene is drawn into a target that holds more than white now (render/pipeline.ts), so what shines is known by its brightness: this gathers
 * it at half the picture's size, halves that `LEVELS - 1` times more and brings it back up (shaders/bloom.ts), and the post pass lays the
 * result over the graded picture, a light's own colour kept. Its cost is a handful of small passes (the largest a quarter of the picture).
 * Where a device cannot draw into a float target the scene is clipped at white, as it was, and the bloom gathers what is left.
 */

import * as THREE from 'three';
import { FOG, LIGHTING } from '../data/tuning';
import { BLOOM_BRIGHT_FRAG, BLOOM_DOWN_FRAG, BLOOM_UP_FRAG, BLOOM_VERT } from './shaders/bloom';

/** The scales the bloom is gathered over: the first half the picture's size, each next half the one before. */
export const BLOOM_LEVELS = 5;

/** The size of scale `i` of a picture `w` by `h`. */
export function bloomSize(w: number, h: number, i: number): readonly [number, number] {
  const k = 2 ** (i + 1);
  return [Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))];
}

export interface Bloom {
  /** What the post pass lays over the picture: every scale together, at half the picture's size. */
  readonly texture: THREE.Texture;
  /** The wider scales alone, at an eighth of the picture's size: a light's glow spread wide and smooth, which the mist scatters a far light into (shaders/lighting.ts bloomThrough; 2026-12-15). */
  readonly wide: THREE.Texture;
  /** Gathers the bloom of `scene` (the world as drawn, before the post pass). Leaves the renderer's target changed. With `view` (the scene's
   * depth and the lens's inverse projection) each scale's alpha carries the share of its brightness that stands far off (FOG.scatter.from; 2026-12-15). */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Texture, view?: { depth: THREE.Texture | null; projInv: THREE.Matrix4 }): void;
  setSize(w: number, h: number): void;
}

export function createBloom(w: number, h: number, type: THREE.TextureDataType): Bloom {
  const make = (i: number): THREE.WebGLRenderTarget => {
    const [tw, th] = bloomSize(w, h, i);
    return new THREE.WebGLRenderTarget(tw, th, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, type });
  };
  const down = Array.from({ length: BLOOM_LEVELS }, (_, i) => make(i));
  const up = Array.from({ length: BLOOM_LEVELS - 1 }, (_, i) => make(i));
  const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms, vertexShader: BLOOM_VERT, fragmentShader, depthTest: false, depthWrite: false });
  const bright = pass(BLOOM_BRIGHT_FRAG, { tScene: { value: null }, tDepth: { value: null }, uProjInv: { value: new THREE.Matrix4() }, uFar: { value: new THREE.Vector3(FOG.scatter.from[0], FOG.scatter.from[1], 0) }, uTexel: { value: new THREE.Vector2() }, uFrom: { value: new THREE.Vector2(LIGHTING.bloom.from, LIGHTING.bloom.knee) } });
  const halve = pass(BLOOM_DOWN_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
  const lay = pass(BLOOM_UP_FRAG, { tSrc: { value: null }, tWide: { value: null }, uTexel: { value: new THREE.Vector2() }, uWide: { value: LIGHTING.bloom.wide } });
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(triangle, bright);
  mesh.frustumCulled = false;
  const stage = new THREE.Scene();
  stage.add(mesh);
  const flat = new THREE.Camera();
  const size = new THREE.Vector2(w, h);
  const draw = (renderer: THREE.WebGLRenderer, material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget): void => {
    mesh.material = material;
    renderer.setRenderTarget(target);
    renderer.render(stage, flat);
  };
  return {
    texture: up[0].texture,
    wide: up[2].texture,
    render(renderer, scene, view) {
      bright.uniforms.tScene.value = scene;
      bright.uniforms.tDepth.value = view?.depth ?? null;
      if (view) bright.uniforms.uProjInv.value.copy(view.projInv);
      bright.uniforms.uFar.value.z = view?.depth ? 1 : 0;
      bright.uniforms.uTexel.value.set(1 / size.x, 1 / size.y);
      draw(renderer, bright, down[0]);
      for (let i = 1; i < BLOOM_LEVELS; i++) {
        halve.uniforms.tSrc.value = down[i - 1].texture;
        halve.uniforms.uTexel.value.set(1 / down[i - 1].width, 1 / down[i - 1].height);
        draw(renderer, halve, down[i]);
      }
      let wide = down[BLOOM_LEVELS - 1];
      for (let i = BLOOM_LEVELS - 2; i >= 0; i--) {
        lay.uniforms.tSrc.value = down[i].texture;
        lay.uniforms.tWide.value = wide.texture;
        lay.uniforms.uTexel.value.set(1 / wide.width, 1 / wide.height);
        draw(renderer, lay, up[i]);
        wide = up[i];
      }
    },
    setSize(width, height) {
      size.set(width, height);
      down.forEach((t, i) => t.setSize(...bloomSize(width, height, i)));
      up.forEach((t, i) => t.setSize(...bloomSize(width, height, i)));
    },
  };
}
