/**
 * The widow of Captain Orne, of "The Horror at Martin's Beach": he caught a thing with one eye and six toes and charged admission, and its mother came
 * for it. The tale has no wife in it. Flat, sensible, a housekeeper, and very tired; she speaks of her husband as of a man who will not listen.
 * She wants one night's sleep. Only she has thought about what took hold of them, and how. Data only.
 */

import { ask, at } from '../topics';
import { ASK_AFRAID } from './common';
import type { Asks } from './types';

const QUEST = 'the_rope';

export const WIDOW: Asks = {
  inquiries: [
    // (data/bossMovesMiddle.ts, martin_rope: a grab at two and a half metres and more, 32 frames. No guard holds a grab; when it was tried, a step to the side was caught, and a roll
    // as it comes was clear. It has no weakness)
    {
      ...ask('afraid', ASK_AFRAID, "[flatly] Nothing. She's somebody's mother. [pause] When that rope comes, don't put your hands up. That's how it got the men. And it's no good stepping aside, it FINDS you. You roll, the moment it comes."),
      first: true, alive: 'martins_beach_horror', when: [at(QUEST, 2)],
    },
    // ("rudimentary forelegs and six-toed feet in place of pectoral fins"; "Capt. Orne, with typical Yankee shrewdness")
    ask('the_toes', 'Did he know what he had caught?', "[flatly] I looked it over, the day they brought it in. I said, James, it's got six toes. A fish hasn't got TOES. [pause] He said no, and that's what they'll pay for."),
    { ...ask('under_the_bed', 'What do you keep under your bed?', "[sharply] Who told you that? [pause] It came in with the tide. It's the hotel's, and they've never sent to ask for it. I'd put it on the stove, only it won't dry."), when: [at('doorstep', 'done')], met: 'derby' }, // (he tells of it when he sends one here; "an air-cushion, which with its attached coil of rope lay always at hand", the Wavecrest Inn's, and "the efforts made by the fashionable Wavecrest Inn to hush it up")
  ],

  questions: [],

  remarks: [
    { id: 'the_kettle', when: [at(QUEST, 'done')], lines: ["[astonished] I sat down for a minute, and I slept, and the kettle boiled dry. [pause] That was a good kettle."] },
  ],
};
