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
      ...ask('afraid', ASK_AFRAID, "[lower] Silver, if the old books have it right. When she opens her arms, go BACK. Not sideways, they're long arms. And if you can't see her at all, she's behind you with them open already."),
      first: true, alive: 'lilith', when: [at(QUEST, 3)],
    },
    ask('the_doctors', 'What do the doctors have you say?', "[reciting] 'It is bricks, and a man put them there.' I'm to say it aloud, and look at the thing. [pause] I'm all right with the bricks. It's the man I've begun to wonder about."),
    // ("many poignant things to his credit in the Dublin Review"; "One of them had wagered him a heavy sum that he could not ... even write a truly interesting story of New York low life")
    ask('the_wager', 'What were you, before the police?', "[amused] A poet, God help us. A fellow bet me I'd never get one good story out of New York. [pause] I have it, and I can't tell it to a soul. I had to pay him."),
  ],

  questions: [],

  remarks: [
    { id: 'the_walk', when: [at(QUEST, 'done')], lines: ["[pleased] I walked out for a magazine. There's a steeple on the way. I said good evening to it, and kept my hat on."] }, // ("This walk to Pascoag for magazines had been a mistake")
  ],
};
