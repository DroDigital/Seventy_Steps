/**
 * St. John's friend, who tells "The Hound" and gives no name: two bored young men with a museum under the house, a jade amulet out of a grave in Holland,
 * and one of them dead of it. He is amusing about everything, for whoever is amusing need not listen. He wants quiet, and he misses St. John. Only he
 * has heard it come down. Where he is told that the amulet was not there he hears the dog all the same, at his own door, and doubts his ears. Data only.
 */

import { chalkDeed } from '../deeds';
import { GOOD } from '../outside';
import { CONFIDED, deedKey, replyKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { NEAR_THROUGH } from '../speechShutIns';
import { ask, at } from '../topics';
import { ASK_AFRAID, TAKE_BACK_NOTHING } from './common';
import type { Asks, Question } from './types';

const [ID, QUEST, HOUND, LIE] = ['robber', 'jade_hound', 'the_hound', 'amulet_kept'];
const LAMP = chalkDeed(ID);
const { back: THANKS, done: AFTERWARDS, still: STILL } = NEAR_THROUGH[ID]!;
const WATCHES = "[lightly] Walk down to the corner. I'll put my face to the glass, and watch the roofs for you. If I rap, don't look up.";
const CORNER = seen('The curtain moves aside by a finger. I walk to the corner and back, and he does not rap.');

/** Whether one has it: asked by somebody who has heard the dog come up the street. */
const theJade = (id: string, thanks: readonly string[]): Question => ({
  id, from: 2, when: [at(QUEST, 2)],
  asks: [],
  replies: [
    { id: 'here', good: GOOD.wrong, say: 'I have it here.', closes: QUEST, stood: true, then: thanks },
    { id: 'not_there', say: 'It was not there.', deed: LIE, passes: QUEST, then: ["[slowly] Wasn't it. [pause] Then there's a real dog out tonight. [lightly] How very nice for it."] },
    { id: 'what_is_it', say: 'What was it for?', asking: true, then: ["[dryly] It's a soul, on a string. There's a page about it in a book we had. We were so PLEASED, you know, to recognise it."] },
  ],
});

export const ROBBER: Asks = {
  inquiries: [
    {
      id: 'jade_back', say: 'It was there. I have it here.', turn: LIE, stood: true, gives: { echoes: 1000 },
      then: [seen('I hold it up to the glass. A long way off a dog begins to bark.'), "[very quietly] Yes. [pause] So there is one. I'd got as far as thinking that it was only me."],
    },
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ['[quietly] No. It never is a bat.', WATCHES, CORNER] },
    // (data/bossMovesFirst.ts: hound_dive goes up "past any blade's reach", and "a shot brings it down"; data/entities/named.ts: weak to silver.
    // "The stealthy whirring and flapping of those accursed web-wings")
    { ...ask('afraid', ASK_AFRAID, "[languidly] Nothing that we had in the house. [pause] Mind the wings. When it goes up, it's coming down on YOU, and no sword will reach it up there. So shoot it. Silver, if you have it. [quietly] St. John had a walking-stick."), first: true, alive: HOUND, when: [at(QUEST, 3)] },
    // ("I buried him the next midnight in one of our neglected gardens, and mumbled over his body one of the devilish rituals he had loved in life")
    ask('st_john', 'Who was St. John?', "[warmly] The only person I ever met who was bored by the same things. [pause] I buried him in the garden, at midnight, and read one of those awful rites over him that he was so fond of. [quietly] I kept waiting for him to laugh."),
  ],

  questions: [
    { ...theJade('jade', THANKS), alive: HOUND },
    { ...theJade('jade_late', THANKS.slice(0, STILL)), slain: HOUND }, // (where to look for it, and what for, is past)
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[softly] You stopped twice on the path, to listen. I know that walk. [pause] There wasn't anything, I was listening too. What was it?"],
      replies: [
        { id: 'nothing', say: 'It was only a bat.', deed: 'nothing_seen', then: ['[after a pause] Yes. [lightly] We said bats.'] },
        { id: 'told', good: GOOD.silence, say: 'It was in the sky, and it made no sound at all.', keeps: CONFIDED, stood: true, then: ["[thoughtfully] No sound. Then it's none of mine.", WATCHES, CORNER] },
      ],
    },
  ],

  remarks: [
    { id: 'no_lamp', told: deedKey(LAMP), untold: turnedKey(LAMP), just: false, lines: ['[brightly] My lamp went out, and then there was a scratching, low down on the door. [pause] I called out that nobody was in.'] },
    { id: 'lamp_again', told: turnedKey(LAMP), just: false, lines: ['[lightly] The scratching has stopped. I never did ask who it was.'] },
  ],

  instead: [
    { when: [at(QUEST, 2)], from: 2, leaves: QUEST, lines: ["[hushed] There's been a dog barking ever since you turned into the street. [pause] Have you got it?"] },
    { when: [at(QUEST, 'done')], told: deedKey(LIE), untold: turnedKey(LIE), lines: ["[pleasantly] It had stopped, do you know. I'd had a whole night of nothing. [pause] It's only when you call.", ...AFTERWARDS.slice(1)] },
  ],
};
