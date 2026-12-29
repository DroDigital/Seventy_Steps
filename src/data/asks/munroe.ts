/**
 * Arthur Munroe of "The Lurking Fear": a clever, amiable newspaperman of thirty-five who went to a window in a storm to see what the lightning had
 * struck, and leaned out for too long. He keeps his back to the glass now, is amusing about it, and wants his story printed as it was. Only he has
 * been near enough to say what they do before they do it. (What he asks for Jan Martense is in placePeople/jan_martense.ts.) Data only.
 */

import { chalkDeed } from '../deeds';
import { deedKey, turnedKey } from '../outsideKeys';
import { ask, at } from '../topics';
import type { Asks } from './types';

const ID = 'munroe';
const LAMP = chalkDeed(ID);

export const MUNROE: Asks = {
  inquiries: [
    // ("turned with the skill of long practice to make a meal in accustomed fashion on a weaker companion"; "They were so hideously silent": data/creatureSounds.ts, mute but for
    // their blows and first cry. data/foeMovesLesser.ts, martense_drop: "It drops flat on all fours and springs in low", and lands past whoever goes aside)
    { ...ask('afraid', 'What are they afraid of?', "[dryly] Each other, and they're quite right. [pause] You won't hear them coming, so you must LOOK. If one lies down flat, it hasn't given up. It's going to jump. Throw yourself to one side, and you may watch it go by."), first: true, when: [at('the_window', 1)] },
    ask('story', 'What would you write about me?', "[pleased] 'A stranger called after dark, and was very decent about the window.' Page six, under the price of eggs. [pause] [wryly] They'd cut 'very'. Then they'd cut the window."),
  ],

  questions: [],

  remarks: [
    { id: 'no_lamp', told: deedKey(LAMP), untold: turnedKey(LAMP), just: false, lines: ['[lightly] Do you smell earth? Fresh turned, like a flower bed. I do, ever since my lamp went out. [pause] I keep no flowers.'] },
    { id: 'lamp_again', told: turnedKey(LAMP), just: false, lines: ['[cheerfully] It smells of cabbage in here again. Nothing but cabbage, from wall to wall.'] },
  ],
};
