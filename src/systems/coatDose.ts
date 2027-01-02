/**
 * The dose in his coat (docs/OUTSIDENESS.md 8.2, V): on the last step of the road of those he stood by, one of his doses of the Reagent stands on somebody else's shelf; and when the last in
 * the case is gone there is one in his coat, once between two rests. It comes to the same number: he never has fewer over a walk, and sees one fewer until then. Pure: no Three.js.
 */

import { COAT } from '../data/roadsFelt';
import { SIM } from '../data/tuning';
import type { Game } from './components';
import { feel } from './roadsFelt';
import { roadsKept } from './roadsKept';
import { hostId } from './seats';
import { favour } from './standing';

/** How many doses the case holds when it has been filled. */
export const caseHolds = (g: Game): number => g.player.reagentMax - (g.player.id === hostId(g) && favour(g, 'coat') ? 1 : 0);

const empty = new WeakMap<Game, number>(); // frames the case has been empty, his hands free

/** Each step: the last is gone, and there is one more. */
export function coatDose(g: Game): void {
  const p = g.player;
  if (!g.overworld || p.reagent > 0 || p.id !== hostId(g) || !favour(g, 'coat')) return void empty.delete(g);
  if (g.overworld.roads?.coat || g.ecs.c.actor.get(p.id)!.move !== null || (g.ecs.c.health.get(p.id)?.hp ?? 0) <= 0) return;
  const n = (empty.get(g) ?? 0) + 1;
  empty.set(g, n);
  if (n < COAT.finds * SIM.hz) return;
  empty.delete(g);
  roadsKept(g).coat = true;
  p.reagent = 1;
  g.events.emit('RoadSound', { what: 'coat', at: null });
  feel(g, 'coat');
}

/** Call once per game: at a rest and a rising there is one in the coat again; and as the step is taken on, at a rest, the one too many goes to the shelf. */
export function registerCoat(g: Game): void {
  if (!g.overworld) return;
  const again = (): void => {
    if (g.overworld!.roads?.coat) delete g.overworld!.roads.coat;
  };
  g.events.on('Rested', again);
  g.events.on('Respawned', again);
  g.events.on('Stands', () => { // (taken on or lost as he rests: the case was filled a moment before, by the step that stood then)
    g.player.reagent = g.player.kneeling ? caseHolds(g) : Math.min(g.player.reagent, caseHolds(g));
  });
}
