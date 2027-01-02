/** Who is up and hunting near a place (2027-01-01): what is harmless there goes quiet, or goes (render/wonders, render/herdLife.ts). Read-only on the simulation. */

import type { V3, XZ } from '../core/geom';
import type { Game } from '../systems/components';

/** Where the first is that fights within `reach` metres of a place; none, if nobody does. */
export function hunterBy(g: Game, at: XZ, reach: number): V3 | undefined {
  for (const [id, brain] of g.ecs.c.brain) {
    if (brain.state !== 'engage' || g.ecs.c.dead.has(id)) continue;
    const p = g.ecs.c.transform.get(id)?.pos;
    if (p && Math.hypot(p.x - at.x, p.z - at.z) < reach) return p;
  }
  return undefined;
}
