/**
 * The tall man where a horror has fallen (2026-12-28; docs/OUTSIDENESS.md 5.4, docs/THE_TALL_MAN.md): the first of each land, and he stands on
 * that ground until he has been spoken with. He has said his thanks, and what he could do for one just then (data/tallMan.ts); now he would like
 * to know one small thing, that anybody would tell him. The answer is the yes. To say no costs nothing and he does not ask again; to ask him who
 * he is leaves it open, and he never says the same twice. What he was told comes back some evenings later (data/tallManEchoes.ts), and no more is
 * ever made of it. Nothing of Meadow Hill's talk is asked here: he has a place for that.
 * In one land he does not say a word, and one can only stand there with him, or not (`Courtesy.silent`).
 */

import { courtesyDeed } from '../deeds';
import { courtesyKey, declinedKey } from '../outsideKeys';
import { COURTESIES, QUITE_RIGHT, WHO_ARE_YOU, WOULD_RATHER_NOT } from '../tallMan';
import type { Asks, Question, Reply } from './types';

/** Of each land the one question, open for as long as one stands there and it has not been answered, either way. Where the answer is somebody else's to give (`of`) it does not stand before they have been met, and he does not come. */
const courtesy = (land: string, i: number): Question => {
  const c = COURTESIES[land]!;
  const no: Omit<Reply, 'id'> = c.no
    ? { say: c.no.say, keeps: declinedKey(land), then: [c.no.then] }
    : { say: WOULD_RATHER_NOT[i % WOULD_RATHER_NOT.length]!, keeps: declinedKey(land), inTurn: true, then: QUITE_RIGHT };
  return {
    id: land, in: land, claimed: true, untold: [courtesyKey(land), declinedKey(land)], ...(c.of && { met: c.of }),
    asks: [c.wants],
    leave: c.silent ? '(I go on.)' : 'I have to go on.', // (he waits: there is no hurry)
    replies: [
      { id: 'told', say: c.tells, deed: courtesyDeed(land), keeps: courtesyKey(land), then: [c.said] },
      { id: 'rather_not', ...no },
      ...(c.silent ? [] : [{ id: 'who', say: 'Who are you?', asking: true, inTurn: true, then: WHO_ARE_YOU } satisfies Reply]),
    ],
  };
};

export const TALL_MAN_HERE: Asks = {
  inquiries: [],
  questions: Object.keys(COURTESIES).map(courtesy),
};
