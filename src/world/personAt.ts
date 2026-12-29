/**
 * Where those who wait stand once the world is made (2026-12-28): the spots their region's plan gave each (world/placePeople.ts), and, for one
 * who stands at several places one after the other, which of them holds now. Where somebody is seen to stand at this moment can lag a little
 * behind that: nobody is taken away under one's eyes (systems/placeFolk.ts `stoodAt`). Pure: no Three.js.
 */

import { regionOfWaiting, waiting } from '../data/placeFolk';
import { REGIONS } from '../data/regions';
import { isAway } from '../systems/careKept';
import type { Game } from '../systems/components';
import { stands } from '../systems/conditions';
import type { PersonSpot } from './placePeople';
import { regionPlan } from './regionPlan';

export type { PersonSpot };

const NONE: readonly PersonSpot[] = [];

/** Every spot of theirs, in the order of their data; none for anybody else. */
export function personSpots(id: string): readonly PersonSpot[] {
  const home = regionOfWaiting(id);
  const region = home && REGIONS.find((r) => r.id === home);
  return region ? regionPlan(region).people.filter((s) => s.id === id) : NONE;
}

/** Where they stand: in this game now, by the first of their places whose conditions hold (none: they are not there); without a game, the first of all. */
export function personSpot(id: string, g?: Game): PersonSpot | undefined {
  const spots = personSpots(id);
  if (!g) return spots[0];
  if (isAway(g, id)) return undefined; // (lost, or given up: data/careFolk/)
  const at = waiting(id)?.at;
  return at && spots.find((s) => stands(g, at[s.n]!));
}

/** Those of a place: every spot at it, whether its conditions hold or not. */
export const peopleOf = (region: string, poi: string): readonly PersonSpot[] => {
  const def = REGIONS.find((r) => r.id === region);
  return def ? regionPlan(def).people.filter((s) => s.poi === poi) : NONE;
};
