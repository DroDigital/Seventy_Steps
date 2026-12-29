/**
 * What is written of those in the investigator's care (2026-12-29; docs/IN_YOUR_CARE.md): whether somebody was taken into it, how it ended, and
 * whether they can still be found. It only reads the keys of data/outsideKeys.ts, which are saved with the rest; systems/careLedger.ts writes
 * them. It imports no other system, so that whatever looks for people can ask it (voices, remarks, offers, the map, the leads, the figures).
 */

import { STAYS } from '../data/care';
import { CARE_IDS, type CareId, type LostHow } from '../data/careFolk/types';
import { careKey, gaveKey, keptKey, lostKey } from '../data/outsideKeys';
import type { Game } from './components';

const told = (g: Game, key: string): boolean => !!g.overworld?.told.has(key);

/** Whether they were taken into care: by a held answer, and by nothing else. */
export const careAsked = (g: Game, id: CareId): boolean => told(g, careKey(id, 'asked'));
export const isKept = (g: Game, id: CareId): boolean => told(g, keptKey(id));
export const isLost = (g: Game, id: CareId): boolean => told(g, lostKey(id));
export const isGiven = (g: Game, id: CareId): boolean => told(g, gaveKey(id));

/** Whether it has ended, in one of its three ways. */
export const careOver = (g: Game, id: CareId): boolean => isKept(g, id) || isLost(g, id) || isGiven(g, id);

/** Whoever is in the investigator's care now: one at a time. */
export const careOpen = (g: Game): CareId | null => CARE_IDS.find((id) => careAsked(g, id) && !careOver(g, id)) ?? null;

/** What one did in their last minute (which of the three lines stands in the book). */
export const lostHow = (g: Game, id: CareId): LostHow | null => (['tried', 'away', 'near'] as const).find((how) => told(g, lostKey(id, how))) ?? null;

/** Whether `who` was lost, or given up: nothing they ever said or asked is said or asked any more, and they notice nobody's going. */
export const isGone = (g: Game, who: string): boolean => told(g, lostKey(who)) || told(g, gaveKey(who));

/** Whether they are not to be found any more either. One of the seven is: his body sits where it sat, and is very polite. */
export const isAway = (g: Game, who: string): boolean => isGone(g, who) && !(STAYS as readonly string[]).includes(who);
