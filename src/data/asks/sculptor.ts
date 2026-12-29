/**
 * The sculptor of "Hypnos", who gives no name: he had one friend in his life, went into sleep with him farther than anybody, and was shown a marble head
 * afterwards and told that he had always lived alone. He must not sleep, and he wants to be talked to. Only he has seen the light of the Northern Crown
 * come down on a face, and knows which of the two of them went out from under it. That there was a friend he is not told, one way or the other. Data only.
 */

import { chalkDeed } from '../deeds';
import { deedKey, turnedKey } from '../outsideKeys';
import { ask, at } from '../topics';
import { ASK_AFRAID } from './common';
import type { Asks } from './types';

const [ID, QUEST, HYPNOS] = ['sculptor', 'sleepless', 'hypnos'];
const LAMP = chalkDeed(ID);

export const SCULPTOR: Asks = {
  inquiries: [
    // ("nor would the company of a few persons calm him". He draws the half circle of stars over his head, first with one hand and then with the other; his hours begin with
    // both arms up, and are met otherwise: docs/creature_models/hypnos.md. data/bossMovesDream.ts, hypnos_crown: six stars in a ring about one, three metres off, and one underfoot,
    // marked as his hands come down at frame 44, the first to fall 52 frames later: whoever runs as the hands go up is out of it, whichever way; a walk is too slow)
    {
      ...ask('afraid', ASK_AFRAID, "[hoarsely] Company, we hoped. [quickly] When he draws the Crown over his head, it's coming down in a ring, and you're in the middle. RUN, straight out. [pause] My friend always went further in."),
      first: true, alive: HYPNOS, when: [at(QUEST, 3)],
    },
    // (asked of him alone: where Hypnos fell before the first knock he has not spoken of a friend. "His sole relief was obtained in revelry of the most general and boisterous sort"; "a ridicule which I keenly resented, but which my friend considered a lesser evil than solitude")
    ask('parties', 'How did you keep awake, all that time?', "[wearily amused] We went to parties, my friend and I. Every party in London, the noisy ones. We had grown old by then, and the young people laughed at us. I minded it dreadfully. [fondly] He said, 'Let them. It's LOUD.'"),
  ],

  questions: [],

  remarks: [
    // ("a low and damnably insistent whine from very far away")
    { id: 'no_lamp', told: deedKey(LAMP), untold: turnedKey(LAMP), just: false, lines: ['[uneasy] There has been a whine in one corner since the lamp went out, very thin, and a long way off. I moved my chair. [pause] Now it is in the other corner.'] },
    { id: 'lamp_again', told: turnedKey(LAMP), just: false, lines: ['[wonderingly] The whine has stopped. I have been sitting here, listening to it not be there.'] },
  ],
};
