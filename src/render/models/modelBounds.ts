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
 * The bones that carry a mesh, and `ABOUT` numbers for each: the middle, in the rest pose, of what it carries (`x, y, z`), how far from there (metres) the farthest of it lies (not from the
 * bone's joint: a hand's few corners that hang by the shoulder too would take the whole arm's room), and how far it goes along each of the body's three ways. `strays`: how far a shape that will not hold goes from there.
 */
const ABOUT = 7;
export interface Reach { bones: readonly number[]; about: Float32Array; strays: number }

const BLEND = 0.02; // metres: two bones' turns are blended along an arc, a little outside of where either has the flesh

/** The reach of the mesh `carried`, `index` of a body that refuses to hold its shape by `wrong` (shaders/eldritch.ts `writhe`); null for one whose shader moves its flesh by more than its bones do. */
export function reachOf(model: CreatureModel, carried: Readonly<Record<string, Carried>>, index: ArrayLike<number>, wrong = 0): Reach | null {
  if (swells(model) || carried.aMorph0 || model.meta.globes !== undefined || model.meta.whirl !== undefined) return null;
  const [pos, bones, weights] = [carried.position.data, carried.aSkinIndex.data, carried.aSkinWeight.data];
  const n = model.bones.length;
  const [least, most, far] = [new Float32Array(n * 3).fill(Infinity), new Float32Array(n * 3).fill(-Infinity), new Float64Array(n).fill(-1)];
  const seen = new Uint8Array(pos.length / 3); // (its faces share their corners)
  const every = new Uint32Array(seen.length); // the vertices it stands on, each once: a hand that came off has all its body's (flesh.ts)
  let count = 0;
  for (let t = 0; t < index.length; t++) {
    const v = index[t];
    if (seen[v]) continue;
    seen[v] = 1;
    every[count++] = v;
  }
  for (let i = 0; i < count; i++) {
    const v = every[i];
    const x = pos[v * 3];
    const y = pos[v * 3 + 1];
    const z = pos[v * 3 + 2];
    for (let k = v * 4; k < v * 4 + 4; k++) {
      if (!weights[k]) continue;
      const o = bones[k] * 3;
      if (x < least[o]) least[o] = x;
      if (x > most[o]) most[o] = x;
      if (y < least[o + 1]) least[o + 1] = y;
      if (y > most[o + 1]) most[o + 1] = y;
      if (z < least[o + 2]) least[o + 2] = z;
      if (z > most[o + 2]) most[o + 2] = z;
    }
  }
  const middle = least.map((l, o) => (l + most[o]) / 2);
  for (let i = 0; i < count; i++) {
    const v = every[i];
    for (let k = v * 4; k < v * 4 + 4; k++) {
      if (!weights[k]) continue;
      const o = bones[k] * 3;
      const d = (pos[v * 3] - middle[o]) ** 2 + (pos[v * 3 + 1] - middle[o + 1]) ** 2 + (pos[v * 3 + 2] - middle[o + 2]) ** 2; // (its root is taken once to a bone)
      if (d > far[bones[k]]) far[bones[k]] = d;
    }
  }
  const of = [...model.bones.keys()].filter((b) => far[b] >= 0);
  const about = Float32Array.from(of.flatMap((b) => [middle[b * 3], middle[b * 3 + 1], middle[b * 3 + 2], Math.sqrt(far[b]), ...[0, 1, 2].map((c) => (most[b * 3 + c] - least[b * 3 + c]) / 2)]));
  return { bones: of, about, strays: (0.03 * wrong + 0.09 * 2.5 * Math.max(0, wrong - 0.6)) * model.height };
}

/** A box about bodies: its least corner, then its greatest. Empty until something is laid in it. */
export type Box = [number, number, number, number, number, number];
export const emptyBox = (): Box => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];

const STEP = SKIN_BONE.plain * 4;
/**
 * Widens `box` by the mesh of this `reach`, as the row at `o` of `rows` has it: about the middle of what each bone carries, as far as that goes. Each of the world's three ways takes what is
 * less, the ball about it or the block about it, turned with the bone: a few corners far off along an arm widen the room along the arm and not across it.
 */
export function layBounds({ bones, about, strays }: Reach, rows: Float32Array, o: number, box: Box): void {
  const [px, py, pz] = [rows[o + 12], rows[o + 13], rows[o + 14]];
  const slips = BLEND + 0.15 * Math.max(0, rows[o + 3]) * rows[o + 8] + MIND_SLIP.most * rows[o + 11]; // (a band of what was never there slips aside, or of what a failing mind sees)
  for (let i = 0; i < bones.length; i++) {
    const q = o + SKIN_HEADER * 4 + bones[i] * STEP;
    const [x, y, z, w, scale] = [rows[q], rows[q + 1], rows[q + 2], rows[q + 3], rows[q + 7]];
    const [mx, my, mz, far, hx, hy, hz] = about.subarray(i * ABOUT, (i + 1) * ABOUT);
    const [ax, ay, az] = [mx * scale, my * scale, mz * scale];
    const [cx, cy, cz] = [y * az - z * ay + w * ax, z * ax - x * az + w * ay, x * ay - y * ax + w * az]; // q x a + w a
    const at = [px + rows[q + 4] + ax + 2 * (y * cz - z * cy), py + rows[q + 5] + ay + 2 * (z * cx - x * cz), pz + rows[q + 6] + az + 2 * (x * cy - y * cx)];
    const block = [ // (the turn's nine numbers, each without its sign)
      Math.abs(1 - 2 * (y * y + z * z)) * hx + Math.abs(2 * (x * y - w * z)) * hy + Math.abs(2 * (x * z + w * y)) * hz,
      Math.abs(2 * (x * y + w * z)) * hx + Math.abs(1 - 2 * (x * x + z * z)) * hy + Math.abs(2 * (y * z - w * x)) * hz,
      Math.abs(2 * (x * z - w * y)) * hx + Math.abs(2 * (y * z + w * x)) * hy + Math.abs(1 - 2 * (x * x + y * y)) * hz,
    ];
    for (let c = 0; c < 3; c++) {
      const r = (Math.min(far, block[c]) + strays) * scale + slips;
      if (at[c] - r < box[c]) box[c] = at[c] - r;
      if (at[c] + r > box[c + 3]) box[c + 3] = at[c] + r;
    }
  }
}
