/**
 * Nasht and Kaman-Thah, of "The Dream-Quest of Unknown Kadath": the two priests of the Cavern of Flame, one voice, who say "we". They have told every
 * dreamer who went down what waits at Kadath, ten thousand times by now, and every one of them went on; they would like, once, to be asked something
 * that they can answer. Only they say to one's face who the tall man is and whom he serves, and only their flame tells who has been by. Of the
 * sky they do not speak. Data only.
 */

import { turningKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask } from '../topics';
import { ASK_KEY, ASK_SONG } from './common';
import type { Asks } from './types';

const ID = 'nasht';
/** The same to either answer. */
const A_LOOK = seen('They turn their heads and look at each other. The tall crowns touch.');

export const NASHT: Asks = {
  inquiries: [
    {
      id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', keeps: turningKey(ID),
      then: ["[gravely] We know no key. [pause] Three have crossed the black gulfs and come back, and two of the three were quite mad. [pause] Carter asked our blessing before he went down. You have it also. Let one turn be made with it."],
    },
    ask('who_is_he', 'Who is the tall man?', "[gravely] Nyarlathotep, the crawling chaos. The Other Gods are blind, and have no voices, and he goes out for them. [pause] He is always very ready to show one the way."),
    ask('before_me', 'Who went down before me?', "[solemnly] Randolph Carter. We told him what it would cost him. He thanked us, and went. [pause] He never came back by this stair. We would have liked to hear that we were wrong."),
    ask('other_way', 'Is there another way down?', "[slowly] The ghouls have one. They will not come past us. [pause] [dryly] One of them put his head in, and begged our pardon, and took it out again."),
    ask('how_many', 'How many have gone down?', "[wearily] It is easier to count those who come up. They are quicker on the stair, and they do not like to be asked."),
    { ...ask('flame', 'What does the flame know?', "[quietly] Who has passed it. It leans, when one of them is thought of. [pause] It is leaning now. We were not thinking of you."), upto: 3 }, // (after that it lies flat, and they do not speak of it: `the_name`)
    ask('yourselves', 'Do you never go down yourselves?', "[pause] One of us did, as far as the tenth step. The other held the lamp. [gravely] We do not say which."),
    { ...ask('song', ASK_SONG, seen('They both lay a finger on their lips. The flame leans over, and is a long while in standing up again.'), '[whispers] Not on the stair. [pause] It carries.'), claimed: true },
  ],

  questions: [
    { // (at the end of the first talk, once; not of somebody who has been down already and met Carter, for they have just said that they will not ask what he chose)
      id: 'will', unmet: 'carter',
      asks: ["[gravely] We ask this of everyone. Do you go down of your own will?"],
      replies: [
        { id: 'of_my_own', say: 'Of my own.', then: [A_LOOK, '[gently] Yes.'] },
        { id: 'i_do_not_know', say: 'I do not know.', then: [A_LOOK, '[gently] No.'] },
      ],
    },
  ],

  remarks: [
    { id: 'it_leans', from: 2, upto: 3, lines: [seen('The flame leans over towards me. They look at the flame.'), "[gravely] There is no wind in here. [pause] Would you stand a little farther off?"] },
    { id: 'the_name', from: 4, upto: 4, lines: [seen('The flame lies flat, and points at me. They look at the flame, and at nothing else.'), "[quietly] The flame has a new name for you. [pause] We have asked it not to say it in here."] },
    { id: 'those_below', from: 5, lines: ["[from farther off] We have warned everyone who ever went down these steps. [pause] Now we have sent to warn those below."] },
  ],
};
