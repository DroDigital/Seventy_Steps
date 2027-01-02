/**
 * Which points of a body's skin hang on which of its bones, and which of those stand out the furthest (docs/BOSS_MOTION.md; 2027-01-01).
 * Whatever is kept out of the ground or lies on it is felt for by a few points of its skin, and each that asked went over all of that again
 * for every bone of it: a quarter of a second for Cthulhu, as he was made. It is gone over once for a model, and what was found is kept. Pure
 * numbers, no Three.js.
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
  const points = of.length;
  for (let w = 0; w < WAYS.length; w++) { // (every point of the skin, each way there is: nothing is made in here)
    const [x, y, z, long] = WAYS[w];
    let far = -Infinity;
    let at = -1;
    for (let i = 0; i < points; i++) {
      const o = of[i] * 3;
      const d = (x * pos[o] + y * pos[o + 1] + z * pos[o + 2]) / long;
      if (d > far) {
        far = d;
        at = of[i];
      }
    }
    if (at >= 0) out.add(at);
  }
  return [...out];
}

/** A point of the skin, as it is at rest, and the bone it goes with. */
export interface Felt { bone: number; at: readonly [number, number, number] }

const MOSTLY = 128; // of 255: how much of a point of the skin has to hang on a bone to go with it

const ends = new WeakMap<CreatureModel, Map<number, readonly Felt[]>>(); // (the same are asked for by more than one, and another of its kind may come)

/** The furthest points of the skin of `model` that goes with `bone`. */
export function endsOf(model: CreatureModel, bone: number): readonly Felt[] {
  let of = ends.get(model);
  if (!of) ends.set(model, (of = new Map()));
  let all = of.get(bone);
  if (!all) {
    const lod = model.lods[0];
    const mostly = (v: number): boolean => Math.max(lod.weights[v * 4], lod.weights[v * 4 + 1], lod.weights[v * 4 + 2], lod.weights[v * 4 + 3]) >= MOSTLY;
    const skin = (hangsOn(model).get(bone) ?? []).filter(mostly);
    of.set(bone, (all = skin.length ? furthest(model, skin).map((v): Felt => ({ bone, at: [lod.pos[v * 3], lod.pos[v * 3 + 1], lod.pos[v * 3 + 2]] })) : []));
  }
  return all;
}
