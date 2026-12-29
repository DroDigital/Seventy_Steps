/**
 * Joel Manton of "The Unnamable", principal of the East High School, whose tale-telling friend was right: he believed in what can be weighed and
 * measured and has a name, he has lain in St. Mary's ever since, and he told the doctors that it was a bull. He would like to be believed without
 * having to say it. Only he has had it lie on him in the dark, and can say what it weighs. A teacher still, he hears what is wrong with a sentence.
 * The friend has no name here, for the demo has not got him. Data only.
 */

import { GOOD } from '../outside';
import { askedKey, CONFIDED, deedKey, replyKey } from '../outsideKeys';
import { seen } from '../speech';
import { NEAR_THROUGH } from '../speechShutIns';
import { ask, at } from '../topics';
import { ASK_AFRAID, TAKE_BACK_NOTHING } from './common';
import type { Topic } from '../npcs';
import type { Asks } from './types';

const [ID, QUEST] = ['manton', 'ward_two'];
const TORN = [seen('Behind the door a sheet of paper is torn across, and then across again.'), "[calmly] That was for the school board. It had a bull in it. [pause] I'll write them another."];

/** He has been told of something else for which there is no noun, and has taken the bull out of his letter: at once, or once it was owned up to. */
const believed = (told: string): Topic => ({
  told, when: [at(QUEST, 'done')],
  lines: ["[wryly] I've written to the school board that I don't know what it was. They reply that they'll need to put SOMETHING. [pause] I said that I quite saw their difficulty.", ...NEAR_THROUGH[ID]!.done.slice(1)],
});

export const MANTON: Asks = {
  inquiries: [
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ['[mildly] I had wondered how one meets a cloud. [pause] One moment.', ...TORN] },
    // (data/bossMovesFirst.ts: unnamable_rush, the length of the room, once it has lost half its strength: "Step aside when the air moves" (tried: walking is too slow, a roll is not). It is never seen.
    // "A noxious rush of noisome, frigid air", and then "the devilish threshing of some unseen entity of titanic size")
    { ...ask('afraid', ASK_AFRAID, "[precisely] I can't say what it fears. It weighs about what a bull does, I was right as far as that. [pause] Once it's been hurt, it comes the whole length of a room at you, and you won't see it. You'll feel the air move, and it's cold. Then throw yourself to one side, and at once."), first: true, alive: 'the_unnamable', when: [at(QUEST, 3)] },
    ask('believes', 'What do you believe in now?', "[dryly] In the night nurse. She comes at ten, and again at four. [pause] The rest I've marked 'Incomplete.'"),
  ],

  questions: [
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[dryly] You've begun four sentences with 'it,' and you haven't finished one. [pause] [lower] I know that sentence. What was it?"],
      replies: [
        { id: 'nothing', say: 'It was a cloud.', deed: 'nothing_seen', then: ['[slowly] A cloud. Yes. That is a perfectly good noun. [pause] I said a bull.'] },
        { id: 'told', good: GOOD.silence, say: 'It was in the sky, and there is no word for it.', keeps: CONFIDED, stood: true, then: ['[quietly] No. There isn\'t, is there? [pause] One moment.', ...TORN] },
      ],
    },
  ],

  instead: [believed(replyKey(ID, 'pale', 'told')), believed(askedKey(ID, 'pale_back'))],
};
