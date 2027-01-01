/**
 * What is stacked along a dungeon's walls and can be broken, as the lines of data/breakableStock.ts: read off the pieces as they are drawn
 * (render/siteMeshes.ts `dungeonPieces`). Asked by tools/break_stock.mjs, which writes them, and by the test that holds the two together.
 */

import type { Dungeon } from '../../world/placements';
import type { StockThing } from '../kitItems';
import { dungeonPieces } from '../siteMeshes';

const cm = (v: number): number => Math.round(v * 100) / 100 || 0;

/** A dungeon's things, in the order they are laid, each on a line. */
export function stockLines(d: Dungeon): string[] {
  const job = dungeonPieces(d, []);
  let step = job.next();
  while (!step.done) step = job.next();
  const things = new Set<StockThing>();
  for (const geos of step.value.values()) for (const geo of geos) if (geo.userData.thing) things.add(geo.userData.thing as StockThing);
  return [...things].map((t) => `['${t.form}', ${[t.x, t.y, t.z, t.yaw, t.hx, t.hz, t.h].map(cm).join(', ')}]`);
}
