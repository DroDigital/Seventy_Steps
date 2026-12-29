/**
 * Father Merluzzo of Spirito Santo Church, of "The Haunter of the Dark": roused from his bed to a dismal square on Federal Hill, where he said what
 * he could while his people's candles were blown out. A warm, vain, precise man who counts (windows, heads, minutes) and is mean with candles, for he
 * has had to be. He wants a light in every window. Only he can say what a lamp is to the thing in the steeple. He is told that the great candle had
 * burnt down, and believes it, though he had smelt the honey; what the thing does to lamps is said of the lamps in the steeple and of no other. Data only.
 */

import { GOOD } from '../outside';
import { deedKey, stoodKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { NEAR_THROUGH } from '../speechShutIns';
import { ask, at } from '../topics';
import { ASK_AFRAID, ASK_SKY } from './common';
import type { Asks, Question } from './types';

const [ID, QUEST, HAUNTER, LIE] = ['merluzzo', 'last_candle', 'haunter_of_the_dark', 'candle_kept'];
const { back: THANKS, done: AFTERWARDS, still: STILL } = NEAR_THROUGH[ID] ?? { back: [], done: [] }; // (the demo has no such door)

/** Whether one has it: asked by somebody who would have smelt it. */
const theCandle = (id: string, thanks: readonly string[]): Question => ({
  id, from: 2, when: [at(QUEST, 2)],
  asks: [],
  replies: [
    { id: 'here', good: GOOD.wrong, say: 'Here it is, Father.', closes: QUEST, stood: true, then: thanks },
    { id: 'not_there', say: 'It had burnt down, Father.', deed: LIE, passes: QUEST, then: ['[after a moment] Yes. It would have. He wanted the whole hill to see it. [softly] I thought that I could smell honey.'] },
    { id: 'who_was_he', say: 'Who was Tommaso?', asking: true, then: ["[fondly] My sexton. He was never once on time with the bell. [quietly] I looked out, and there was the great candle, going up the hill by itself. One couldn't see HIM."] },
  ],
});

export const MERLUZZO: Asks = {
  inquiries: [
    {
      id: 'candle_back', say: 'Your candle had not burnt down. I have it here.', turn: LIE, stood: true, gives: { echoes: 1200 },
      then: ['[slowly] So it WAS honey. [pause] I could smell it through the slot. I put it down to hunger.', seen('The door opens by the breadth of a candle, and shuts. Then the light under it goes from grey to gold.')],
    },
    // (data/bossMovesFirst.ts: haunter_snuff puts out the lit lamp nearest it, and haunter_plunge follows at once: "Roll the moment the light dies". systems/reality.ts
    // `lightBound`: out of a lit lamp's reach it takes a tenth. "A rising wind blew out most of the candles", and then "the smoke-grimed louver-boarding of that tower's east window" fell into the yard)
    {
      ...ask('afraid', ASK_AFRAID, "[low voice] Of a lamp. In the storm a wind took our candles, and in the same breath the boards of its window came down on us. [firmly] So if a lamp dies up there, don't look up. Get out from under. Then light that one again, and fight it THERE. In the dark it hardly feels a blow."),
      first: true, alive: HAUNTER, when: [at(QUEST, 3)],
    },
    { ...ask('sky', ASK_SKY, '[ashamed] Yes. I took my hat off to it. [pause] I do that for one thing only, and I had it in my hand before I knew. [quietly] I have told nobody but you.'), claimed: true },
    // ("most of the seventy-eight men who had gathered around the church's high bank wall"; Patrolman Monahan "had paused at that part of his beat to inspect the crowd")
    ask('the_rain', 'Who stood out in the rain with you?', '[proudly] Seventy-eight, and the baker had a lamp under his wife\'s umbrella. And there was a policeman, an Irishman. He was only passing, he told me. [chuckles] He passed for an hour and ten minutes.'),
  ],

  questions: [
    { ...theCandle('candle', THANKS), alive: HAUNTER },
    { ...theCandle('candle_late', THANKS.slice(0, STILL)), slain: HAUNTER }, // (what it does up in the steeple is past, and he only looks at the light)
  ],

  remarks: [
    { id: 'stub', told: stoodKey(ID), just: false, token: true, lines: ["[warmly] Put your hand to the slot. I've cut you a piece off the foot of the great one. [ruefully] I'm mean with candles, so it's short. Light it at one of those old signs, and what can't bear a light will flinch from you until you rest again."] },
    { id: 'in_the_dark', told: deedKey(LIE), untold: turnedKey(LIE), alive: HAUNTER, just: false, lines: ["[apologetically] You must speak up. I've put mine out, to save it, and I don't hear so well in the dark."] },
    { id: 'no_draught', from: 3, untold: deedKey(LIE), lines: ["[puzzled] My candle lay over when you came up the steps, away from the door. [pause] I've felt all round the frame. There's no draught."] },
  ],

  instead: [
    { when: [at(QUEST, 2)], from: 2, leaves: QUEST, lines: ["[hopefully] You're out of breath. Then you've been up to the Observatory. [quickly] No, don't tell me about Tommaso yet. Have you got it?"] },
    { when: [at(QUEST, 'done')], told: deedKey(LIE), untold: turnedKey(LIE), lines: ['[quietly] Nine windows on this street with a light in them. I counted twice. [pause] I told them myself to save what they have.', ...AFTERWARDS.slice(1)] },
  ],
};
