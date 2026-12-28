/**
 * What of a foot comes nearest the ground (docs/BOSS_MOTION.md; the author, 2026-12-28: "make sure the bosses feet/grounding never
 * slides"). A foot is held by one point in the middle of its sole; but what is seen to scrape over the floor is its toes, that hang as it
 * is lifted, or its heel, that is put out before it. So the points of each sole that come lowest however it is tipped are read off the
 * skin, once: a foot that goes through the air is carried so high that none of them touches, one that stands has none of them in the
 * ground, and one that the body goes on past rolls over its edge, not over its middle (legs.ts). Pure numbers, no Three.js.
 */

import { motionOf } from '../../../data/motion/bossMotion';
import type { CreatureModel } from '../modelFormat';
import { offFoot } from '../skinTrain';
import type { Leg } from './rig';
import { placeOn, type Stand } from './stand';

/** A point of a foot's skin: where it is at rest, and the bones it hangs on, each by its share (together one). */
interface Felt {
  at: readonly [x: number, y: number, z: number];
  bones: readonly number[];
  by: readonly number[];
}

export interface Tread {
  felt: readonly Felt[]; // what of it is lowest however it is tipped
  ahead: readonly [x: number, z: number]; // the way it points at rest, level
  wide: readonly [left: number, ahead: number, right: number, behind: number]; // how far the sole goes out from what it rolls over (`Leg.toes`), by the way it points, metres
  low: number; // and how far under the ankle its underside is
  toed: boolean; // it has toes, that stay on the ground as the rest of it rolls over them: ahead it goes no further out
  stick: boolean; // it is no sole at all, but the end of a stick: it goes over any way there is
}

const WAYS = 8; // the directions each bone of it is tipped in to find what of it is lowest...
const TIPS = [0, 0.25, 0.7, 1.2] as const; // ...and how far, radians
const ROUND = [0, 0.6, 1.2, 1.8, 2.4, Math.PI] as const; // (a hand hangs, and lies on the ground with any side of it)
const THICK = 0.04; // of the leg: how far above the lowest of a foot its sole still is
const DEEP = 0.15; // and how far above it a bone of the foot that never comes near the ground
const STICK = 0.035; // and how far a sole that goes out no further than this is but the end of a stick

/** The skin that hangs on each bone more than on any other, by bone. */
function skinOf(model: CreatureModel): Map<number, number[]> {
  const skin = new Map<number, number[]>();
  const lod = model.lods[0];
  if (!lod) return skin;
  for (let v = 0; v < lod.verts; v++) {
    let most = 0;
    for (let k = 1; k < 4; k++) if (lod.weights[v * 4 + k] > lod.weights[v * 4 + most]) most = k;
    const bone = lod.bones[v * 4 + most];
    const list = skin.get(bone);
    if (list) list.push(v);
    else skin.set(bone, [v]);
  }
  return skin;
}

/** Point `v` of the skin, with the bones it hangs on: at the ball of a foot it lies between the foot and its toes, and goes with both. */
function feltOf(model: CreatureModel, v: number): Felt {
  const { pos, bones, weights } = model.lods[0];
  const on = [0, 1, 2, 3].map((k) => v * 4 + k).filter((o) => weights[o] > 0);
  const all = on.reduce((sum, o) => sum + weights[o], 0);
  return { at: [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], bones: on.map((o) => bones[o]), by: on.map((o) => weights[o] / all) };
}

const treads = new WeakMap<Leg, Tread>();

/** The sole of every leg of a body (each felt once). */
export function treadsOf(model: CreatureModel, legs: readonly Leg[]): Tread[] {
  const lacks = legs.filter((leg) => !treads.has(leg));
  feltFor(model, lacks).forEach((tread, i) => treads.set(lacks[i], tread));
  return legs.map((leg) => treads.get(leg)!);
}

function feltFor(model: CreatureModel, legs: readonly Leg[]): Tread[] {
  if (!legs.length) return [];
  const skin = skinOf(model);
  const train = motionOf(model.id)?.train; // (the robe that lies about a foot is none of its sole)
  return legs.map((leg) => {
    const { pos } = model.lods[0] ?? { pos: [] };
    const own = [leg.bones[leg.bones.length - 1], ...leg.below];
    const shod = (v: number): boolean => !train || offFoot(model, own, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]) <= train.beyond;
    const all = own.flatMap((bone) => (skin.get(bone) ?? []).filter(shod).map((v) => ({ bone, v })));
    const least = all.reduce((y, { v }) => Math.min(y, pos[v * 3 + 1]), Infinity);
    const sole = all.filter(({ v }) => pos[v * 3 + 1] <= least + THICK * leg.length);
    const toed = leg.toes.bones.length > 0;
    const from = model.bones[leg.bones[leg.bones.length - 1]].at;
    const long = Math.hypot(leg.toes.at[0], leg.toes.at[2]);
    const ahead: [number, number] = long > 0.01 * leg.length ? [leg.toes.at[0] / long, leg.toes.at[2] / long] : [0, 1];
    if (!sole.length) return { felt: [{ at: leg.point.at, bones: [leg.point.bone], by: [1] }], ahead, wide: [0, 0, 0, 0], low: leg.point.at[1] - from[1], toed, stick: false }; // (one that is hidden, or drawn by no skin)
    const lowest = new Set<number>();
    for (const bone of own) { // (of each bone by itself: its toes bend)
      const points = all.filter((p) => p.bone === bone);
      if (!points.length || (!leg.hand && points.every(({ v }) => pos[v * 3 + 1] > least + DEEP * leg.length))) continue;
      for (const tip of leg.hand ? ROUND : TIPS) for (let k = 0; k < (tip ? WAYS : 1); k++) {
        const [x, z] = [Math.sin((2 * Math.PI * k) / WAYS) * Math.sin(tip), Math.cos((2 * Math.PI * k) / WAYS) * Math.sin(tip)];
        const under = ({ v }: { v: number }): number => pos[v * 3] * x + pos[v * 3 + 2] * z - pos[v * 3 + 1] * Math.cos(tip);
        lowest.add(points.reduce((a, b) => (under(b) > under(a) ? b : a)).v);
      }
    }
    const out = (x: number, z: number): number => sole.reduce((far, { v }) => Math.max(far, (pos[v * 3] - from[0] - leg.toes.at[0]) * x + (pos[v * 3 + 2] - from[2] - leg.toes.at[2]) * z), 0);
    const [fx, fz] = ahead;
    const wide: [number, number, number, number] = [out(fz, -fx), out(fx, fz), out(-fz, fx), out(-fx, -fz)];
    return {
      felt: [...lowest].map((v) => feltOf(model, v)), ahead, wide, low: least - from[1], toed, stick: Math.max(...wide) < STICK * leg.length,
    };
  });
}

/** What a foot that is rolled goes over, `aside` and `on` being how far that is to its left and the way it points (together one): into `out`, off its ankle at rest. (Ahead, the joint of its toes; any other way, the edge of its sole on the ground.) */
export function edgeOf(leg: Leg, { ahead: [fx, fz], wide, low, toed }: Tread, aside: number, on: number, out: Float32Array): void {
  const [a, b] = [aside > 0 ? wide[0] : wide[2], on > 0 ? (toed ? 0 : wide[1]) : wide[3]];
  const far = Math.hypot(a * aside, b * on);
  const { at } = leg.toes;
  const [goes, comes] = far > 1e-6 ? [(a * a * aside) / far, (b * b * on) / far] : [0, 0];
  out[0] = at[0] + goes * fz + comes * fx;
  out[1] = low + (at[1] - low) * (toed ? Math.max(0, on) ** 2 : 0);
  out[2] = at[2] - goes * fx + comes * fz;
}

const P = new Float32Array(3);
const B = new Float32Array(3);

/** Where a point of a sole is, as `stand` has the leg: into `P`. */
function feel(model: CreatureModel, stand: Stand, { at, bones, by }: Felt): void {
  P.fill(0);
  for (let k = 0; k < bones.length; k++) {
    placeOn(model, stand, bones[k], at, B, 0);
    for (let c = 0; c < 3; c++) P[c] += B[c] * by[k];
  }
}

/**
 * A foot tipped by `tip`, radians, over the edge of its sole that stays where it is: over its toes as its heel comes up, over its heel as
 * (less than nought) its toes do. `faces`: the way it points as `stand` has it. Into `out`: how far that carries its ankle (x, y, z).
 */
export function tipOver(model: CreatureModel, stand: Stand, leg: Leg, tread: Tread, faces: number, tip: number, out: Float32Array): void {
  const a = leg.bones[leg.bones.length - 1] * 3;
  const [x, y, z] = [stand.p[a], stand.p[a + 1], stand.p[a + 2]];
  const [up, down] = [Math.cos(tip), Math.sin(tip)];
  const [fx, fz] = [Math.sin(faces), Math.cos(faces)];
  const over = tip < 0 ? -1 : 1;
  let [furthest, ahead, high] = [-Infinity, 0, 0];
  for (const point of tread.felt) {
    feel(model, stand, point);
    const [along, off] = [(P[0] - x) * fx + (P[2] - z) * fz, P[1] - y];
    if (along * over > furthest) [furthest, ahead, high] = [along * over, along, off];
  }
  const goes = ahead - (ahead * up + high * down); // (what it is tipped over is where it was)
  out[0] = goes * fx;
  out[1] = high - (high * up - ahead * down);
  out[2] = goes * fz;
}

/** Where point `k` of a sole is, as `stand` has the leg: into `out`. */
export function feltAt(model: CreatureModel, stand: Stand, tread: Tread, k: number, out: Float32Array): void {
  feel(model, stand, tread.felt[k]);
  out.set(P);
}

/** Which of the points of a sole is lowest, as `stand` has the leg; `was`: the one that was, and is still unless another is truly lower. */
export function lowestPoint(model: CreatureModel, stand: Stand, tread: Tread, was: number): number {
  let [best, least] = [was, Infinity];
  for (let k = 0; k < tread.felt.length; k++) {
    feel(model, stand, tread.felt[k]);
    const high = k === was ? P[1] - 1e-5 : P[1];
    if (high < least) [best, least] = [k, high];
  }
  return best;
}

/** How high the lowest of a sole is, as `stand` has the leg. */
export function lowestOf(model: CreatureModel, stand: Stand, tread: Tread): number {
  let least = Infinity;
  for (const point of tread.felt) {
    feel(model, stand, point);
    least = Math.min(least, P[1]);
  }
  return least;
}
