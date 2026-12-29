/**
 * Antoine, last of the Comtes de C., of "The Alchemist": he was given his family's paper at twenty-one, and has counted ever since toward an hour
 * that has now gone by. He wants company while he finds out what one does afterwards. Only he has read how each of his house was killed, and so how
 * the man goes about it; and he counts whatever passes his door, the investigator's minutes too. He never raises his voice. Data only.
 */

import { chalkDeed } from '../deeds';
import { GOOD } from '../outside';
import { CONFIDED, deedKey, replyKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask, at } from '../topics';
import { ASK_AFRAID, TAKE_BACK_NOTHING } from './common';
import type { Asks } from './types';

const [ID, QUEST] = ['comte', 'thirty_two'];
const LAMP = chalkDeed(ID);
const ELEVEN = seen('A slip of paper comes out under the door. There are eleven strokes on it, in ink, very even.');

export const COMTE: Asks = {
  inquiries: [
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ["[gently] I did think it was a great deal of breath. I kept your eleven minutes. One doesn't throw such things away.", ELEVEN] },
    // (data/bossMovesFirst.ts: charles_poison, both hands at the throat, which no guard holds and one who steps back is out of; in the tale it is how he killed Robert)
    { ...ask('afraid', ASK_AFRAID, "[dryly] Of dying, I imagine. Nobody ever went to more trouble about it. [pause] He took my ancestor Robert by the throat, and poured poison down him. When he reaches out with BOTH hands, don't try to hold him off. Go backwards. One needn't be polite."), first: true, alive: 'charles_le_sorcier', when: [at(QUEST, 3)] },
    { ...ask('plans', 'What will you do now?', "[wondering] Since I was twenty-one I've read the last chapter first, in case. [amused] It seems that a number of people were introduced earlier on."), when: [at(QUEST, 'done')] },
    ask('pierre', 'Who was Pierre?', "[fondly] He brought me up. He told me that the village children weren't fit company for a Comte, and I was insufferable about it for years. [quietly] In fact they knew about the curse. He was afraid that one of them would tell me."),
  ],

  questions: [
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[lightly] You stood out there for eleven minutes before you knocked. I count, you understand, I can't help it. Were you looking at something?"],
      replies: [
        { id: 'nothing', say: 'At nothing. I was getting my breath.', deed: 'nothing_seen', then: ["[politely] But of course. Eleven minutes of it."] },
        { id: 'told', good: GOOD.silence, say: 'I saw something. I thought that it was one minute.', keeps: CONFIDED, stood: true, then: ["[gently] It was eleven. I have them here. Wait, I'll pass them out to you.", ELEVEN, "[quietly] There. Now they're not lost."] },
      ],
    },
  ],

  remarks: [
    { id: 'no_lamp', told: deedKey(LAMP), untold: turnedKey(LAMP), just: false, lines: ["[lightly] The lamp by my door went out at ten minutes past two. [pause] You see, I've begun again."] },
    { id: 'lamp_again', told: turnedKey(LAMP), just: false, lines: ["[pleased] It's lit. I couldn't tell you since when."] },
  ],
};
