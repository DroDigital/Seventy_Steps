/**
 * Which points of a body's skin hang on which of its bones, and which of those stand out the furthest (docs/BOSS_MOTION.md; 2027-01-01).
 * Whatever is kept out of the ground or lies on it is felt for by a few points of its skin, and each that asked went over all of that again
 * for every bone of it: a quarter of a second for Cthulhu, as he was made. It is gone over once for a model. Pure numbers, no Three.js.
 */

import type { CreatureModel } from './modelFormat';

/** Every way there is: along each axis, and between them. */
const WAYS = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z, Math.hypot(x, y, z)] as const))).filter(([, , , long]) => long);

const known = new WeakMap<CreatureModel, ReadonlyMap<number, readonly number[]>>();

/** The points of the skin of `model` by the bone each hangs on more than on any other. */
export function hangsOn(model: CreatureModel): ReadonlyMap<number, readonly number[]> {
  const had = known.get(model);
  if (had) return had;
  const on = new Map<number, number[]>();
  known.set(model, on);
  const lod = model.lods[0];
  if (!lod) return on;
  const { bones, weights, verts } = lod;
  for (let v = 0; v < verts; v++) {
    let most = v * 4;
    for (let k = 1; k < 4; k++) if (weights[v * 4 + k] > weights[most]) most = v * 4 + k;
    const all = on.get(bones[most]);
    if (all) all.push(v);
    else on.set(bones[most], [v]);
  }
  return on;
}

/** Those of the points `of` the skin of `model` that stand out the furthest, one each way there is. */
export function furthest(model: CreatureModel, of: readonly number[]): number[] {
  const { pos } = model.lods[0];
  const out = new Set<number>();
  for (const [x, y, z, long] of WAYS) {
    let [far, at] = [-Infinity, -1];
    for (const v of of) {
      const d = (x * pos[v * 3] + y * pos[v * 3 + 1] + z * pos[v * 3 + 2]) / long;
      if (d > far) [far, at] = [d, v];
    }
    if (at >= 0) out.add(at);
  }
  return [...out];
}
