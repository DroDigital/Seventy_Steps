/**
 * The nephew of Dr. Elihu Whipple, the teller of "The Shunned House": he sat up in that cellar with his uncle, on camp chairs, and ran, and went back next
 * day with a spade. Dry, well brought up, and lonely for one old man; he turns to small belongings when it comes too near. He wants the thing dug out and
 * the yard to grow. Only he has seen what they aimed at it and what they left standing. Data only.
 */

import { ask, at } from '../topics';
import { ASK_AFRAID } from './common';
import type { Asks } from './types';

const [ID, QUEST] = ['shunned_house_entity', 'sixth_carboy'];

export const NEPHEW: Asks = {
  inquiries: [
    // (data/entities: weak to fire and silver; data/bossMovesMiddle.ts, shunned_vapour: "Walk out of it, and stay ahead of it": straight, for a step to the side is caught.
    // "Recognising the bubbling evil as no substance reachable by matter ... and therefore ignoring the flame-thrower which loomed on my left")
    {
      ...ask('afraid', ASK_AFRAID, "[drily] Fire, I think. We'd brought a flame-thrower, and I had it at my left hand, and I switched on the electrical ray. [pause] That did nothing whatever. So take fire to it. And when the mist comes, walk STRAIGHT away. I tried to go round."),
      first: true, alive: ID, when: [at(QUEST, 3)],
    },
    // ("my neglected hat, and the yellowed straw hat of my uncle")
    ask('the_hat', "What have you kept of your uncle's?", "[lightly] His hat. It's straw, and it's gone quite yellow. I gave him a new one every June. [pause] He thanked me, and went out in that."),
    // ("in the composition of inane verses to counteract my mood")
    ask('the_verses', 'How did you get through the night after?', "[embarrassed] I wrote verses, until the vitriol came. 'Acid' and 'placid'. [quietly] He'd have sent them back with the metre put right."),
    // ("The barren old trees in the yard have begun to bear small, sweet apples"; he has just said that he has ordered tulips for it)
    { ...ask('the_yard', 'Has anything come up in that yard?', "[pleased] Not the tulips. But one of the old trees had an apple on it. I went over in my slippers. [pause] I ate it, seeds and all."), when: [at(QUEST, 'done')] },
  ],

  questions: [],
};
