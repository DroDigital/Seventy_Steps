/**
 * Ammi Pierce of "The Colour Out of Space", Nahum Gardner's neighbour, a kind, slow old farmer who was the only one to look back at the farm that night,
 * and told nobody for many years. He has never been able to move away, and does not see that this is part of it. He wants somebody to talk with who
 * goes home again afterwards. Only he has seen how it feeds. He judges whoever comes by whether their colours are still their own. What he says of the
 * man at the well stands with that man (placePeople/surveyor.ts, careFolk/surveyor.ts). Data only.
 */

import { GOOD } from '../outside';
import { CONFIDED, deedKey, replyKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask, at } from '../topics';
import { ASK_AFRAID, TAKE_BACK_NOTHING } from './common';
import type { Asks } from './types';

const [ID, QUEST] = ['ammi', 'reservoir'];
const SLEEVE = 'Hold your sleeve up to the glass. Now tell me what colour that is.';
const TOLD_OVER = [seen('I tell him. The sleeve, the glove, the mud on it. He says each of them over after me.'), "[relieved] That's right. That's what they were the last time."];

export const AMMI: Asks = {
  inquiries: [
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: [`[gently] I know it. [pause] ${SLEEVE}`, ...TOLD_OVER] },
    // (systems/signatures/colour.ts, data/bossTuning.ts COLOUR: while it is hurt it mends, and takes the colour out of the world for it; once the world is grey it can mend
    // no more. "Suckin' the life out of everything", and all of it greyish and brittle afterwards)
    { ...ask('afraid', ASK_AFRAID, "[slowly] I never saw it flinch. It FEEDS. It had the grass, and the cows, and what was left of them was grey. [pause] You hurt it, and it'll feed to mend itself, and you'll see the colour go out of things. [firmly] Don't you lose heart. Once it's all grey, there's no more for it to have."), first: true, alive: 'colour_out_of_space', when: [at(QUEST, 3)] },
    // ("Why has he never been able to move away?")
    ask('moving', 'Why did you never move away?', "[mildly] I've a trunk packed. It's been packed since eighty-three. [pause] There was always just the one more thing to see to."),
  ],

  questions: [
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[low] You've been looking up. It gets into the voice. [pause] I'd not ask, only I looked back myself, once. What colour was it?"],
      replies: [
        // ("Nothin' . . . nothin' . . . the colour . . . it burns")
        { id: 'nothing', say: 'There was nothing.', deed: 'nothing_seen', then: ["[slowly] That's what Nahum said. 'Nothing.' He said it twice, before he got to it. [pause] All right."] },
        { id: 'told', good: GOOD.silence, say: 'I could not tell you what colour it was.', keeps: CONFIDED, stood: true, then: [`[heavily] No. You couldn't. [pause] ${SLEEVE}`, ...TOLD_OVER] },
      ],
    },
  ],
};
