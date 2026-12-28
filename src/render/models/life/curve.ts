/**
 * A clip played as curves, each part in its own time (docs/BOSS_MOTION.md). The clips are kept with their keys thinned, a key only where
 * a straight line would stray from the motion that was made (tools/creatures): played along those lines, a breath is a zigzag with a
 * corner every quarter of a second. Here a smooth curve goes through the same keys, never past them, so what was held stays held and
 * what struck still strikes. And the forearm comes a frame or two after the upper arm, the hand after it, the head after the chest and
 * the fingers last, as they do in a body; but every part is home by the frames that must be as they were made. No Three.js.
 */

import { LATE } from '../../../data/motion/motionTuning';
import type { ModelClip } from '../modelFormat';
import { MORPHS_MOST } from '../modelMorphs';
import type { Pose } from '../modelPose';
import { tracksOf } from './mend';

/** The slope of a smooth curve at a key, by the slopes to the one before it and the one after (and how far off they are): level where the motion turns back, so the curve never goes past a key. */
function slope(before: number, after: number, h0: number, h1: number): number {
  if (before * after <= 0) return 0;
  const [a, b] = [2 * h1 + h0, h1 + 2 * h0];
  return (a + b) / (a / before + b / after);
}

/** The turn at `o` of `q` brought nearer to the turn `V`, which is the bone's own at the moment: however quick it goes, it never comes so late that it is further off than `LATE.most`. */
function notFar(q: Float32Array, o: number): void {
  const dot = V[0] * q[o] + V[1] * q[o + 1] + V[2] * q[o + 2] + V[3] * q[o + 3];
  const off = 2 * Math.acos(Math.min(1, Math.abs(dot)));
  if (off < 0.25 * LATE.most) return;
  const share = (LATE.most * Math.tanh(off / LATE.most)) / off;
  const [half, sin] = [off / 2, Math.sin(off / 2)];
  const [is, late] = [Math.sin((1 - share) * half) / sin, ((dot < 0 ? -1 : 1) * Math.sin(share * half)) / sin];
  for (let c = 0; c < 4; c++) q[o + c] = V[c] * is + q[o + c] * late;
}

const K = new Float32Array(16); // four keys of up to four numbers: before, from, to, after
const V = new Float32Array(4);

/** The value of track keys `v` (each of `n` numbers) at `f`, into `V`. `loop`: the last key is the first, a whole turn on. */
function curveAt(times: ArrayLike<number>, v: ArrayLike<number>, n: number, f: number, loop: boolean, frames: number): void {
  const last = times.length - 1;
  let hi = last;
  let lo = 0;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= f) lo = mid;
    else hi = mid;
  }
  const h = times[hi] - times[lo];
  if (h <= 0 || hi === lo) {
    for (let c = 0; c < n; c++) V[c] = v[lo * n + c];
    return;
  }
  const u = Math.min(1, Math.max(0, (f - times[lo]) / h));
  const round = loop && last > 1 && times[0] === 0 && times[last] === frames;
  const prev = lo > 0 ? lo - 1 : round ? last - 1 : -1;
  const next = hi < last ? hi + 1 : round ? 1 : -1;
  const h0 = prev < 0 ? 0 : lo > 0 ? times[lo] - times[prev] : frames - times[prev];
  const h1 = next < 0 ? 0 : hi < last ? times[next] - times[hi] : times[next];
  for (let c = 0; c < n; c++) K[4 + c] = v[lo * n + c];
  const near = (at: number, from: number, to: number): void => { // (of a turn's two ways of being written, the one nearer the key beside it)
    let sign = 1;
    if (n === 4) {
      let dot = 0;
      for (let c = 0; c < 4; c++) dot += K[from + c] * v[at * 4 + c];
      if (dot < 0) sign = -1;
    }
    for (let c = 0; c < n; c++) K[to + c] = sign * v[at * n + c];
  };
  near(hi, 4, 8);
  if (prev >= 0) near(prev, 4, 0);
  if (next >= 0) near(next, 8, 12);
  const [u2, u3] = [u * u, u * u * u];
  const [a0, b0, a1, b1] = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, 3 * u2 - 2 * u3, u3 - u2];
  for (let c = 0; c < n; c++) {
    const d = (K[8 + c] - K[4 + c]) / h;
    const m0 = h0 > 0 ? slope((K[4 + c] - K[c]) / h0, d, h0, h) : 0;
    const m1 = h1 > 0 ? slope(d, (K[12 + c] - K[8 + c]) / h1, h, h1) : 0;
    V[c] = a0 * K[4 + c] + b0 * h * m0 + a1 * K[8 + c] + b1 * h * m1;
  }
}

/** The turn that track `t` has at `f`, into `V`. */
function turnAt(t: { times: ArrayLike<number>; values: ArrayLike<number> }, f: number, loop: boolean, frames: number): void {
  curveAt(t.times, t.values, 4, f, loop, frames);
  const n = 1 / (Math.hypot(V[0], V[1], V[2], V[3]) || 1);
  for (let c = 0; c < 4; c++) V[c] *= n;
}

/**
 * The pose of `clip` at `frame`, into `out`. `late`: how many frames each bone comes after, and `much` of it (`lateness`); none: all at once.
 * `own`: the frame a bone is at that goes by a time of its own (the others: less than nought).
 */
export function sampleCurve(clip: ModelClip, frame: number, out: Pose, late: Float32Array | null = null, much = 0, own: Float32Array | null = null): void {
  const { rot, pos } = out;
  rot.fill(0);
  for (let i = 3; i < rot.length; i += 4) rot[i] = 1;
  pos.fill(0);
  out.scl.fill(1);
  out.morph.fill(0);
  const { frames, loop } = clip;
  for (const t of tracksOf(clip)) {
    const alone = t.kind !== 'morph' && !!own && own[t.bone] >= 0;
    const at = alone ? own[t.bone] : t.kind === 'morph' || !late ? frame : frame - late[t.bone] * much;
    const f = loop ? ((at % frames) + frames) % frames : Math.min(Math.max(at, 0), frames);
    if (t.kind === 'rot') {
      turnAt(t, f, loop, frames);
      for (let c = 0; c < 4; c++) rot[t.bone * 4 + c] = V[c];
      if (at === frame || alone) continue;
      turnAt(t, loop ? frame % frames : Math.min(Math.max(frame, 0), frames), loop, frames);
      notFar(rot, t.bone * 4);
    } else if (t.kind === 'morph') {
      if (t.bone >= MORPHS_MOST) continue;
      curveAt(t.times, t.values, 1, f, loop, frames);
      out.morph[t.bone] = V[0] * (t.scale / 32767);
    } else {
      curveAt(t.times, t.values, 3, f, loop, frames);
      const into = t.kind === 'pos' ? pos : out.scl;
      for (let c = 0; c < 3; c++) into[t.bone * 3 + c] = V[c] * (t.scale / 32767);
    }
  }
}

/** How much of their lateness the parts have, `clear` frames off the nearest frame that must be as it was made; `most`: the latest of them. */
export const lateness = (clear: number, most: number): number => (most > 0 ? Math.min(1, clear / (LATE.room * most)) : 0);
