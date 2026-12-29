/**
 * The silver key before the Court's stone, once its road wants nothing any more (2026-12-29; docs/OUTSIDENESS.md 9.2, 9.5): a thing, and nobody. It
 * has no voice, stands in no list of people, and says nothing: a hand is held out to it, and there is one answer, or none. Held for as long as the
 * other two ends are; while it is, the words come and go on the screen, and with them the names of seven who would notice (data/held.ts). Then
 * the dream ends as it always has (systems/endings.ts `endGame`). While something is wanting the key is only tried, and says why it does not turn
 * (systems/finale.ts). Data only.
 */

import { ROADS } from '../roads';
import { seen } from '../speech';
import type { Asks } from './types';

/** What stands over the list. (The demo has no Court, and so not the name either.) */
export const KEY = { id: __DEMO__ ? '' : 'silver_key', name: __DEMO__ ? '' : 'The Silver Key' } as const;

export const SILVER_KEY: Asks = {
  inquiries: [],
  questions: __DEMO__ ? [] : [
    {
      id: 'close_hand',
      asks: [seen('It hangs before the stone, and turns a little, as if somebody had only now let go of it.')],
      leave: 'Not yet.',
      replies: [{ id: 'words', say: 'Close my hand on it, and say the words.', held: ROADS.held, shows: 'voices', ends: 'seal', then: [] }],
    },
  ],
};
