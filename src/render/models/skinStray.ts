/**
 * Skin that a model's maker hung in part on a bone it has nothing to do with is let go by that bone (docs/BOSS_MOTION.md; 2026-12-28):
 * Father Dagon's tail hung to its very tip by a quarter on his thighs, so that each step he took dragged it about, and as he crouched its
 * end was drawn out like a sheet. What is let go is told in the body's motion (data/motion, `skin`), so that it holds for whatever file of
 * the model has shipped. Skin near the bone keeps to it, and it is let go little by little from there: there is no seam. And where a limb
 * was made as one with the flank it lay against (Nug's forelegs), the skin between them gives as a fold of loose hide does. And a single
 * point here and there that hangs on what none of those about it know (five of the whisperer's gown, on the ends of its scarf, which drew
 * them out like thorns whenever they swung) hangs as those about it do. Pure numbers, no Three.js.
 */

import { motionOf } from '../../data/motion/bossMotion';
import { STRAY } from '../../data/motion/motionTuning';
import type { SkinStray } from '../../data/motion/motionTypes';
import type { CreatureModel, ModelLod } from './modelFormat';

type Capsule = readonly number[]; // two ends and a radius

/** How far (x, y, z) is from the flesh of the capsules `of`, metres. */
function farFrom(of: readonly Capsule[], x: number, y: number, z: number): number {
  let least = Infinity;
  for (const [ax, ay, az, bx, by, bz, r] of of) {
    const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
    const long = dx * dx + dy * dy + dz * dz;
    const t = long > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / long)) : 0;
    least = Math.min(least, Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - r);
  }
  return Math.max(0, least);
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

/** Lets the skin of `lod` that hangs on the bones `of` go from the bones `not`: what they held goes to the others that hold it, as each does. */
function letGo(model: CreatureModel, lod: ModelLod, { of, not }: SkinStray): void {
  const { bones, height } = model;
  const [mine, stray] = [bones.map((b) => of.test(b.name)), bones.map((b, i) => (not.test(b.name) ? fleshOf(model, i) : null))];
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
      const far = flesh ? farFrom(flesh, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]) / height : 0;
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

/** For each point of `lod` the first that lies in the same place: a seam of the picture parts them, the skin does not. */
function placesOf({ verts, pos }: ModelLod): Int32Array {
  const [one, first] = [new Int32Array(verts), new Map<string, number>()];
  for (let v = 0; v < verts; v++) {
    const key = `${pos[v * 3]},${pos[v * 3 + 1]},${pos[v * 3 + 2]}`;
    const had = first.get(key);
    one[v] = had ?? v;
    if (had === undefined) first.set(key, v);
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
  const whose = (v: number): number => {
    let sum = 0;
    for (let k = 0; k < 4; k++) sum += side[on[v * 4 + k]] * weights[v * 4 + k];
    return Math.sign(sum);
  };
  // the points about each point, and those of the seam: the faces that go from the one to the other
  const about = new Map<number, Set<number>>();
  const reach = new Map<number, number>(); // how many faces off the seam a point is
  for (let t = 0; t < index.length; t += 3) {
    const face = [one[index[t]], one[index[t + 1]], one[index[t + 2]]];
    for (const v of face) {
      const near = about.get(v) ?? new Set<number>();
      about.set(v, near);
      for (const u of face) if (u !== v) near.add(u);
    }
    const sides = face.map(whose);
    if (sides.includes(1) && sides.includes(-1)) for (const v of face) reach.set(v, 0);
  }
  for (let r = 1, edge = [...reach.keys()]; r <= rounds; r++) {
    const next = new Set(edge.flatMap((v) => [...about.get(v)!].filter((u) => !reach.has(u))));
    for (const v of next) reach.set(v, r);
    edge = [...next];
  }
  // each hangs more and more as those about it do, the less the further it is from the seam
  let hung = new Map<number, Hung>();
  for (const v of about.keys()) {
    const by = new Map<number, number>();
    for (let k = 0; k < 4; k++) if (weights[v * 4 + k]) by.set(on[v * 4 + k], (by.get(on[v * 4 + k]) ?? 0) + weights[v * 4 + k] / 255);
    hung.set(v, by);
  }
  for (let r = 0; r < rounds; r++) {
    const next = new Map(hung);
    for (const [v, far] of reach) {
      const much = STRAY.gives * (1 - far / (rounds + 1));
      const by = new Map([...hung.get(v)!].map(([b, w]) => [b, w * (1 - much)]));
      const near = about.get(v)!;
      for (const u of near) for (const [b, w] of hung.get(u)!) by.set(b, (by.get(b) ?? 0) + (w * much) / near.size);
      next.set(v, by);
    }
    hung = next;
  }
  for (let v = 0; v < verts; v++) {
    if (reach.has(one[v])) hang(lod, v, hung.get(one[v])!);
  }
}

/** Each point of `lod` that hangs on the bones `not`, far from their flesh, comes to hang as the points about it hang on the bones `of`. */
function rehang(model: CreatureModel, lod: ModelLod, { of, not }: SkinStray): void {
  const { index, pos, bones: on, weights, verts } = lod;
  const one = placesOf(lod);
  const stray = model.bones.map((b, i) => (not.test(b.name) ? fleshOf(model, i) : null));
  const lone = new Map<number, Map<number, number>>(); // by place: what the points about it hang on
  for (let v = 0; v < verts; v++) {
    const flesh = [0, 1, 2, 3].flatMap((k) => (weights[v * 4 + k] ? stray[on[v * 4 + k]] ?? [] : []));
    if (flesh.length && farFrom(flesh, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]) > STRAY.far * model.height) lone.set(one[v], new Map());
  }
  for (let t = 0; t < index.length; t += 3) {
    const face = [index[t], index[t + 1], index[t + 2]];
    for (const v of face) {
      const by = lone.get(one[v]);
      if (!by) continue;
      for (const u of face) for (let k = 0; k < 4; k++) if (of.test(model.bones[on[u * 4 + k]].name)) by.set(on[u * 4 + k], (by.get(on[u * 4 + k]) ?? 0) + weights[u * 4 + k]);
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

/** `model` with the skin that strays let go: what its file holds is changed, once, as it is read. */
export function tidied(model: CreatureModel): CreatureModel {
  for (const stray of motionOf(model.id)?.skin ?? []) for (const lod of model.lods) {
    if (stray.lone) rehang(model, lod, stray);
    else letGo(model, lod, stray);
    if (stray.folds) soften(model, lod, stray, stray.folds);
  }
  return model;
}
