/**
 * The bodies a creature may be drawn as at any moment: that of a later phase of its fight, and the one a mind near breaking is about to see
 * (systems/variantSwap.ts), or to lose. The change is made before the player's eyes, so the pictures the next body wears are sent for while
 * this one is drawn (modelViews.ts). Pure.
 */
import type { Entity } from '../../core/ecs';
import type { EntityDef } from '../../data/schema';
import { getEntity, variantOf } from '../../data/registry';
import type { Game } from '../../systems/components';
import { atOrBelow } from '../../systems/sanity';

export interface Body { asset: string; skin: string }

const bodyIn = (def: EntityDef | undefined, asset = def?.model?.asset): Body[] => (def?.model && asset ? [{ asset, skin: def.model.skin ?? 'base' }] : []);

/** What the creature `id`, now drawn as `def`, may be drawn as next. */
export function nextBodies(g: Game, id: Entity, def: EntityDef): Body[] {
  const [fight, swap] = [g.ecs.c.fight.get(id), g.ecs.c.swap.get(id)];
  const later = fight ? fight.script.phases.slice(fight.phase + 1) : [];
  const next = later.flatMap((p) => (p.asset ? bodyIn(def, p.asset) : []));
  if (!swap) return next;
  if (swap.eldritch) return atOrBelow(g.mind, 'unmoored') || later.length ? next : [...next, ...bodyIn(getEntity(swap.id))];
  const near = later.some((p) => p.eldritch) || (!getEntity(swap.id)?.variantByPhase && atOrBelow(g.mind, 'uneasy'));
  return near ? [...next, ...bodyIn(variantOf(def, 'eldritch'))] : next;
}
