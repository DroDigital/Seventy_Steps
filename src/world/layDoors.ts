/**
 * Where the doors a thing can be put under are once the world is made (2026-12-28): the houses their region's plan gave them (layPlan.ts), as
 * shutInAt.ts tells it of those somebody is shut up in. Pure: no Three.js.
 */

import { REGIONS } from '../data/regions';
import type { LayDoorSpot } from './layPlan';
import { laidDoors, planLayDoors } from './layPlan';
import { basePropsOf, regionPlan } from './regionPlan';

export type { LayDoorSpot };

const NONE: readonly LayDoorSpot[] = [];

/** The doors of a realm that things are put under. */
export function layDoorsOf(region: string): readonly LayDoorSpot[] {
  const def = REGIONS.find((r) => r.id === region);
  if (!def) return NONE;
  const plan = regionPlan(def);
  return laidDoors(region) ?? planLayDoors(def, [...basePropsOf(def)], [], plan.civics); // (a plan that has not laid them: the doors are found all the same, though nothing is cleared before them)
}

/** The door `spot` of the thing `thing`, in the realm it is written for. */
export const layDoor = (region: string, thing: string, spot: string): LayDoorSpot | undefined => layDoorsOf(region).find((d) => d.thing === thing && d.id === spot);
