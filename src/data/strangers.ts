/**
 * Those who can be spoken with and are neither at a sign, behind a door nor at a place (2026-12-29; docs/OUTSIDENESS.md 9.3): 'Umr at-Tawil,
 * once he has yielded (systems/guide.ts); the key before the Court's stone; and, 2027-01-02, the tall man. They have a name and topics like anybody (data/speakers.ts `speakerDef`), and what can be asked and
 * answered (data/asks/), but they are nobody's neighbour: the journal, the card at the end and the achievements do not count them, no quest
 * sends one to them, and they bring no rumour. Data only.
 */

import { KEY } from './asks/silver_key';
import type { Speaker } from './npcs';

/** What he says is put together as he is spoken with (systems/tallManSays.ts): he has no topics. */
const him = (id: string): Speaker => ({ id, name: 'The Tall Man', title: '', voice: 'tall_man', topics: [] });

/** Whose recordings these are is said whole (`voice`): a horror that is spoken with goes on in the voice it came with (data/speech.ts `spokenAs`). */
export const STRANGERS: Readonly<Record<string, Speaker>> = __DEMO__ ? { tall_man: him('tall_man'), tall_man_here: him('tall_man_here') } : {
  tall_man: him('tall_man'),
  tall_man_here: him('tall_man_here'),
  tall_man_corner: him('tall_man_corner'),
  tall_man_court: him('tall_man_court'),
  // "You are welcome, even though long delayed", and what follows it, are his words to Randolph Carter ("Through the Gates of the Silver Key")
  umr_at_tawil: {
    id: 'umr_at_tawil', name: "'Umr at-Tawil", title: 'The Prolonged of Life', voice: 'boss:umr_at_tawil',
    topics: [
      { unmet: 'umr_at_tawil', lines: ['[patient] You are welcome.', '[calmly] If you fear, you need not advance. You may still go back unharmed the way you came. [pause] But if you choose to advance...'] },
      { lines: ['[patient] You are welcome, even though long delayed.', '[calmly] If you fear, you need not advance. You may still go back unharmed the way you came. [pause] But if you choose to advance...'] },
    ],
  },
  [KEY.id]: { ...KEY, title: '', topics: [] }, // the key before the Court's stone: a hand is held out to it, and it says nothing (data/asks/silver_key.ts)
};

/** What he is called: nobody has told one any other. */
export const HIS_NAME = 'The Tall Man';
/** The tall man, who is one man in four places (docs/OUTSIDENESS.md 5.4), and has a list for each, so that nothing of one is said at another: on his hill, where a horror has fallen, at a corner of a town, and beside the throne. */
export const HIM: readonly [string, string, string, string] = __DEMO__ ? ['tall_man', 'tall_man_here', '', ''] : ['tall_man', 'tall_man_here', 'tall_man_corner', 'tall_man_court'];
export const isHim = (id: string): boolean => id !== '' && HIM.includes(id);
/** Who somebody is, whatever list of theirs it is one speaks by: what goes by a meeting with them goes by this (systems/meetings.ts). */
export const oneOf = (id: string): string => (isHim(id) ? HIM[0] : id);

/** Whether somebody is one of them. */
export const isStranger = (id: string): boolean => Object.hasOwn(STRANGERS, id);
