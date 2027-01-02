/**
 * Where no grass stands (2027-01-02): a road, a street, or a place feet have worn, so that something a hand high is seen there (docs/OUTSIDENESS.md 8.4). Pure: no Three.js.
 */

import { chunkContent } from './chunks';
import { roadShare } from './regionPlan';
import { trodden } from './shutInAt';
import { chunkOf } from './worldMap';

export function bareAt(x: number, z: number): boolean {
  const { roads, region } = chunkContent(chunkOf(x), chunkOf(z));
  return roadShare(roads, x, z) > 0.05 || (!!region && trodden(region, x, z));
}

/** Whether there is such ground within `reach` metres. */
export function bareNear(x: number, z: number, reach: number): boolean {
  if (bareAt(x, z)) return true;
  for (let i = 0; i < 16; i++) {
    const [a, r] = [(i * Math.PI) / 4, i < 8 ? reach / 2 : reach];
    if (bareAt(x + Math.sin(a) * r, z + Math.cos(a) * r)) return true;
  }
  return false;
}
