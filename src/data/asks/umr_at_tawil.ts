/**
 * 'Umr at-Tawil, of "Through the Gates of the Silver Key", the Guide and Guardian of the Gate, once he has yielded (docs/OUTSIDENESS.md 9.3): his
 * one question, which he puts anew each time one comes to him, and the two answers to it. To advance is to show him the turnings of the key: he
 * hears nine of them and opens the Gate, or says how many he has heard and sends one back the way one came. Whatever he says is the tale's, or
 * made of it: "If you fear, you need not advance", "Now the Ultimate Gate is ready for your trial", and the Key that is dreamt into the hand
 * ("everything he required be materialised, through concentration"). What he hears is worked out in systems/guide.ts. Data only.
 */

import { ROADS } from '../roads';
import { BOSS_SAY } from '../speechBosses';
import type { Asks } from './types';

/** Whose words these are. */
export const ID = __DEMO__ ? '' : 'umr_at_tawil';

/** What he has heard, by how many of the eight it was: each a recording of its own. */
export const HEARD: readonly string[] = __DEMO__ ? [] : ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'].map((n) => `[calmly] I have heard ${n}.`);
/** ...and what he says after it. */
export const COME_AGAIN = '[patient] There are eight that others know. Go back unharmed the way you came, and come again.';
/** All eight, and not the last. */
export const NOT_THE_NINTH: readonly string[] = ['[calmly] I have heard eight.', '[slowly] The ninth was read from the Key itself, by one who has passed here before you. Ask it of him.'];
/** To a hand that has signed the tall man's book. */
export const SIGNED_HAND = "[gravely] This hand has written in another's book. It will not turn the Key. [pause] You may still go back unharmed the way you came.";
/** All nine. */
export const READY: readonly string[] = ['[calmly] The Key is not with you. The Companions will dream it, and you will find it in your hand.', '[slowly] Now the Ultimate Gate is ready for your trial.'];

/** All that he may answer to the turnings (data/speechLines.ts gathers them; the talk is given what fits: systems/guide.ts `showTurnings`). */
export const TO_THE_TURNINGS: readonly string[] = __DEMO__ ? [] : [...HEARD, COME_AGAIN, ...NOT_THE_NINTH, SIGNED_HAND, ...READY];

export const UMR_AT_TAWIL: Asks = __DEMO__ ? { inquiries: [], questions: [] } : {
  inquiries: [],
  questions: [
    { // (his welcome ends in it: data/strangers.ts)
      id: 'advance', anew: true, asks: [], leave: 'Not yet.',
      replies: [
        { id: 'advance', say: 'I will advance, and I accept you as my Guide.', held: ROADS.held, shows: 'turnings', opens: 'gate', then: [] },
        { id: 'aside', say: 'Stand aside. I am going on.', alive: ID, aside: true, then: [BOSS_SAY[ID]?.fall ?? ''] }, // (it is his fall, and these are the words of it)
      ],
    },
  ],
};
