/**
 * How a tome's book moves (2026-11-29; render/tomeViews.ts draws it): it hangs open over its lectern, bobbing, its boards breathing a
 * little wider and narrower, and its leaves lift from the right-hand block one after another, bend as they cross, and settle on the left.
 * While its page is read they riffle. When the page is put away the boards clap to, the book turns its front board to the reader, lifts,
 * spins and is dithered away. Pure: numbers in, numbers out, no Three.js.
 */

import { TOME } from '../data/tomeTuning';

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number): number => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

export interface BookPose {
  y: number; // metres above the ground its spine hangs
  yaw: number; // about the upright, added to the turn toward the investigator
  pitch: number; // its pages' lean toward whoever stands before it
  roll: number; // about its spine: a shut book turns its front board up
  open: number; // radians each board is from shut: `HALF` flat on its back, 0 clapped to
  ghost: number; // 0 to 1: how far it is dithered away
  glow: number; // how brightly its pages and its halo burn
}

/** A board's angle from flat when the book is shut: both stand up from the spine, face to face. */
export const HALF = Math.PI / 2;

/**
 * The book at time `t`. `held`: 0 to 1, how far its page is being read (it opens wider and burns brighter); `closing`: seconds since it
 * began to shut (-1: it is not).
 */
export function bookPose(t: number, phase: number, held = 0, closing = -1): BookPose {
  const C = TOME.close;
  const shut = closing < 0 ? 0 : smooth(0, C.shut, closing);
  const gone = closing < 0 ? 0 : clamp01(closing / C.total);
  const lifted = TOME.open + TOME.breathe * Math.sin(t * 0.8 + phase) - 0.1 * held; // radians each board is lifted from flat
  const spin = closing < 0 ? 0 : C.spin * smooth(C.shut * 0.6, C.total, closing) ** 2;
  return {
    y: TOME.hover + TOME.bob * Math.sin(t * 0.9 + phase) + C.rise * gone * gone,
    yaw: 0.1 * Math.sin(t * 0.33 + phase * 1.7) * (1 - shut) + spin,
    pitch: TOME.pitch + 0.05 * Math.sin(t * 0.6 + phase * 0.7),
    roll: 0.04 * Math.sin(t * 0.47 + phase * 2.3) * (1 - shut) + HALF * shut,
    open: (HALF - lifted) * (1 - shut),
    ghost: closing < 0 ? 0 : smooth(C.lag, C.lag + C.dither, closing),
    glow: (0.72 + 0.2 * Math.sin(t * 1.7 + phase) + 0.08 * Math.sin(t * 11 + phase * 3) + 0.5 * held) * (closing < 0 ? 1 : 1 + 1.2 * Math.exp(-closing * 3)),
  };
}

/**
 * How far leaf `k` has crossed at `turns` (the book's own clock, in seconds of idle turning: it runs `TOME.riffle` times faster while the
 * page is read): 0 as it lifts off the right-hand block to 1 as it settles on the left, or -1 while it lies at rest on a block and is not
 * drawn (a leaf at rest is the block's own top).
 */
export function leafTurn(turns: number, phase: number, k: number): number {
  const cycle = TOME.every * TOME.leaves;
  const at = (((turns + phase * 3 + k * TOME.every) % cycle) + cycle) % cycle;
  return at < TOME.turn ? at / TOME.turn : -1;
}

/**
 * The line of a turning leaf across the book, from its root at the spine to its edge: `count` points as (x, y) pairs written into `out`.
 * `p` is how far it has crossed (0 to 1), `open` the boards' angle from shut, `width` the leaf's. Its root swings from the right block's
 * face over to the left's, eased; its edge trails, most at the middle of the turn, so it bends like paper drawn through air.
 */
export function leafLine(p: number, open: number, width: number, count: number, out: Float32Array): void {
  const rest = HALF - open; // the angle of a block's face above the flat
  const e = p * p * (3 - 2 * p);
  const root = rest + (Math.PI - 2 * rest) * e; // from the right block's face (rest) to the left's (π - rest)
  const trail = TOME.bend * Math.sin(Math.PI * p);
  const step = width / (count - 1);
  let [x, y] = [0, 0];
  out[0] = 0;
  out[1] = 0;
  for (let i = 1; i < count; i++) {
    const a = root - trail * ((i - 0.5) / (count - 1)) ** 1.4;
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    out[i * 2] = x;
    out[i * 2 + 1] = y;
  }
}

/** How fast the book's own clock runs: 1 at rest, `TOME.riffle` while its page is read. */
export const turnRate = (held: number): number => 1 + (TOME.riffle - 1) * clamp01(held);

/** The turn toward `want` (radians) after `dt` seconds, eased: it follows the investigator slowly, as a thing that is not quite attending. */
export const gaze = (look: number, want: number, dt: number): number => look + (want - look) * (1 - Math.exp(-dt * 1.8));
