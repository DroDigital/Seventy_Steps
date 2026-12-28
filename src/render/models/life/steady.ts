/**
 * A joint's turns drawn through the middle of themselves (docs/BOSS_MOTION.md): each moment of them the mean of those about it, over as
 * many frames as is said for that one, and where nothing is said just as they were made. What is drawn so, and where: mend.ts. Pure
 * numbers, no Three.js.
 */

import type { ModelClip } from '../modelFormat';

export type Track = ModelClip['tracks'][number];

export const REACH = 2.5; // widths of the bell curve to each side of a moment that count for it
const LEAST = 0.2; // frames: a bell curve narrower than this changes nothing
const EVERY = 2; // frames between the keys of what is drawn wide

/** The turns of `t` at every whole frame from 0 to `frames`, four numbers each, each the nearer of its two ways of being written to the one before. */
export function turnsOf(t: Track, frames: number): Float32Array {
  const out = new Float32Array((frames + 1) * 4);
  const { times, values } = t;
  const last = times.length - 1;
  let k = 0;
  for (let f = 0; f <= frames; f++) {
    while (k < last - 1 && times[k + 1] <= f) k++;
    const next = Math.min(k + 1, last);
    const h = times[next] - times[k];
    const u = h > 0 ? Math.min(1, Math.max(0, (f - times[k]) / h)) : 0;
    let dot = 0;
    for (let c = 0; c < 4; c++) dot += values[k * 4 + c] * values[next * 4 + c];
    const turn = dot < 0 ? -u : u;
    let [n, on] = [0, 0];
    for (let c = 0; c < 4; c++) {
      const v = values[k * 4 + c] * (1 - u) + values[next * 4 + c] * turn;
      out[f * 4 + c] = v;
      n += v * v;
      if (f) on += v * out[f * 4 - 4 + c];
    }
    n = (on < 0 ? -1 : 1) / (Math.sqrt(n) || 1);
    for (let c = 0; c < 4; c++) out[f * 4 + c] *= n;
  }
  return out;
}

/** How much a joint's turning changes at each frame, degrees a frame each frame, by its `turns`: into `out`. In a loop the last frame is the first. */
export function joltsOf(turns: Float32Array, frames: number, loop: boolean, out: Float32Array): void {
  let [wx, wy, wz] = [0, 0, 0]; // how it turned over the frame before
  const over = (f: number): void => {
    const [a, b] = [f * 4, f * 4 + 4];
    const [ax, ay, az, aw] = [-turns[a], -turns[a + 1], -turns[a + 2], turns[a + 3]];
    const [bx, by, bz, bw] = [turns[b], turns[b + 1], turns[b + 2], turns[b + 3]];
    let [x, y, z] = [bw * ax + bx * aw + by * az - bz * ay, bw * ay - bx * az + by * aw + bz * ax, bw * az + bx * ay - by * ax + bz * aw];
    const w = bw * aw - bx * ax - by * ay - bz * az;
    const s = Math.sqrt(x * x + y * y + z * z);
    const by1 = s > 1e-7 ? ((w < 0 ? -1 : 1) * 2 * Math.atan2(s, Math.abs(w)) * 180) / (Math.PI * s) : 0;
    x *= by1;
    y *= by1;
    z *= by1;
    out[f] = Math.hypot(x - wx, y - wy, z - wz);
    [wx, wy, wz] = [x, y, z];
  };
  if (loop) over(frames - 1);
  for (let f = 0; f < frames; f++) over(f);
  if (!loop) out[0] = 0;
  out[frames] = loop ? out[0] : 0;
}

/** Whether any joint could turn quicker or slower by more than `most` degrees a frame from one frame to the next in `t`: told by its keys alone, for most have none that do. */
export function mayJolt(t: Track, most: number): boolean {
  const { times, values } = t;
  for (let i = 1, o = 4; i < times.length; i++, o += 4) {
    const half = (most * (times[i] - times[i - 1]) * Math.PI) / 720; // (a change of so much needs half as much on one side of it; and of a turn the half is what is written)
    if (half > 1.5) continue;
    const dot = (values[o] * values[o - 4] + values[o + 1] * values[o - 3] + values[o + 2] * values[o - 2] + values[o + 3] * values[o - 1]) / (32767 * 32767);
    if (Math.abs(dot) < 1 - 0.4 * half * half) return true; // (of a cosine, a little more than it: a key is a turn but for its rounding)
  }
  return false;
}

const bell = new Float32Array(64); // the weights of the frames to one side of a moment
let bellOf = 0;

/** `t` with each frame drawn through the `wide` frames about it, of its `turns`; where that is nought, its own keys. */
export function steadied(t: Track, turns: Float32Array, wide: Float32Array, frames: number, loop: boolean): Track {
  const times = new Uint16Array(frames + 1);
  const values = new Int16Array((frames + 1) * 4);
  let count = 0;
  const drawn = (f: number): boolean => f >= 0 && f <= frames && wide[f] > LEAST;
  const key = (f: number, x: number, y: number, z: number, w: number): void => {
    const n = 32767 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1);
    const o = count * 4;
    values[o] = Math.round(x * n);
    values[o + 1] = Math.round(y * n);
    values[o + 2] = Math.round(z * n);
    values[o + 3] = Math.round(w * n);
    times[count++] = f;
  };
  let seam = 0; // whether the loop's end is written the other way than its beginning
  for (let c = 0; c < 4; c++) seam += turns[c] * turns[frames * 4 + c];
  const round = seam < 0 ? -1 : 1;
  const mean = (f: number): void => {
    const far = Math.min(bell.length - 1, Math.ceil(wide[f] * REACH));
    if (bellOf !== wide[f]) {
      bellOf = wide[f];
      for (let d = 0; d <= far; d++) bell[d] = Math.exp((-0.5 * d * d) / (bellOf * bellOf));
    }
    let [x, y, z, w] = [0, 0, 0, 0];
    for (let d = -far; d <= far; d++) {
      let g = f + d;
      let share = bell[d < 0 ? -d : d];
      if (g < 0 || g >= frames) {
        if (!loop) g = g < 0 ? 0 : Math.min(g, frames);
        else {
          g += g < 0 ? frames : -frames;
          share *= round;
        }
      }
      const o = g * 4;
      x += turns[o] * share;
      y += turns[o + 1] * share;
      z += turns[o + 2] * share;
      w += turns[o + 3] * share;
    }
    key(f, x, y, z, w);
  };
  let k = 0;
  for (let f = 0; f <= frames; f++) {
    const own = k < t.times.length && t.times[k] === f;
    if (drawn(f)) {
      if (wide[f] < EVERY || f % EVERY === 0 || f === frames || !drawn(f - 1) || !drawn(f + 1)) mean(f);
    } else if (own || drawn(f - 1) || drawn(f + 1)) key(f, turns[f * 4], turns[f * 4 + 1], turns[f * 4 + 2], turns[f * 4 + 3]); // (where it goes over from the one to the other it has a key of its own)
    if (own) k++;
  }
  return { ...t, times: times.slice(0, count), values: values.slice(0, count * 4) };
}
