/**
 * Joe Mazurewicz, the loom-fixer on the ground floor of "The Dreams in the Witch House", who prayed aloud while the others slept like logs, and gave
 * Walter Gilman the crucifix. He is not a simple man: he prays loud because it keeps the neighbours awake, and it works. He wants company in it.
 * Only he has lain under that house night after night and heard which of the two in the walls was afraid of what. Data only.
 */

import { GOOD } from '../outside';
import { CONFIDED, deedKey, replyKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask, at } from '../topics';
import { ASK_AFRAID, TAKE_BACK_NOTHING } from './common';
import type { Asks } from './types';

const [ID, QUEST] = ['mazurewicz', 'loom_fixer'];
const PRAYING = seen('He begins, and I come in a word behind him. After a while there is a fist on the wall from the next house. He gets louder.');

export const MAZUREWICZ: Asks = {
  inquiries: [
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ['[gruffly] A song, you tell me. [firmly] Come here to the door. We say one together, and LOUD.', PRAYING] },
    // (data/entities/named.ts: both weak to silver, and `joins`: he keeps in the walls until Keziah Mason has lost half her strength. data/bossMovesFirst.ts: jenkin_hands,
    // the small hands, which no guard holds. In the tale it is she whom the crucifix puts in a panic; he only goes on biting)
    { ...ask('afraid', ASK_AFRAID, "[hushed] A cross, that's for HER. With him I never saw it help. [firmly] So silver, for the two of them. [pause] Him you don't see at first. She has to be losing, then he comes out of the wall. Don't put up your arm to him. He has hands, he holds on."), first: true, alive: ['brown_jenkin', 'keziah_mason'], when: [at(QUEST, 'done')] },
    ask('who_for', 'Whom do you pray for?', "[gruffly] For the house. Desrochers, Choynski, the landlord too, he owes me for two traps. I go up by the stairs, you understand, floor by floor. [quietly] Under the roof I say it quicker."),
  ],

  questions: [
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[hushed] What is it that you say out there? The same words, over and over. [uneasily] I know the prayers. That's not one."],
      replies: [
        { id: 'nothing', say: 'It is only an old song.', deed: 'nothing_seen', then: ["[after a moment] It has no tune. [gruffly] All right. An old song."] },
        { id: 'told', good: GOOD.silence, say: 'I saw something in the sky. I did not know that I was speaking.', keeps: CONFIDED, stood: true, then: ["[gruffly] So we say one together, and LOUD. The neighbours get angry, they stay awake. [pause] You don't need to know the words.", PRAYING] },
      ],
    },
  ],

  remarks: [
    // (the tall man's letter has put the girl on the exchange to sleep: data/questsTallMan.ts)
    { id: 'it_only_rings', told: deedKey('at_rest'), untold: turnedKey('at_rest'), just: false, lines: ["[uneasily] Every night I ring the exchange. She says, 'Good night, Joe.' [pause] Now it only rings."] },
  ],
};
