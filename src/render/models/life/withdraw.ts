/**
 * A limb that is neither an arm nor a leg drawn back from a wound in it (docs/BOSS_MOTION.md): a tentacle, a feeler, a spare arm, a tail.
 * It is thrown by the blow first (throw.ts); then it shrinks from it as such limbs do, from the body outward: it bends away from where the
 * blow came from, what lies beyond the wound curls up on itself, and then it uncurls again, slowly. One that has no bone in it is drawn
 * in as well, as a snail's horn is, or starts out of the body where it was no more than a bud (`hurt.shrinks`). Pure numbers, no Three.js.
 */

import type { MotionShrinks, WoundRegion } from '../../../data/motion/motionTypes';
import { WITHDRAWN } from '../../../data/motion/woundTuning';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import type { Region } from './region';
import type { Lay, Stand } from './stand';

const DEG = Math.PI / 180;

interface Run { joints: readonly number[]; of: WoundRegion } // from what bears it to its furthest tip

export interface Withdrawn {
  runs: readonly Run[];
  by: Int16Array; // each bone's run (-1: none)
  off: Float32Array; // how far each bone is turned, a rotation vector about the body's axes
  v: Float32Array;
  to: Float32Array;
  waits: Float32Array; // seconds until it goes, and until it lets go
  stays: Float32Array;
  live: Set<number>; // the runs that are drawn back at all
  asked: (MotionShrinks | null)[]; // of each run: how it shrinks, or starts out of the body
  buds: Int8Array; // and which it does, as it was when it was struck: 1 a bud that starts out, -1 a limb that is drawn in (nought: not asked yet)
  short: Float32Array; // how far each bone is about that (1: all the way)...
  slides: Float32Array; // ...how fast that changes...
  goal: Float32Array; // ...and what it comes to
}

export function withdrawnOf(model: CreatureModel, regions: readonly Region[]): Withdrawn {
  const n = model.bones.length;
  const by = new Int16Array(n).fill(-1);
  const deep = new Int16Array(n);
  const tips: number[] = [];
  const roots: number[] = [];
  model.bones.forEach((b, i) => {
    const { of } = regions[i];
    if ((of !== 'limb' && of !== 'tail') || /^coil/.test(b.name)) return; // (what a serpent lies on stays where it lies)
    const on = b.parent >= 0 && by[b.parent] >= 0 && regions[b.parent].of === of;
    by[i] = on ? by[b.parent] : roots.push(i) - 1;
    deep[i] = on ? deep[b.parent] + 1 : 0;
    if (!on || deep[i] > deep[tips[by[i]]]) tips[by[i]] = i;
  });
  const runs = roots.map((root, k): Run => {
    const joints = [tips[k]];
    while (joints[0] !== root) joints.unshift(model.bones[joints[0]].parent);
    return { joints, of: regions[root].of };
  });
  return { runs, by, off: new Float32Array(n * 3), v: new Float32Array(n * 3), to: new Float32Array(n * 3), waits: new Float32Array(n), stays: new Float32Array(n), live: new Set(), asked: runs.map(() => null), buds: new Int8Array(runs.length), short: new Float32Array(n), slides: new Float32Array(n), goal: new Float32Array(n) };
}

/** The limb that `bone` is of draws back from a blow at `at` that drove `way`, `much` against a plain one, and `shrinks` as its data has it, `whole` of that (1: all of it); `time`: what its size takes, against a man. */
export function withdraw(d: Withdrawn, model: CreatureModel, stand: Stand, bone: number, at: readonly [number, number, number], way: readonly [number, number, number], much: number, time: number, shrinks: MotionShrinks | null, whole: number): void {
  const k = d.by[bone];
  if (k < 0) return;
  const { joints, of } = d.runs[k];
  const { p } = stand;
  const last = joints[joints.length - 1];
  // how far along it the wound is
  let struck = 0;
  let least = Infinity;
  joints.forEach((b, i) => {
    const off = Math.hypot(p[b * 3] - at[0], p[b * 3 + 1] - at[1], p[b * 3 + 2] - at[2]);
    if (off < least) [least, struck] = [off, i];
  });
  // the way it lies, and the way it goes: on from the blow, and up off the ground
  const up = of === 'tail' ? WITHDRAWN.tail.up : WITHDRAWN.up;
  const [a, b] = [joints[0] * 3, (joints.length > 1 ? last : model.bones[joints[0]].parent) * 3];
  const sign = joints.length > 1 ? 1 : -1; // (a single bone lies on from what bears it)
  const [lx, ly, lz] = [(p[b] - p[a]) * sign, (p[b + 1] - p[a + 1]) * sign, (p[b + 2] - p[a + 2]) * sign];
  const [gx, gy, gz] = [way[0], way[1] + up, way[2]];
  let [x, y, z] = [ly * gz - lz * gy, lz * gx - lx * gz, lx * gy - ly * gx];
  let n = Math.hypot(x, y, z);
  if (n < 0.05 * Math.hypot(lx, ly, lz)) [x, y, z, n] = [-lz, 0, lx, Math.hypot(lx, lz) || 1]; // (it was driven straight along it: it rears)
  const { curls, bends, most } = of === 'tail' ? WITHDRAWN.tail : WITHDRAWN;
  const beyond = joints.length - struck;
  joints.forEach((j, i) => {
    const far = i <= struck ? bends / (struck + 1) : curls / beyond;
    const turn = (Math.min(most, far) * DEG * much) / n;
    const o = j * 3;
    [d.to[o], d.to[o + 1], d.to[o + 2]] = [x * turn, y * turn, z * turn];
    d.waits[j] = (WITHDRAWN.waits + WITHDRAWN.passes * i) * time;
    d.stays[j] = d.waits[j] + (WITHDRAWN.stays + 0.6 * WITHDRAWN.passes * (joints.length - i)) * time;
    d.goal[j] = shrinks ? Math.min(1.2, whole) : 0;
  });
  if (shrinks) d.asked[k] = shrinks;
  d.live.add(k);
}

export function layWithdrawn(d: Withdrawn, lay: Lay, dt: number, amount: number, time: number): void {
  for (const k of d.live) {
    let any = false;
    for (const j of d.runs[k].joints) {
      d.waits[j] -= dt;
      d.stays[j] -= dt;
      if (d.stays[j] > 0) any = true;
      const drawn = d.waits[j] <= 0 && d.stays[j] > 0;
      const w = 3 / ((drawn ? WITHDRAWN.comes : WITHDRAWN.goes) * time);
      const e = Math.exp(-w * dt);
      for (let c = 0; c < 3; c++) {
        const o = j * 3 + c;
        const to = drawn ? d.to[o] : 0;
        const [x, v] = [d.off[o] - to, d.v[o]];
        const by = (v + w * x) * dt;
        [d.off[o], d.v[o]] = [to + (x + by) * e, (v - w * by) * e];
        if (Math.abs(d.off[o]) > 1e-4) any = true;
        lay.turn[o] += d.off[o] * amount;
      }
      if (!d.goal[j]) continue;
      const to = drawn ? d.goal[j] : 0;
      const [x, v] = [d.short[j] - to, d.slides[j]];
      const u = drawn ? w * WITHDRAWN.spurts : w;
      const by = (v + u * x) * dt;
      const f = Math.exp(-u * dt);
      [d.short[j], d.slides[j]] = [to + (x + by) * f, (v - u * by) * f];
      if (Math.abs(d.short[j]) > 1e-3) any = true;
      else if (d.stays[j] <= 0) d.goal[j] = d.short[j] = d.slides[j] = 0;
    }
    if (any) continue;
    d.live.delete(k);
    d.buds[k] = 0;
  }
}

/** How much shorter bone `b` is drawn, of its length. */
export const shortOf = ({ by, asked, short }: Withdrawn, b: number): number => (by[b] < 0 ? 0 : Math.min(WITHDRAWN.shortest, short[b] * (asked[by[b]]?.by ?? 0)));

/**
 * What is drawn in is shorter and the thicker for it: each bone of it by its own swell along the way it lies at rest, and what hangs from
 * it brought so much nearer, `amount` of it. What was only a bud grows out of the body every way at once, as its clips have it grow. (What
 * `stands` in the skin of the rest goes under it whole: ride.ts.)
 */
export function layShrunk(d: Withdrawn, model: CreatureModel, pose: Pose, stands: (bone: number) => boolean, amount: number): void {
  for (const k of d.live) {
    const { joints } = d.runs[k];
    const { starts = 0 } = d.asked[k] ?? {};
    if (!d.asked[k] || stands(joints[0])) continue;
    const size = (j: number): number => Math.max(1e-3, (pose.scl[j * 3] + pose.scl[j * 3 + 1] + pose.scl[j * 3 + 2]) / 3);
    d.buds[k] ||= size(joints[0]) < starts ? 1 : -1; // (once, and not in every picture: a limb that swells and sinks past that size in its clip was all out in one of them and half drawn in in the next)
    for (let i = 0; i < joints.length; i++) {
      const j = joints[i];
      const o = j * 3;
      if (Math.abs(d.short[j] * amount) < 1e-3) continue;
      const small = size(j);
      let nearer = 0; // what hangs from it, of how far that is off
      let grows = 0; // and how much further off than that, of how far it is when it is whole
      if (d.buds[k] > 0) {
        grows = Math.max(0, starts - small) * d.short[j] * amount;
        for (let c = 0; c < 3; c++) pose.scl[o + c] *= 1 + grows / small;
      } else {
        nearer = shortOf(d, j) * amount;
        const [a, b] = i + 1 < joints.length ? [model.bones[j].at, model.bones[joints[i + 1]].at] : [model.bones[Math.max(0, model.bones[j].parent)].at, model.bones[j].at];
        const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
        const thick = 1 + WITHDRAWN.thickens * nearer;
        for (let c = 0; c < 3; c++) {
          const lies = ((b[c] - a[c]) / long) ** 2;
          pose.scl[o + c] *= thick + (1 - nearer - thick) * lies;
        }
      }
      for (let n = j + 1; n < model.bones.length; n++) {
        if (model.bones[n].parent !== j) continue;
        for (let c = 0; c < 3; c++) {
          const whole = model.bones[n].at[c] - model.bones[j].at[c];
          // (by what it is when whole, and not by so many times what it is now: in a step aside the next joint was further off than a bud that is next
          // to nothing has it, and a shoggoth's limb was thrown ten times its height away)
          pose.pos[n * 3 + c] += grows * whole - nearer * (whole + pose.pos[n * 3 + c]);
        }
      }
    }
  }
}

export function stillWithdrawn(d: Withdrawn): void {
  d.live.clear();
  d.asked.fill(null);
  d.buds.fill(0);
  for (const v of [d.off, d.v, d.to, d.waits, d.stays, d.short, d.slides, d.goal]) v.fill(0);
}
