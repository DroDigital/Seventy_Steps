/**
 * What he writes in his notebook at a rest, read aloud before anything else is done there (2027-01-02, docs/OUTSIDENESS.md 4.6): one page, in the mist and the ash of the opening and in the
 * same narrator's voice (ui/intro.ts), for the first time since then. The world goes on behind it, half heard, as it does behind the stone's own menu (ui/signMenu.ts), which opens when the
 * mist has fallen away from him where he kneels. Written once (systems/sungPage.ts); afterwards it can be read again, and heard, in the journal (ui/diaryPage.ts).
 */

import { t } from '../core/i18n';
import { CLAIM_ENTRY } from '../data/claimPage';
import { INTRO } from '../data/intro';
import type { AudioEngine } from '../render/audio/engine';
import type { Game } from '../systems/components';
import { tell } from './intro';

/** How far the world's sound goes under while it is read: it is still there. */
export const ENTRY_UNDER = 0.55;

/** What a rest asks first: whether there is anything to be read. If there is it is read now, and `then` is called once it has been. */
export type ReadFirst = (then: () => void) => boolean;

/** Before the sign's menu is made: what is written is written in the same moment as he rests. */
export function createReadFirst(g: Game, engine?: AudioEngine): ReadFirst {
  let written = false;
  g.events.on('WroteOfIt', () => void (written = true));
  return (then) => {
    if (!written) return false;
    written = false;
    tell({ cards: [CLAIM_ENTRY], last: t('intro.goOn'), seed: INTRO.length + 1, engine, under: ENTRY_UNDER, done: then });
    return true;
  };
}
