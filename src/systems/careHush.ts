/**
 * The land's own posts along the way of somebody in the investigator's care (2026-12-29; docs/IN_YOUR_CARE.md 5, the fourteenth: no beast of the
 * land wanders in): those that their file names (data/careFolk/types.ts `hush`) are not set down while it is open, and whoever of them stands
 * there already is taken away as soon as nobody can see it. Afterwards they come back, and not before his eyes either. With nobody in care, and
 * nobody who has been, not a line of it runs. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { careOf } from '../data/careFolk';
import type { Game } from './components';
import { unseen } from './placeFolk';

const away = new WeakMap<Game, Set<string>>();

/** Whether the post `id` at `at` is to be left empty now (population.ts). */
export function keptAway(g: Game, id: string, at: XZ): boolean {
  if (g.care && !g.care.over && careOf(g.care.id)?.hush?.includes(id)) {
    (away.get(g) ?? away.set(g, new Set()).get(g)!).add(id);
    return true;
  }
  const kept = away.get(g);
  if (!kept?.has(id)) return false;
  if (!unseen(g, { x: at.x, y: g.world.ground(at.x, at.z), z: at.z }, 2.4)) return true; // (they come back, but not from nowhere)
  kept.delete(id);
  return false;
}

/** Those of them who stood there when it began. One that is in a fight already is fought out. */
export function hushed(g: Game): void {
  const ids = g.care && !g.care.over ? careOf(g.care.id)?.hush : undefined;
  if (!ids || !g.overworld) return;
  const c = g.ecs.c;
  for (const id of ids) {
    const e = g.overworld.alive.get(id);
    const tr = e !== undefined && c.transform.get(e);
    if (e === undefined || !tr || c.dead.has(e) || c.brain.get(e)?.state === 'engage' || !unseen(g, tr.pos, c.body.get(e)?.height ?? 2.4)) continue;
    g.overworld.alive.delete(id);
    g.ecs.despawn(e);
  }
}
