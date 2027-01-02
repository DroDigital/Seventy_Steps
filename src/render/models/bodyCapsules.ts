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

/** One of the shapes a wound is found against and a cut divides (modelParts.ts, modelSever.ts): its bone, its two ends at rest, its radius. */
type Shape = readonly number[];
const single = new WeakMap<CreatureModel, readonly (readonly Shape[])[]>();

/** Where an end stands at rest: the middle of what its bones carry of it. */
const atRest = ([bones]: CarriedEnd): number[] => [2, 3, 4].map((k) => bones.reduce((sum, b) => sum + b[1] * b[k as 2 | 3 | 4], 0));

/**
 * The same capsules, by part, as shapes of one bone each, the one that carries most of it: for a wound that stays in the flesh it was made in, and for what a cut leaves. Against the
 * model's own, blood sprang a metre and more off Azathoth's rim, in the air behind who had struck it (2027-01-02).
 */
export function shapesOf(model: CreatureModel): readonly (readonly Shape[])[] {
  let shapes = single.get(model);
  if (shapes) return shapes;
  const own = model.parts.map((p) => p.capsules);
  if (HURT_DATA[model.id]?.body) {
    const { near, far, radius, part } = capsulesOf(model);
    const by: Shape[][] = own.map(() => []);
    radius.forEach((r, i) => {
      if (r <= 0) return;
      const shares = new Map<number, number>();
      for (const [bone, share] of [...near[i][0], ...far[i][0]]) shares.set(bone, (shares.get(bone) ?? 0) + share);
      const bone = [...shares].reduce((most, b) => (b[1] > most[1] ? b : most))[0];
      by[part[i]].push([bone, ...atRest(near[i]), ...atRest(far[i]), r]);
    });
    shapes = by;
  } else shapes = own;
  single.set(model, shapes);
  return shapes;
}

const [A, B] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/** How much broader than it was made a limb on `bone` is: across it, so that one drawn out to a greater length is no thicker. */
export function swollen(mats: Float32Array, bone: number): number {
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

/** The same capsules in rows of numbers, as they are laid sixty times a second: of ends `2 * i` and `2 * i + 1` of capsule `i`, which rows are its. */
interface Rows {
  from: Int32Array; // by end: where its bones begin, and where the next one's do
  bone: Uint16Array;
  held: Float64Array; // four a bone: its share, and the place at rest it carries
  morphFrom: Int32Array;
  morph: Uint16Array;
  moves: Float64Array; // three a morph
  growFrom: Int32Array; // by capsule: where those begin by whose swell it grows
  grown: Uint16Array;
  share: Float64Array;
  swelling: readonly number[]; // every bone among them, once
  swell: Float64Array; // by bone: how much broader it is now
}
const laidOut = new WeakMap<BodyCapsules['near'], Rows>();

function rowsOf({ near, far, grows }: BodyCapsules): Rows {
  let rows = laidOut.get(near);
  if (rows) return rows;
  const ends = near.flatMap((end, i) => [end, far[i]]);
  /** Where each of `lists` begins among them all, and where the last one ends. */
  const starts = (lists: readonly { length: number }[]): Int32Array => {
    const at = new Int32Array(lists.length + 1);
    lists.forEach((list, i) => void (at[i + 1] = at[i] + list.length));
    return at;
  };
  const bones = ends.map(([list]) => list);
  const morphs = ends.map(([, list]) => list ?? []);
  const by = grows ?? [];
  const grown = by.flatMap((list) => list.map(([bone]) => bone));
  rows = {
    from: starts(bones),
    bone: Uint16Array.from(bones.flat(), ([bone]) => bone),
    held: Float64Array.from(bones.flat().flatMap(([, ...rest]) => rest)),
    morphFrom: starts(morphs),
    morph: Uint16Array.from(morphs.flat(), ([morph]) => morph),
    moves: Float64Array.from(morphs.flat().flatMap(([, ...move]) => move)),
    growFrom: starts(by),
    grown: Uint16Array.from(grown),
    share: Float64Array.from(by.flatMap((list) => list.map(([, share]) => share))),
    swelling: [...new Set(grown)],
    swell: new Float64Array(Math.max(0, ...grown) + 1),
  };
  laidOut.set(near, rows);
  return rows;
}

/** Where every end of `caps` stands, into `out`: seven floats a capsule, the last left alone. */
function layEnds({ from, bone, held, morphFrom, morph, moves }: Rows, pose: Pose, mats: Float32Array, out: Float32Array): void {
  for (let end = 0; end < from.length - 1; end++) {
    let [mx, my, mz] = [0, 0, 0];
    for (let m = morphFrom[end]; m < morphFrom[end + 1]; m++) {
      const w = pose.morph[morph[m]];
      mx += moves[m * 3] * w;
      my += moves[m * 3 + 1] * w;
      mz += moves[m * 3 + 2] * w;
    }
    let [x, y, z] = [0, 0, 0];
    for (let b = from[end]; b < from[end + 1]; b++) {
      const o = bone[b] * 12;
      const w = held[b * 4];
      const px = held[b * 4 + 1] + mx;
      const py = held[b * 4 + 2] + my;
      const pz = held[b * 4 + 3] + mz;
      x += (mats[o] * px + mats[o + 1] * py + mats[o + 2] * pz + mats[o + 3]) * w;
      y += (mats[o + 4] * px + mats[o + 5] * py + mats[o + 6] * pz + mats[o + 7]) * w;
      z += (mats[o + 8] * px + mats[o + 9] * py + mats[o + 10] * pz + mats[o + 11]) * w;
    }
    const o = (end >> 1) * 7 + (end & 1) * 3;
    out[o] = x;
    out[o + 1] = y;
    out[o + 2] = z;
  }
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
  const { radius, part, hides, grows } = caps;
  const rows = rowsOf(caps);
  layEnds(rows, pose, mats, out);
  const { growFrom, grown, share, swelling, swell } = rows;
  for (const bone of swelling) swell[bone] = swollen(mats, bone);
  for (let i = 0; i < part.length; i++) {
    let size = grows ? 0 : scale; // (its bones are as large as the body is)
    if (grows) for (let k = growFrom[i]; k < growFrom[i + 1]; k++) size += swell[grown[k]] * share[k];
    out[i * 7 + 6] = radius[i] * size;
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
