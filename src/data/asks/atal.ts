/**
 * Atal of Ulthar, of "The Cats of Ulthar", "The Other Gods" and "The Dream-Quest of Unknown Kadath": the innkeeper's little son who saw the cats go round
 * the cottage, the young priest who climbed a mountain behind his master and came down alone, and by now three hundred years old and very kind. He wants
 * nothing any more but that the small should be fed. Of Barzai he does not speak unasked; where he does, it is for the sake of a prayer. Data only.
 */

import { turningKey } from '../outsideKeys';
import { ask, at } from '../topics';
import { ASK_KEY } from './common';
import type { Asks } from './types';

const [ID, QUEST] = ['atal', 'kittens'];

export const ATAL: Asks = {
  inquiries: [
    // ("There were hints of it in the cryptical Pnakotic fragments"; "The wisdom of Barzai hath made him greater than earth's gods"; "let all gods alone except in tactful prayers")
    {
      ...ask('silver_key', ASK_KEY, "[mildly] There are hints of it in the Pnakotic Manuscripts, in the parts one can still read. One of the turns goes with a prayer, and a tactful one. [pause] Barzai shouted that he was greater than the gods. [softly] I was some way below him."),
      first: true, met: 'kuranes', helped: true, keeps: turningKey(ID),
    },
    // ("all the cats of Ulthar in that accursed yard under the trees, pacing very slowly and solemnly in a circle around the cottage, two abreast"; "closely questioned and given a sweetmeat as reward")
    ask('cats', 'Was Ulthar always so careful of its cats?', "[gently] There were two people here who were not. When I was a boy I saw every cat in the town go round and round their cottage, two by two, very slowly. The burgesses asked me all about it afterwards, and I was given a sweetmeat. [happily] It was quince."),
  ],

  questions: [],

  remarks: [
    // (said before "This one has moved a paw": data/speechShutInsFar.ts)
    { id: 'awake', from: 3, when: [at(QUEST, 'done')], lines: ["[lowering his voice] The cat is awake. She has been looking at the door ever since you turned into the lane. [pause] She sleeps through the temple bells."] },
  ],
};
