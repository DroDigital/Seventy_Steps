/**
 * Wounds by the edge (2027-01-02, asked: "bleeding should be induced by sharp weapons, with varying probabilities based on the weapon type"):
 * now and then a blow of the investigator's opens one, as often as the weapon's own `wound` says (data/weapons.ts), more often where it is a heavy
 * one, and always where it is a critical strike or goes into a back turned to it. A wound fills the gauge of bleeding of whoever it is in by so much (afflictions.ts), beside whatever
 * an oil on the blade puts there. What has no blood takes none. Chance is the stream that deals the critical strikes (`Game.luck`, keen.ts): a game
 * without one (the tests' arena) opens none. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { Carried } from '../data/afflictions';
import { WEAPONS, WOUND, type WeaponId, type Wounding } from '../data/weapons';
import { temperOf } from './affinity';
import type { Game } from './components';

/** How often a blow opens a wound, and how much of one: a light blow's, or a heavy one's. */
export function woundOf(weapon: WeaponId, heavy: boolean): Wounding {
  const { chance, load } = WEAPONS[weapon].wound;
  return heavy ? { chance: Math.min(1, chance * WOUND.heavy.chance), load: load * WOUND.heavy.load } : { chance, load };
}

/** What a blow with `weapon`, the move `move`, opens in `target`: undefined where it opens nothing. `sure`: a critical strike, or one into the back. */
export function edgeWound(g: Game, target: Entity, weapon: WeaponId, move: string, sure: boolean): Carried | undefined {
  if (!g.luck) return undefined;
  const { chance, load } = woundOf(weapon, move.startsWith('heavy'));
  if (g.luck() >= chance && !sure) return undefined; // (rolled also where it is sure, so that the stream goes on alike)
  return temperOf(g, target, 'bleed') === 'immune' ? undefined : { kind: 'bleed', load };
}
