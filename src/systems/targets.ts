/** Who can be struck (spec §3B): the bodies a blow, a shot or a pool from one side may touch. Pure: no Three.js. */

import type { Entity } from '../core/ecs';
import { isAbsent, isConcealed, isSheltered, type Combatant, type Game } from './components';
import { GUIDE_SPAWN, parted } from './endings';
import { awaitsIntroduction } from './npcIntroduction';
import { hostId, isCompanion } from './seats';

/** Whether nothing may reach the investigator now: in a cutscene, over an edge (round 54), walked through a boss's fog (round 60: the walk is the fog's, so it is no time to be struck), or sheltered (a dialogue, a trade or a sign's rest is open, or the investigator has just arrived and is at peace, round 88: the world goes on, but no blow lands and no foe keeps its quarrel). */
export const outOfReach = (g: Game): boolean => g.cutscene || isSheltered(g) || !!g.player.falling || !!g.player.fogPass || !!g.player.gatePass;

/**
 * Whether nothing may reach `id` now: the investigator out of reach as above; a companion (coop.ts) while the investigator is in a
 * cutscene or sheltered, and while it rides aboard or is away; anyone else is reachable.
 */
export function beyondReach(g: Game, id: Entity): boolean {
  if (id === hostId(g)) return outOfReach(g);
  if (!isCompanion(g, id)) return false;
  const c = g.coop!;
  return g.cutscene || isSheltered(g) || c.aboard || c.away > 0;
}

/** Who a blow from `faction` can touch: living, present, unconcealed combatants of the other side with a body. Hallucinations and the investigator touch only each other. */
export function hostiles(g: Game, faction: Combatant['faction'] | undefined, conjured: boolean, byPlayer: boolean): Entity[] {
  const { combatant, health, body, phantom, fight } = g.ecs.c;
  const out: Entity[] = [];
  for (const [t, c] of combatant) {
    if (c.faction === faction || beyondReach(g, t) || awaitsIntroduction(g, t)) continue; // (nothing in the room can reach a body that has gone over an edge, round 54, or one in the fog, round 60)
    if (isAbsent(g, t) || !body.has(t) || isConcealed(g, t)) continue;
    if (phantom.has(t) ? !byPlayer : conjured && t !== g.player.id) continue;
    const f = fight.get(t);
    if (f && parted(g, f.id) && (!byPlayer || isSheltered(g) || g.overworld!.slain.has(GUIDE_SPAWN))) continue; // (the Guide, once he has yielded: only the investigator's own hand can still strike him down, never in a talk, and never a second time)
    if ((health.get(t)?.hp ?? 0) > 0) out.push(t);
  }
  return out;
}

export const targetsOf = (g: Game, id: Entity): Entity[] => hostiles(g, g.ecs.c.combatant.get(id)?.faction, g.ecs.c.phantom.has(id), id === g.player.id);

/**
 * `list` walked one by one, skipping whoever has gone by the time their turn comes (playtest round 24): a blow
 * that kills a boss clears its decoys and summons at once (bossFight.ts), and a loop that strikes
 * several bodies in a step came to one of them with no body left to read. A joining boss may also
 * have died with its leader since this list was built; it must not be struck and paid for twice.
 */
export function* live(g: Game, list: readonly Entity[]): Generator<Entity, void, undefined> {
  const { transform, body, health } = g.ecs.c;
  for (const t of list) if (transform.has(t) && body.has(t) && (health.get(t)?.hp ?? 0) > 0) yield t;
}
