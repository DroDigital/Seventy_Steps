/**
 * A limb that is neither an arm nor a leg drawn back from a wound in it (docs/BOSS_MOTION.md): a tentacle, a feeler, a spare arm, a tail.
 * It is thrown by the blow first (throw.ts); then it shrinks from it as such limbs do, from the body outward: it bends away from where the
 * blow came from, what lies beyond the wound curls up on itself, and then it uncurls again, slowly. Pure numbers, no Three.js.
 */

import type { WoundRegion } from '../../../data/motion/motionTypes';
import { WITHDRAWN } from '../../../data/motion/woundTuning';
import type { CreatureModel } from '../modelFormat';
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
  return { runs, by, off: new Float32Array(n * 3), v: new Float32Array(n * 3), to: new Float32Array(n * 3), waits: new Float32Array(n), stays: new Float32Array(n), live: new Set() };
}

/** The limb that `bone` is of draws back from a blow at `at` that drove `way`, `much` against a plain one; `time`: what its size takes, against a man. */
export function withdraw(d: Withdrawn, model: CreatureModel, stand: Stand, bone: number, at: readonly [number, number, number], way: readonly [number, number, number], much: number, time: number): void {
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
    const whole = i <= struck ? bends / (struck + 1) : curls / beyond;
    const turn = (Math.min(most, whole) * DEG * much) / n;
    const o = j * 3;
    [d.to[o], d.to[o + 1], d.to[o + 2]] = [x * turn, y * turn, z * turn];
    d.waits[j] = (WITHDRAWN.waits + WITHDRAWN.passes * i) * time;
    d.stays[j] = d.waits[j] + (WITHDRAWN.stays + 0.6 * WITHDRAWN.passes * (joints.length - i)) * time;
  });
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
    }
    if (!any) d.live.delete(k);
  }
}

export function stillWithdrawn(d: Withdrawn): void {
  d.live.clear();
  for (const v of [d.off, d.v, d.to, d.waits, d.stays]) v.fill(0);
}
