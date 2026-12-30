/**
 * What a body carries of the blows it has taken (docs/CREATURE_MODELS.md §11; docs/IMPACT.md §7): its wounds, which of them still run, and
 * what a blade has left of it. The same for one that lives, for one that lies slain and for every limb cut from one. Render only.
 */

import type { BloodKind } from '../../data/gore';
import { SKIN_PARTS, SKIN_WOUNDS } from '../shaders/skinRow';
import { createBleeding, type Bleeding } from './modelBleed';
import type { Blow } from './modelBlows';
import type { CreatureModel } from './modelFormat';
import type { Remnant } from './modelSever';

export interface GoreBody {
  readonly model: CreatureModel;
  readonly spilt: BloodKind; // what it bleeds (the simulation may have forgotten it while it still lies there)
  left: Remnant | null; // what a blade has left of it; null: all of it
  kept: boolean; // it is kept on once its creature is forgotten (modelFallen.ts, modelPieces.ts), by whoever drops its mesh
  wounds: Float32Array; // SKIN_WOUNDS.most x (x, y, z, radius, dx, dy, dz, kind)
  born: Float64Array; // when each was made: cloth with a light behind it closes over a cut (modelGleam.ts)
  next: number;
  kick: { bone: number; ax: number; ay: number; az: number; angle: number; speed: number };
  blows: Blow[]; // landed since it was last drawn
  pooled: boolean;
  bleeding: Bleeding; // the wounds that still run
}

export const createGoreBody = (model: CreatureModel, spilt: BloodKind): GoreBody => ({
  model, spilt, left: null, kept: false, wounds: new Float32Array(SKIN_WOUNDS.most * 8), born: new Float64Array(SKIN_WOUNDS.most), next: 0,
  kick: { bone: -1, ax: 1, ay: 0, az: 0, angle: 0, speed: 0 }, blows: [], pooled: false, bleeding: createBleeding(),
});

/** The place of its next wound: the oldest gives way to it, and bleeds no more. */
export function nextWound(b: GoreBody, time: number): number {
  const place = b.next++ % SKIN_WOUNDS.most;
  b.born[place] = time;
  const { leaks } = b.bleeding;
  for (let i = leaks.length - 1; i >= 0; i--) if (leaks[i].wound === place) leaks.splice(i, 1);
  return place;
}

/** Writes its wounds into its row, and a part table that hides nothing (what does hide some of it writes after this). */
export function layGore(b: GoreBody, rows: Float32Array, o: number): void {
  rows.fill(0, o + SKIN_PARTS.at * 4, o + SKIN_PARTS.at * 4 + SKIN_PARTS.most);
  rows.set(b.wounds, o + SKIN_WOUNDS.at * 4);
}
