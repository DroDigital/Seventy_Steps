/**
 * Thomas Malone of the Butler Street station, of "The Horror at Red Hook": a Dublin University man who wrote verses and went into the police for the
 * mystery of it, now on sick leave with a horror of tall buildings. He tells the doctors what they like to hear, and makes a joke of what he cannot bear.
 * He wants to be able to walk down a street again. Only he has seen her open her arms and lived to be asked. What the tale says of
 * the people of that place stays out of this altogether. Data only.
 */

import { ask, at } from '../topics';
import { ASK_AFRAID } from './common';
import type { Asks } from './types';

const QUEST = 'red_hook';

export const MALONE: Asks = {
  inquiries: [
    // (data/entities: weak to silver; data/bossMovesMiddle.ts, lilith_embrace: "Her embrace is wide. Roll back out of it as soon as she opens her arms"; lilith_step: from half
    // her strength she is at one's back with them open)
    {
      ...ask('afraid', ASK_AFRAID, "[lower] Silver, if the old books have it right. When she opens her arms, go BACK. Not sideways, they're long arms. And if you lose sight of her, don't stand there looking. She's at your back."),
      first: true, alive: 'lilith', when: [at(QUEST, 3)],
    },
    // ("Malone had at first told the specialists much more, ceasing only when he saw that utter incredulity was his portion")
    ask('the_doctors', 'What do the doctors have you say?', "[reciting] 'It was put up by men, and it has stood for sixty years.' [dryly] The first doctor, I told what I saw, and he asked what I'd been drinking. [pause] I told the second one it was bricks, and he let me out."),
    // ("many poignant things to his credit in the Dublin Review"; "One of them had wagered him a heavy sum that he could not ... even write a truly interesting story of New York low life")
    ask('the_wager', 'What were you, before the police?', "[amused] A poet, God help us. A fellow bet me I'd never get one good story out of New York. [pause] I have it, and I can't tell it to a soul. I had to pay him."),
    // ("This walk to Pascoag for magazines had been a mistake": "staring queerly for a second at the tallest of the buildings before him")
    { ...ask('the_magazine', 'Where will you go first, when you go out?', "[wryly] Out for a magazine. I tried it once, in Pascoag. They've a building there with three storeys, and I ran the length of the main street. [pause] I'd a serial going, too."), when: [at(QUEST, 'done')] },
  ],

  questions: [],

  remarks: [
    { id: 'one_board', when: [at(QUEST, 'done')], lines: ["[pleased] I've had a board off, upstairs. Just the one. [pause] There's a terrible lot of sky."] }, // (and then he tells of the chimney he has looked at)
  ],
};
