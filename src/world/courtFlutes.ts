/**
 * Where the great flutes of the last court stand (its place lays them and marks them `plays`: world/places): for whoever has them heard (render/courtPiping.ts) or asks how far off they are.
 * Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { worldLayout } from './placements';

export interface GreatFlute { readonly n: number; readonly x: number; readonly y: number; readonly z: number; readonly tall: number }
export interface FluteCourt {
  readonly x: number; // the middle of it...
  readonly z: number;
  readonly gate: XZ; // ...and its one gate
  readonly flutes: readonly GreatFlute[]; // by their numbers
}

/** The court of that land that has great flutes; null where there is none. */
export function fluteCourt(region: string): FluteCourt | null {
  for (const a of worldLayout().arenas) {
    if (a.region !== region || !a.house) continue;
    const flutes = (a.house.props ?? []).flatMap((p) => (p.set?.plays?.part === 'flute' ? [{ n: p.set.plays.n, x: p.x, y: p.y, z: p.z, tall: p.h }] : []));
    if (flutes.length) return { x: a.x, z: a.z, gate: { x: a.house.gate.x, z: a.house.gate.z }, flutes: flutes.sort((p, q) => p.n - q.n) };
  }
  return null;
}
