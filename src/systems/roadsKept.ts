/**
 * What the two roads have to remember from one save to the next, beside what has been told (2027-01-02; bothRoads.ts): that the dose in his coat has been found since the last rest, that he
 * has been brought home since then and from what height, and how long ago somebody last waited for him. A save from before there was any of it has none, and it begins so. Pure: no Three.js.
 */

import type { Game } from './components';

export interface RoadsKept {
  coat?: boolean; // the dose that was in his coat has been found
  home?: boolean; // he has been brought home
  height?: { x: number; z: number }; // the last time from a fall, and there
  since?: number; // seconds of play since somebody last waited for him by a road
}

export const roadsKept = (g: Game): RoadsKept => (g.overworld!.roads ??= {});

/** Out of a save; undefined where there was none, or it does not read. */
export function roadsFrom(kept: unknown): RoadsKept | undefined {
  const k = kept as RoadsKept | null | undefined;
  if (!k || typeof k !== 'object') return undefined;
  const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
  return {
    ...(k.coat === true && { coat: true }),
    ...(k.home === true && { home: true }),
    ...(num(k.height?.x) && num(k.height?.z) && { height: { x: k.height.x, z: k.height.z } }),
    ...(num(k.since) && k.since >= 0 && { since: Math.round(k.since) }),
  };
}
