/**
 * The weight of a horror's blows. Pure: no Three.js.
 * 2026-11-29 (asked: "the horrors should not scale with player level"): on the first journey a horror strikes with the weight
 * it was tuned to at its standing (data/bossStanding.ts: the levels a person has bought when they meet it), whatever levels
 * the one before it has; its health is the authored health of its form at every level. A later journey's is the same horror at the same
 * standing, hardier and heavier by the journey alone (2026-12-25: a build fixed for all of them had stood in for the standing there).
 */
import { BOSS_STANDING } from '../data/bossStanding';
import type { JourneyProfile } from '../data/ngPlusTuning';
import { BOSS_LEVEL_SCALING } from '../data/tuning';
import { bossRung } from './ngPlus';

/** The first journey: the weight of the levels a person has bought when they meet `id`, fixed; 1 for a horror with no standing. */
export const standingBossDamage = (id: string): number => 1 + BOSS_LEVEL_SCALING.damage * (BOSS_STANDING[id]?.[3] ?? 0);

/** ...and on journey `cycle` (0: the first): the same horror, met at the same standing (measure.ts), and heavier by the journey alone. */
export const journeyBossDamage = (id: string, cycle: number, profile?: JourneyProfile): number => standingBossDamage(id) * bossRung(id, cycle, profile).damage;
