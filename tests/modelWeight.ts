/**
 * How a great body carries its weight (docs/BOSS_WEIGHT.md), read off its model as the game plays it: the bulk that rides each bone, from
 * the skin on it; how fast half of that bulk goes, and the quarter of it that goes fastest; and how hard it comes down. The same measure as
 * tools/creatures/weigh.py, which lays the clips out by it (masses, speeds, falls). Pure: no Three.js.
 */

import type { MoveDef } from '../src/data/moves';
import { WEIGHT } from '../src/data/heft';
import type { CreatureModel, ModelClip } from '../src/render/models/modelFormat';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';
import { covered } from '../src/systems/travel';

export const G = 9.81;
const FALL = 0.1; // a drop of less than this share of its height is no fall

export interface Bulk { share: Float64Array; at: [number, number, number][] } // by bone: its share of the body's bulk, and that bulk's middle at rest

/** Each bone's share of the body's bulk: the volume the skin on it closes about its own middle, or, where it closes none (a wing, a hem), its area by a hide's thickness. */
export function bulkOf(model: CreatureModel): Bulk {
  const lod = model.lods[0];
  const n = model.bones.length;
  const [skin, middle] = [new Float64Array(n), new Float64Array(n * 3)];
  const tris: { share: [number, number][]; m: number[]; normal: number[] }[] = [];
  for (let t = 0; t < lod.tris; t++) {
    const v = [0, 1, 2].map((k) => lod.index[t * 3 + k]);
    const p = v.map((i) => [lod.pos[i * 3], lod.pos[i * 3 + 1], lod.pos[i * 3 + 2]]);
    const [e, f] = [[0, 1, 2].map((k) => p[1][k] - p[0][k]), [0, 1, 2].map((k) => p[2][k] - p[0][k])];
    const normal = [(e[1] * f[2] - e[2] * f[1]) / 2, (e[2] * f[0] - e[0] * f[2]) / 2, (e[0] * f[1] - e[1] * f[0]) / 2];
    const m = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
    const area = Math.hypot(normal[0], normal[1], normal[2]);
    const by = new Map<number, number>();
    for (const i of v) {
      let sum = 0;
      for (let j = 0; j < 4; j++) sum += lod.weights[i * 4 + j];
      for (let j = 0; j < 4; j++) if (lod.weights[i * 4 + j]) by.set(lod.bones[i * 4 + j], (by.get(lod.bones[i * 4 + j]) ?? 0) + lod.weights[i * 4 + j] / sum / 3);
    }
    for (const [b, w] of by) {
      skin[b] += w * area;
      for (let k = 0; k < 3; k++) middle[b * 3 + k] += w * area * m[k];
    }
    tris.push({ share: [...by], m, normal });
  }
  const at = [...skin].map((s, b): [number, number, number] => [middle[b * 3] / Math.max(s, 1e-9), middle[b * 3 + 1] / Math.max(s, 1e-9), middle[b * 3 + 2] / Math.max(s, 1e-9)]);
  const closed = new Float64Array(n);
  for (const { share, m, normal } of tris) for (const [b, w] of share) closed[b] += (w * ((m[0] - at[b][0]) * normal[0] + (m[1] - at[b][1]) * normal[1] + (m[2] - at[b][2]) * normal[2])) / 3;
  const hide = (0.004 * model.height) / WEIGHT.man;
  const bulk = closed.map((v, b) => (skin[b] > 1e-9 ? Math.max(v, hide * skin[b]) : 0));
  const whole = bulk.reduce((a, b) => a + b, 0);
  return { share: bulk.map((v) => v / whole), at };
}

/** Where each bone's bulk is on every frame of a clip, metres in the game (`scale`: the game's body to the model), by frame and bone. */
export function bulkPath(model: CreatureModel, bulk: Bulk, clip: ModelClip, scale: number): Float64Array[] {
  const n = model.bones.length;
  const [pose, scratch, mats] = [createPose(n), createScratch(n), new Float32Array(n * 12)];
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const p = { x: 0, y: 0, z: 0 };
  return Array.from({ length: clip.frames + 1 }, (_, f) => {
    sampleClip(clip, f, pose);
    boneMatrices(model, pose, place, scratch, mats, 0);
    const out = new Float64Array(n * 3);
    for (let b = 0; b < n; b++) {
      if (!bulk.share[b]) continue;
      pointOn(mats, 0, b, bulk.at[b], p);
      out.set([p.x * scale, p.y * scale, p.z * scale], b * 3);
    }
    return out;
  });
}

/** How far ahead of where it began the game has carried the body by frame `f` of `move`, metres. */
export function carriedBy(move: MoveDef, f: number): number {
  const m = move.motion;
  if (!m || m.dir === 'input') return 0;
  return m.distance * (m.dir === 'back' ? -1 : 1) * covered((f - m.window[0]) / (m.window[1] - m.window[0]), m.ease);
}

/** The fastest that all but `rest` of the body's bulk goes, over the ground, at any one frame of a move, m/s. */
export function fastest(path: readonly Float64Array[], share: Float64Array, move: MoveDef, rest: number): number {
  let most = 0;
  for (let f = 0; f + 1 < path.length; f++) {
    const on = carriedBy(move, f + 1) - carriedBy(move, f);
    const rows: [number, number][] = [];
    for (let b = 0; b < share.length; b++) if (share[b]) rows.push([Math.hypot(path[f + 1][b * 3] - path[f][b * 3], path[f + 1][b * 3 + 1] - path[f][b * 3 + 1], path[f + 1][b * 3 + 2] - path[f][b * 3 + 2] + on) * 60, share[b]]);
    most = Math.max(most, passes(rows, rest));
  }
  return most;
}

/** What `rest` of the bulk does not pass, of [value, share] rows. */
function passes(rows: [number, number][], rest: number): number {
  rows.sort((a, b) => a[0] - b[0]);
  let sum = 0;
  for (const [v, s] of rows) if ((sum += s) >= rest - 1e-9) return v;
  return rows.at(-1)?.[0] ?? 0;
}

/** How hard a quarter of its bulk comes down, in g (1: let go): each part from the top of its fall, a fall being a tenth of the body's height or more. */
export function fallsAt(path: readonly Float64Array[], share: Float64Array, height: number): number {
  const rows: [number, number][] = [];
  for (let b = 0; b < share.length; b++) {
    if (!share[b]) continue;
    let [hard, top] = [0, 0];
    for (let f = 1; f < path.length; f++) {
      const y = path[f][b * 3 + 1];
      if (y > path[f - 1][b * 3 + 1] + 1e-9) {
        top = f;
        continue;
      }
      const drop = path[top][b * 3 + 1] - y;
      if (drop > FALL * height) hard = Math.max(hard, (2 * drop) / (G * ((f - top) / 60) ** 2));
    }
    rows.push([hard, share[b]]);
  }
  return passes(rows, 0.75);
}

/** How high the middle of its bulk is on one frame of a path, metres. */
export const middleOf = (at: Float64Array, share: Float64Array): number => share.reduce((sum, s, b) => sum + s * at[b * 3 + 1], 0);

/** Where the whole of its bulk, come down a tenth of the body's height or more, is stopped from `least` of √(gH) within a tenth of a second: [frame, that share]. */
export function stopsOf(path: readonly Float64Array[], share: Float64Array, height: number, least: number): [number, number][] {
  const y = path.map((at) => middleOf(at, share));
  const down = y.slice(1).map((v, f) => ((y[f] - v) * 60) / Math.sqrt(G * height));
  const out: [number, number][] = [];
  let top = 0;
  for (let f = 0; f + 6 < down.length; f++) {
    if (down[f] < 0) top = f + 1;
    if (down[f] < least || down[f + 6] > down[f] * 0.3 || y[top] - y[f + 6] < FALL * height) continue;
    out.push([f, down[f]]);
    f += 6;
  }
  return out;
}
