/**
 * How much room a mesh takes that its bones place: told from the row it is drawn with (shaders/skin.ts), so that a picture that does not look its way can
 * leave it out. A frame draws a dozen: the investigator's, the moon's maps, the lantern's, a lamp's six faces. (2026-12-30: whatever a blade had
 * parted stood in every one of them, a hand as well as a body, each at its finest: a hundred draws a frame in a great fight.) Pure: no Three.js.
 */

import { MIND_SLIP } from '../../data/creatureFx';
import { SKIN_BONE, SKIN_HEADER } from '../shaders/skin';
import type { CreatureModel } from './modelFormat';
import { swells } from './modelPose';
import type { Carried } from './modelVerts';

/**
 * The bones that carry a mesh, and by turns `x, y, z, far`: the middle, in the rest pose, of what each carries, and how far from there (metres) the farthest of it lies (not from the bone's
 * joint: a hand's few corners that hang by the shoulder too would take the whole arm's room). `strays`: how far a shape that will not hold goes from there.
 */
export interface Reach { bones: readonly number[]; about: Float32Array; strays: number }

const BLEND = 0.02; // metres: two bones' turns are blended along an arc, a little outside of where either has the flesh

/** The reach of the mesh `carried`, `index` of a body that refuses to hold its shape by `wrong` (shaders/eldritch.ts `writhe`); null for one whose shader moves its flesh by more than its bones do. */
export function reachOf(model: CreatureModel, carried: Readonly<Record<string, Carried>>, index: ArrayLike<number>, wrong = 0): Reach | null {
  if (swells(model) || carried.aMorph0 || model.meta.globes !== undefined || model.meta.whirl !== undefined) return null;
  const [pos, bones, weights] = [carried.position.data, carried.aSkinIndex.data, carried.aSkinWeight.data];
  const n = model.bones.length;
  const [least, most, far] = [new Float32Array(n * 3).fill(Infinity), new Float32Array(n * 3).fill(-Infinity), new Float32Array(n).fill(-1)];
  const every = new Uint8Array(pos.length / 3); // (its faces share their corners)
  for (let t = 0; t < index.length; t++) every[index[t]] = 1;
  for (let v = 0; v < every.length; v++) for (let k = v * 4; every[v] && k < v * 4 + 4; k++) {
    if (!weights[k]) continue;
    for (let c = 0, o = bones[k] * 3; c < 3; c++, o++) {
      const p = pos[v * 3 + c];
      if (p < least[o]) least[o] = p;
      if (p > most[o]) most[o] = p;
    }
  }
  const middle = least.map((l, o) => (l + most[o]) / 2);
  for (let v = 0; v < every.length; v++) for (let k = v * 4; every[v] && k < v * 4 + 4; k++) {
    if (!weights[k]) continue;
    const o = bones[k] * 3;
    const d = Math.hypot(pos[v * 3] - middle[o], pos[v * 3 + 1] - middle[o + 1], pos[v * 3 + 2] - middle[o + 2]);
    if (d > far[bones[k]]) far[bones[k]] = d;
  }
  const of = [...model.bones.keys()].filter((b) => far[b] >= 0);
  const about = Float32Array.from(of.flatMap((b) => [middle[b * 3], middle[b * 3 + 1], middle[b * 3 + 2], far[b]]));
  return { bones: of, about, strays: (0.03 * wrong + 0.09 * 2.5 * Math.max(0, wrong - 0.6)) * model.height };
}

/** A box about bodies: its least corner, then its greatest. Empty until something is laid in it. */
export type Box = [number, number, number, number, number, number];
export const emptyBox = (): Box => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];

const STEP = SKIN_BONE.plain * 4;
/** Widens `box` by the mesh of this `reach`, as the row at `o` of `rows` has it: about the middle of what each bone carries, as far as that goes. */
export function layBounds({ bones, about, strays }: Reach, rows: Float32Array, o: number, box: Box): void {
  const [px, py, pz] = [rows[o + 12], rows[o + 13], rows[o + 14]];
  const slips = BLEND + 0.15 * Math.max(0, rows[o + 3]) * rows[o + 8] + MIND_SLIP.most * rows[o + 11]; // (a band of what was never there slips aside, or of what a failing mind sees)
  for (let i = 0; i < bones.length; i++) {
    const q = o + SKIN_HEADER * 4 + bones[i] * STEP;
    const [x, y, z, w, scale] = [rows[q], rows[q + 1], rows[q + 2], rows[q + 3], rows[q + 7]];
    const [ax, ay, az] = [about[i * 4] * scale, about[i * 4 + 1] * scale, about[i * 4 + 2] * scale];
    const [cx, cy, cz] = [y * az - z * ay + w * ax, z * ax - x * az + w * ay, x * ay - y * ax + w * az]; // q x a + w a
    const r = (about[i * 4 + 3] + strays) * scale + slips;
    const at = [px + rows[q + 4] + ax + 2 * (y * cz - z * cy), py + rows[q + 5] + ay + 2 * (z * cx - x * cz), pz + rows[q + 6] + az + 2 * (x * cy - y * cx)];
    for (let c = 0; c < 3; c++) {
      if (at[c] - r < box[c]) box[c] = at[c] - r;
      if (at[c] + r > box[c + 3]) box[c + 3] = at[c] + r;
    }
  }
}
