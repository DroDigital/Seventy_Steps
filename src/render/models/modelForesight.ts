/**
 * The bodies that may be seen at any moment beside a creature that is drawn, or in its place: that of a later phase of its fight, the one a mind
 * near breaking is about to see (systems/variantSwap.ts), or to lose, and those of the servants it calls up while it fights (systems/specials.ts).
 * Each comes before the player's eyes, so the pictures it wears are sent for while the creature as it is stands there (modelViews.ts). Pure.
 */
import type { Entity } from '../../core/ecs';
import type { EntityDef } from '../../data/schema';
import { getEntity, variantOf } from '../../data/registry';
import type { Game } from '../../systems/components';
import { atOrBelow } from '../../systems/sanity';

export interface Body { asset: string; skin: string }

const bodyIn = (def: EntityDef | undefined, asset = def?.model?.asset): Body[] => (def?.model && asset ? [{ asset, skin: def.model.skin ?? 'base' }] : []);

/** Whom the creature `id` calls up while it fights: a horror in any of its phases (one that names none calls another's), another creature its own. */
function servantsOf(g: Game, id: Entity, def: EntityDef): readonly string[] {
  const fight = g.ecs.c.fight.get(id);
  if (fight) return fight.engaged ? fight.script.phases.flatMap((p) => p.summons ?? []) : [];
  return g.ecs.c.brain.get(id)?.state === 'engage' ? def.behavior.summons ?? [] : [];
}

/** The body a servant comes up in, as `spawnCreature` gives it (systems/creatures.ts): its eldritch one to a mind Fractured or lower; and both where that is near. */
function calledUp(g: Game, who: string): Body[] {
  const def = getEntity(who);
  const other = def && !def.variantByPhase && atOrBelow(g.mind, 'uneasy') ? bodyIn(variantOf(def, 'eldritch')) : [];
  return other.length && atOrBelow(g.mind, 'fractured') ? other : [...bodyIn(def), ...other];
}

/** What may be seen next where the creature `id` stands, now drawn as `def`. */
export function nextBodies(g: Game, id: Entity, def: EntityDef): Body[] {
  const [fight, swap] = [g.ecs.c.fight.get(id), g.ecs.c.swap.get(id)];
  const later = fight ? fight.script.phases.slice(fight.phase + 1) : [];
  const servants = [...new Set(servantsOf(g, id, def))].flatMap((who) => calledUp(g, who));
  const next = [...later.flatMap((p) => (p.asset ? bodyIn(def, p.asset) : [])), ...servants];
  if (!swap) return next;
  if (swap.eldritch) return atOrBelow(g.mind, 'unmoored') || later.length ? next : [...next, ...bodyIn(getEntity(swap.id))];
  const near = later.some((p) => p.eldritch) || (!getEntity(swap.id)?.variantByPhase && atOrBelow(g.mind, 'uneasy'));
  return near ? [...next, ...bodyIn(variantOf(def, 'eldritch'))] : next;
}
