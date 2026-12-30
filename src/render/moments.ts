/**
 * This place at its last few moments (2026-12-24, Phase 20d): small copies of the picture, one laid over the oldest every third of a second, for
 * what shows a place a moment off: Yog-Sothoth's globes and the spheres that are gates in his court (shaders/globes.ts `globeMoment`). Taken only
 * while something that shows them is drawn (`want`), a frame old at the least; one small quad a take. Render only.
 *
 * 2026-12-29 (docs/OUTSIDENESS.md 4.3): a second ring keeps this place at its last few minutes, for the folds of the thing in the night sky
 * (render/claimSky.ts): a picture every twenty seconds, eight of them, from when it is armed until it is dropped. What a ring's pace is, how long
 * it keeps and when it is taken is a plan's; the first ring's is the default.
 */

import * as THREE from 'three';

const TILE = [160, 90] as const;
const ACROSS = 4;
const DOWN = 2;

/** What the shaders read of a ring: the pictures; which was the last, how many, and one across and down. */
export interface MomentUniforms {
  uMoments: THREE.IUniform<THREE.Texture | null>;
  uMomentAt: THREE.IUniform<THREE.Vector4>;
}

const ringUniforms = (): MomentUniforms => ({ uMoments: { value: null }, uMomentAt: { value: new THREE.Vector4(0, ACROSS * DOWN, 1 / ACROSS, 1 / DOWN) } });

/** The last moments. */
export const MOMENTS: MomentUniforms = ringUniforms();

let wanted = -1e9;
/** Something that shows the moments is drawn this frame. */
export const wantMoments = (): void => void (wanted = performance.now() / 1000);

/** How a ring of moments is kept. */
export interface MomentPlan {
  every: number; // seconds between one moment and the next
  hold: number; // seconds without a take, past those, after which the moments kept are of somewhere else, and all are taken anew
  wants: (now: number) => boolean; // whether any is taken at `now`, in seconds
  shown: MomentUniforms; // what shaders read them by
}

const LAST: MomentPlan = { every: 0.32, hold: 1, wants: (now) => now - wanted <= 0.5, shown: MOMENTS };

/** His last minutes, in the same tiles (eight of 160 x 90), and whether they are being kept now. */
export const MINUTES = { shown: ringUniforms(), kept: false, paused: false };

/** The ring of his last minutes: `MINUTES.kept` arms it, and `paused` lets a menu or a title go by unpictured. */
export const LAST_MINUTES: MomentPlan = { every: 20, hold: Infinity, wants: () => MINUTES.kept && !MINUTES.paused, shown: MINUTES.shown };

export interface Moments {
  /** Lays the picture just drawn (`from`) over the oldest moment, if anything wants them and it is time. */
  take(renderer: THREE.WebGLRenderer, from: THREE.Texture): void;
  /** Throws the moments kept away, and what they lay in: the next take begins anew. */
  drop(): void;
}

export function createMoments(plan: MomentPlan = LAST): Moments {
  const { wants, shown } = plan;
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
  let [last, taken, fresh] = [-1e9, 0, true];
  return {
    take(renderer, from) {
      const now = performance.now() / 1000;
      if (!wants(now) || now - last < plan.every) return;
      if (!target) {
        target = new THREE.WebGLRenderTarget(TILE[0] * ACROSS, TILE[1] * DOWN, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
        target.scissorTest = true;
        shown.uMoments.value = target.texture;
      }
      const all = fresh || now - last > plan.hold + plan.every;
      fresh = false;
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
      shown.uMomentAt.value.x = taken;
      renderer.setRenderTarget(was);
    },
    drop() {
      target?.dispose();
      target = null;
      shown.uMoments.value = null;
      [last, fresh] = [-1e9, true];
    },
  };
}
