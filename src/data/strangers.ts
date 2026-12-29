/**
 * Those who can be spoken with and are neither at a sign, behind a door nor at a place (2026-12-29; docs/OUTSIDENESS.md 9.3): 'Umr at-Tawil,
 * once he has yielded (systems/guide.ts). They have a name and topics like anybody (data/speakers.ts `speakerDef`), and what can be asked and
 * answered (data/asks/), but they are nobody's neighbour: the journal, the card at the end and the achievements do not count them, no quest
 * sends one to them, and they bring no rumour. Data only.
 */

import { KEY } from './asks/silver_key';
import type { Speaker } from './npcs';

/** Whose recordings these are is said whole (`voice`): a horror that is spoken with goes on in the voice it came with (data/speech.ts `spokenAs`). */
export const STRANGERS: Readonly<Record<string, Speaker>> = __DEMO__ ? {} : {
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

/** Whether somebody is one of them. */
export const isStranger = (id: string): boolean => Object.hasOwn(STRANGERS, id);
