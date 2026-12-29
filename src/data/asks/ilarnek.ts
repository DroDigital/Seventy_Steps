/**
 * A priest of Ilarnek, after "The Doom That Came to Sarnath": the tale's last sentence, a green idol found in the rushes and worshipped at Ilarnek ever
 * since, has become a worried, well-mannered man who has to keep it. He wants dry steps, and he is sorry for everybody, the people of Ib included, which
 * nobody was at Sarnath. Only he has the bricks and the papyrus by heart, and knows which way they all ran. Data only.
 */

import { chalkDeed } from '../deeds';
import { deedKey, turnedKey } from '../outsideKeys';
import { ask, at } from '../topics';
import { ASK_AFRAID } from './common';
import type { Asks } from './types';

const [ID, QUEST, BOKRUG] = ['ilarnek', 'wet_feet', 'bokrug'];
const LAMP = chalkDeed(ID);

export const ILARNEK: Asks = {
  inquiries: [
    // ("all the bronze gates of Sarnath burst open and emptied forth a frenzied throng". data/bossMovesDeep.ts, bokrug_flood: "Roll into it as it comes; no guard holds it")
    {
      ...ask('afraid', ASK_AFRAID, "[apologetically] Nothing, I'm sorry to say. We did ask. [pause] But they all ran away from the water, at Sarnath. When the lake comes up the quay at you, let it get close, and dive in UNDER it. It's over sooner."),
      first: true, alive: BOKRUG, when: [at(QUEST, 3)],
    },
    // ("written on the brick cylinders of Kadatheron"; "bulging eyes, pouting, flabby lips, and curious ears, and were without voice"; "before which they danced horribly when the moon was gibbous")
    ask('ib', 'What were the people of Ib like?', "[gently] Green, and not at all handsome, and they had no voices. It's written on the bricks at Kadatheron. It says too that they danced horribly. [confiding] I've tried the step, with the door shut. One can't do it any other way."),
  ],

  questions: [],

  remarks: [
    { id: 'no_lamp', told: deedKey(LAMP), untold: turnedKey(LAMP), just: false, lines: ['[uneasy] Something has been at the offering bowl, since the lamp went out. It was only figs. [pause] It put the lid back on.'] },
    { id: 'lamp_again', told: turnedKey(LAMP), just: false, lines: ['[relieved] The figs are all there. I counted. [confiding] Well. I had one.'] },
  ],
};
