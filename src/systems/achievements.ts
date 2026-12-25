/**
 * Achievements (playtest round 12; data/achievements.ts): which of them the dream has earned as it
 * stands. Read from the game's own state, so a save loaded, or an older one, earns what it holds.
 * Pure: no Three.js.
 */

import { ACHIEVEMENT_IDS, ACHIEVEMENTS, type AchievementGoal, type AchievementId } from '../data/achievements';
import { DOCUMENTS } from '../data/documents';
import { NPCS } from '../data/npcs';
import { WEAPON_IDS } from '../data/weapons';
import type { Game } from './components';
import { levelsBought } from './levels';
import { sealsBroken } from './sealCount';

/** How far a goal that counts something has come, and how far it asks; null for one that is met or is not. `endings`: every ending reached, over every dream (the records'). */
export function goalCount(g: Game, goal: AchievementGoal, endings: number): readonly [have: number, of: number] | null {
  const ow = g.overworld;
  if (!ow) return null;
  if ('slay' in goal) return [goal.slay.filter((id) => ow.slain.has(`boss:${id}`)).length, goal.slay.length];
  if ('signs' in goal) return [ow.discovered.size, goal.signs];
  if ('seals' in goal) return [sealsBroken(g), goal.seals];
  if ('endings' in goal) return [endings, goal.endings];
  if ('reinforced' in goal) return [Math.max(0, ...Object.values(g.player.reinforced)), goal.reinforced];
  if ('level' in goal) return [levelsBought(g) + 1, goal.level];
  if ('journey' in goal) return [g.player.cycle + 1, goal.journey];
  if ('met' in goal) return [NPCS.filter((n) => ow.met.has(n.id)).length, NPCS.length];
  if ('places' in goal) return [ow.places.size, goal.places];
  if ('read' in goal) return [[...ow.read].filter((n) => n in DOCUMENTS).length, goal.read === 'all' ? Object.keys(DOCUMENTS).length : goal.read]; // (what is taken for good is kept there too: a vial, a cache, a weapon)
  if ('beheld' in goal) return [g.mind.seen.size, goal.beheld];
  if ('arms' in goal) return [g.player.arms.length, WEAPON_IDS.length];
  if ('kills' in goal) return [ow.tally.kills, goal.kills];
  return null;
}

/** Whether a goal holds. */
export function goalMet(g: Game, goal: AchievementGoal, endings: number): boolean {
  if ('reach' in goal) return Boolean(g.overworld?.discovered.has(goal.reach));
  if ('ending' in goal) return g.overworld?.ending === goal.ending;
  const count = goalCount(g, goal, endings);
  return count !== null && count[0] >= count[1];
}

/** The achievements earned, of those not yet held. */
export const newlyEarned = (g: Game, held: ReadonlySet<string>, endings: number): AchievementId[] =>
  ACHIEVEMENT_IDS.filter((id) => !held.has(id) && goalMet(g, ACHIEVEMENTS[id].goal, endings));
