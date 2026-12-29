/**
 * The tall man at a corner (2026-12-28; docs/OUTSIDENESS.md 5.4, docs/THE_TALL_MAN.md): from the Oath on there is in each town of the waking world one
 * angle of a wall with a line too many in it, and whoever steps in there has him a pace behind. "Straight lines and curves could be made to
 * point out directions leading through the walls of space", as Keziah told her judge. He says one of the three things he says there
 * (data/tallMan.ts `AT_THE_CORNER`), and can be asked how he comes to be here. The second step may be taken with him here, and nothing else: for all
 * the rest he is on his hill. Not in the demo, which ends before the Oath has led anywhere.
 */

import { stepTaken } from '../outsideKeys';
import { ask } from '../topics';
import { THE_NAME, refused } from './tallManSteps';
import type { Asks } from './types';

export const TALL_MAN_CORNER: Asks = __DEMO__ ? { inquiries: [], questions: [] } : {
  inquiries: [
    { ...ask('about_the_name', 'I have thought about the name.', '[pleasantly] Yes?'), told: refused(2), untold: stepTaken(2), reopens: THE_NAME.id, first: true },
    ask('how', 'How did you get here?', '[pleasantly] Behind you. We very nearly met, when you turned round.'), // (left out: since when)
    ask('where_to', 'Where does this go?', '[considering] A good way. I should keep a hand on the wall.'), // (left out: where)
    ask('work', 'Is there something I can do?', '[pleasantly] Come up to the hill for that. It is a little public here.'),
  ],
  questions: [THE_NAME],
};
