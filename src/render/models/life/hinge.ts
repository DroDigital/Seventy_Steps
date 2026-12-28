/**
 * What turns about one line only (docs/BOSS_MOTION.md; 2026-12-28): a casement, a shutter. It never leaves its hinge, whatever is laid on
 * it: of all that would turn it, what goes round that line is left it and the rest is nothing. And struck, it is flung round on it by the
 * lever the blow has there, as far as it goes: it bangs on its frame or on the wall, bounces off, and swings back to where the wind has it.
 * Pure numbers, no Three.js.
 */

import type { MotionHinge } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { turnedBy, type Lay, type Stand } from './stand';

const DEG = Math.PI / 180;
const STEP = 1 / 120;
const DEAD = 0.25; // radians a second: slower than this it does not bounce, it stays
const LEVER = 0.35; // a blow hard by its line flings it so much as one at its edge does: it is seen to have been struck at all

interface Leaf {
  bone: number;
  spec: MotionHinge;
  about: readonly [number, number, number]; // its line, a unit vector, as the bone that bears it lies at rest
  wide: number; // how far the furthest of it is from that line, metres
  middle: readonly [number, number, number]; // and the middle of it, off its joint, at rest
  off: number; // how far round it is from where its clip has it, radians
  v: number;
}

export interface Hinges {
  leaves: readonly Leaf[];
  by: Int16Array; // each bone's place among them (-1: none)
  bang: [left: number, ahead: number]; // how hard they have jarred what bears them since that was last asked, against a plain blow
}

export function hingesOf(model: CreatureModel, specs: readonly MotionHinge[] = []): Hinges | null {
  if (!specs.length) return null;
  const by = new Int16Array(model.bones.length).fill(-1);
  const leaves: Leaf[] = [];
  const capsules = model.parts.flatMap((p) => p.capsules);
  model.bones.forEach((b, bone) => {
    const spec = specs.find((s) => s.bones.test(b.name));
    if (!spec) return;
    const line = spec.about ?? [0, 1, 0];
    const long = Math.hypot(...line);
    const about = [line[0] / long, line[1] / long, line[2] / long] as const;
    const ends = capsules.filter((c) => c[0] === bone).flatMap((c) => [[c[1], c[2], c[3]], [c[4], c[5], c[6]]]).map((e) => e.map((v, c) => v - b.at[c]));
    const off = ([x, y, z]: readonly number[]): number => Math.hypot(about[1] * z - about[2] * y, about[2] * x - about[0] * z, about[0] * y - about[1] * x);
    const middle = [0, 1, 2].map((c) => ends.reduce((sum, e) => sum + e[c], 0) / Math.max(1, ends.length)) as [number, number, number];
    by[bone] = leaves.length;
    leaves.push({ bone, spec, about, wide: Math.max(1e-3, ...ends.map(off)), middle, off: 0, v: 0 });
  });
  return leaves.length ? { leaves, by, bang: [0, 0] } : null;
}

const [A, M] = [new Float32Array(3), new Float32Array(3)];

/** The line `leaf` turns about, as the body stands. */
function lineOf(model: CreatureModel, stand: Stand, leaf: Leaf): void {
  const up = model.bones[leaf.bone].parent;
  if (up >= 0) turnedBy(stand.q, up * 4, leaf.about, A);
  else A.set(leaf.about);
}

/** A blow at `at` that drove `way`, `hard` against a plain one, lands on `bone`: if that hangs on a hinge it is flung round on it. How much of the blow went into that (0: none, or it was driven straight at its line). */
export function flingLeaf(h: Hinges, model: CreatureModel, stand: Stand, bone: number, at: readonly [number, number, number], way: readonly [number, number, number], hard: number, root: number): number {
  const leaf = h.leaves[h.by[bone]];
  if (!leaf) return 0;
  lineOf(model, stand, leaf);
  const o = bone * 3;
  const [x, y, z] = [at[0] - stand.p[o], at[1] - stand.p[o + 1], at[2] - stand.p[o + 2]];
  const lever = (A[0] * (y * way[2] - z * way[1]) + A[1] * (z * way[0] - x * way[2]) + A[2] * (x * way[1] - y * way[0])) / leaf.wide;
  const w = (2 * Math.PI * leaf.spec.hz) / root;
  leaf.v += Math.sign(lever) * (LEVER + (1 - LEVER) * Math.min(1.2, Math.abs(lever))) * leaf.spec.gives * DEG * hard * w;
  return Math.min(1, Math.abs(lever));
}

/** How far round its line `leaf` is as its clip has it, radians: from nought at rest, the short way. */
function roundOf({ rot }: Pose, { bone, about }: Leaf): number {
  const r = bone * 4;
  const along = rot[r] * about[0] + rot[r + 1] * about[1] + rot[r + 2] * about[2];
  const round = 2 * Math.atan2(along, rot[r + 3]);
  return round > Math.PI ? round - 2 * Math.PI : round < -Math.PI ? round + 2 * Math.PI : round;
}

/** Bone `i`, just carried to its place in `stand`, if it hangs on a hinge: swung on by `dt`, and all that is laid on it brought round to its line; `amount`: how much of its own swinging there is. */
export function swingLeaf(h: Hinges, model: CreatureModel, pose: Pose, stand: Stand, i: number, lay: Lay, dt: number, amount: number, root: number): void {
  const leaf = h.leaves[h.by[i]];
  if (!leaf) return;
  const { spec, about, middle } = leaf;
  const round = roundOf(pose, leaf);
  // as far as it goes each way from where its clip has it (which goes where it likes)
  const least = Math.min(0, spec.within[0] * DEG - round);
  const most = Math.max(0, spec.within[1] * DEG - round);
  lineOf(model, stand, leaf);
  if (dt > 0 && (leaf.off !== 0 || leaf.v !== 0)) {
    const w = (2 * Math.PI * spec.hz) / root;
    const steps = Math.ceil(dt / STEP);
    const s = dt / steps;
    for (let n = 0; n < steps; n++) {
      leaf.v += (-w * w * leaf.off - 2 * spec.damp * w * leaf.v) * s;
      leaf.off += leaf.v * s;
      if (leaf.off >= least && leaf.off <= most) continue;
      leaf.off = leaf.off < least ? least : most;
      const fast = ((spec.jars ?? 0) * leaf.v) / (spec.gives * DEG * w);
      turnedBy(stand.q, i * 4, middle, M); // (it bangs the way its middle was going)
      const wide = Math.hypot(...middle) || 1;
      h.bang[0] += ((A[1] * M[2] - A[2] * M[1]) / wide) * fast;
      h.bang[1] += ((A[0] * M[1] - A[1] * M[0]) / wide) * fast;
      leaf.v = Math.abs(leaf.v) < DEAD ? 0 : -leaf.v * spec.bounces;
    }
    if (Math.abs(leaf.off) < 2e-4 && Math.abs(leaf.v) < 2e-3) leaf.off = leaf.v = 0;
  }
  const o = i * 3;
  const { turn, bend } = lay;
  const laid = turn[o] * A[0] + turn[o + 1] * A[1] + turn[o + 2] * A[2] + bend[o] * about[0] + bend[o + 1] * about[1] + bend[o + 2] * about[2];
  const goes = Math.max(least, Math.min(most, laid + leaf.off * amount));
  for (let c = 0; c < 3; c++) {
    turn[o + c] = A[c] * goes;
    bend[o + c] = 0;
  }
}

/** Whether any of them swings of itself. */
export const swings = (h: Hinges): boolean => h.leaves.some((l) => l.off !== 0 || l.v !== 0);

export function stillLeaves(h: Hinges): void {
  for (const l of h.leaves) l.off = l.v = 0;
  h.bang = [0, 0];
}
