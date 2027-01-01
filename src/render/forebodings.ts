/**
 * What the beasts know of before anybody else does (2027-01-01; docs/FAUNA_REALMS.md): the winged things out of the hills as they come over, the dark that goes across
 * the lights in the wood. Whoever sends such a thing says so here, and where it is; a company that knows of it (data/herds.ts `knows`) has its heads up and to
 * that side while nothing is to be seen there yet, and is gone as it comes. Presentation only. Pure: no Three.js.
 */

import type { V3 } from '../core/geom';
import type { OmenKnown } from '../data/herds';

export interface Omen {
  readonly who: string;
  /** Where it is at a moment; null, once it is over. */
  at(time: number): V3 | null;
}

const abroad = new Set<Omen>();

const MOST = 6; // kept in mind: where nobody lives that asks, they would pile up

export function tellOf(omen: Omen): void {
  abroad.add(omen);
  for (const old of abroad) if (abroad.size > MOST) abroad.delete(old);
}

/** The nearest thing that is abroad of those a company knows of, within the reach it knows it at. */
export function omenBy(x: number, z: number, knows: readonly OmenKnown[], time: number): { at: V3; off: number; flees: number } | undefined {
  let best: { at: V3; off: number; flees: number } | undefined;
  for (const omen of abroad) {
    const at = omen.at(time);
    if (!at) {
      abroad.delete(omen);
      continue;
    }
    const known = knows.find((k) => k.who === omen.who);
    const off = Math.hypot(at.x - x, at.z - z);
    if (known && off < known.hears && off < (best?.off ?? Infinity)) best = { at, off, flees: known.flees };
  }
  return best;
}
