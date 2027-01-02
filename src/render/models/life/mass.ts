/**
 * What each bone of a model bears (docs/BOSS_MOTION.md): read once from the volumes its parts are struck by, taken for flesh of one
 * weight. So a blow throws a hand far and a trunk a little, whatever the body, and by its own build. Pure numbers, no Three.js.
 */

import type { CreatureModel } from '../modelFormat';

export interface Masses {
  under: Float32Array; // of the body's whole weight, what each bone bears, itself with it
  turns: Float32Array; // and how hard that is to turn about its joint: of the whole weight times the square of the height (what hangs loose, hair, a tail's end, is left behind by a jolt and weighs nothing against it)
  reach: Float32Array; // and how far the furthest of it is from there, metres at rest
  middle: readonly [number, number, number]; // the middle of all its weight, at rest: what a body that hangs free turns about
}

const LEAST = 2e-5; // of the whole weight: what a bone with no volume of its own is taken for (cloth, a horn)

const known = new WeakMap<CreatureModel, Masses>();

export function massesOf(model: CreatureModel): Masses {
  const had = known.get(model);
  if (had) return had;
  const n = model.bones.length;
  const [own, square, mid] = [new Float64Array(n), new Float64Array(n), new Float64Array(n * 3)];
  let whole = 0;
  for (const part of model.parts) for (const [bone, ax, ay, az, bx, by, bz, r] of part.capsules) {
    const long = Math.hypot(bx - ax, by - ay, bz - az);
    const m = Math.PI * r * r * (long + (4 / 3) * r);
    own[bone] += m;
    square[bone] += m * ((long * long) / 12 + (r * r) / 2);
    [ax + bx, ay + by, az + bz].forEach((v, c) => (mid[bone * 3 + c] += (m * v) / 2));
    whole += m;
  }
  whole ||= 1;
  const middle = [0, 1, 2].map((c) => model.bones.reduce((sum, _, i) => sum + mid[i * 3 + c], 0) / whole) as [number, number, number];
  const span = new Float64Array(n);
  model.bones.forEach((b) => {
    if (b.parent < 0) return;
    const up = model.bones[b.parent].at;
    span[b.parent] = Math.max(span[b.parent], Math.hypot(b.at[0] - up[0], b.at[1] - up[1], b.at[2] - up[2]));
  });
  const [under, turns, reach] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  const height = model.height || 1;
  const loose = new Uint8Array(n);
  for (const { bones } of model.chains) for (const b of bones) loose[b] = 1;
  for (let i = 0; i < n; i++) {
    const least = LEAST * whole;
    const at = model.bones[i].at;
    const m = own[i] + least;
    const its = [0, 1, 2].map((c) => (mid[i * 3 + c] + least * at[c]) / m);
    const about = (square[i] + least * (span[i] / 2) ** 2) / m;
    for (let j = i; j >= 0; j = model.bones[j].parent) {
      const from = model.bones[j].at;
      reach[j] = Math.max(reach[j], Math.hypot(at[0] - from[0], at[1] - from[1], at[2] - from[2]));
      under[j] += m / whole;
      if (!loose[i] || loose[j]) turns[j] += (m * ((its[0] - from[0]) ** 2 + (its[1] - from[1]) ** 2 + (its[2] - from[2]) ** 2 + about)) / (whole * height * height);
    }
  }
  const out = { under, turns, reach, middle };
  known.set(model, out);
  return out;
}
