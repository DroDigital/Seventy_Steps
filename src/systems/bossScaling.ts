/**
 * The weight of a horror's blows. Pure: no Three.js.
 * 2026-11-29 (asked: "the horrors should not scale with player level"): on the first journey a horror strikes with the weight
 * it was tuned to at its standing (data/bossStanding.ts: the levels a person has bought when they meet it), whatever levels
 * the one before it has; its health is the authored health of its form at every level. Later journeys keep their fixed reference.
 */
import { BOSS_STANDING } from '../data/bossStanding';
import { JOURNEY_REFERENCE, type JourneyProfile } from '../data/ngPlusTuning';
import { BOSS_LEVEL_SCALING, BOSS_OVERMATCH } from '../data/tuning';
import { healthAt, levelsWorth } from './levelWorth';
import { bossRung } from './ngPlus';

/** How much harder a horror strikes for a body of `levels.vigour` past its standing's (later journeys' fixed reference only). */
export function overmatch(levels: { vigour: number }, id: string | undefined): { damage: number } {
  const standing = id ? BOSS_STANDING[id] : undefined;
  if (!standing) return { damage: 1 };
  const body = healthAt(levels.vigour) / healthAt(standing[0]);
  return { damage: 1 + BOSS_OVERMATCH.share * Math.max(0, body - 1) };
}

/** The weight `levels` bought would put on a horror's blows (the standing's, or a journey's reference; never the investigator's own). */
export const bossDamageScale = (levels: number, over = 1): number => (1 + BOSS_LEVEL_SCALING.damage * levels) * over;

/** The first journey: the weight of the levels a person has bought when they meet `id`, fixed; 1 for a horror with no standing. */
export const standingBossDamage = (id: string): number => bossDamageScale(BOSS_STANDING[id]?.[3] ?? 0);

/** Later journeys use a fixed reference: buying another level does not strengthen their bosses. */
export const journeyBossDamage = (id: string, cycle: number, profile?: JourneyProfile): number =>
  bossDamageScale(levelsWorth(JOURNEY_REFERENCE), overmatch(JOURNEY_REFERENCE, id).damage) * bossRung(id, cycle, profile).damage;
