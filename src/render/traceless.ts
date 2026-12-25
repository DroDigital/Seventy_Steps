/**
 * Which bodies leave no mark on the world about them (round 83; render only, read-only on the simulation): no wake in the mist
 * (mistWakes.ts), no print in soft ground (creatureTracks.ts), no breath or dust (creatureAir.ts), no footfall heard
 * (audio/creatureSteps.ts, bossFootfalls.ts). One that is not there or not yet roused, hidden, dead, a thing of the effects' own
 * (`fx:`), a flyer (it is not on the ground it would mark), a spectre, one that hangs off the floor (`AFLOAT`, data/creatureSteps.ts), or a form drawn outside the world. An unseen body (the Dunwich
 * Horror, `c.unseen`) is not among them (2026-12-12, the author: it leaves the prints, the crushed ground and the sounds its tale gives
 * it; its footsteps were muted from 2026-12-08). The investigator is not asked about: round 80 lays theirs.
 */

import type { Entity } from '../core/ecs';
import { AFLOAT } from '../data/creatureSteps';
import { hoverOf, isAbsent, isUnroused, type Game } from '../systems/components';
import { defOf } from '../systems/creatures';

export function leavesNone(g: Game, id: Entity): boolean {
  const c = g.ecs.c;
  const model = c.model.get(id);
  if (!model || model.startsWith('fx:') || isAbsent(g, id) || isUnroused(g, id) || c.dead.has(id) || c.brain.get(id)?.state === 'hidden') return true;
  const def = defOf(g, id);
  return hoverOf(c.brain.get(id)) > 0 || def?.sprite?.silhouette === 'spectre' || !!def?.sprite?.outside || (!!def && AFLOAT.has(def.id));
}
