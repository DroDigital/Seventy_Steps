/**
 * The tall man beside the throne (2026-12-28; docs/OUTSIDENESS.md 9.4, docs/THE_TALL_MAN.md): a speaker of his own, so that nothing of Meadow Hill's talk
 * is asked there. To whoever is not far enough along he says why it is not to be (data/tallMan.ts `STILL_HUMAN`). To whoever has gone the whole way,
 * and still has people standing by, he says that there is a list; to whoever has nobody left, or has read it to him, whether they shall go
 * up. The other answer stands beside it always, and is the hardest in the game. Here alone he says what he takes one for: a sleeper.
 *
 * The holds, the names going out one by one, the limbs falling away and the ending itself are the builder's (systems/finale.ts, steps.ts): each reply
 * says beside it what it is to do.
 */

import { NAMES } from '../deeds';
import { deedKey } from '../outsideKeys';
import { seen } from '../speech';
import type { Asks, Reply } from './types';

/** He is attended: the ending, and not a word before it. (`endGame(g, 'herald')`; held as long as the third step.) */
const GO: Reply = { id: 'attend', say: '(I go with him.)', then: [] };
/** "But Randolph Carter could turn": all three steps struck, everything that has grown falls away, and the way back is as long as the way here. (Held three seconds, and it trembles.) */
const OPENED = seen('I open my hand, and it is only a hand. A long way down something bellows.');

export const TALL_MAN_COURT: Asks = {
  inquiries: [],
  questions: __DEMO__ ? [] : [
    {
      // while there is anybody on the page of those one stood by
      id: 'list', from: 5, untold: deedKey(NAMES),
      asks: ['[pleasantly] You have a list. You need only read it to me.'], // (left out: that nobody on it will know one afterwards)
      leave: 'I am still thinking.',
      replies: [
        { id: 'names', say: '(I read him the names.)', then: [] }, // (for the builder: `readNames` of systems/steps.ts, and no deed of an answer's own. Held; they go out on the page one after another, with a low note each. The next question opens at once)
        { id: 'no', say: 'No.', then: [OPENED, '[mildly] Very well. I shall not ask you again.'] },
      ],
    },
    {
      id: 'throne', from: 5, told: deedKey(NAMES),
      asks: ['[quietly] Thank you, sleeper. [pause] Shall we go up?'],
      leave: 'I am still thinking.',
      replies: [
        GO,
        { id: 'no', say: 'No.', then: [OPENED, '[mildly] You had better keep it, then.'] }, // (he gives the names back)
      ],
    },
    {
      // where there never was anybody to name. For the builder: open instead of `list` when the page is empty
      id: 'nobody', from: 5, untold: deedKey(NAMES),
      asks: ['[quietly] There is nobody to tell, I think. [pause] Shall we go up?'],
      leave: 'I am still thinking.',
      replies: [GO, { id: 'no', say: 'No.', then: [OPENED, '[mildly] Very well. I shall not ask you again.'] }],
    },
  ],
};
