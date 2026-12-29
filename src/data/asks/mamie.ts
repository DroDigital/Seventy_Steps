/**
 * Mamie Bishop, of "The Dunwich Horror": Earl Sawyer's wife in all but the paper, one of the two who saw Wilbur Whateley in his first month, and the
 * only one his mother ever complained to. Brisk, curious, and not to be impressed; she wants the lamp out up at the farm, and would like to be
 * believed the first time. Only she has it from Lavinia what pulls, under the coat. (What she asks for Lavinia is in placePeople/lavinia.ts.) Data only.
 */

import { deedKey, turnedKey } from '../outsideKeys';
import { ask, at } from '../topics';
import { ASK_AFRAID } from './common';
import type { Asks } from './types';

const [QUEST, WILBUR, EARL] = ['cipher', 'wilbur_whateley', 'quiet_now'];

export const MAMIE: Asks = {
  inquiries: [
    // ("the disarrangement or threatened disarrangement of which always seemed to fill him with anger and alarm"; "They's more abaout him as I knows than I kin tell ye, Mamie".
    // data/bossMovesMiddle.ts: wilbur_draw pulls whoever is within eleven metres toward the feelers, and bursts: "Run from the pull")
    {
      ...ask('afraid', ASK_AFRAID, "[flatly] Dogs. And losing a button. [low voice] Lavinia sewed one on for him with the coat still shut, and something inside took hold of the thread, and PULLED. If you feel that, you run from him. Don't stop to see what's got you."),
      first: true, alive: WILBUR, when: [at(QUEST, 3)],
    },
    // ("the wrong fork at the junction of the Aylesbury pike just beyond Dean's Corners"; "since a certain season of horror all the signboards pointing toward it have been taken down": September, so it was the month after)
    ask('leave', 'Did you never want to get out of Dunwich?', "[wryly] In October, in my good hat. I got as far as Dean's Corners, and they'd taken down the sign that says Dunwich. I thought, well, if I can't find my way back, nobody can blame me. [pause] Then I thought, who's feeding the dog?"),
  ],

  questions: [],

  remarks: [
    // (Earl Sawyer, a grown man, came out of his barn on somebody's word that it was quiet: asks/curtis.ts. He lives)
    { id: 'earl', told: deedKey(EARL), untold: turnedKey(EARL), just: false, lines: ["[gruffly] My Earl's down at Curtis's, and he won't cross the grass to come home. [pause] I sent his pipe over."] },
  ],
};
