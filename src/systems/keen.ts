/**
 * Critical strikes (2026-12-27, asked: "critical strike probabilities for weapons"): now and then a blow of the investigator's, or a shot,
 * finds its mark and weighs more, as often and by as much as the weapon's own `keen` says (data/weapons.ts; the revolver's is in GUN). A
 * horror is not undone by luck: a share of the extra counts on it (KEEN). What decides it is a stream of chance of its own (`Game.luck`),
 * so that no other roll of the game moves for it; a game without one (the tests' arena) deals none. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { KEEN } from '../data/tuning';
import { WEAPONS, type Keen } from '../data/weapons';
import { isHorror, type Game } from './components';
import { takeOpening } from './openings';
import { asSeat, isPilot } from './seats';

/** What a critical strike of `of` weighs on `target`, times the blow. */
export const keenWeight = (g: Game, target: Entity, of: Keen): number => 1 + (of.weight - 1) * (isHorror(g, target) ? KEEN.horror : 1);

/** What chance makes of a blow from `attacker` on `target` with a thing as keen as `of`: 1, or what a critical strike weighs. */
export function keenRoll(g: Game, attacker: Entity, target: Entity, of: Keen): number {
  if (!g.luck || !isPilot(g, attacker) || g.luck() >= of.chance) return 1;
  return keenWeight(g, target, of);
}

/** The same, for the weapon in `attacker`'s hand (1 for anyone but the investigator and a companion). What a limb of his has opened it finds for certain (openings.ts). */
export function keenBlow(g: Game, attacker: Entity, target: Entity): number {
  if (!isPilot(g, attacker)) return 1;
  const { keen } = WEAPONS[asSeat(g, attacker, () => g.player.weapon)];
  return takeOpening(g, target) ? keenWeight(g, target, keen) : keenRoll(g, attacker, target, keen);
}
