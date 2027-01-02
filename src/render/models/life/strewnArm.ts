/**
 * One of the arms a mass has strewn about itself on the ground (strewn.ts; docs/BOSS_MOTION.md): how it is made, measured off the model once,
 * and how what of it is off the ground, between two places that hold it, is brought to its own length again. Pure numbers, no Three.js.
 */

import { STREWN } from '../../../data/motion/strewnTuning';
import type { CreatureModel } from '../modelFormat';

/** Its joints from the body outward, and its end as one more. */
export interface Arm {
  bones: readonly number[];
  long: Float32Array; // how long each link of it is, metres (at rest; strewn.ts has it as its clip draws it out)
  reach: Float32Array; // and all of it as far as each joint
  over: Float32Array; // how high each joint is over the ground where it lies on that
  end: readonly [number, number, number]; // its end, off its last joint, at rest
  way: readonly [left: number, ahead: number]; // which way it lies out from the body, at rest
  from: number; // its first joint among those of all of them (the clocks count so)
}

const TIMES = 12; // a run of it between two holds is brought to its length in no more passes than this
const CLOSE = 4e-5; // of the height: near enough
const HALF = 128; // skin that hangs so much on a bone is its own, of 255

/** The arms of `model` that `which` names, bone by bone. */
export function armsOf(model: CreatureModel, which: RegExp): Arm[] {
  const { bones, height, lods: [skin] } = model;
  const is = bones.map((b) => which.test(b.name));
  const lowest = bones.map((b) => b.at[1]); // the lowest of each one's skin
  const furthest = bones.map(() => ({ far: 0, at: [0, 0, 0] as [number, number, number] })); // and the furthest out from its joint
  for (let v = 0; v < skin.verts; v++) for (let k = 0; k < 4; k++) {
    const b = skin.bones[v * 4 + k];
    if (!is[b] || skin.weights[v * 4 + k] < HALF) continue;
    const [x, y, z] = [skin.pos[v * 3], skin.pos[v * 3 + 1], skin.pos[v * 3 + 2]];
    lowest[b] = Math.min(lowest[b], y);
    const at = bones[b].at;
    const far = Math.hypot(x - at[0], y - at[1], z - at[2]);
    if (far > furthest[b].far) furthest[b] = { far, at: [x - at[0], y - at[1], z - at[2]] };
  }
  let from = 0;
  return bones.flatMap((b, first): Arm[] => {
    if (!is[first] || (b.parent >= 0 && is[b.parent])) return [];
    const list = [first];
    for (let next = first; next >= 0;) {
      next = bones.findIndex((c, i) => is[i] && c.parent === list[list.length - 1]);
      if (next >= 0) list.push(next);
    }
    const n = list.length;
    const end = furthest[list[n - 1]].at;
    const long = new Float32Array(n);
    for (let j = 0; j < n - 1; j++) long[j] = Math.hypot(...bones[list[j + 1]].at.map((c, k) => c - bones[list[j]].at[k]));
    long[n - 1] = Math.hypot(...end);
    const reach = new Float32Array(n + 1);
    for (let j = 0; j < n; j++) reach[j + 1] = reach[j] + long[j];
    const over = new Float32Array(n + 1);
    list.forEach((i, j) => (over[j] = bones[i].at[1] - Math.max(0, lowest[i])));
    over[n] = 0.002 * height;
    const [x, , z] = bones[first].at;
    const out = Math.hypot(x, z) || 1;
    from += n + 1;
    return [{ bones: list, long, reach, over, end, way: [x / out, z / out], from: from - n - 1 }];
  });
}

export const apart = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number): number =>
  Math.hypot(a[i * 3] - b[j * 3], a[i * 3 + 1] - b[j * 3 + 1], a[i * 3 + 2] - b[j * 3 + 2]);

/**
 * Joint `j` of the arm whose joints stand at `at` brought to `long` from joint `i`, the way it is from there; none of it under the ground
 * (`floor`). `before`: the joint on the other side of `i`, off whose way to that it is bent by no more than `most` (less than nought: none).
 */
export function follows(at: Float32Array, before: number, i: number, j: number, long: number, floor: number, most: number): void {
  const [o, u] = [j * 3, i * 3];
  let [x, y, z] = [at[o] - at[u], at[o + 1] - at[u + 1], at[o + 2] - at[u + 2]];
  const n = 1 / (Math.hypot(x, y, z) || 1);
  [x, y, z] = [x * n, y * n, z * n];
  if (before >= 0) {
    const b = before * 3;
    let [ax, ay, az] = [at[u] - at[b], at[u + 1] - at[b + 1], at[u + 2] - at[b + 2]];
    const an = 1 / (Math.hypot(ax, ay, az) || 1);
    [ax, ay, az] = [ax * an, ay * an, az * an];
    const cos = x * ax + y * ay + z * az;
    if (cos < Math.cos(most)) { // (back toward the way it came, in the plane it bends in)
      let [sx, sy, sz] = [x - ax * cos, y - ay * cos, z - az * cos];
      let sn = Math.hypot(sx, sy, sz);
      if (sn < 1e-3) [sx, sy, sz, sn] = [0, 1, 0, 1]; // (straight back: it goes up)
      const [c, s] = [Math.cos(most), Math.sin(most) / sn];
      [x, y, z] = [ax * c + sx * s, ay * c + sy * s, az * c + sz * s];
    }
  }
  [x, y, z] = [x * long, y * long, z * long];
  const least = floor - at[u + 1];
  if (y < least && Math.abs(least) < long) {
    const level = Math.sqrt(long * long - least * least) / (Math.hypot(x, z) || 1);
    [x, y, z] = [x * level, least, z * level];
  }
  [at[o], at[o + 1], at[o + 2]] = [at[u] + x, at[u + 1] + y, at[u + 2] + z];
}

/** How high a run of flesh `long` goes up in an arch over a chord of `far`. */
export const archOf = (long: number, far: number): number => far * Math.sqrt(0.375 * Math.max(0, long / Math.max(1e-3, far) - 1));

/**
 * What of `arm` is off the ground between its joints `a` and `b`, that are held where `at` has them, brought to its length: drawn out as
 * flesh is where the two are further apart than it is long (`is`: so far it is already). `over`: how high each joint of it is over the ground
 * at least; `bent`: how far it may be bent (null: it is not asked). Answers how far it is drawn out now.
 */
export function bridge({ long, reach }: Arm, at: Float32Array, a: number, b: number, over: Float32Array, bent: Float32Array | null, height: number, is = 1, times = TIMES): number {
  const drawn = Math.max(is, (1.0005 * apart(at, a, at, b)) / (reach[b] - reach[a]));
  if (b - a < 2) return drawn;
  for (let k = 0; k < times; k++) {
    for (let j = b - 1; j > a; j--) follows(at, bent && j + 2 <= b ? j + 2 : -1, j + 1, j, long[j] * drawn, over[j], bent ? bent[j + 1] : 0);
    for (let j = a + 1; j < b; j++) follows(at, bent && j - 2 >= a ? j - 2 : -1, j - 1, j, long[j - 1] * drawn, over[j], bent ? bent[j - 1] : 0);
    if (Math.abs(apart(at, b - 1, at, b) - long[b - 1] * drawn) < CLOSE * height) break;
  }
  return drawn;
}

/** The same with what it is too long by thrown up in an arch: so much of it (`bow`) as the arch is higher than the one it has over the chord `was`. */
export function arch(arm: Arm, at: Float32Array, a: number, b: number, was: number): void {
  const all = arm.reach[b] - arm.reach[a];
  const more = STREWN.bow * Math.max(0, archOf(all, apart(at, a, at, b)) - archOf(all, was));
  for (let j = a + 1; j < b; j++) {
    const w = (arm.reach[j] - arm.reach[a]) / all;
    at[j * 3 + 1] += more * 4 * w * (1 - w);
  }
}
