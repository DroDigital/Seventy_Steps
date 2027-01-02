/**
 * Skin that a model's maker hung in part on a bone it has nothing to do with is let go by that bone (docs/BOSS_MOTION.md; 2026-12-28):
 * Father Dagon's tail hung to its very tip by a quarter on his thighs, so that each step he took dragged it about, and as he crouched its
 * end was drawn out like a sheet. What is let go is told in the body's motion (data/motion, `skin`), so that it holds for whatever file of
 * the model has shipped. Skin near the bone keeps to it, and it is let go little by little from there: there is no seam. And where a limb
 * was made as one with the flank it lay against (Nug's forelegs), the skin between them gives as a fold of loose hide does; and where two
 * that only stand side by side were hung on each other (Medusa's boots, the inner side of each in part on the other foot: at every stride
 * they were drawn out toward each other over the floor), each keeps its own. And a single point here and there that hangs on what none of
 * those about it know (five of the whisperer's gown, on the ends of its scarf, which drew them out like thorns whenever they swung) hangs
 * as those about it do. Pure numbers, no Three.js.
 */

import { motionOf } from '../../data/motion/bossMotion';
import { STRAY } from '../../data/motion/motionTuning';
import type { SkinStray } from '../../data/motion/motionTypes';
import { rigOf } from './life/rig';
import type { CreatureModel, ModelLod } from './modelFormat';
import { coated } from './skinCoat';
import { footed } from './skinFoot';
import { soled } from './skinSole';
import { toed } from './skinToes';
import { trained } from './skinTrain';

type Capsule = readonly number[]; // two ends and a radius

/** How far (x, y, z) is from the flesh of the capsules `of`, metres (less than nought: so deep in it). */
function farFrom(of: readonly Capsule[], x: number, y: number, z: number): number {
  let least = Infinity;
  for (const [ax, ay, az, bx, by, bz, r] of of) {
    const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
    const long = dx * dx + dy * dy + dz * dz;
    const t = long > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / long)) : 0;
    least = Math.min(least, Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - r);
  }
  return least;
}

/** What bone `b` is made of: the volumes the game knows of it, else the way from its joint to the next ones. */
function fleshOf(model: CreatureModel, b: number): readonly Capsule[] {
  const own = model.parts.flatMap((p) => p.capsules.filter(([bone]) => bone === b).map((c) => c.slice(1)));
  if (own.length) return own;
  const at = model.bones[b].at;
  const next = model.bones.filter((c) => c.parent === b).map((c) => [...at, ...c.at, 0]);
  return next.length ? next : [[...at, ...at, 0]];
}

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** How far (x, y, z) is on past the joints `ends` from `at`, the joint that bears them, metres: past the one it is least far past. */
function beyond(at: readonly number[], ends: readonly (readonly number[])[], x: number, y: number, z: number): number {
  return Math.min(...ends.map((end) => {
    const [dx, dy, dz] = [end[0] - at[0], end[1] - at[1], end[2] - at[2]];
    return ((x - end[0]) * dx + (y - end[1]) * dy + (z - end[2]) * dz) / (Math.hypot(dx, dy, dz) || 1);
  }));
}

/** Lets the skin of `lod` that hangs on the bones `of` go from the bones `not`: what they held goes to the others that hold it, as each does. */
function letGo(model: CreatureModel, lod: ModelLod, { of, not, grows }: SkinStray): void {
  const { bones, height } = model;
  const [mine, stray] = [bones.map((b) => of.test(b.name)), bones.map((b, i) => (not.test(b.name) ? fleshOf(model, i) : null))];
  const ends = bones.map((_, i) => (grows && stray[i] ? bones.filter((b, c) => mine[c] && b.parent === i).map((b) => b.at) : [])); // (what grows out of a thick neck is the head's from the joint on, however near the neck's flesh it is)
  const { pos, bones: on, weights } = lod;
  const left = [0, 0, 0, 0];
  for (let v = 0; v < lod.verts; v++) {
    const o = v * 4;
    let [share, rest] = [0, 0]; // how much of it hangs on the bones `of`, and on all but those that stray
    for (let k = 0; k < 4; k++) {
      if (mine[on[o + k]]) share += weights[o + k] / 255;
      if (!stray[on[o + k]]) rest += weights[o + k];
    }
    const goes = smooth(STRAY.least, STRAY.whole, share);
    if (!goes || !rest || rest === 255) continue;
    let gone = 0;
    for (let k = 0; k < 4; k++) {
      const flesh = weights[o + k] ? stray[on[o + k]] : null;
      const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
      const grown = ends[on[o + k]];
      const far = flesh ? Math.max(0, grown.length ? beyond(bones[on[o + k]].at, grown, x, y, z) : farFrom(flesh, x, y, z)) / height : 0;
      left[k] = weights[o + k] * (1 - goes * smooth(STRAY.near, STRAY.far, far));
      gone += weights[o + k] - left[k];
    }
    let [sum, most] = [0, 0];
    for (let k = 0; k < 4; k++) {
      weights[o + k] = Math.round(stray[on[o + k]] ? left[k] : left[k] * (1 + gone / rest));
      sum += weights[o + k];
      if (weights[o + k] > weights[o + most]) most = k;
    }
    weights[o + most] += 255 - sum;
  }
}

/** Each point of `lod` that hangs both on the bones `of` and on the bones `not` goes wholly with whichever it lies nearer to, and no face goes from the one to the other. */
function part(model: CreatureModel, lod: ModelLod, { of, not }: SkinStray): void {
  const sides = [of, not].map((which) => model.bones.map((b) => which.test(b.name)));
  const flesh = sides.map((mine) => model.bones.flatMap((_, b) => (mine[b] ? fleshOf(model, b) : [])));
  const { pos, bones: on, weights, index } = lod;
  const holding = (v: number): number[] => sides.map((mine) => [0, 1, 2, 3].reduce((sum, k) => sum + (mine[on[v * 4 + k]] ? weights[v * 4 + k] : 0), 0));
  for (let v = 0; v < lod.verts; v++) {
    const o = v * 4;
    const holds = holding(v);
    if (!holds[0] || !holds[1]) continue;
    const [here, there] = flesh.map((f) => farFrom(f, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]));
    const [keeps, loses] = here <= there ? [0, 1] : [1, 0];
    const more = 1 + holds[loses] / holds[keeps];
    let [sum, most] = [0, 0];
    for (let k = 0; k < 4; k++) {
      weights[o + k] = sides[loses][on[o + k]] ? 0 : Math.round(sides[keeps][on[o + k]] ? weights[o + k] * more : weights[o + k]);
      sum += weights[o + k];
      if (weights[o + k] > weights[o + most]) most = k;
    }
    weights[o + most] += 255 - sum;
  }
  for (let t = 0; t < index.length; t += 3) {
    const corners = [index[t], index[t + 1], index[t + 2]].map(holding);
    if (corners.some(([here]) => here) && corners.some(([, there]) => there)) index[t + 1] = index[t + 2] = index[t]; // (a face of no size is not drawn)
  }
}

/** Skin of `lod` that hangs in whole or in part on the bones `not`, lies far from the flesh of them all and by that of one of the bones `of`, is the limb's: a claw hung on the rump. */
function claimed(model: CreatureModel, lod: ModelLod, { of, not }: SkinStray): void {
  const { bones, height } = model;
  const [mine, stray] = [of, not].map((names) => bones.map((b, i) => (names.test(b.name) ? fleshOf(model, i) : null)));
  const { pos, bones: on, weights } = lod;
  for (let v = 0; v < lod.verts; v++) {
    const o = v * 4;
    const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
    let [far, strays] = [Infinity, 0]; // off the flesh of the nearest of the bones it strays on, and how much of it does
    for (let k = 0; k < 4; k++) {
      const flesh = weights[o + k] ? stray[on[o + k]] : null;
      if (!flesh) continue;
      far = Math.min(far, farFrom(flesh, x, y, z));
      strays += weights[o + k];
    }
    if (!strays || far < STRAY.far * height) continue;
    let [to, least] = [-1, STRAY.takes * height];
    mine.forEach((flesh, bone) => {
      const off = flesh ? farFrom(flesh, x, y, z) : Infinity;
      if (off < least) [to, least] = [bone, off];
    });
    if (to < 0) continue;
    let k = 0;
    while (k < 4 && !(weights[o + k] && stray[on[o + k]])) k++;
    on[o + k] = to;
    weights[o + k] = strays;
    for (k++; k < 4; k++) if (stray[on[o + k]]) weights[o + k] = 0;
  }
}

/** For each point of `lod` the first that lies in the same place: a seam of the picture parts them, the skin does not. */
function placesOf({ verts, pos }: ModelLod): Int32Array {
  const one = new Int32Array(verts);
  const size = 1 << (32 - Math.clz32(verts * 2));
  const first = new Int32Array(size).fill(-1); // by where it lies: the first that lay there
  const at = new Float32Array(3);
  const bits = new Int32Array(at.buffer);
  const same = (u: number, v: number): boolean => pos[u * 3] === pos[v * 3] && pos[u * 3 + 1] === pos[v * 3 + 1] && pos[u * 3 + 2] === pos[v * 3 + 2];
  for (let v = 0; v < verts; v++) {
    for (let c = 0; c < 3; c++) at[c] = pos[v * 3 + c] + 0; // (nought is nought, whichever side it was come to from)
    let k = Math.imul(Math.imul(bits[0], 0x9e3779b1) ^ Math.imul(bits[1], 0x85ebca6b) ^ Math.imul(bits[2], 0xc2b2ae35), 0x27d4eb2f) >>> 0;
    k = (k ^ (k >>> 15)) & (size - 1);
    while (first[k] >= 0 && !same(first[k], v)) k = (k + 1) & (size - 1);
    if (first[k] < 0) first[k] = v;
    one[v] = first[k];
  }
  return one;
}

type Hung = ReadonlyMap<number, number>; // which bones a point hangs on, and by how much

/**
 * Where the skin of the bones `of` was made as one with that of the bones `not`, since the one lay against the other, each point near the
 * seam comes to hang on the bones of the points about it, `rounds` times over: what one row of faces was drawn out by, a broad fold gives.
 */
function soften(model: CreatureModel, lod: ModelLod, { of, not }: SkinStray, rounds: number): void {
  const { index, bones: on, weights, verts } = lod;
  const one = placesOf(lod);
  const side = model.bones.map((b) => (of.test(b.name) ? 1 : not.test(b.name) ? -1 : 0));
  const whose = new Int8Array(verts);
  for (let v = 0; v < verts; v++) {
    let sum = 0;
    for (let k = v * 4; k < v * 4 + 4; k++) sum += side[on[k]] * weights[k];
    whose[v] = Math.sign(sum);
  }
  // which faces each point is of, one after the other, and those of the seam: the faces that go from the one to the other
  const starts = new Int32Array(verts + 1);
  for (const v of index) starts[one[v] + 1]++;
  for (let v = 0; v < verts; v++) starts[v + 1] += starts[v];
  const [faces, filled] = [new Int32Array(index.length), starts.slice()];
  const reach = new Map<number, number>(); // how many faces off the seam a point is
  for (let t = 0; t < index.length; t += 3) {
    let [ours, theirs] = [false, false];
    for (let k = t; k < t + 3; k++) {
      const v = one[index[k]];
      faces[filled[v]++] = t;
      if (whose[v] > 0) ours = true;
      if (whose[v] < 0) theirs = true;
    }
    if (ours && theirs) for (let k = t; k < t + 3; k++) reach.set(one[index[k]], 0);
  }
  const near = new Map<number, readonly number[]>();
  const about = (v: number): readonly number[] => { // the points about a point
    let all = near.get(v);
    if (all) return all;
    const its = new Set<number>();
    for (let f = starts[v]; f < starts[v + 1]; f++) for (let k = faces[f]; k < faces[f] + 3; k++) if (one[index[k]] !== v) its.add(one[index[k]]);
    all = [...its];
    near.set(v, all);
    return all;
  };
  for (let r = 1, edge = [...reach.keys()]; r <= rounds; r++) {
    const next = new Set(edge.flatMap((v) => about(v).filter((u) => !reach.has(u))));
    for (const v of next) reach.set(v, r);
    edge = [...next];
  }
  // each hangs more and more as those about it do, the less the further it is from the seam
  const row = new Map<number, number>(); // those points, and after them the ones about them, that stay as they are
  for (const v of reach.keys()) row.set(v, row.size);
  const those = [...reach.keys()].map(about);
  for (const its of those) for (const u of its) if (!row.has(u)) row.set(u, row.size);
  const all: number[] = []; // the bones that any of them hangs on
  const col = new Int16Array(model.bones.length).fill(-1);
  for (const v of row.keys()) for (let k = v * 4; k < v * 4 + 4; k++) if (weights[k] && col[on[k]] < 0) col[on[k]] = all.push(on[k]) - 1;
  const wide = all.length;
  let hung = new Float64Array(row.size * wide); // by point and bone: how much of the one the other holds
  for (const [v, r] of row) for (let k = v * 4; k < v * 4 + 4; k++) if (weights[k]) hung[r * wide + col[on[k]]] += weights[k] / 255;
  const rows = those.map((its) => Int32Array.from(its, (u) => row.get(u)! * wide));
  const goes = Float64Array.from(reach.values(), (far) => STRAY.gives * (1 - far / (rounds + 1)));
  let next = hung.slice();
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < rows.length; i++) {
      const [o, its, much] = [i * wide, rows[i], goes[i]];
      for (let c = 0; c < wide; c++) next[o + c] = hung[o + c] * (1 - much);
      for (const u of its) for (let c = 0; c < wide; c++) next[o + c] += (hung[u + c] * much) / its.length;
    }
    [hung, next] = [next, hung];
  }
  for (let v = 0; v < verts; v++) {
    if (!reach.has(one[v])) continue;
    const o = row.get(one[v])! * wide;
    hang(lod, v, new Map(all.flatMap((b, c) => (hung[o + c] > 0 ? [[b, hung[o + c]] as const] : []))));
  }
}

/** Each point of `lod` that hangs on the bones `not`, far from their flesh, comes to hang as the points about it hang on the bones `of`. */
function rehang(model: CreatureModel, lod: ModelLod, { of, not }: SkinStray): void {
  const { index, pos, bones: on, weights, verts } = lod;
  const one = placesOf(lod);
  const stray = model.bones.map((b, i) => (not.test(b.name) ? fleshOf(model, i) : null));
  const mine = model.bones.map((b) => of.test(b.name));
  const lone = new Map<number, Map<number, number>>(); // by place: what the points about it hang on
  for (let v = 0; v < verts; v++) {
    if (![0, 1, 2, 3].some((k) => weights[v * 4 + k] && stray[on[v * 4 + k]])) continue;
    const flesh = [0, 1, 2, 3].flatMap((k) => (weights[v * 4 + k] ? stray[on[v * 4 + k]] ?? [] : []));
    if (farFrom(flesh, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]) > STRAY.far * model.height) lone.set(one[v], new Map());
  }
  for (let t = 0; t < index.length; t += 3) {
    const face = [index[t], index[t + 1], index[t + 2]];
    for (const v of face) {
      const by = lone.get(one[v]);
      if (!by) continue;
      for (const u of face) for (let k = 0; k < 4; k++) if (mine[on[u * 4 + k]]) by.set(on[u * 4 + k], (by.get(on[u * 4 + k]) ?? 0) + weights[u * 4 + k]);
    }
  }
  for (let v = 0; v < verts; v++) {
    const by = lone.get(one[v]);
    if (by?.size) hang(lod, v, by);
  }
}

/** Point `v` of `lod` hangs on the four bones that hold it most of `by`, by as much as each does. */
function hang({ bones: on, weights }: ModelLod, v: number, by: Hung): void {
  const four = [...by].sort((x, y) => y[1] - x[1]).slice(0, 4);
  const all = four.reduce((sum, [, w]) => sum + w, 0);
  let sum = 0;
  for (let k = 0; k < 4; k++) {
    on[v * 4 + k] = four[k]?.[0] ?? 0;
    weights[v * 4 + k] = Math.round((255 * (four[k]?.[1] ?? 0)) / all);
    sum += weights[v * 4 + k];
  }
  weights[v * 4] += 255 - sum;
}

/** `model` with the skin that strays let go, its coat hung as cloth (skinCoat.ts), and the foot of a mass hung on lobes of its own (skinSole.ts): what its file holds is changed, once, as it is read. */
export function tidied(model: CreatureModel): CreatureModel {
  const motion = motionOf(model.id);
  if (motion?.coat) coated(model, motion.coat);
  if (motion?.train) trained(model, motion.train);
  for (const stray of motion?.skin ?? []) for (const lod of model.lods) {
    if (stray.lone) rehang(model, lod, stray);
    else if (stray.apart) part(model, lod, stray);
    else letGo(model, lod, stray);
    if (stray.claims) claimed(model, lod, stray);
    if (stray.folds) soften(model, lod, stray, stray.folds);
  }
  if (motion?.toes) toed(model, motion.toes);
  if (motion) for (const lod of model.lods) footed(model, lod, rigOf(model, motion).legs);
  soled(model); // (last: its lobes take what is left over from its feet)
  return model;
}
