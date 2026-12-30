/**
 * What a model's death leaves behind (docs/CREATURE_MODELS.md §8, the rule raised for every creature on 2026-12-14 with the Whisperer
 * in Akeley's Chair: its chair, its empty gown, the face and the hands stay where they fell). A recipe's `keeps` (data/schema.ts) names
 * the parts its death leaves. While it dies the body is drawn in two rows: the dying row, with those parts hidden (`-1` in the part
 * table: drawn wholly away, shaders/skin.ts `skinGhost`), which goes and moves as its death has it; and the remains, a row of those parts
 * alone, posed by the same death clip at the body's own place, never gone and never moved by the death (one that sets into stone takes
 * them into it: data/bossDeaths.ts `sets`). They are held once the death is over, until the creature leaves the world (its room is
 * left), and lie as the death ends, though its last frames were never drawn (`settle`). Pure: no Three.js.
 */

import { SKIN_PARTS } from '../shaders/skin';
import type { CreatureModel } from './modelFormat';
import type { Remnant } from './modelSever';

const kept = new WeakMap<CreatureModel, Map<string, Uint8Array>>();

/** For each of the model's parts, 1 where its death leaves it (`keeps`, by name); null when it keeps none it has. */
export function keptParts(model: CreatureModel, keeps: readonly string[] | undefined): Uint8Array | null {
  if (!keeps?.length) return null;
  let byKeeps = kept.get(model);
  if (!byKeeps) kept.set(model, (byKeeps = new Map()));
  const key = keeps.join(',');
  let mask = byKeeps.get(key);
  if (!mask) byKeeps.set(key, (mask = Uint8Array.from(model.parts, (p) => (keeps.includes(p.name) ? 1 : 0))));
  return mask.includes(1) ? mask : null;
}

/**
 * Parts a dying row (`rows` at `o`, `stride` floats, every texel written) into what goes and what stays: the remains are written into
 * `out` (the row's copy, at the body's own place `x, y, z`, never lit by a blow, never gone, with every part but the kept hidden), and
 * the kept parts are hidden in the dying row.
 */
export function splitRemains(rows: Float32Array, o: number, stride: number, keep: Uint8Array, out: Float32Array, x: number, y: number, z: number): void {
  out.set(rows.subarray(o, o + stride));
  out[0] = 0; // (no blow's flash on what is left)
  out[2] = -rows[o + 2]; // (its death takes none of it: how far the rest is gone, under nought, for one that sets into stone, shaders/deathModel.ts deathSet)
  out[12] = x; out[13] = y; out[14] = z; // (where it fell, not where its death carries what goes)
  const at = SKIN_PARTS.at * 4;
  for (let p = 0; p < keep.length && p < SKIN_PARTS.most; p++) {
    if (keep[p]) rows[o + at + p] = -1;
    else out[at + p] = -1;
  }
}

interface Held { model: CreatureModel; skin: string; row: Float32Array; x: number; y: number; z: number; cut?: Remnant | null; drawn: boolean; settled: boolean }

export interface ModelRemains {
  /** The remains of a dying body, as `splitRemains` wrote them this frame (the array is copied); `cut`: what a blade had left of it. */
  hold(id: number, model: CreatureModel, skin: string, row: Float32Array, x: number, y: number, z: number, cut?: Remnant | null): void;
  /** A body drawn this frame as itself, not dying: it leaves nothing (yet). */
  drop(id: number): void;
  /** Each held remains whose body was not drawn dying this frame (its death over): `put` gives it a row (null: none left), and `settle`,
   * once, poses the row held as its death ends: a hitch may have taken the last of the fall. */
  draw(put: (model: CreatureModel, skin: string, x: number, y: number, z: number, cut?: Remnant | null) => { rows: Float32Array; o: number } | null, settle?: (id: number, model: CreatureModel, row: Float32Array) => void): number;
  /** Remains whose creature has left the world go with it. */
  forget(live: ReadonlySet<number>): void;
  readonly size: number;
}

export function createModelRemains(): ModelRemains {
  const held = new Map<number, Held>();
  return {
    hold(id, model, skin, row, x, y, z, cut) {
      const h = held.get(id);
      if (h && h.model === model && h.row.length === row.length) Object.assign(h, { skin, x, y, z, cut, drawn: true, settled: false }).row.set(row);
      else held.set(id, { model, skin, row: row.slice(), x, y, z, cut, drawn: true, settled: false });
    },
    drop(id) {
      held.delete(id);
    },
    draw(put, settle) {
      let n = 0;
      for (const [id, h] of held) {
        if (h.drawn) {
          h.drawn = false; // (drawn with its dying row this frame; held from the next on if no dying row comes)
          continue;
        }
        if (!h.settled) {
          h.settled = true;
          settle?.(id, h.model, h.row);
        }
        const to = put(h.model, h.skin, h.x, h.y, h.z, h.cut);
        if (!to) continue;
        to.rows.set(h.row, to.o);
        n++;
      }
      return n;
    },
    forget(live) {
      for (const id of held.keys()) if (!live.has(id)) held.delete(id);
    },
    get size() {
      return held.size;
    },
  };
}
