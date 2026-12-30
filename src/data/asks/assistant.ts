/**
 * Herbert West's assistant, of "Herbert West: Reanimator", who gives no name: for seventeen years he held the lamp, and helped, and told himself that
 * it was West. He would like to sleep, and to be asked about it by somebody who will not run. Only he has stood by while a great many dead things
 * learned to keep their feet. He still practises, on whoever is at the door: he has the stethoscope to the wood. Data only.
 */

import { chalkDeed } from '../deeds';
import { GOOD } from '../outside';
import { CONFIDED, deedKey, laidKey, replyKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask, at } from '../topics';
import { ASK_AFRAID, TAKE_BACK_NOTHING } from './common';
import type { Asks } from './types';

const [ID, QUEST] = ['assistant', 'wests_six'];
const LAMP = chalkDeed(ID);
/** The Major's case was set down on his step, and he has let the two of them in (data/placePeople/clapham_lee.ts). */
const STEP = laidKey('black_case', 'step');
const TUBE = seen('A test tube comes out through the letter slot, corked, with an inch of something brown in it.');

export const ASSISTANT: Asks = {
  inquiries: [
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ["[mildly] I know. I didn't write down the stairs.", TUBE, "[quickly] It's brandy. The tube is clean."] },
    // (data/bossMovesFirst.ts: outsider_topple, forty-eight frames of swaying and a long breath before it falls; it turns after whoever only walks round it, and a roll gets clear, but not one begun as it lands)
    { ...ask('afraid', ASK_AFRAID, "[flatly] Its own face. You can't carry a mirror about down there. [pause] It isn't sure of its feet. When it draws a long breath and begins to sway, it's going to FALL on you. It's slow about it. Don't hold it off, get right out from under. [quietly] Ours did the same."), first: true, alive: 'the_outsider', when: [at(QUEST, 3)] },
    // (the tale: he glanced "with a kind of hideous and calculating appraisal at men of especially sensitive brain and especially vigorous physique", and toward the last "he began to look at me that way")
    { ...ask('of_west', 'Were you never afraid of West?', "[dryly] Not while there were others. He'd go over a man with his eyes, the neck and the shoulders, as you would a horse. [pause] [quietly] Toward the last there was nobody in the house but me."), untold: STEP },
    { ...ask('dictates', 'What does he dictate?', "[flatly] Doses. So much to the pound, for a man of such a weight. [pause] He wanted mine, to begin with."), told: STEP },
  ],

  questions: [
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[professionally] Lean on the door a moment. I have the stethoscope to it. [pause] That's a hundred and thirty, and you weren't running. What was it?"],
      replies: [
        { id: 'nothing', say: 'It was the stairs.', deed: 'nothing_seen', then: ["[flatly] The stairs. [pause] Very well. I'll write down the stairs."] },
        { id: 'told', good: GOOD.silence, say: 'There was something in the sky. You will not believe me.', keeps: CONFIDED, stood: true, then: ["[quietly] You've no idea what I believe.", TUBE, "[quickly] It's brandy. The tube is clean. I never used that one."] },
      ],
    },
  ],

  remarks: [
    { id: 'no_lamp', told: deedKey(LAMP), untold: turnedKey(LAMP), just: false, lines: ["[tense] The light's gone out, by the door. I've left the tap running ever since. One hears so much less."] },
    { id: 'lamp_again', told: turnedKey(LAMP), just: false, lines: ["[quietly] I've turned off the tap."] },
  ],

  instead: [ // (he let them in. What he says otherwise begins with four hours' sleep)
    {
      told: STEP, when: [at(QUEST, 'done')],
      lines: [
        "[brightly] No, I haven't slept. West dictates, you see, and somebody must hold the pen.",
        "[lower] You'll be going on to Arkham. The girl at the telephone exchange still has her lamp lit. Ask her not to ring here. [whispers] He gets to it before I do.",
      ],
    },
  ],
};
