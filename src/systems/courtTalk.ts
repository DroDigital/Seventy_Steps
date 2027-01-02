/**
 * The talk beside the throne (2027-01-02; docs/OUTSIDENESS.md 9.4, data/asks/tall_man_court.ts): which of his three questions stands, by what is so at that hour, and what each answer
 * does. While anything is wanting for his end he asks nothing (finale.ts has him say so). The names are read once; then, or where there is nobody to name, one goes up with him; and
 * beside each of these stands the other answer, by which the hand is opened: all three steps are struck, the names are had back, and he does not ask for any of it again. He says so, and
 * keeps to it: the three steps can be had from him after that, but it is the investigator who has to speak of them (data/asks/tall_man.ts `reopens`). Pure: no Three.js.
 */

import { COURT_MAN } from '../data/asks/tall_man_court';
import { refused } from '../data/asks/tallManSteps';
import { HELD_COUNT, type HeldWhat } from '../data/held';
import { speakerDef } from '../data/speakers';
import type { Game } from './components';
import { namesRead, openHand } from './outsideness';
import { needs, standing } from './roads';
import { namesOpen, readNames } from './steps';

/** Whether it is he, beside the throne. */
export const atCourt = (who: string): boolean => !!COURT_MAN.id && who === COURT_MAN.id;

/** Whether that one of his questions stands now. */
export function courtAsks(g: Game, question: string): boolean {
  if (needs(g, 'herald').some((n) => n.kind !== 'names')) return false;
  if (question === 'list') return namesOpen(g);
  return question === (namesRead(g) ? 'throne' : 'nobody') && !namesOpen(g);
}

/** What follows from an answer there, besides the ending (answers.ts `Reply.ends`). */
export function courtAnswered(g: Game, reply: string): void {
  if (reply === 'names') readNames(g);
  if (reply === 'no' && openHand(g)) for (const n of [1, 2, 3] as const) g.overworld!.told.add(refused(n));
}

/** The names that are read, as people are called: everybody one stood by, each once. */
export const readAloud = (g: Game): readonly string[] => standing(g).map((id) => speakerDef(id)?.name ?? id);

/** How many low notes fall while that is held. */
export const heldCount = (g: Game, what: HeldWhat): number => (what === 'names' ? Math.max(1, Math.min(HELD_COUNT.names, standing(g).length)) : HELD_COUNT[what]);
