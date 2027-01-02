/**
 * Where a body's parts are as its bones have them: the capsules a blade finds and the investigator is held off by. They are those its maker gave it, and, for a great adversary, what
 * the bake of its hurt shape has made of them (data/hurt/shape.ts `HurtBody`, tools/creatures/body_fit.mjs; 2027-01-02): one that stood out into the air is drawn in, and skin that had
 * none is filled from within. An end of one that was filled in goes as the skin about it goes, by the same bones and the same morphs; so a hem's follow its cloth, and a slime's its
 * swelling. The bake poses them here too, so what it writes down and what is played are one. No Three.js.
 */

import { HURT_DATA } from '../../data/hurt';
import { farBones, type CarriedEnd, type HurtBody } from '../../data/hurt/shape';
import { beyondOf, pastSill } from './modelBeyond';
import type { CreatureModel } from './modelFormat';
import { morphNames } from './modelMorphs';
import { showingAt, unseenOf, type Playing } from './modelShows';
import { pointOn, swells, type Pose } from './modelPose';

export interface BodyCapsules {
  near: readonly CarriedEnd[]; // each capsule's two ends, and how each goes
  far: readonly CarriedEnd[];
  radius: readonly number[];
  part: readonly number[]; // the part of the model each is of...
  named: readonly number[]; // ...and the part it is struck as, of `names`: the model's parts, and after them the limbs its maker had cut in one with another part (Lilith's wings, with her chest)
  names: readonly string[];
  hides: readonly { morph: number; caps: readonly number[]; into: number }[]; // what a morph puts away
  grows: readonly (readonly (readonly [bone: number, share: number])[])[] | null; // by whose swell each one's radius grows and shrinks; null where nothing of the body swells
  unseen: readonly number[]; // those of parts that are not there but when a clip shows them (modelShows.ts: the Unnamable's horns and hands)
}

const known = new WeakMap<CreatureModel, BodyCapsules>();

const LOST: CarriedEnd = [[[0, 1, 0, 0, 0]]];

/** An end by those of its bones that `model` has: the lobes of a mass's foot (skinSole.ts) are only there with its own life laid over it (`?life=off` goes without). */
function there(model: CreatureModel, end: CarriedEnd): CarriedEnd | null {
  const has = end[0].filter(([bone]) => bone < model.bones.length);
  if (has.length === end[0].length) return end;
  const all = has.reduce((sum, [, share]) => sum + share, 0);
  return all > 0.1 ? [has.map(([bone, share, x, y, z]) => [bone, share / all, x, y, z]), end[1]] : null;
}

/** The capsules of `model` with what the bake made of them, `body`. */
export function bodyCapsules(model: CreatureModel, body: HurtBody | undefined): BodyCapsules {
  const own = model.parts.flatMap((p) => p.capsules);
  const ends = farBones(model.bones, own, model.height);
  const of = model.parts.flatMap((p, i) => p.capsules.map(() => i));
  const near: CarriedEnd[] = [];
  const far: CarriedEnd[] = [];
  const radius: number[] = [];
  const grows: (readonly (readonly [number, number])[])[] = [];
  const part: number[] = [];
  const named: number[] = [];
  own.forEach((c, i) => {
    const r = body?.slim[i] ?? c[7];
    if (r <= 0) return; // (it stood wholly in the air)
    near.push([[[c[0], 1, c[1], c[2], c[3]]]]);
    far.push([[[ends[i], 1, c[4], c[5], c[6]]]]);
    radius.push(r);
    grows.push([[c[0], 1]]);
    part.push(of[i]);
    named.push(of[i]);
  });
  for (const [p, name, r, ...pair] of body?.fit ?? []) {
    const [a, b] = pair.map((end) => there(model, end));
    near.push(a ?? LOST);
    far.push(b ?? LOST);
    radius.push(a && b ? r : 0);
    grows.push([...(a ?? LOST)[0], ...(b ?? LOST)[0]].map(([bone, share]) => [bone, share / 2]));
    part.push(p);
    named.push(name);
  }
  const names = [...model.parts.map((p) => p.name), ...(body?.limbs ?? [])];
  const hides = Object.entries((model.meta.hides ?? {}) as Record<string, { parts: string[]; into: string }>).map(([morph, { parts, into }]) => ({
    morph: morphNames(model).indexOf(morph), caps: part.flatMap((p, i) => (parts.includes(names[p]) ? [i] : [])), into: part.findIndex((p) => names[p] === into),
  }));
  const unseen = part.flatMap((p, i) => (unseenOf(model)?.hidden[p] ? [i] : []));
  return { near, far, radius, part, named, names, hides, grows: body && swells(model) ? grows : null, unseen };
}

/** The same with what was last baked of it. */
export function capsulesOf(model: CreatureModel): BodyCapsules {
  let k = known.get(model);
  if (!k) known.set(model, (k = bodyCapsules(model, HURT_DATA[model.id]?.body)));
  return k;
}

const [A, B] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
const moved: [number, number, number] = [0, 0, 0];
const rest: [number, number, number] = [0, 0, 0];

/** How much broader than it was made a limb on `bone` is: across it, so that one drawn out to a greater length is no thicker. */
function swollen(mats: Float32Array, bone: number): number {
  const o = bone * 12;
  const a = mats[o] ** 2 + mats[o + 4] ** 2 + mats[o + 8] ** 2;
  const b = mats[o + 1] ** 2 + mats[o + 5] ** 2 + mats[o + 9] ** 2;
  const c = mats[o + 2] ** 2 + mats[o + 6] ** 2 + mats[o + 10] ** 2;
  return Math.sqrt(Math.sqrt((a * b * c) / Math.max(a, b, c, 1e-12)));
}

/** By how much a capsule is broader than its radius, or narrower, in a body posed by `mats` at its model's size. */
export function swellOf(mats: Float32Array, by: readonly (readonly [bone: number, share: number])[]): number {
  let all = 0;
  for (const [bone, share] of by) all += swollen(mats, bone) * share;
  return all;
}

/** Where an end stands, into `out` from `o` on. */
function layEnd([bones, morphs]: CarriedEnd, pose: Pose, mats: Float32Array, out: Float32Array, o: number): void {
  moved.fill(0);
  if (morphs) for (const [morph, x, y, z] of morphs) {
    const w = pose.morph[morph];
    moved[0] += x * w;
    moved[1] += y * w;
    moved[2] += z * w;
  }
  let x = 0;
  let y = 0;
  let z = 0;
  for (const [bone, share, px, py, pz] of bones) {
    rest[0] = px + moved[0];
    rest[1] = py + moved[1];
    rest[2] = pz + moved[2];
    pointOn(mats, 0, bone, rest, A);
    x += A.x * share;
    y += A.y * share;
    z += A.z * share;
  }
  out[o] = x;
  out[o + 1] = y;
  out[o + 2] = z;
}

/** A ball in the middle of capsule `into`: where what is put away in it is. (`into` may be put away itself: the whole of the Whisperer's true body lies within one part of it until it unfolds.) */
function away(out: Float32Array, i: number, into: number): void {
  for (let k = 0; k < 3; k++) {
    const middle = (out[into * 7 + k] + out[into * 7 + 3 + k]) / 2;
    out[i * 7 + k] = middle;
    out[i * 7 + 3 + k] = middle;
  }
}

const SHOWN = 0.5; // how much of a part that is mostly unseen must be there before it stops anybody

/** Whether `part` of a body never seen whole is there to be met in what it plays. */
const isShown = (model: CreatureModel, part: number, playing: readonly (Playing | null | undefined)[]): boolean =>
  playing.some((now) => !!now && !!unseenOf(model)!.shows.get(now.clip)?.some((s) => s[0] === part && showingAt(s, now.frame) >= SHOWN));

/**
 * Every capsule of `caps` as the bones have them, seven floats each, into `out`. What is put away in the pose, stands past an opening's sill, or is not shown in what the body plays
 * (`playing`), is in the middle of what holds it.
 */
export function layCapsules(
  caps: BodyCapsules, model: CreatureModel, pose: Pose, mats: Float32Array, scale: number, out: Float32Array, playing: readonly (Playing | null | undefined)[] = [],
): Float32Array {
  const { near, far, radius, part, hides, grows } = caps;
  for (let i = 0; i < part.length; i++) {
    layEnd(near[i], pose, mats, out, i * 7);
    layEnd(far[i], pose, mats, out, i * 7 + 3);
    out[i * 7 + 6] = radius[i] * (grows ? swellOf(mats, grows[i]) : scale); // (its bones are as large as the body is)
  }
  for (const { morph, caps: hidden, into } of hides) if (pose.morph[morph] >= 0.5) for (const i of hidden) away(out, i, into);
  if (caps.unseen.length) {
    const into = part.findIndex((_, i) => !caps.unseen.includes(i));
    for (const i of caps.unseen) if (!isShown(model, part[i], playing)) away(out, i, into);
  }
  const opening = beyondOf(model);
  if (!opening) return out;
  pointOn(mats, 0, opening.frame, [0, 0, 0], A);
  pointOn(mats, 0, opening.frame, [0, 0, 1], B);
  const long = ((B.x - A.x) ** 2 + (B.y - A.y) ** 2 + (B.z - A.z) ** 2) || 1;
  const deep = (o: number): number => ((out[o] - A.x) * (B.x - A.x) + (out[o + 1] - A.y) * (B.y - A.y) + (out[o + 2] - A.z) * (B.z - A.z)) / long;
  const into = part.indexOf(opening.into);
  for (let i = 0; i < part.length; i++) {
    if (pastSill(opening, opening.parts[part[i]], deep(i * 7)) && pastSill(opening, opening.parts[part[i]], deep(i * 7 + 3))) away(out, i, into);
  }
  return out;
}

/** Every part's capsules of `model` as the bones have them as it plays `playing`, in the order of its hurt shape, seven floats each, into `out`. */
export function capsulesDrawn(
  model: CreatureModel, pose: Pose, mats: Float32Array, scale: number, playing: readonly (Playing | null | undefined)[], out: Float32Array = new Float32Array(capsulesOf(model).part.length * 7),
): Float32Array {
  return layCapsules(capsulesOf(model), model, pose, mats, scale, out, playing);
}
