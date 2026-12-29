/**
 * What can be put right with somebody that is no matter of their own file (2026-12-28; docs/OUTSIDENESS.md 3.3): "Turn—turn—blackness on every
 * side, but Randolph Carter could turn." The sign on a door is drawn again by the hand that wiped it, and she who had the letter is told whose hand
 * it was. Each is a row that takes its deed back (`Inquiry.turn`): it stands above everything else on the list while the deed stands, is held like
 * an answer, and is gone afterwards; and as nobody's own words are needed for it, what follows is only seen or heard, and presented as no speech.
 * What was said to somebody, or kept from them, is taken back in their own file. Data only.
 */

import { chalkDeed, DEEDS } from '../deeds';
import { seen } from '../speech';
import type { Inquiry } from './types';

/** The sign on a lit door, wherever one can be wiped off (data/deeds.ts): the lamp stands there again the next time one comes. */
const drawnAgain = (who: string): Inquiry => ({
  id: 'draw_again',
  say: 'I wiped the sign from your door. I will draw it again.',
  turn: chalkDeed(who),
  then: [seen('I draw it as it was, and go over it twice. My hand remembers it better than I do.')],
});

/** The letter for the Night Operator (data/questsTallMan.ts). */
const MY_HAND: Inquiry = {
  id: 'my_hand',
  say: 'I brought you that letter. It was my hand. I did not write it.',
  turn: 'at_rest',
  then: [seen('For a while there is no sound behind the door. Then the headset is picked up from the table, and a plug goes home.')],
};

/** What can be put right with somebody beside what stands in their own file. */
export const waysBackOf = (who: string): readonly Inquiry[] => [
  ...(Object.hasOwn(DEEDS, chalkDeed(who)) ? [drawnAgain(who)] : []),
  ...(who === DEEDS[MY_HAND.turn!]?.about ? [MY_HAND] : []),
];
