/**
 * Antoine de Russy of Riverside, of "Medusa's Coil": an old planter with a bad spine and beautiful manners, who buried his boy, his boy's friend and his
 * boy's wife under his own floor in one night and has kept house over them since. He wants somebody to talk to, and would sooner talk of Denis than of
 * her. Only he has seen what she ran from, and only he knows the sound that her hair makes on a stair. Data only.
 */

import { chalkDeed } from '../deeds';
import { deedKey, turnedKey } from '../outsideKeys';
import { ask, at } from '../topics';
import { ASK_AFRAID } from './common';
import type { Asks } from './types';

const [ID, QUEST, GORGON] = ['derussy', 'portrait', 'medusa_gorgon'];
const LAMP = chalkDeed(ID);

export const DERUSSY: Asks = {
  inquiries: [
    // ("I don't wonder she shrieked and ran off when she saw it." data/bossMovesFirst.ts: gorgon_glance, a gaze, held off by whatever stands between; her arena is
    // the burnt house with "a long porch" of pillars "still standing": docs/BOSS_PLACES.md 4)
    {
      ...ask('afraid', ASK_AFRAID, "[dryly] Her own likeness. She saw it the once, and ran screaming. [pause] Well, I've burnt that. But there are columns standing yet, on my grandfather's porch. Keep by one of those, and when she looks for your eyes, step BEHIND it."),
      first: true, alive: GORGON, when: [at(QUEST, 3)],
    },
    // (asked of the house and not of the boy: where she fell before the first knock he has not named him. "all I could do to keep him from running away to the Spanish War when he was eleven!"; "when it came to points of honour. It was in him, I reckon")
    ask('denis', 'What was Riverside like, before the fire?', "[fondly] Noisy, with Denis in it. At eleven he set out for the Spanish War, with a ham and four clean collars. I had him fetched home off the train. [pause] I've gone over that, since. He'd have been quite safe in Cuba."),
  ],

  questions: [],

  remarks: [
    { id: 'no_lamp', told: deedKey(LAMP), untold: turnedKey(LAMP), just: false, lines: ["[apologetically] You find me without a necktie, I'm afraid. The latch has taken to lifting by itself, and I'd nothing else in the house to tie it down with."] },
    { id: 'lamp_again', told: turnedKey(LAMP), just: false, lines: ['[contentedly] I have my necktie on again. One feels the difference.'] },
    // ("a queer noise on the stairs, where the boards are loose"; "a faint, ropy trail through the dust of the floors")
    { id: 'behind_you', from: 3, lines: ["[after a pause] There's a sound comes up the steps a little way behind you. A rope, being drawn over wood. [very quietly] I lay and listened to that for years."] },
  ],
};
