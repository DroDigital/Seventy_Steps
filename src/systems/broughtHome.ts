/**
 * Who is brought home (docs/OUTSIDENESS.md 8.2, V): on the last step of the road of those he stood by, he who falls out of doors is not left lying. Once between two rests, with all his
 * Echoes on him; never out of a horror's court or hall, never from under a roof or the earth, never with somebody in his care (they go back to where they last sat down together: care.ts),
 * and never twice running from the same height, for nobody is there to be jumped off. He wakes at the last Elder Sign, in their midst (midst.ts). Pure: no Three.js.
 */

import { distXZ, type V3 } from '../core/geom';
import { HOME } from '../data/roadsFelt';
import { coveredAt } from '../world/openings';
import { inDungeon } from '../world/terrain';
import { engagedFights } from './bossFight';
import type { Game } from './components';
import { inTheirMidst } from './midst';
import { roadsKept } from './roadsKept';
import { favour } from './standing';

const fetched = new WeakSet<Game>(); // he is on his way home

/** Whether he who has just fallen at `at` is brought home; asked once, as he falls (death.ts), and then so it is. */
export function broughtHome(g: Game, at: V3): boolean {
  if (!favour(g, 'home') || g.care || engagedFights(g).length || inDungeon(at.x, at.z) || coveredAt(at.x, at.y + 1, at.z)) return false;
  const kept = roadsKept(g);
  const height = !!g.player.falling;
  if (kept.home || (height && kept.height && distXZ(kept.height, at) < HOME.sameHeight)) return false;
  kept.home = true;
  if (height) kept.height = { x: Math.round(at.x), z: Math.round(at.z) };
  else delete kept.height;
  fetched.add(g);
  return true;
}

/** Whether he is being fetched: then no candle is asked about. */
export const isFetched = (g: Game): boolean => fetched.has(g);

/** He is at the sign. */
export function wakesAtHome(g: Game): void {
  if (fetched.delete(g)) inTheirMidst(g);
}
