/**
 * The flesh about a wound knocked in (docs/BOSS_MOTION.md, "A wound"; 2027-01-02). Where the joints do not give so far that the place is
 * seen to go (throw.ts), what lies there is driven in itself: a rib, a plate, a fold, the calf over a foot that stands. What a body lays
 * on the ground goes aside along it and buckles at that joint; and low on a mass it is a lobe of its foot, which flinches in under it, a
 * hand's breadth off the floor, for the investigator's blade comes no higher on the greatest of them. Pure numbers, no Three.js.
 */

import type { Motion } from '../../../data/motion/motionTypes';
import { JOLT } from '../../../data/motion/woundTuning';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { footShare, soleOf, type Sole } from '../skinSole';
import { createJolts, jolt, joltedBy, stepJolts, type Jolts } from './jolt';
import type { Rig } from './rig';
import { carryBone, type Stand } from './stand';

const BUCKLES = [0.5, 0.2] as const; // how much of it the next joints of an arm on the ground go along with one that is knocked aside
const BESIDE = 0.4; // and the lobes of a foot on either side of the one that was struck
const LEAST = 0.15; // the skin at a place hangs on the foot that much at the least, or it is not its lobe that gives

type Turn = readonly [number, number, number];

export interface Shoves {
  by: Jolts; // how far the flesh about each bone is knocked in, metres
  solved: ReadonlySet<number>; // the bones its feet hold (legs.ts)...
  laid: ReadonlySet<number>; // ...those that are laid on the ground by themselves once all else is where it is to be...
  sole: Sole | null; // ...and the lobes of a mass's foot (creep.ts)
  goesWith: (bone: number, struck: number) => boolean; // one piece with it
  hangs: ReadonlySet<number>; // what hangs loose
  along: number; // how much of it what hangs from there goes along with
}

/** The bones of `model` that are laid on the ground by themselves once all else is where it is to be: arms strewn about it, a serpent's coils, the small hands along a hem. */
const laidOf = (model: CreatureModel, { strewn, serpent, scuttles }: Motion): ReadonlySet<number> =>
  new Set(model.bones.flatMap((b, i) => ([strewn, serpent?.line, scuttles].some((its) => its?.test(b.name)) ? [i] : [])));

export const createShoves = (model: CreatureModel, motion: Motion, root: number, solved: ReadonlySet<number>, hangs: ReadonlySet<number>, goesWith: Shoves['goesWith']): Shoves => ({
  by: createJolts(model.bones.length), solved, laid: laidOf(model, motion), sole: motion.sole ? soleOf(model) : null, goesWith, hangs, along: JOLT.shoves.along / Math.max(1, root * root),
});

/** The bone whose flesh a blow on `bone` knocks in: that one, but for a foot it stands on, which stays where it is: what comes down to that gives (-1: there is nothing that does). */
function givesAt(rig: Rig, { solved }: Shoves, model: CreatureModel, bone: number): number {
  for (let b = bone; b >= 0; b = model.bones[b].parent) {
    const leg = solved.has(b) ? rig.legs.find(({ bones }) => bones[bones.length - 1] === b) : undefined;
    if (leg) return leg.bones[leg.bones.length - 2] ?? -1;
  }
  return bone;
}

/**
 * A blow at `at` that drove `way` on `bone`, a part of the kind `of`: the place is to go `goes` metres, and is `short` of that by what its
 * joints do; it is let go after `stays` seconds. `hard`: it is of what does not give (wood).
 */
export function shove(s: Shoves, model: CreatureModel, rig: Rig, stand: Stand, bone: number, of: string, at: Turn, way: Turn, goes: number, short: number, stays: number, hard: boolean): void {
  const { lifts, most: { trunk, limb, joint } } = JOLT.shoves;
  if (s.laid.has(bone)) { // (it is knocked along the ground it lies on)
    jolt(s.by, bone, way[0] * goes, 0, way[2] * goes, JOLT.over, stays);
    return;
  }
  const foot = s.sole && !s.solved.has(bone) && (of === 'trunk' || of === 'mass') ? footShare(model, at[1]) : 0;
  if (foot > LEAST) flinches(s, s.sole!, stand, at, way, goes * foot, goes * foot * lifts, stays);
  const on = givesAt(rig, s, model, bone);
  if (short <= 0 || on < 0 || hard) return;
  const most = of === 'trunk' || of === 'mass' ? trunk : of === 'limb' || of === 'tail' || on !== bone || s.solved.has(bone) ? limb : joint;
  const far = Math.min(short, most * model.height);
  jolt(s.by, on, way[0] * far, way[1] * far, way[2] * far, JOLT.over, stays);
}

/** The lobe of its foot nearest to `at` starts in from the blade, off the floor as it goes, and those beside it a part of the way. */
function flinches(s: Shoves, { first, count }: Sole, { p }: Stand, at: Turn, way: Turn, far: number, up: number, stays: number): void {
  const off = (i: number): number => Math.hypot(p[(first + i) * 3] - at[0], p[(first + i) * 3 + 2] - at[2]);
  let its = 0;
  for (let i = 1; i < count; i++) if (off(i) < off(its)) its = i;
  for (const [i, much] of [[its, 1], [(its + 1) % count, BESIDE], [(its + count - 1) % count, BESIDE]] as const) {
    jolt(s.by, first + i, way[0] * far * much, up * much, way[2] * far * much, JOLT.over, stays);
  }
}

export function stepShoves({ by }: Shoves, dt: number, root: number): void {
  const { hz, damp } = JOLT.shoves;
  const w = (2 * Math.PI * hz) / Math.sqrt(root); // (flesh is back sooner than all of a great body is)
  stepJolts(by, dt, () => [w, damp]);
}

const inFoot = ({ sole }: Shoves, b: number): boolean => !!sole && b >= sole.first && b < sole.first + sole.count;

/** As the body is laid: all of it but that of its legs, of its foot and of what it lays on the ground. `amount` of it. */
export function layShoved(s: Shoves, model: CreatureModel, pose: Pose, stand: Stand, amount: number): void {
  for (const b of s.by.live) if (!s.laid.has(b) && !s.solved.has(b) && !inFoot(s, b)) knocked(s, model, pose, stand, b, amount, s.along);
}

/** Once the lobes of its foot lie where they stand: what rides in their skin goes with them, so `stand` has them there as well. */
export function layFlinch(s: Shoves, model: CreatureModel, pose: Pose, stand: Stand, amount: number): void {
  for (const b of s.by.live) {
    if (!inFoot(s, b)) continue;
    const [x, y, z] = [0, 1, 2].map((c) => joltedBy(s.by, b, c) * amount);
    carryBone(model, pose, stand, b, x, Math.max(0, y), z);
    stand.p[b * 3] += x;
    stand.p[b * 3 + 1] += Math.max(0, y);
    stand.p[b * 3 + 2] += z;
  }
}

/** And last of all, once its legs and its arms on the ground are where they are to be: what is knocked in of those. */
export function layShovedLast(s: Shoves, model: CreatureModel, pose: Pose, stand: Stand, amount: number): void {
  for (const b of s.by.live) {
    if (s.laid.has(b)) buckled(s, model, pose, stand, b, amount);
    else if (s.solved.has(b)) knocked(s, model, pose, stand, b, amount, 0);
  }
}

/** The flesh about `b` knocked in. What hangs from there goes `along` with so much of it: it is a plate, a fold, a rib that gives, and the less of the whole body the greater that is; and a foot stays where it stands. */
function knocked(s: Shoves, model: CreatureModel, pose: Pose, stand: Stand, b: number, amount: number, along: number): void {
  const [x, y, z] = [0, 1, 2].map((c) => joltedBy(s.by, b, c) * amount);
  const stays = along - 1;
  model.bones.forEach((bone, i) => {
    if (i === b || s.goesWith(i, b)) carryBone(model, pose, stand, i, x, y, z);
    else if (bone.parent === b && !s.hangs.has(i)) carryBone(model, pose, stand, i, x * stays, y * stays, z * stays);
  });
}

/** An arm that lies along the ground is knocked aside at joint `b`, and buckles there: those next to it go a part of the way with it, and the rest stays as it lay. */
function buckled(s: Shoves, model: CreatureModel, pose: Pose, stand: Stand, b: number, amount: number): void {
  const [x, y, z] = [0, 1, 2].map((c) => joltedBy(s.by, b, c) * amount);
  const { parent } = model.bones[b];
  const before = s.laid.has(parent) ? BUCKLES[0] : 0;
  if (before) carryBone(model, pose, stand, parent, x * before, y * before, z * before);
  carryBone(model, pose, stand, b, x * (1 - before), y * (1 - before), z * (1 - before));
  let [of, goes] = [[b], 1];
  for (const next of [...BUCKLES, 0]) {
    of = of.flatMap((k) => model.bones.flatMap((bone, i) => (bone.parent === k ? [i] : [])));
    for (const i of of) carryBone(model, pose, stand, i, x * (next - goes), y * (next - goes), z * (next - goes));
    goes = next;
  }
}
