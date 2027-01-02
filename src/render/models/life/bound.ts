/**
 * A small beast carried faster than its legs can walk it goes in bounds (docs/BOSS_MOTION.md; 2026-12-28). Brown Jenkin is carried at three
 * times and more the pace his run was made for: his paws went round as quickly as they could, and slid for the rest. What a rat does is
 * leap: both hind feet strike together and drive it off, it flies stretched out, comes down on its hands, one just after the other, and
 * its back gathers as its hind feet are brought in under it, to strike again ahead of where its hands were. So each paw is on the ground
 * for no longer than the body takes to go over it, and well clear of it between. Here is when each is down (course.ts takes it from
 * there), where in its own loop its leg is meanwhile, and how the body flies, pitches and gathers. Gone backward, all of it goes the other
 * way round: it drives off its hands and lands on its haunches. Sitting up it drops onto its hands before it drives, its hind feet
 * gathered under it; and out of the way of a blow it goes in one great leap. Pure numbers, no Three.js.
 */

import { BOUNDS, SLIP } from '../../../data/motion/motionTuning';
import type { MotionBounds } from '../../../data/motion/motionTypes';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { smooth } from './drift';
import type { FootLine, Gait } from './gait';
import { add, type Posture } from './posture';
import type { Rig } from './rig';
import type { Stand } from './stand';

const DEG = Math.PI / 180;
const TURN = 2 * Math.PI;

export interface Bound {
  on: boolean; // its legs go in bounds
  much: number; // how far its body does, 0 to 1
  long: number; // metres each of them takes it
  lands: Float32Array; // where in a bound each foot comes down, 0 to 1: a hind one's is nought
  stays: Float32Array; // and how much of it that stands: as its course has it
  bones: readonly (readonly number[])[]; // what goes by each leg's own time
  frames: Float32Array; // the frame each bone is played at, of what does (the others: less than nought)
  leap: number; // which bound it is at: no two are as high
  sits: number; // how far it sits up, 0 to 1: its hips are bent as they are then, and no hind foot can trail
}

/** What is left of a turn past the last whole one. */
const part = (a: number): number => ((a % 1) + 1) % 1;

export function createBound(model: CreatureModel, rig: Rig): Bound {
  const trunk = new Set([rig.hips, ...rig.trunk]);
  return {
    on: false, much: 0, long: 1,
    lands: Float32Array.from(rig.legs, (l) => (l.fore ? BOUNDS.hands : 0) + (l.side > 0 ? 0 : l.fore ? BOUNDS.hand : BOUNDS.foot)),
    stays: new Float32Array(rig.legs.length).fill(0.15),
    bones: rig.legs.map((l) => {
      const all = [...l.bones, ...l.below];
      for (let b = model.bones[l.bones[0]].parent; b >= 0 && !trunk.has(b); b = model.bones[b].parent) all.push(b); // (its shoulder blade goes with it)
      return all;
    }),
    frames: new Float32Array(model.bones.length).fill(-1),
    leap: 0,
    sits: 0,
  };
}

/** Whether it goes in bounds at `speed`, metres a second, and how long they are. */
export function stepBound(b: Bound, spec: MotionBounds, moving: boolean, speed: number): void {
  b.on = moving && speed > spec.past * (b.on ? BOUNDS.stays : 1);
  if (b.on) b.long = spec.long * Math.sqrt(speed / spec.at); // (half of a change of speed is a longer bound, half a quicker one)
}

/** How far it sits up as it is drawn (`stand`), against how its trunk lies at rest. */
export function sitsUp(b: Bound, model: CreatureModel, rig: Rig, stand: Stand): void {
  const slant = (at: (axis: number, bone: number) => number): number => {
    const over = (axis: number): number => at(axis, rig.chest) - at(axis, rig.hips);
    return Math.atan2(over(1), Math.hypot(over(0), over(2)));
  };
  const up = slant((axis, bone) => stand.p[bone * 3 + axis]) - slant((axis, bone) => model.bones[bone].at[axis]);
  b.sits = smooth((up / DEG - BOUNDS.sits[0]) / (BOUNDS.sits[1] - BOUNDS.sits[0]));
}

/** Where in a bound it best sets off from standing: driving off its hind feet, or, backward, off its hands; one that sits up comes down onto its hands first, or goes back on its haunches. */
export function boundsFrom(b: Bound, rig: Rig, back: boolean): number {
  const i = Math.max(0, rig.legs.findIndex((l) => l.fore === back));
  if (b.sits < 0.5) return b.lands[i] + b.stays[i] / 2;
  return back ? BOUNDS.drops[1] : b.lands[Math.max(0, rig.legs.findIndex((l) => l.fore))] - BOUNDS.drops[0];
}

/** The part of a bound it flies through between its hind feet and its hands, and how long a bound is of which that takes it as far as it leaps, `under` metres of it in this picture. */
export function leapOf(b: Bound, rig: Rig, under: number): readonly [off: number, on: number] {
  let [off, on] = [0, 1];
  rig.legs.forEach((l, i) => {
    if (l.fore) on = Math.min(on, b.lands[i]);
    else off = Math.max(off, b.lands[i] + BOUNDS.leaves);
  });
  if (under > 0) b.long = (SLIP.carried * under) / (on - off);
  return [off, on];
}

/** Where in its own loop the leg of `line` is as the bound is at `phase`: in its stance while its foot is down, in its swing while it flies. */
function loopAt(b: Bound, line: FootLine, i: number, phase: number): number {
  const on = part(phase - b.lands[i]);
  const stays = b.stays[i];
  return part(line.lands + (on < stays ? (on / stays) * line.duty : line.duty + ((on - stays) / (1 - stays)) * (1 - line.duty)));
}

/** The frame of `clip`, a gait of it, that each bone of its legs is at where the bound is at `phase`. */
export function framesAt(b: Bound, clip: ModelClip, gait: Gait, phase: number): Float32Array {
  b.bones.forEach((bones, i) => {
    const f = loopAt(b, gait.feet[i], i, phase) * clip.frames;
    for (const bone of bones) b.frames[bone] = f;
  });
  return b.frames;
}

/** How far forward a foot has been brought through its way over the ground, 0 to 1: it trails, and comes in under the body late and quickly. */
export const brought = (through: number): number => smooth((through - BOUNDS.trails[0]) / (BOUNDS.trails[1] - BOUNDS.trails[0]));

/** And how high it is drawn up for that, 0 to 1. */
export const drawnUp = (through: number): number => 1 - Math.abs(2 * Math.min(1, Math.max(0, through)) - 1) ** BOUNDS.tucks;

/** How much higher or lower than another bound number `k` goes, 0 to 1. */
const unlike = (k: number): number => {
  const s = Math.sin(k * 12.9898 + 4.1) * 43758.5453;
  return s - Math.floor(s);
};

/** What its body does in it, `amount` of it, its hips and its chest `apart` metres; `height`: the model's. */
export function layBound(p: Posture, b: Bound, rig: Rig, spec: MotionBounds, phase: number, amount: number, height: number, apart: number): void {
  const at = part(phase);
  b.leap = Math.floor(phase);
  const much = b.much * amount;
  if (much < 1e-3) return;
  // when its hind feet are both off the ground, its hands down, and off it again
  let [off, first, last] = [0, 1, 0];
  rig.legs.forEach((l, i) => {
    if (l.fore) [first, last] = [Math.min(first, b.lands[i]), Math.max(last, b.lands[i] + b.stays[i])];
    else off = Math.max(off, b.lands[i] + b.stays[i]);
  });
  const flies = (from: number, to: number): number => {
    const w = (at - from) / Math.max(0.02, to - from);
    return w > 0 && w < 1 ? 4 * w * (1 - w) : 0;
  };
  const rise = spec.rise * (1 + BOUNDS.unlike * (2 * unlike(b.leap) - 1)) * (flies(off, first) + BOUNDS.gathered * flies(last, 1)) * height * much;
  const pitch = -spec.pitch * DEG * Math.cos(TURN * (at - BOUNDS.rears)) * much; // (its nose up as it is driven off, and down as it comes onto its hands)
  const arch = spec.arch * DEG * Math.cos(TURN * (at - BOUNDS.gathers)) * much;
  add(p.hips, pitch - 0.55 * arch, 0, 0);
  add(p.chest, pitch + 0.45 * arch, 0, 0);
  add(p.head, 0.25 * pitch, 0, 0); // (its face goes level through it)
  // it pitches about what it stands on: its haunches as they drive it off, and its hands as it comes down onto those. (About its middle its breast
  // and both elbows went through the floor by a tenth of its height at every bound: till 2027-01-01)
  const down = Math.sin(pitch - 0.55 * arch);
  p.move[1] += rise + 0.5 * apart * (down + Math.hypot(down, BOUNDS.rocks * much) - BOUNDS.rocks * much);
}
