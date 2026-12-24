/**
 * This place at its last few moments (2026-12-24, Phase 20d): small copies of the picture, one laid over the oldest every third of a second, for
 * what shows a place a moment off: Yog-Sothoth's globes and the spheres that are gates in his court (shaders/globes.ts `globeMoment`). Taken only
 * while something that shows them is drawn (`want`), a frame old at the least; one small quad a take. Render only.
 */

import * as THREE from 'three';

const TILE = [160, 90] as const;
const ACROSS = 4;
const DOWN = 2;
const EVERY = 0.32; // seconds between one moment and the next
const HOLD = 1; // seconds unwanted after which the moments kept are of somewhere else, and all are taken anew

/** What the shaders read of them: the pictures; which was the last, how many, and one across and down. */
export const MOMENTS: { uMoments: THREE.IUniform<THREE.Texture | null>; uMomentAt: THREE.IUniform<THREE.Vector4> } = {
  uMoments: { value: null },
  uMomentAt: { value: new THREE.Vector4(0, ACROSS * DOWN, 1 / ACROSS, 1 / DOWN) },
};

let wanted = -1e9;
/** Something that shows the moments is drawn this frame. */
export const wantMoments = (): void => void (wanted = performance.now() / 1000);

export interface Moments {
  /** Lays the picture just drawn (`from`) over the oldest moment, if anything wants them and it is time. */
  take(renderer: THREE.WebGLRenderer, from: THREE.Texture): void;
}

export function createMoments(): Moments {
  let target: THREE.WebGLRenderTarget | null = null;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uFrom: { value: null } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D uFrom; varying vec2 vUv; void main() { gl_FragColor = vec4(min(texture2D(uFrom, vUv).rgb, vec3(1.0)), 1.0); }',
  }));
  quad.frustumCulled = false;
  scene.add(quad);
  let [last, taken] = [-1e9, 0];
  return {
    take(renderer, from) {
      const now = performance.now() / 1000;
      if (now - wanted > 0.5 || now - last < EVERY) return;
      if (!target) {
        target = new THREE.WebGLRenderTarget(TILE[0] * ACROSS, TILE[1] * DOWN, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
        target.scissorTest = true;
        MOMENTS.uMoments.value = target.texture;
      }
      const all = now - last > HOLD + EVERY;
      last = now;
      (quad.material as THREE.ShaderMaterial).uniforms.uFrom.value = from;
      const was = renderer.getRenderTarget();
      for (let i = all ? 0 : ACROSS * DOWN - 1; i < ACROSS * DOWN; i++) {
        taken = (taken + 1) % (ACROSS * DOWN);
        const [x, y] = [(taken % ACROSS) * TILE[0], Math.floor(taken / ACROSS) * TILE[1]];
        target.viewport.set(x, y, TILE[0], TILE[1]);
        target.scissor.set(x, y, TILE[0], TILE[1]);
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
      }
      MOMENTS.uMomentAt.value.x = taken;
      renderer.setRenderTarget(was);
    },
  };
}
