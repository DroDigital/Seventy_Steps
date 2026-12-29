/**
 * Joe Czanek, of "The Terrible Old Man": "more than ordinarily tender-hearted", he sat in a covered motor-car in Ship Street with the motor running, and
 * looked at his watch, while his two friends called on a feeble old captain, and it was the old captain who came out. In the tale the tide washes three
 * of them in; here he drove off, and has been sorry ever since, for all of it at once. He wants somebody to have heard him say so. Only he has heard
 * that stick on the walk and taken it for a friend. Data only.
 */

import { chalkDeed } from '../deeds';
import { deedKey, turnedKey } from '../outsideKeys';
import { ask, at } from '../topics';
import { ASK_AFRAID } from './common';
import type { Asks } from './types';

const [ID, QUEST] = ['czanek', 'third_man'];
const LAMP = chalkDeed(ID);

export const CZANEK: Asks = {
  inquiries: [
    // (data/bossMovesFirst.ts, oldman_fog, from half his strength: "A soft tapping of the cane behind you, and he is there, and the cutlasses with him. Turn, and guard."
    // "he sensed a soft tread or tapping on the walk inside the gate")
    {
      ...ask('afraid', ASK_AFRAID, "[hushed] Him? Nothing. [pause] Listen for the stick. I heard it on the walk, tap, tap, and I figured it was Manny, going easy. If you lose sight of him in there and you hear that, he's BEHIND you. Turn round, and get your guard up."),
      first: true, alive: 'terrible_old_man', when: [at(QUEST, 3)],
    },
    ask('the_wait', 'What did you do, while you waited?', "[defensively] I looked at my watch. [pause] I ate Manny's doughnut. He said, don't you touch that, and I figured, he's gonna be rich in ten minutes, what's a doughnut? [quietly] I owe him a nickel. I don't know how you'd get it to him."),
    { ...ask('the_car', 'What is wrong with the car?', "[sheepishly] It runs. I sat in it. I got the key in and everything. [pause] It's an awful big car, for one guy."), when: [at(QUEST, 'done')] },
  ],

  questions: [],

  remarks: [
    { id: 'no_lamp', told: deedKey(LAMP), untold: turnedKey(LAMP), just: false, lines: ["[hushed] The lamp quit, by the door. And there's a motor running, out there. It's mine, I know the knock in it. [pause] I got the key right here."] },
    { id: 'lamp_again', told: turnedKey(LAMP), just: false, lines: ["[exhales] It shut off. The lamp come on, and it shut off. I'm gonna eat something."] },
  ],
};
