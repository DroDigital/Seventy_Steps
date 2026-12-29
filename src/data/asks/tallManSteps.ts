/**
 * The three steps of the Tall Man's path, as he asks for them (2026-12-28; docs/OUTSIDENESS.md 3.1, docs/THE_TALL_MAN.md): the Oath on Meadow Hill,
 * where the book is; the Secret Name there or at the corner; the Throne on the hill. Each is open only while it is due (`Reply.step`;
 * systems/answers.ts), is asked once in a journey, and is dropped for a no, wherever it was said: both wordings of it keep the same key. After that
 * only the investigator can speak of it (`Inquiry.reopens`). Data only.
 */

import { heardKey } from '../outsideKeys';
import { seen } from '../speech';
import type { Question } from './types';

/** He was told no, to the step of that number: he does not ask again, here or anywhere. */
export const refused = (n: 1 | 2 | 3): string => heardKey('tall_man', `refused_${n}`);

/** What stands for a no, and the one word he says to it. */
const noes = (n: 1 | 2 | 3): Question['replies'] => [
  { id: 'not_yet', say: 'Not yet.', keeps: refused(n), then: ['[pleasantly] Certainly.'] },
  { id: 'no', say: 'No.', keeps: refused(n), then: ['[evenly] Quite.'] },
];

export const THE_OATH: Question = {
  id: 'oath', again: true, untold: refused(1),
  asks: ['[pleasantly] I believe that I kept your page. It wants a name at the foot. Would you care to?'],
  leave: 'I shall have to think.',
  replies: [
    // (then he says nothing at all, and points: "merely pointed". What he says is said when the cuff has moved)
    { id: 'sign', say: 'I will write it.', step: 1, then: [seen('He says nothing. He points to the page.'), '[pleasantly] Say nothing of it.'] }, // (left out: that he means it to the letter)
    ...noes(1),
  ],
};

export const THE_NAME: Question = {
  id: 'name', again: true, untold: refused(2),
  asks: ['[pleasantly] There is only the name now. It will not take a moment.'], // (left out: that the old one goes brown)
  leave: 'I shall have to think.',
  replies: [
    // (the name itself is told to nobody. That the old one may be kept is so: said three times at a sign it undoes this)
    { id: 'hear', say: 'Tell me what it is.', step: 2, then: [seen('He bends down to my ear. For a moment nothing anywhere makes a sound.'), '[pleasantly] There. You may keep the old one, for letters.'] },
    ...noes(2),
  ],
};

export const THE_THRONE: Question = {
  id: 'throne', again: true, untold: refused(3),
  asks: [
    '[gently] The first was manners, and the second was a name. This one is not undone from here.', // (at the Court itself it is, and he says so to whoever asks him)
    '[quietly] Will you go with me to the throne? When you have said so you may, and until you have said so you may not. [pause] There is no hurry whatever.',
  ],
  leave: 'I shall have to think.',
  replies: [
    { id: 'go', say: 'I will go with you.', step: 3, then: [seen('My coat comes open by itself.'), '[quietly] Thank you. I will go ahead, and say that you are coming.'] }, // (left out: that there is nobody there who could hear it)
    ...noes(3),
  ],
};
