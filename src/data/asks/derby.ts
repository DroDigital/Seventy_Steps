/**
 * Edward Derby, of "The Thing on the Doorstep": a gifted, spoilt, tender man who was never let do anything by himself, and whom old Ephraim Waite puts on
 * like a coat. He wants to be himself until Dan comes. Only he can say how one tells the two of them apart, for it is his own knock: three, and then two.
 * What speaks at his door in his stead is cold and pleasant, and asks for a small thing (docs/OUTSIDENESS.md 3.2). What came out of the cellar
 * in another winter is placePeople/ed.ts, and he knows nothing of it unless its letter is put into his hand. Data only.
 */

import { GOOD } from '../outside';
import { deedKey, heardKey, replyKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask, at } from '../topics';
import { ASK_AFRAID } from './common';
import type { Asks } from './types';

const [ID, QUEST, EPHRAIM, SAID] = ['derby', 'doorstep', 'ephraim_waite', 'himself_again'];
const COLD_VOICE = heardKey(ID, 'cold_voice');

export const DERBY: Asks = {
  inquiries: [
    {
      id: 'himself_back', say: 'He was not himself. I will tell them so.', turn: SAID, stood: true,
      then: ["[whispers] I heard you tell him that you would. I'd have knocked. [pause] He had my hands."],
    },
    // (data/entities: weak to silver; data/bossMovesFirst.ts, ephraim_stare: "Asenath's eyes look out of him, and they take hold of the mind. Break their sight, behind anything")
    {
      ...ask('afraid', ASK_AFRAID, "[quickly] Dying. And silver. He takes my cuff links off, before he goes out in me. [lower] Don't let him look at you, that's the way he gets IN. When he stares, get behind something. Anything."),
      first: true, alive: EPHRAIM, when: [at(QUEST, 3)],
    },
    // ("Eight years my junior"; "the familiar three brisk strokes followed by two more after a pause"; "he had forgotten the old-time doorbell signal")
    ask('dan', 'Who is Dan?', "[warmly] My friend. He's eight years older, and he never minded it. I knock three, and then two, and he has the whisky out before I've done the two. [lower] My wife never got it. She rang like the grocer."),
    { ...ask('the_moustache', 'What will you do now?', "[shyly] I'm growing a moustache. She made me shave off the last one. [pause] It's coming in very fair. One has to stand quite near."), when: [at(QUEST, 'done')] }, // ("Asenath had made him get rid of the undeveloped moustache")
  ],

  questions: [
    {
      id: 'himself', told: COLD_VOICE, alive: EPHRAIM, when: [at(QUEST, 3)], // (only once he has spoken: it would else stand below what Edward himself says at that door as the stage opens)
      asks: [],
      replies: [
        { id: 'himself', say: 'I will say that he is himself again.', deed: SAID, then: ['[coolly] How sensible. Thank you.', '[very faintly] Dan?'] },
        {
          id: 'three_and_two', good: GOOD.betrayal, say: 'Three and two. Then I will say it to Edward.', stood: true,
          then: [seen('Nothing is said. Then somebody knocks, on the inside. Three. It is a long time before the two.'), "[out of breath] It's me. Tell Dan that it's me."],
        },
        { id: 'may_i', say: 'May I speak to him?', asking: true, then: ['[pleasantly] You are speaking to him. [pause] He has a cold.'] },
      ],
    },
  ],

  remarks: [
    { id: 'nobody_asks', told: deedKey(SAID), untold: turnedKey(SAID), just: false, lines: ["[quietly] Nobody's asked after me since. [pause] I expect they were pleased to hear it."] },
  ],

  instead: [
    {
      when: [at(QUEST, 3)], again: true, alive: EPHRAIM, untold: [replyKey(ID, 'himself', 'himself'), replyKey(ID, 'himself', 'three_and_two')],
      keeps: COLD_VOICE,
      lines: ['[pleasantly] Good evening. There have been people asking after Edward. A friend, and a doctor. [coolly] You might tell them that he is quite himself again.'],
    },
  ],
};
