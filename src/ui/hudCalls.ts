/**
 * What the HUD asks of the hand, as the mind's line has long asked for Laudanum (ui/mindHud.ts `callsForLaudanum`): 2026-12-23, a dose of
 * Reagent when health is low, and a reload when the cylinder is empty, each with its key; and how near the next level is. Pure.
 */

import { HURT, LEVELS } from '../data/tuning';
import type { Game } from '../systems/components';
import { LEVEL_IDS, nextLevelCost } from '../systems/levels';

const moving = (g: Game, move: string): boolean => g.ecs.c.actor.get(g.player.id)?.move === move;

/** Health is under the line the heart is heard at, a dose is left, and none is being taken. */
export function callsForReagent(g: Game): boolean {
  const h = g.ecs.c.health.get(g.player.id);
  return !!h && h.hp > 0 && h.hp < h.max * HURT.low && g.player.reagent > 0 && !moving(g, 'inject');
}

/** The cylinder is empty, there are rounds to fill it, and it is not being filled. */
export const callsForReload = (g: Game): boolean => g.player.ammo === 0 && g.player.rounds + g.player.silver > 0 && !moving(g, 'reload');

/** The share of the cheapest level left to buy that `echoes` would pay for, at most 1; null when every level is bought. */
export function levelShare(g: Pick<Game, 'player'>, echoes: number): number | null {
  const costs = LEVEL_IDS.filter((id) => g.player.levels[id] < LEVELS[id].max).map((id) => nextLevelCost(g, id));
  return costs.length ? Math.min(1, Math.max(0, echoes / Math.min(...costs))) : null;
}
