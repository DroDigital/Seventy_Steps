/**
 * Frank Elwood, of "The Dreams in the Witch House", a poor student who went up one night to ask Walter Gilman about an equation, sat up with him so that
 * he should not walk, and fell asleep. He has not forgiven himself, and he does not sleep. He wants Walter let go. Only he knows that Walter signed,
 * and he will not tell him. He watches: the hill from his window, one's shoes under the door. The man with the book has never a word said of him but
 * that he is tall, and patient, and ahead of one. Data only.
 */

import { chalkDeed } from '../deeds';
import { GOOD } from '../outside';
import { CONFIDED, deedKey, replyKey, stoodKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { NEAR_THROUGH } from '../speechShutIns';
import { ask, at } from '../topics';
import { ASK_AFRAID, TAKE_BACK_NOTHING } from './common';
import type { Asks, Question, Reply } from './types';

const [ID, QUEST, TALL, LIE] = ['elwood', 'black_book', 'black_man', 'kept_leaf'];
const LAMP = chalkDeed(ID);
const { back: THANKS, done: AFTERWARDS, still: STILL } = NEAR_THROUGH[ID]!;
// (Gilman's own notion in the tale: "sprinkling flour on the floor of the corridor to see where his footsteps might lead", and later "within the room as well")
const FLOUR = [seen('An envelope comes out under the door. It has leaked, and my fingers are white.'), "[earnestly] It's flour. Walter put it down in the passage, to see if he'd walked. You want it all round the bed."];

/** Whether one has it: asked by somebody who had been watching it from his window. */
const theLeaf = (id: string, here: Partial<Reply>): Question => ({
  id, from: 2, when: [at(QUEST, 2)],
  asks: [],
  replies: [
    { id: 'here', good: GOOD.betrayal, say: 'Here it is.', closes: QUEST, stood: true, then: THANKS, ...here },
    { id: 'not_there', say: 'It was not there. You can stop looking.', deed: LIE, passes: QUEST, then: ['[bewildered] But I saw it stop. [pause] No. All right. [flatly] I expect that I nodded off.'] },
    { id: 'tell_him', say: 'Will you tell him that he signed?', asking: true, then: ["[quickly] No. He's worked it out that he never did. He has REASONS. [gently] He's awfully pleased with them."] },
  ],
});

export const ELWOOD: Asks = {
  inquiries: [
    {
      id: 'leaf_back', say: 'It was there. I have his name here.', turn: LIE, stood: true, gives: { echoes: 1200 },
      then: ["[slowly] That's how he does his G. [pause] Then I DID see it stop. I was awake.", seen('A stove door clanks. Something in the chimney says a few words, very civilly, and then it is only a fire.')],
    },
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ["[relieved] I'm so glad you said. I stayed up, in case.", ...FLOUR] },
    // (data/bossMovesFirst.ts: blackman_door, "He is waiting ahead of you, where you were going. Turn aside before his hands close". "Ahead was the robed black man")
    { ...ask('afraid', ASK_AFRAID, "[low] Nothing I ever heard of. But Walter tried to run, and he told me how it goes. You look round, and he isn't behind you. He's AHEAD, just where you meant to go, with his hands out. [pause] So turn off. Anywhere, only don't go on."), first: true, alive: TALL, when: [at(QUEST, 3)] },
    // ("I went up to ask" is the tale's: he had come for help with a differential equation)
    ask('equation', 'How did you come to know Gilman?', "[wryly] I went up to ask him about an equation. I've got it out since, all by myself. [pause] [warmly] I haven't told him. He does so like to explain."),
  ],

  questions: [
    { ...theLeaf('leaf', {}), alive: TALL },
    { ...theLeaf('leaf_late', { keeps: replyKey(ID, 'leaf', 'here'), then: THANKS.slice(0, STILL) }), slain: TALL }, // (nobody will want another signature. Gilman sleeps the better for it either way: asks/gilman.ts)
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[uneasily] I can see your shoes, under the door. You've been talking to me, and they've been pointing at the street. [pause] Did something happen?"],
      replies: [
        { id: 'nothing', say: 'No. I was about to go.', deed: 'nothing_seen', then: ["[unhappily] Oh. Right. [pause] I'll stay up for a bit, anyhow."] },
        { id: 'told', good: GOOD.silence, say: 'Something looked at me. I keep turning toward it.', keeps: CONFIDED, stood: true, then: ['[quickly] Wait. Wait there, I have got something for that.', ...FLOUR] },
      ],
    },
  ],

  remarks: [
    { id: 'watch', token: true, told: stoodKey(ID), just: false, lines: ["[awkwardly] Put your hand to the slot. It's my watch. It ticks like a hammer. [pause] Keep it under your pillow. I got as far as the landing, one night, and I could hear that I was going AWAY from it. So I went back."] },
    { id: 'no_lamp', told: deedKey(LAMP), untold: turnedKey(LAMP), just: false, lines: ["[quietly] The lamp's gone out. I've put my chair against the door. [pause] I don't sit in it. I might drop off."] },
    { id: 'lamp_again', told: turnedKey(LAMP), just: false, lines: ["[relieved] It's lit. [pause] I believe I'll sit down."] },
  ],

  instead: [
    { when: [at(QUEST, 2)], from: 2, leaves: QUEST, lines: ["[eagerly] I was at the window. It was going round and round, up there, and then it WASN'T. [pause] Have you got it?"] },
    { when: [at(QUEST, 'done')], told: deedKey(LIE), untold: turnedKey(LIE), lines: ["[tired] Walter came by. He stood about where you're standing, and he couldn't think what he'd come for. [pause] I watched him home. He went round by the hill.", ...AFTERWARDS.slice(1)] },
  ],
};
