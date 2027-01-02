/**
 * The tall man beside the throne (2026-12-28; docs/OUTSIDENESS.md 9.4, docs/THE_TALL_MAN.md): a speaker of his own, so that nothing of Meadow Hill's talk
 * is asked there. To whoever is not far enough along he says why it is not to be (data/tallMan.ts `STILL_HUMAN`). To whoever has gone the whole way,
 * and still has people standing by, he says that there is a list; to whoever has nobody left, or has read it to him, whether they shall go
 * up. The other answer stands beside it always, and is the hardest in the game. Here alone he says what he takes one for: a sleeper.
 *
 * Which of the three he asks follows from what is so at the throne and not from what was answered there once (systems/courtTalk.ts, which also does what each
 * answer is to do): so each stands `anew`, and whoever opened his hand and has come the whole way again is asked again.
 */

import { NAMES } from '../deeds';
import { LEAN } from '../outside';
import { deedKey } from '../outsideKeys';
import { seen } from '../speech';
import type { Asks, Reply } from './types';

/** What stands over what he says there. (The demo has no Court.) */
export const COURT_MAN = { id: __DEMO__ ? '' : 'tall_man_court', name: __DEMO__ ? '' : 'The Tall Man', voice: 'tall_man' } as const;

/**
 * What is seen after `STILL_HUMAN` (2027-01-02): which of it is wanting, by what he looks at. He does not say it, so nobody has to record it: nothing
 * has been seen in the sky; none of the three steps, the Oath, the Name, the Throne, or the first that is not taken; or all three, and a page that is not full.
 */
export const WANTING = {
  sky: __DEMO__ ? '' : seen('He looks up, and waits. I have seen nothing there yet.'),
  oath: __DEMO__ ? '' : seen('He looks at my hand. It has signed nothing yet.'),
  name: __DEMO__ ? '' : seen('He says my name, and I look up. I still answer to it.'),
  throne: __DEMO__ ? '' : seen('He looks at my coat. It is still buttoned. I have not said that I will go with him.'),
  page: __DEMO__ ? '' : seen('He turns my page over. There is still room on it.'),
} as const;

/** He is attended: the ending, and not a word before it. (Held as long as the third step.) */
const GO: Reply = { id: 'attend', say: '(I go with him.)', held: LEAN.throne, ends: 'herald', then: [] };
/** "But Randolph Carter could turn": all three steps struck, everything that has grown falls away, and the way back is as long as the way here. (Held three seconds, and it trembles.) */
const NO = { id: 'no', say: 'No.', held: LEAN.last.other } as const;
const OPENED = seen('I open my hand, and it is only a hand. A long way down something bellows.');

export const TALL_MAN_COURT: Asks = {
  inquiries: [],
  questions: __DEMO__ ? [] : [
    {
      // while there is anybody on the page of those one stood by
      id: 'list', anew: true, from: 5, untold: deedKey(NAMES),
      asks: ['[pleasantly] You have a list. You need only read it to me.'], // (left out: that nobody on it will know one afterwards)
      leave: 'I am still thinking.',
      replies: [
        { id: 'names', say: '(I read him the names.)', held: LEAN.names, shows: 'names', then: [] }, // (no deed of an answer's own. They go out one after another, with a low note each, and the next question opens at once)
        { ...NO, then: [OPENED, '[mildly] Very well. I shall not ask you again.'] },
      ],
    },
    {
      id: 'throne', anew: true, from: 5, told: deedKey(NAMES),
      asks: ['[quietly] Thank you, sleeper. [pause] Shall we go up?'],
      leave: 'I am still thinking.',
      replies: [
        GO,
        { ...NO, then: [OPENED, '[mildly] You had better keep it, then.'] }, // (he gives the names back)
      ],
    },
    {
      // where there never was anybody to name: instead of `list`
      id: 'nobody', anew: true, from: 5, untold: deedKey(NAMES),
      asks: ['[quietly] There is nobody to tell, I think. [pause] Shall we go up?'],
      leave: 'I am still thinking.',
      replies: [GO, { ...NO, then: [OPENED, '[mildly] Very well. I shall not ask you again.'] }],
    },
  ],
};
