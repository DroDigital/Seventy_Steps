/**
 * How it takes a wound (docs/BOSS_MOTION.md; 2026-12-27, the author: "make every boss react physically and anatomically in their own
 * fitting correct best way and on different body parts differently"). A blow is told of by the part it landed on, the place, and the way
 * it drove. The struck part is thrown by it and shakes what bears it (throw.ts), all of it is driven a little over its feet, flesh with
 * no bone in it is dented (flesh.ts); then the body answers for that part: it folds over its belly, arches from a blow in the back,
 * bends round its flank, ducks its head, draws in its arm, favours its leg and snatches the foot up; it looks at the place, and a hand
 * goes to it (guard.ts); and it does what it alone does (gesture.ts). How far each holds of one creature is its own (`hurt`, data/motion),
 * and what is of wood, on hinges, or one thing in several bones is struck as such things are (made.ts, hinge.ts).
 * All of it is a picture, and gives way where a blow of its own strikes. Pure numbers, no Three.js.
 */

import type { Motion, MotionHurt, WoundRegion } from '../../../data/motion/motionTypes';
import { ANSWER, CATCH, DRIVEN, ENDS, FLINCH, FORCE, HANDS, JOLT, KNOCK, LAMED, LEVEL, SOFT, THROW, UPRIGHT } from '../../../data/motion/woundTuning';
import type { CreatureModel, ModelClip } from '../modelFormat';
import type { Pose } from '../modelPose';
import { near, smooth } from './drift';
import type { Feet } from './feet';
import { dent, dentOf, fleshOf, layFlesh, layShying, shy, shyingOf, type Flesh, type Shying } from './flesh';
import type { Quarry } from './gaze';
import { gestureOf, layActed, type Acted, type Gesture } from './gesture';
import { massesOf } from './mass';
import { createGuard, dropHands, layGuard, sendHands, type Guard } from './guard';
import { flingLeaf, stillLeaves, swings, type Hinges } from './hinge';
import { holdOf } from './hold';
import { createJolts, jolt, joltedBy, stepJolts, stillJolts, type Jolts } from './jolt';
import type { Made } from './made';
import { add, type Posture } from './posture';
import { regionsOf, type Region } from './region';
import { standsIn, type Riders } from './ride';
import type { Rig } from './rig';
import { carryBone, placeOn, turnedBy, type Lay, type Stand } from './stand';
import { createThrown, flung, layThrown, stepThrown, stillThrown, throwBy, type Thrown } from './throw';
import { layShrunk, layWithdrawn, stillWithdrawn, withdraw, withdrawnOf, type Withdrawn } from './withdraw';

const DEG = Math.PI / 180;
const MAN = 1.8;
const LIES = 0.55; // a body whose chest is no higher over its hips than this, of how far off it is, lies along its spine
const STEP = 1 / 120;
const FLUNG = 3.2; // turns of what brings it back, in radians: so long a body that is taken off the ground is in the air
const SPUN = 1.7; // a body taller than it is wide comes round about its own length more easily than it tips over

/** A blow as the body it landed on has it: from its feet, x to its left, z ahead, metres at its model's own size. */
export interface Wound {
  part: string; // what it landed on, by the model's name for it
  bone: number; // and the bone of that
  whole?: boolean; // it took all of it at once: it is smaller than the blow
  at: readonly [number, number, number]; // the place, on the skin
  out: readonly [number, number, number]; // the way the skin faces there, a unit vector
  way: readonly [number, number, number]; // the way the blow drove, a unit vector
  weight: number; // 0 to 1, by the harm it did
  heavy: boolean;
  kill: boolean;
  kind: 'cut' | 'crush' | 'stab' | 'shot' | 'burn';
}

/** How hard it was: a light blow of the investigator's comes to about 0.95, a heavy one to 1.4. */
export const forceOf = (w: Wound): number => Math.min(FORCE.most, FORCE.least + FORCE.damage * w.weight + (w.heavy ? FORCE.heavy : 0) + (w.kill ? FORCE.kill : 0));

type Turn = readonly [number, number, number];
interface Row { chest: Turn; head: Turn; hips: Turn; move: Turn; hunch?: number; arms?: readonly [bend: number, out: number] }

/** The channels of an answer: the chest, the head and the hips turned, the hips moved, the shoulders hunched, the elbows bent and the arms put out. */
const [CHEST, HEAD, HIPS, MOVE, HUNCH, BEND, OUT, CHANNELS] = [0, 3, 6, 9, 12, 13, 14, 15];

interface Answer { to: Float32Array; waits: number; stays: number } // seconds until it comes, and until it goes

/** What of it all changes with its fight's phase. */
export interface Hurting {
  spec: MotionHurt;
  flesh: Flesh | null;
  shying: Shying | null;
  own: readonly { at?: RegExp; not?: RegExp; gesture: Gesture }[];
}

export interface Hurt {
  regions: readonly Region[];
  hangs: ReadonlySet<number>; // what hangs loose from it: hair, a tail's end, cloth
  sheets: ReadonlySet<number>; // of that, the cloth that is drawn as cloth (modelDrape.ts) and heeds no turn of its own
  solved: ReadonlySet<number>; // the bones its feet hold (legs.ts)
  laid: ReadonlySet<number>; // and those that are laid on the ground by themselves once all else is where it is to be (strewn.ts, serpent.ts, scuttle.ts)
  spared: (bone: number) => boolean;
  made: Made; // how it is put together, where that is not as a man is...
  hinges: Hinges | null; // ...what of it hangs on hinges...
  riders: Riders | null; // ...and what stands in the skin of the rest
  level: boolean;
  thrown: Thrown;
  drawn: Withdrawn;
  guard: Guard | null;
  answers: Answer[];
  is: Float32Array; // where each channel is...
  v: Float32Array; // ...and how fast that changes
  toss: { up: number; v: number; falls: number }; // how high it is thrown off its feet, metres, how fast it goes up, and how fast that is taken from it
  off: [left: number, ahead: number]; // how far it is driven, metres
  push: [left: number, ahead: number];
  round: [number, number, number]; // and how far it is turned about its own middle, a rotation vector about the body's axes...
  spin: [number, number, number]; // ...and how fast
  knees: Float32Array; // how far each leg's knee is knocked aside, radians...
  bends: Jolts; // ...as it is driven there and comes back (the first of each three numbers)
  shoved: Jolts; // how far the flesh about each bone is knocked in, metres
  sunk: Jolts; // and the hips, over a leg that gives
  along: number; // how much of that what hangs from there goes along with
  acts: Acted[];
  eye: { bone: number; at: Turn; out: Turn; on: number; v: number; much: number; waits: number; stays: number };
  flinch: number; // how much of its own clip of being struck plays
  eases: number; // how much of its answers what it is doing leaves it
  throws: number; // and of the throw
  dies: number;
  live: boolean;
}

export const hurtingOf = (model: CreatureModel, spec: MotionHurt, root: number, sheets: ReadonlySet<number>): Hurting => ({
  spec,
  flesh: spec.dent ? fleshOf(model, spec.dent) : null,
  shying: spec.shy?.length ? shyingOf(model, spec.shy, sheets) : null,
  own: (spec.own ?? []).map(({ at, not, over, does }) => ({ at, not, gesture: gestureOf(model, does, over * root * (spec.slow ?? 1)) })),
});

/** The bones of `model` that are laid on the ground by themselves once all else is where it is to be: arms strewn about it, a serpent's coils, the small hands along a hem. */
export const laidOf = (model: CreatureModel, { strewn, serpent, scuttles }: Motion): ReadonlySet<number> =>
  new Set(model.bones.flatMap((b, i) => ([strewn, serpent?.line, scuttles].some((its) => its?.test(b.name)) ? [i] : [])));

export function createHurt(model: CreatureModel, rig: Rig, root: number, hangs: ReadonlySet<number>, sheets: ReadonlySet<number>, spared: (bone: number) => boolean, solves: boolean, laid: ReadonlySet<number>, clips: readonly ModelClip[], made: Made, hinges: Hinges | null, riders: Riders | null): Hurt {
  const lies = ((): boolean => {
    if (rig.hips < 0 || rig.chest === rig.hips || rig.chest < 0) return rig.legs.some((l) => l.fore);
    const [a, b] = [model.bones[rig.hips].at, model.bones[rig.chest].at];
    return b[1] - a[1] < LIES * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  })();
  const regions = regionsOf(model, rig, hangs);
  return {
    regions, drawn: withdrawnOf(model, regions), hangs, sheets, solved: new Set(solves ? rig.legs.flatMap((l) => [...l.bones]) : []), laid, spared, made, hinges, riders, level: lies,
    thrown: createThrown(model, root, made), guard: createGuard(model, rig, clips), answers: [], is: new Float32Array(CHANNELS), v: new Float32Array(CHANNELS), toss: { up: 0, v: 0, falls: 1 }, off: [0, 0], push: [0, 0], round: [0, 0, 0], spin: [0, 0, 0],
    knees: new Float32Array(rig.legs.length), bends: createJolts(rig.legs.length), shoved: createJolts(model.bones.length), sunk: createJolts(1), along: JOLT.shoves.along / Math.max(1, root * root), acts: [],
    eye: { bone: -1, at: [0, 0, 0], out: [0, 0, 1], on: 0, v: 0, much: 0, waits: 0, stays: 0 }, flinch: 1, eases: 1, throws: 1, dies: 1, live: false,
  };
}

const BUCKLES = [0.5, 0.2] as const; // how much of it the next joints of such an arm go along with one that is knocked aside
const [A, B] = [new Float32Array(3), new Float32Array(3)];
const ALL: Region = { of: 'trunk', side: 0, limb: -1 }; // what a blow meets that takes the whole of a body smaller than itself

/** A direction, or a place off a bone's joint, as that bone has it at rest. */
function backOn(stand: Stand, bone: number, x: number, y: number, z: number): Turn {
  const { q } = stand;
  const o = bone * 4;
  turnedBy([-q[o], -q[o + 1], -q[o + 2], q[o + 3]], 0, [x, y, z], A);
  return [A[0], A[1], A[2]];
}

/** Adds `share` of `row` to an answer, for a wound on `side`. */
function answers(to: Float32Array, row: Row, share: number, side: number): void {
  const turn = (at: number, [x, y, z]: Turn, k: number): void => {
    to[at] += x * k;
    to[at + 1] += y * k * side;
    to[at + 2] += z * k * side;
  };
  turn(CHEST, row.chest, share * DEG);
  turn(HEAD, row.head, share * DEG);
  turn(HIPS, row.hips, share * DEG);
  to[MOVE] += row.move[0] * share * side;
  to[MOVE + 1] += row.move[1] * share;
  to[MOVE + 2] += row.move[2] * share;
  to[HUNCH] += (row.hunch ?? 0) * share * DEG;
  to[BEND] += (row.arms?.[0] ?? 0) * share * DEG;
  to[OUT] += (row.arms?.[1] ?? 0) * share * DEG;
}

/**
 * It is struck. `stand`: how it was last drawn; `size`: how tall it stands, metres; `free`: it is about nothing of its own that a foot
 * must stand for; `stands`: nor does it go anywhere.
 */
export function wounded(h: Hurt, m: Hurting, model: CreatureModel, rig: Rig, stand: Stand, w: Wound, feet: Feet | null, free: boolean, stands: boolean, size: number, root: number): void {
  const { spec } = m;
  const region: Region = w.whole ? ALL : h.regions[w.bone];
  const soft = !!spec.dent && !spec.dent.parts && spec.dent.bones.test(model.bones[w.bone].name);
  const of: WoundRegion = soft && !spec.dent!.over ? 'mass' : region.of;
  const slow = root * (spec.slow ?? 1);
  const [least, most] = FORCE.within;
  const force = forceOf(w);
  const struck = h.made.takes[w.bone]; // (what is of wood is not bent: what bears it is struck)
  const slight = w.whole ? 1 : (spec.light?.find(({ at }) => at.test(w.part) || at.test(of))?.share ?? 1);
  const its = slight < 1 ? model.parts.find((p) => p.name === w.part)?.bones : undefined;
  const loose = Math.min(slight, !w.whole && of !== 'limb' && h.hangs.has(w.bone) ? (spec.loose ?? ANSWER.loose) : 1); // (hair and coat tails are not flesh: what bears them only feels the tug)
  const hard = force * FORCE.throws[w.kind] * (spec.give ?? 1) * Math.min(most, Math.max(least, (MAN / size) ** FORCE.size));
  const felt = force * FORCE.hurts[w.kind] * (spec.pain ?? 1) * Math.min(1.2, (MAN / size) ** FORCE.feels) * loose;
  h.live = true;
  h.flinch = (spec.clip ?? 1) * FLINCH[of] * slight;

  // what it does to it: the struck part thrown, all of it driven, its flesh dented
  let bone = struck; // (cloth goes its own way: what bears it is struck)
  while (h.sheets.has(bone) && model.bones[bone].parent >= 0) bone = model.bones[bone].parent;
  const top = of === 'leg' && region.limb >= 0 ? rig.legs[region.limb].bones[0] : rig.hips;
  const stays = JOLT.stays + (w.heavy || w.kill ? JOLT.heavy : 0);
  const goes = JOLT.seen * hard * loose * model.height * Math.max(1, size / MAN) ** (FORCE.size - JOLT.local); // how far the very place is to go at once
  const given = soft && m.flesh ? dentOf(m.flesh, model.height, force * (spec.give ?? 1)) : 0; // (flesh that is dented goes so far by itself)
  const short = throwBy(h.thrown, model, stand, { bone, at: w.at, way: w.way, hard, goes: Math.max(0, goes - given), stays, passes: THROW.passes * Math.sqrt(root), bears: (b) => (loose < 1 && !h.hangs.has(b) && !its?.includes(b) ? loose : 1), turns: h.made.turns, feet: h.riders }, top, (b) => h.sheets.has(b) || h.solved.has(b) || model.bones[b].parent < 0 || h.made.stiff[b] > 0 || (h.hinges?.by[b] ?? -1) >= 0, h.spared);
  const on = givesAt(rig, h.solved, model, bone);
  if (h.laid.has(bone)) jolt(h.shoved, bone, w.way[0] * goes, 0, w.way[2] * goes, JOLT.over, stays); // (it is knocked along the ground it lies on)
  else if (short > 0 && on >= 0 && !h.made.stiff[w.bone]) { // (nor is wood knocked in)
    const { trunk, limb, joint } = JOLT.shoves.most;
    const far = Math.min(short, (of === 'trunk' || of === 'mass' ? trunk : of === 'limb' || of === 'tail' || on !== bone || h.solved.has(bone) ? limb : joint) * model.height);
    jolt(h.shoved, on, w.way[0] * far, w.way[1] * far, w.way[2] * far, JOLT.over, stays);
  }
  if (h.hinges) flingLeaf(h.hinges, model, stand, struck, w.at, w.way, hard, root);
  const knock = spec.knock ?? KNOCK;
  const driven = hard * loose * DRIVEN[of] * flung((2 * Math.PI * knock.hz) / root, knock.damp);
  h.push[0] += w.way[0] * farOf(knock) * model.height * driven;
  h.push[1] += w.way[2] * farOf(knock) * model.height * driven;
  if (knock.spin) { // (by the lever it has about its middle)
    const { middle } = massesOf(model);
    const [lx, ly, lz] = [0, 1, 2].map((c) => (2 * (w.at[c] - middle[c])) / model.height);
    const [wx, wy, wz] = w.way;
    const turns = [ly * wz - lz * wy, SPUN * (lz * wx - lx * wz), lx * wy - ly * wx];
    const by = (knock.spin * DEG * driven) / Math.max(1, Math.hypot(...turns));
    for (const c of [0, 1, 2] as const) h.spin[c] += turns[c] * by;
  }
  if (m.flesh) dent(m.flesh, w.at, w.way, Math.min(1.5, force * (spec.give ?? 1)) * (soft || spec.dent!.parts ? 1 : 0.6));
  if (m.shying) shy(m.shying, model, stand, w.at, w.way, force, slow);
  if (of === 'limb' || of === 'tail') {
    const much = Math.min(1.35, force);
    withdraw(h.drawn, model, stand, struck, w.at, w.way, much * (spec.draws ?? 1), slow, spec.shrinks?.find(({ bones }) => bones.test(model.bones[struck].name)) ?? null, much);
  }

  // and what it does about it, by the part
  const [x, z] = [0.65 * w.out[0] - 0.35 * w.way[0], 0.65 * w.out[2] - 0.35 * w.way[2]]; // whence it came, as the body has it
  const flat = Math.hypot(x, z) || 1;
  const from = x > 0 ? 1 : -1;
  const side = region.side || (Math.abs(w.at[0]) > 0.02 * model.height ? Math.sign(w.at[0]) : from);
  if (felt > 0.02) {
    const to = new Float32Array(CHANNELS);
    const own: Row | null = of === 'head' || of === 'arm' || of === 'leg' ? (h.level ? LEVEL : UPRIGHT)[of] : null;
    if (own) answers(to, own, felt, of === 'head' ? from : side);
    else {
      const rows: Readonly<Record<'belly' | 'breast' | 'back' | 'flank', Row>> = of === 'mass' ? SOFT : h.level ? LEVEL : UPRIGHT;
      const share = felt * (of === 'mass' || of === 'trunk' ? 1 : ENDS[of as keyof typeof ENDS]);
      const [ahead, behind, aside] = of === 'tail' ? [0, 1, 0] : [Math.max(0, z / flat) ** 2, Math.max(0, -z / flat) ** 2, (x / flat) ** 2];
      const [low, high] = rig.hips >= 0 && rig.chest !== rig.hips ? [stand.p[rig.hips * 3 + 1], stand.p[rig.chest * 3 + 1]] : [0, model.height * 0.6];
      const up = h.level ? 1 : Math.min(1, Math.max(0, (w.at[1] - low) / Math.max(1e-3, high - low) - 0.15));
      answers(to, rows.belly, share * ahead * (1 - up), from);
      answers(to, rows.breast, share * ahead * up, from);
      answers(to, rows.back, share * behind, from);
      answers(to, rows.flank, share * aside, from);
    }
    if (h.answers.length >= ANSWER.most) h.answers.shift();
    const waits = ANSWER.waits * slow;
    const stays = waits + (ANSWER.comes + ANSWER.stays + (w.heavy || w.kill ? ANSWER.heavy : 0)) * slow;
    if (feet && stands && of !== 'leg') caught(rig, stand, w, hard * loose * DRIVEN[of], feet, to, stays, model.height, root);
    h.answers.push({ to, waits, stays });
  }
  const spot = { bone, at: [0, 0, 0] as Turn, out: backOn(stand, bone, w.out[0], w.out[1], w.out[2]) };
  const off = backOn(stand, bone, w.at[0] - stand.p[bone * 3], w.at[1] - stand.p[bone * 3 + 1], w.at[2] - stand.p[bone * 3 + 2]);
  spot.at = [0, 1, 2].map((c) => model.bones[bone].at[c] + off[c]) as unknown as Turn;
  if (spec.looks && of !== 'head') {
    const { eye } = h;
    Object.assign(eye, spot, { much: spec.looks * Math.min(1, 0.35 + 0.65 * force), waits: eye.on > 0.2 ? 0 : ANSWER.looks.waits * slow, stays: (ANSWER.looks.waits + (spec.dwells ?? ANSWER.looks.stays) + (w.heavy ? ANSWER.heavy : 0)) * slow });
  }
  const guard = felt * (spec.guard ?? 1);
  if (h.guard && guard > 0.1 && !w.kill) {
    const [starts, whole] = HANDS.much;
    const much = Math.min(1, Math.max(0, (guard - starts) * whole + 0.2));
    sendHands(h.guard, model, rig, stand, holdOf(model, rig, w.part, bone, spot.at, spot.out, { ...region, of }), side, of === 'arm' ? region.limb : -1, w.heavy && of === 'trunk', w.out[2] < -HANDS.behind && of !== 'arm', much, slow);
  }
  if (feet && (knock.drop ?? 0) < 0) feet.flung(tossed(h, -knock.drop! * model.height * Math.min(1.5, hard * loose * DRIVEN[of]), (FLUNG * root) / (2 * Math.PI * knock.hz))); // (it is taken off the ground)
  else if (w.whole && feet && free) rig.legs.forEach((leg, i) => feet.snatch(i, (LAMED.over + 0.05 * i) * root, LAMED.lift * leg.length));
  if (of === 'leg' && region.limb >= 0 && h.solved.size) lamed(h, rig, stand, w, region.limb, hard, felt, feet, free, root, goes, stays);
  const way = Math.hypot(w.way[0], w.way[2]) > 0.1 ? Math.atan2(-w.way[0], -w.way[2]) : 0; // how far round it whence it came is from straight ahead, to its left
  const { middle } = massesOf(model);
  const [mx, mz] = [w.at[0] - middle[0], w.at[2] - middle[2]];
  const place = Math.hypot(mx, mz) > 0.02 * model.height ? Math.atan2(mx, mz) : way; // (in the very middle of it: it was struck where the blow came from)
  for (const { at, not, gesture } of m.own) {
    const says = (r: RegExp): boolean => r.test(w.part) || r.test(of);
    if ((at && !says(at)) || (not && says(not))) continue;
    const under = h.acts.filter((a) => a.gesture === gesture);
    if (under.length > 1) continue;
    h.acts.push({ gesture, at: -0.4 * ANSWER.waits * slow, side: side < 0 ? -1 : 1, much: Math.min(1.3, force) * (under.length ? 0.6 : 1), way, place });
  }
}

/** The bone whose flesh a blow on `bone` knocks in: that one, but for a foot it stands on, which stays where it is: what comes down to that gives (-1: there is nothing that does). */
function givesAt(rig: Rig, solved: ReadonlySet<number>, model: CreatureModel, bone: number): number {
  for (let b = bone; b >= 0; b = model.bones[b].parent) {
    const leg = solved.has(b) ? rig.legs.find(({ bones }) => bones[bones.length - 1] === b) : undefined;
    if (leg) return leg.bones[leg.bones.length - 2] ?? -1;
  }
  return bone;
}

/** It is thrown `high` into the air at the most, for `over` seconds if it stood: up at once and down again, so that nothing of it scrapes along the ground meanwhile. How long it is up there now. */
function tossed({ toss }: Hurt, high: number, over: number): number {
  toss.falls = Math.max(toss.up > 0 ? toss.falls : 0, (8 * high) / (over * over));
  toss.v = Math.max(toss.v, (4 * high) / over);
  return (toss.v + Math.sqrt(toss.v * toss.v + 2 * toss.falls * toss.up)) / Math.max(1e-6, toss.falls);
}

/** It is knocked off its balance: the feet that are furthest the way it goes step out to catch it, and its hips go over them (`to`, its answer). */
function caught(rig: Rig, stand: Stand, w: Wound, hard: number, feet: Feet, to: Float32Array, stays: number, height: number, root: number): void {
  const flat = Math.hypot(w.way[0], w.way[2]);
  if (hard < CATCH.from || flat < 0.2 || !rig.legs.length) return;
  const [x, z] = [w.way[0] / flat, w.way[2] / flat];
  const along = rig.legs.map((leg, i) => {
    const b = leg.bones[leg.bones.length - 1] * 3;
    return { i, far: leg.side === 0 ? -Infinity : stand.p[b] * x + stand.p[b + 2] * z }; // (a cane stays where it is)
  });
  along.sort((a, b) => b.far - a.far);
  const goes = along.slice(0, Math.max(1, Math.floor(along.length / 2.5)));
  goes.forEach(({ i }, k) => {
    const long = rig.legs[i].length;
    const out = Math.min(CATCH.most, CATCH.far * hard) * long * (1 - 0.18 * k);
    feet.brace(i, x * out, z * out, (CATCH.over + 0.05 * k) * root, CATCH.high * long, stays);
    if (k) return;
    to[MOVE] += (CATCH.weight * x * out) / height;
    to[MOVE + 2] += (CATCH.weight * z * out) / height;
  });
}

/** A leg is struck: its knee is knocked aside, and its foot snatched up. */
function lamed(h: Hurt, rig: Rig, stand: Stand, w: Wound, limb: number, hard: number, felt: number, feet: Feet | null, free: boolean, root: number, goes: number, stays: number): void {
  const leg = rig.legs[limb];
  if (leg.bones.length < 3) return;
  const { p } = stand;
  const [a, k, b] = [leg.bones[0] * 3, leg.bones[leg.knee] * 3, leg.bones[leg.bones.length - 1] * 3];
  const [dx, dy, dz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
  const [ex, ey, ez] = [p[k] - p[a], p[k + 1] - p[a + 1], p[k + 2] - p[a + 2]];
  const aside = (dy * ez - dz * ey) * w.way[0] + (dz * ex - dx * ez) * w.way[1] + (dx * ey - dy * ex) * w.way[2]; // the way the knee goes as the leg turns about its own line
  const far = Math.min(1.5, hard) * LAMED.knee * DEG;
  jolt(h.bends, limb, Math.sign(aside || 1) * far, 0, 0, JOLT.over, stays);
  const sinks = goes / root; // (the hips of a giant do not jump)
  jolt(h.sunk, 0, w.way[0] * sinks * JOLT.aside, -sinks * JOLT.sags, w.way[2] * sinks * JOLT.aside, JOLT.over * Math.sqrt(root), stays);
  if (!feet || !free || felt < 0.05) return;
  const low = w.at[1] < p[k + 1];
  if (low || w.heavy) feet.snatch(limb, LAMED.over * root, LAMED.lift * leg.length * Math.min(1.4, felt) * (low ? 1 : LAMED.high));
}

/** What it does as a wound is taken, that says how much of all this there is. */
/** How far a blow drives it, of its height: one that nothing drives back (`far: 0`) is still tilted, and let down, by it. */
const farOf = ({ far }: { far: number }): number => Math.max(far, 1e-3);

export interface Taking {
  dying: boolean;
  blow: boolean; // it is about a blow of its own...
  spent: boolean; // ...that has struck for the last time...
  soon: number; // ...or strikes in so many seconds
  reels: boolean;
  living: number; // how much of its life is on at all
  strike: number; // how near a blow of its own is to striking
  bowed: number;
}

/** `dt` on; how much of its answers there is now, and of the throw. */
export function stepHurt(h: Hurt, m: Hurting, t: Taking, dt: number, root: number, height: number, out: [answer: number, thrown: number]): void {
  const { spec } = m;
  const slow = root * (spec.slow ?? 1);
  const comes = near(ANSWER.over * root, dt);
  const busy = ANSWER.busy + (ANSWER.early - ANSWER.busy) * smooth((t.soon / root - ANSWER.room[0]) / (ANSWER.room[1] - ANSWER.room[0]));
  h.eases += ((t.blow ? (t.spent ? ANSWER.after : busy) : t.reels ? ANSWER.reels : 1) - h.eases) * comes;
  h.throws += ((t.blow && !t.spent ? ANSWER.thrown : 1) - h.throws) * comes;
  h.dies = t.dying ? h.dies * Math.exp(-dt / ANSWER.dies) : 1;
  const gives = (1 - t.strike * (1 - ANSWER.strikes)) * (1 - ANSWER.bowed * t.bowed);
  out[0] = t.living * h.eases * gives;
  out[1] = Math.max(t.living, t.dying ? h.dies : 0) * h.throws * gives;
  if (!h.live || dt <= 0) return;
  let any = false;
  // its answers: each part goes toward the mean of what is asked of it, and back
  let asked = 0;
  for (let i = h.answers.length - 1; i >= 0; i--) {
    const a = h.answers[i];
    a.waits -= dt;
    a.stays -= dt;
    if (a.stays <= 0) h.answers.splice(i, 1);
    else if (a.waits <= 0) asked++;
  }
  const w = 3 / ((asked ? ANSWER.comes : ANSWER.goes) * slow);
  const e = Math.exp(-w * dt);
  for (let c = 0; c < CHANNELS; c++) {
    let to = 0;
    if (asked) for (const a of h.answers) if (a.waits <= 0) to += a.to[c] / asked;
    const off = h.is[c] - to;
    const k = (h.v[c] + w * off) * dt;
    [h.is[c], h.v[c]] = [to + (off + k) * e, (h.v[c] - w * k) * e];
    if (Math.abs(h.is[c]) > 1e-4) any = true;
  }
  if (h.answers.length) any = true;
  const { toss } = h;
  if (toss.up > 0 || toss.v > 0) {
    toss.up += (toss.v - 0.5 * toss.falls * dt) * dt;
    toss.v -= toss.falls * dt;
    if (toss.up <= 0) [toss.up, toss.v] = [0, 0];
    any = true;
  }
  // all of it driven, and its knees knocked: springs that may swing past
  const knock = spec.knock ?? KNOCK;
  if (h.hinges && swings(h.hinges)) any = true;
  if (h.hinges && (h.hinges.bang[0] || h.hinges.bang[1])) { // (a leaf has banged on its frame)
    const by = farOf(knock) * height * flung((2 * Math.PI * knock.hz) / root, knock.damp);
    for (const c of [0, 1] as const) h.push[c] += h.hinges.bang[c] * by;
    h.hinges.bang = [0, 0];
  }
  const swing = (x: number, v: number, hz: number, damp: number): [number, number] => {
    const at = (2 * Math.PI * hz) / root;
    const steps = Math.ceil(dt / STEP);
    const s = dt / steps;
    for (let i = 0; i < steps; i++) {
      v += (-at * at * x - 2 * damp * at * v) * s;
      x += v * s;
    }
    if (Math.abs(x) > 1e-5 || Math.abs(v) > 1e-4) any = true;
    return [x, v];
  };
  for (const c of [0, 1] as const) [h.off[c], h.push[c]] = swing(h.off[c], h.push[c], knock.hz, knock.damp);
  if (knock.spin) for (const c of [0, 1, 2] as const) [h.round[c], h.spin[c]] = swing(h.round[c], h.spin[c], knock.hz, knock.damp);
  const turnsAt = (hz: number): number => (2 * Math.PI * hz) / root;
  stepJolts(h.bends, dt, () => [turnsAt(LAMED.hz), LAMED.damp]);
  for (let i = 0; i < h.knees.length; i++) h.knees[i] = joltedBy(h.bends, i, 0);
  stepJolts(h.sunk, dt, () => [turnsAt(THROW.hz), THROW.damp[0]]);
  stepJolts(h.shoved, dt, () => [turnsAt(JOLT.shoves.hz) * Math.sqrt(root), JOLT.shoves.damp]);
  if (h.bends.live.length || h.sunk.live.length || h.shoved.live.length) any = true;
  stepThrown(h.thrown, dt, (spec.back ?? 1) / (spec.slow ?? 1), spec.damp ?? 1);
  if (h.thrown.joints.live.length || h.thrown.due.length || h.acts.length || h.drawn.live.size) any = true;
  const { eye } = h;
  eye.waits -= dt;
  eye.stays -= dt;
  const to = eye.waits <= 0 && eye.stays > 0 ? eye.much : 0;
  const turns = 3 / (0.2 * slow);
  const k = (eye.v + turns * (eye.on - to)) * dt;
  const f = Math.exp(-turns * dt);
  [eye.on, eye.v] = [to + (eye.on - to + k) * f, (eye.v - turns * k) * f];
  if (eye.stays > 0 || eye.on > 1e-3) any = true;
  if (h.guard?.live || m.flesh?.rings.length || m.shying?.live) any = true;
  if (!any) calm(h);
}

/** All of it over at once: it was put somewhere else, or drawn again after a while. */
export function calm(h: Hurt): void {
  h.live = false;
  h.answers.length = h.acts.length = 0;
  for (const v of [h.is, h.v, h.knees]) v.fill(0);
  for (const j of [h.bends, h.shoved, h.sunk]) stillJolts(j);
  [h.off, h.push, h.round, h.spin] = [[0, 0], [0, 0], [0, 0, 0], [0, 0, 0]];
  [h.toss.up, h.toss.v] = [0, 0];
  Object.assign(h.eye, { on: 0, v: 0, waits: 0, stays: 0 });
  stillThrown(h.thrown);
  stillWithdrawn(h.drawn);
  if (h.hinges) stillLeaves(h.hinges);
  if (h.guard) dropHands(h.guard);
}

const Q: Quarry = { left: 0, up: 0, ahead: 0 };

/** Where it looks: at its quarry, or at the place where it was struck. */
export function eyed(h: Hurt, model: CreatureModel, stand: Stand, quarry: Quarry | null): Quarry | null {
  const { eye } = h;
  if (!quarry || eye.on < 1e-3) return quarry;
  placeOn(model, stand, eye.bone, eye.at, A, 0);
  turnedBy(stand.q, eye.bone * 4, eye.out, B);
  const off = 0.3 * model.height; // (a little out from the skin: what lies under its chin has no way to look at it by)
  Q.left = quarry.left + (A[0] + B[0] * off - quarry.left) * eye.on;
  Q.up = quarry.up + (A[1] + B[1] * off - quarry.up) * eye.on;
  Q.ahead = quarry.ahead + (A[2] + B[2] * off - quarry.ahead) * eye.on;
  return Q;
}

/** What it asks of the whole posture: `answer` and `thrown`, how much of each there is (`stepHurt`). */
export function layAnswer(h: Hurt, m: Hurting, model: CreatureModel, p: Posture, rig: Rig, answer: number, thrown: number): void {
  if (!h.live) return;
  const { height } = model;
  const { is } = h;
  add(p.chest, is[CHEST] * answer, is[CHEST + 1] * answer, is[CHEST + 2] * answer);
  add(p.head, is[HEAD] * answer, is[HEAD + 1] * answer, is[HEAD + 2] * answer);
  add(p.hips, is[HIPS] * answer, is[HIPS + 1] * answer, is[HIPS + 2] * answer);
  for (let c = 0; c < 3; c++) p.move[c] += is[MOVE + c] * height * answer;
  rig.arms.forEach((arm, k) => {
    const [hunch, bend, out] = [is[HUNCH] * answer, is[BEND] * answer * arm.swing, is[OUT] * answer * arm.swing]; // (a hand that carries something keeps it where it is)
    add(p.shoulder, 0, -0.7 * arm.side * hunch, arm.side * hunch, k);
    add(p.upper, -0.35 * bend, 0, arm.side * out, k);
    add(p.fore, -bend, 0, 0, k);
  });
  const knock = m.spec.knock ?? KNOCK;
  const [x, z] = [h.off[0] * thrown, h.off[1] * thrown];
  p.move[0] += x;
  p.move[2] += z;
  for (const c of [0, 1, 2] as const) p.move[c] += joltedBy(h.sunk, 0, c) * thrown;
  if (knock.spin) { // (its middle stays where it is as the rest goes round it)
    const [rx, ry, rz] = h.round.map((v) => v * thrown);
    for (const part of [p.hips, p.chest, p.head]) add(part, rx, ry, rz);
    if (rig.hips >= 0) {
      const { middle } = massesOf(model);
      const [mx, my, mz] = [0, 1, 2].map((c) => middle[c] - model.bones[rig.hips].at[c]);
      p.move[0] -= ry * mz - rz * my;
      p.move[1] -= rz * mx - rx * mz;
      p.move[2] -= rx * my - ry * mx;
    }
  }
  if (!knock.tilt && !knock.drop) return;
  const whole = 1 / (farOf(knock) * height);
  const [u, v] = [x * whole, z * whole];
  const tilt = (knock.tilt ?? 0) * DEG;
  add(p.hips, tilt * v, 0, -tilt * u);
  add(p.chest, 1.3 * tilt * v, 0, -1.3 * tilt * u);
  add(p.head, 0.7 * tilt * v, 0, -0.7 * tilt * u);
  p.move[1] += h.toss.up * thrown - Math.max(0, knock.drop ?? 0) * height * Math.min(1.5, u * u + v * v);
}

/** And what it asks of single bones. */
export function layThrows(h: Hurt, m: Hurting, lay: Lay, move: Float32Array, dt: number, answer: number, thrown: number, root: number): void {
  if (!h.live) return;
  layThrown(h.thrown, lay, thrown);
  if (h.acts.length) layActed(h.acts, lay, move, dt, answer);
  if (m.shying) layShying(m.shying, lay, dt, answer, root * (m.spec.slow ?? 1));
  if (h.drawn.live.size) layWithdrawn(h.drawn, lay, dt, answer, root * (m.spec.slow ?? 1));
}

/** The flesh about each place that was struck, knocked in: all but that of its legs, and of what it lays on the ground, as the body is laid, and of those (`last`) once they lie as they are to. */
export function layShoved(h: Hurt, model: CreatureModel, pose: Pose, stand: Stand, thrown: number, last: boolean): void {
  for (const b of h.shoved.live) {
    const laid = h.laid.has(b);
    if ((laid || h.solved.has(b)) !== last) continue;
    const [x, y, z] = [0, 1, 2].map((c) => joltedBy(h.shoved, b, c) * thrown);
    if (laid) {
      buckled(h, model, pose, stand, b, x, y, z);
      continue;
    }
    const stays = (last ? 0 : h.along) - 1; // (what hangs from there is not knocked in with it: it is a plate, a fold, a rib that gives, and the less of the whole body the greater that is; and a foot stays where it stands)
    model.bones.forEach((bone, i) => {
      if (i === b || h.made.first[i] === b) carryBone(model, pose, stand, i, x, y, z);
      else if (bone.parent === b && !h.hangs.has(i)) carryBone(model, pose, stand, i, x * stays, y * stays, z * stays);
    });
  }
}

/** An arm that lies along the ground is knocked aside at joint `b`, and buckles there: those next to it go a part of the way with it, and the rest stays as it lay. */
function buckled(h: Hurt, model: CreatureModel, pose: Pose, stand: Stand, b: number, x: number, y: number, z: number): void {
  const { parent } = model.bones[b];
  const before = h.laid.has(parent) ? BUCKLES[0] : 0;
  if (before) carryBone(model, pose, stand, parent, x * before, y * before, z * before);
  carryBone(model, pose, stand, b, x * (1 - before), y * (1 - before), z * (1 - before));
  let [of, goes] = [[b], 1];
  for (const next of [...BUCKLES, 0]) {
    of = of.flatMap((k) => model.bones.flatMap((bone, i) => (bone.parent === k ? [i] : [])));
    for (const i of of) carryBone(model, pose, stand, i, x * (next - goes), y * (next - goes), z * (next - goes));
    goes = next;
  }
}

export function layDents(h: Hurt, m: Hurting, model: CreatureModel, pose: Pose, stand: Stand, dt: number, answer: number, thrown: number, root: number): void {
  if (!h.live) return;
  layShoved(h, model, pose, stand, thrown, false);
  if (m.flesh) layFlesh(m.flesh, model, pose, stand, dt, thrown, root);
  if (h.drawn.live.size) layShrunk(h.drawn, model, pose, (b) => !!h.riders && standsIn(h.riders, b), answer);
}

/** Its hands about the place, once all else of it is posed. */
export function layHands(h: Hurt, model: CreatureModel, rig: Rig, pose: Pose, stand: Stand, dt: number, answer: number): void {
  if (h.live && h.guard) layGuard(h.guard, model, rig, pose, stand, dt, answer);
}
