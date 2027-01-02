/**
 * WebGL fixture for ailLensWebGL.test.ts (2027-01-02, docs/AFFLICTION_LOOKS.md §4): what the investigator's own afflictions lay over a plain grey picture, read back out of the graphics card.
 */
import * as THREE from 'three';
import type { AfflictionId } from '../src/data/afflictions';
import { createAilLens } from '../src/render/ailLens';
import type { AilPicture } from '../src/render/ailPicture';
import { createPostPass } from '../src/render/postPass';
import { createSecondSight } from '../src/render/secondSight';

const [W, H] = [640, 360];
const GREY = 96;
const of = (some: Partial<Record<AfflictionId, number>>): Record<AfflictionId, number> => ({ bleed: 0, poison: 0, burn: 0, frost: 0, delirium: 0, ...some });
const ill = (seen: Partial<Record<AfflictionId, number>>, wash: Partial<Record<AfflictionId, number>> = {}, clock = 20): AilPicture => ({ seen: of(seen), took: of({}), wash: of(wash), blood: seen.bleed ?? 0, beat: 0.5, spent: 0, clock, lift: 0 });

const grey = (): THREE.DataTexture => {
  const px = new Uint8Array(W * H * 4).fill(GREY);
  for (let i = 3; i < px.length; i += 4) px[i] = 255;
  const t = new THREE.DataTexture(px, W, H);
  t.needsUpdate = true;
  return t;
};

/** What is changed of the grey: of the whole (`all` the share of its places, `much` by how much of full white, on the mean), within a quarter of the picture's height from the middle, and along the frame; and whether its alpha is what it was. */
function read(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget): { all: number; much: number; middle: number; frame: number; alpha: boolean; mean: [number, number, number] } {
  const px = new Uint8Array(W * H * 4);
  renderer.readRenderTargetPixels(target, 0, 0, W, H, px);
  let [all, much, middle, frame, frames, alpha] = [0, 0, 0, 0, 0, true];
  const mean: [number, number, number] = [0, 0, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const off = Math.abs(px[i]! - GREY) + Math.abs(px[i + 1]! - GREY) + Math.abs(px[i + 2]! - GREY);
    const other = off > 3;
    much += off / 765;
    const edge = Math.min(x, y, W - 1 - x, H - 1 - y) < 3;
    if (edge) frames++;
    alpha &&= px[i + 3] === 255;
    if (!other) continue;
    all++;
    for (const k of [0, 1, 2] as const) mean[k] += px[i + k]!;
    if (edge) frame++;
    if (Math.hypot(x - W / 2, y - H / 2) < H * 0.235) middle++;
  }
  return { all: all / (W * H), much: much / (W * H), middle, frame: frame / frames, alpha, mean: mean.map((v) => Math.round(v / Math.max(1, all))) as [number, number, number] };
}

export function renderAilLens(): { error: number; samplers: number; most: number; lies: Record<string, ReturnType<typeof read>>; second: ReturnType<typeof read>; none: number } {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement('canvas') });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;
  const source = grey();
  const post = createPostPass(source);
  post.uniforms.uRes.value.set(W, H);
  post.uniforms.uGamma.value = 1;
  const plain = new THREE.Scene();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: source, depthTest: false }));
  floor.frustumCulled = false;
  plain.add(floor);
  const target = new THREE.WebGLRenderTarget(W, H);
  const fresh = (): void => {
    renderer.setRenderTarget(target);
    renderer.render(plain, new THREE.Camera());
  };
  const lens = createAilLens(post);
  const lies: Record<string, ReturnType<typeof read>> = {};
  const over = (name: string, a: AilPicture): void => {
    fresh();
    lens.update(a, 0);
    lens.draw(renderer, target);
    lies[name] = read(renderer, target);
  };
  const before = renderer.info.programs!.length;
  fresh();
  lens.update(ill({ delirium: 1 }), 0);
  const calls = renderer.info.render.frame;
  lens.draw(renderer, target);
  const none = renderer.info.render.frame - calls + (read(renderer, target).all > 0 ? 1 : 0) + Math.max(0, renderer.info.programs!.length - before - 1);
  for (const kind of ['frost', 'bleed', 'poison', 'burn'] as const) {
    for (const n of [0.05, 0.3, 0.6, 1]) over(`${kind} ${n}`, ill({ [kind]: n }));
    over(`${kind} washed`, ill({ [kind]: 1 }, { [kind]: 0.999 }));
  }
  const sight = createSecondSight(post, null, W, H);
  fresh();
  for (let i = 0; i < 10; i++) {
    fresh();
    sight.update({ second: 1, apart: 0 }, 5 + i * 0.09);
    sight.draw(renderer, target);
  }
  const second = read(renderer, target);
  renderer.setRenderTarget(target);
  renderer.render(post.scene, post.camera);
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
  let samplers = 0;
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const info = gl.getActiveUniform(program, i)!;
    if ([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_3D, gl.SAMPLER_2D_SHADOW].includes(info.type as never)) samplers += info.size;
  }
  return { error: gl.getError(), samplers, most: 16, lies, second, none };
}
