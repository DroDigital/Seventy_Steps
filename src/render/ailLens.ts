/**
 * What the investigator's own afflictions lay on the lens (2027-01-02; docs/AFFLICTION_LOOKS.md §4, data/ailPicture.ts): window frost that grows in from the corners and goes back, blood that wells on the beat and
 * runs, a film of bile that creeps and blisters, smoke and sparks from below; delirium lays nothing there (render/secondSight.ts). Drawn into the picture once the post pass has, so it keeps its own colours
 * whatever the realm and whoever stands behind it, in the picture's own cells. Nothing is drawn while nobody is ill. Render only.
 */

import * as THREE from 'three';
import { AIL_LENS } from '../data/ailPicture';
import type { AilPicture } from './ailPicture';
import { fullScreen } from './fullScreen';
import { growIce, LENS_MAP, runBlood, type LensMap } from './lensMaps';
import type { PostPass } from './postPass';
import { AIL_LENS_FRAG, LENS_LIGHT_FRAG } from './shaders/ailLens';

const CELLS = [32, 18] as const; // the light behind the lens is gathered in so many
const LEAST = 0.004;

const laid = (map: LensMap): THREE.DataTexture => {
  const t = new THREE.DataTexture(map, LENS_MAP.w, LENS_MAP.h); // (read by the cell: a DataTexture's own way)
  t.needsUpdate = true;
  return t;
};
let maps: { ice: THREE.DataTexture; blood: THREE.DataTexture } | null = null;
/** The two maps, grown the first time they are asked for. */
const grown = (): NonNullable<typeof maps> => (maps ??= { ice: laid(growIce()), blood: laid(runBlood()) });

/** Where his breath on the glass is at `clock`, 0..1 of its course; under 0 between two. */
export function breathAt(clock: number): number {
  const { every, lasts } = AIL_LENS.rime.breath;
  const since = clock % every;
  return since < lasts ? since / lasts : -1;
}

export interface AilLens {
  readonly scenes: readonly THREE.Scene[];
  /** How much lies on it, 0..1: 0 and it costs nothing. */
  readonly amount: number;
  /** Before the picture is drawn. `looks`: which way the lens is turned, in any measure that turns with it. */
  update(ails: AilPicture, looks: number): void;
  /** Over `picture`, whose alpha stays. */
  draw(renderer: THREE.WebGLRenderer, picture: THREE.WebGLRenderTarget): void;
}

export function createAilLens(post: PostPass): AilLens {
  const u = post.uniforms;
  const light = new THREE.WebGLRenderTarget(CELLS[0], CELLS[1], { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
  const follow = { value: 1 };
  const gather = fullScreen(LENS_LIGHT_FRAG, { tScene: u.tScene, uCells: { value: new THREE.Vector2(...CELLS) }, uFollow: follow }, { transparent: true }); // (laid over what it was: the light on the lens does not jump)
  const { ice, blood } = grown();
  const [lies, took, wash, heart, clock] = [{ value: new THREE.Vector4() }, { value: new THREE.Vector4() }, { value: new THREE.Vector4() }, { value: new THREE.Vector4() }, { value: 0 }];
  const lens = fullScreen(AIL_LENS_FRAG, {
    tIce: { value: ice }, tBlood: { value: blood }, tLight: { value: light.texture }, uRes: u.uRes, uClock: clock, uLies: lies, uTook: took, uWash: wash, uHeart: heart, uChar: u.uChar, uGamma: u.uGamma, uFade: u.uFade,
  }, { // its colour is weighed by how much it hides; and what the picture's alpha says stays
    transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const camera = new THREE.Camera();
  let [amount, fresh, last] = [0, true, 0];
  const four = (v: THREE.Vector4, of: AilPicture['seen'], his = of.bleed): THREE.Vector4 => v.set(of.frost, his, of.poison, of.burn);
  return {
    scenes: [gather, lens],
    get amount() {
      return amount;
    },
    update(ails, looks) {
      four(lies.value, ails.seen, ails.blood);
      four(took.value, ails.took);
      four(wash.value, ails.wash);
      heart.value.set(ails.beat, breathAt(ails.clock), looks, 0);
      const dt = Math.max(0, ails.clock - last);
      [last, clock.value] = [ails.clock, ails.clock % 4096];
      amount = Math.max(ails.seen.frost, ails.blood, ails.seen.poison, ails.seen.burn);
      follow.value = fresh ? 1 : Math.max(0.02, 1 - Math.exp(-Math.min(dt, 0.1) * AIL_LENS.light.ease));
    },
    draw(renderer, picture) {
      if (amount <= LEAST) return void (fresh = true);
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(light);
      renderer.render(gather, camera);
      renderer.setRenderTarget(picture);
      renderer.render(lens, camera);
      renderer.autoClear = clear;
      fresh = false;
    },
  };
}
