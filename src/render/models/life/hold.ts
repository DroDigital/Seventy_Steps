/**
 * Where a hand can lie on a wound (docs/BOSS_MOTION.md). A blade lands on a flank under the arm, on the inner side of a forearm, on the
 * top of a bent back, and a hand that went to that very spot would have to go through the body to it, or round behind. A hand comes from
 * before: it takes the struck part where that faces what its arm can reach, as near to the wound as that lets it. Pure numbers, no
 * Three.js.
 */

import { HANDS } from '../../../data/motion/woundTuning';
import type { CreatureModel } from '../modelFormat';
import { smooth } from './drift';
import type { Region } from './region';
import type { Rig } from './rig';
import { placeOn, turnedBy, type Stand } from './stand';

const DEG = Math.PI / 180;
type Turn = readonly [number, number, number];

export interface Hold {
  bone: number; // what it is on; and as that is at rest:
  at: Turn; // the middle of the part, level with the wound
  out: Turn; // the way the flesh faced that was struck
  line: Turn | null; // the way the part runs (null: a round thing)
  round: number; // how thick it is, metres
  over: number; // how much rather it is taken from above
  region: Region;
}

const less = (a: Turn, b: Turn): Turn => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Turn, b: Turn): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const along = (a: Turn, b: Turn, k: number): Turn => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const one = (a: Turn): Turn => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};

/** The part of `bone` that is nearest to `at`: its ends, how thick it is, and the spot of its middle line. */
function partAt(model: CreatureModel, part: string, bone: number, at: Turn): { a: Turn; b: Turn; r: number; on: Turn } | null {
  const own = model.parts.filter((p) => p.name === part && p.capsules.some((c) => c[0] === bone));
  const all = (own.length ? own : model.parts).flatMap((p) => p.capsules).filter((c) => c[0] === bone);
  let best: { a: Turn; b: Turn; r: number; on: Turn } | null = null;
  let least = Infinity;
  for (const [, ax, ay, az, bx, by, bz, r] of all) {
    const [a, b]: [Turn, Turn] = [[ax, ay, az], [bx, by, bz]];
    const line = less(b, a);
    const t = Math.min(1, Math.max(0, dot(less(at, a), line) / (dot(line, line) || 1)));
    const on = along(a, line, t);
    const far = Math.hypot(...less(at, on)) - r;
    if (far < least) [least, best] = [far, { a, b, r, on }];
  }
  return best;
}

/** What a hand is to hold, for a wound at `at` that faces `out`, both as `bone` has them at rest. */
export function holdOf(model: CreatureModel, rig: Rig, part: string, bone: number, at: Turn, out: Turn, region: Region): Hold {
  const found = partAt(model, part, bone, at);
  const over = region.of === 'arm' && bone !== rig.arms[region.limb].shoulder ? HANDS.round.over : 0; // (an arm is, but not a shoulder: that is by the face)
  if (!found) return { bone, at, out, line: null, round: 0, over, region };
  const { a, b, r, on } = found;
  const line = less(b, a);
  if (region.of !== 'trunk') return { bone, at: on, out, line: Math.hypot(...line) > 0.5 * r ? one(line) : null, round: r, over, region };
  // What a blade meets of a trunk that is bent over is the top of its breast, hard under its chin, and a hand laid there hides its face: it
  // holds the front of its breast (or its belly) instead, half way along.
  const next = bone === rig.hips ? rig.trunk[0] : rig.crown[0];
  const spine = next === undefined ? one(line) : one(less(model.bones[next].at, model.bones[bone].at));
  const up = dot(out, spine);
  const front = along([0, 0, 1], spine, -spine[2]);
  const faces = one(along(along(out, spine, -up), front, Math.abs(up)));
  const middle: Turn = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return { bone, at: along(on, less(middle, on), smooth((up - HANDS.along[0]) / (HANDS.along[1] - HANDS.along[0]))), out: faces, line: spine, round: r, over, region };
}

const [LEFT, UP, AHEAD, FACE, LINE] = [new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(3)];

/** How far round the chest the flesh may face that a hand of the side `s` is laid on, degrees from straight ahead, to its left. */
function within({ of, side }: Region, s: number): [number, number] {
  const { own, across, face, inner } = HANDS.round;
  const far = of === 'head' ? face : across;
  const [low, high] = s > 0 ? [-far, own] : [-own, far];
  if (of !== 'arm' || !side) return [low, high];
  return side > 0 ? [Math.max(low, -inner), high] : [low, Math.min(high, inner)]; // (between an arm and the body there is no room for a hand)
}

/**
 * Where the hand of the side `s` lies on it, and the way the flesh faces there, into `at` and `out`. `was`: how far round it faced a
 * moment ago (NaN: it is only now struck), and the answer is how far it does now. `beside`: another hand lies on the spot already.
 */
export function holdAt(hold: Hold, s: number, model: CreatureModel, rig: Rig, stand: Stand, was: number, beside: boolean, at: Float32Array, out: Float32Array): number {
  const { q } = stand;
  const { bone, line, round, over, region } = hold;
  const chest = Math.max(0, rig.chest) * 4;
  turnedBy(q, chest, [1, 0, 0], LEFT);
  turnedBy(q, chest, [0, 1, 0], UP);
  turnedBy(q, chest, [0, 0, 1], AHEAD);
  turnedBy(q, bone * 4, hold.out, FACE);
  const say = (w: Float32Array): number => FACE[0] * w[0] + FACE[1] * w[1] + FACE[2] * w[2];
  const [x, z] = [say(LEFT), say(AHEAD)];
  const y = say(UP) + over;
  const [low, high] = within(region, s);
  const from = Number.isNaN(was) ? ((low + high) / 2) * DEG : was;
  let to = Math.atan2(x, z);
  to -= 2 * Math.PI * Math.round((to - from) / (2 * Math.PI));
  const held = Math.min(high, Math.max(low, to / DEG + (beside ? s * HANDS.beside : 0))) * DEG;
  const flat = Math.hypot(x, z);
  const [dx, dz] = [Math.sin(held) * flat, Math.cos(held) * flat];
  for (let c = 0; c < 3; c++) out[c] = LEFT[c] * dx + UP[c] * y + AHEAD[c] * dz;
  if (line) { // (square to the way the part runs)
    turnedBy(q, bone * 4, line, LINE);
    const off = out[0] * LINE[0] + out[1] * LINE[1] + out[2] * LINE[2];
    for (let c = 0; c < 3; c++) out[c] -= LINE[c] * off;
  }
  const n = Math.hypot(out[0], out[1], out[2]);
  if (n < 1e-3) out.set(AHEAD);
  else for (let c = 0; c < 3; c++) out[c] /= n;
  placeOn(model, stand, bone, hold.at, at, 0);
  for (let c = 0; c < 3; c++) at[c] += out[c] * round;
  return to;
}
