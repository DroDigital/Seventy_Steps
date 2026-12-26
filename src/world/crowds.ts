/**
 * The open land's crowds, thinned (2026-12-25; the numbers and the why: data/crowdTuning.ts). The planner lays a camp of three to five, a pair
 * at a dungeon's door, a patrol on the road and a scatter over all of it, each without counting the others; where they came to stand
 * together, or about a place that has a guard of its own, a fight with one was a fight with nine. The posts are gone through in the order
 * they were laid, the camps first, and one that would bring more than the region's `most` within a call of anyone, or twice as many
 * within the reach a fight is carried to, is left out. Every other keeps its id, its kind and its place, and nothing is drawn from the
 * plan's stream. Pure.
 */

import { crowdMost, crowdWeight, CROWD } from '../data/crowdTuning';
import { getEntity } from '../data/registry';
import type { RegionDef } from '../data/regions';
import type { SpawnPoint } from './placements';

/** A post the open land laid, not a place's own guard. */
export const ofTheLand = (s: Pick<SpawnPoint, 'id'>): boolean => s.id.startsWith('p:');

const weightOf = (s: SpawnPoint): number => {
  const def = getEntity(s.entity);
  return def ? crowdWeight(def) : 0;
};

/** Leaves out of `spawns` the land's posts that crowd it. Mutates `spawns`. */
export function thinLand(region: RegionDef, spawns: SpawnPoint[]): void {
  const rings = [{ reach: CROWD.reach, most: crowdMost(region.id) }, { reach: CROWD.wide, most: crowdMost(region.id) * CROWD.wider }];
  const kept: { s: SpawnPoint; weight: number; about: number[] }[] = []; // `about`: the weight within each ring of it, itself among them
  const admit = (s: SpawnPoint, always: boolean): boolean => {
    const weight = weightOf(s);
    const those = rings.map((ring) => kept.filter((k) => Math.hypot(k.s.at.x - s.at.x, k.s.at.z - s.at.z) <= ring.reach));
    const about = those.map((near) => weight + near.reduce((sum, k) => sum + k.weight, 0));
    const crowds = rings.some((ring, i) => about[i]! > ring.most || those[i]!.some((k) => k.about[i]! + weight > ring.most));
    if (!always && crowds) return false;
    those.forEach((near, i) => near.forEach((k) => (k.about[i]! += weight)));
    kept.push({ s, weight, about });
    return true;
  };
  for (const s of spawns) if (!ofTheLand(s)) admit(s, true); // the places' guards stand as they were written
  for (let i = 0; i < spawns.length; i++) if (ofTheLand(spawns[i]!) && !admit(spawns[i]!, false)) spawns.splice(i--, 1);
}
