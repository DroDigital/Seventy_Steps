/**
 * The pages of the notebook that were read aloud (2027-01-02; docs/OUTSIDENESS.md 4.6), to be read again: the telegram and the four entries with which
 * the game opens (data/intro.ts), and under them the one that he wrote at the first rest after the night of the thing in the sky (data/claimPage.ts).
 * The telegram is pasted in; the rest is his own hand.
 */

import { keyLayout } from '../core/bindings';
import { story, t } from '../core/i18n';
import { CLAIM_ENTRY } from '../data/claimPage';
import { INTRO, introText, type IntroCard } from '../data/intro';
import { CLAIM_PAGE } from '../data/outsideKeys';
import type { Game } from '../systems/components';
import { captionSize } from './captions';
import { handOf, OWN } from './hands';
import type { Page } from './menuKit';
import { box, el, footer, title } from './menuParts';

const written = (g: Game): readonly IntroCard[] => [...INTRO, ...(g.overworld?.told.has(CLAIM_PAGE) ? [CLAIM_ENTRY] : [])];

/** The leaf itself: whole, or as it lies in the journal (`small`), where only the last of it is seen. */
export function writeDiary(host: HTMLElement, g: Game, small = false): void {
  const hand = handOf(OWN);
  const leaf = box(host, small ? 'ways diary small' : 'ways diary');
  Object.assign(leaf.style, { fontFamily: hand.face, fontSize: captionSize((small ? 13.5 : 16) * hand.size) });
  for (const card of small ? written(g).slice(-1) : written(g)) {
    const entry = box(leaf, card.telegram ? 'wire' : 'entry');
    const name = story(card.heading);
    el(entry, 'h2', card.telegram || !name.includes(' · ') ? name : name.slice(name.indexOf(' · ') + 3)); // (the first of them says on its card that it is from the notebook)
    el(entry, 'p', story(introText(card)));
  }
}

/** The leaf held open. */
export const openDiary = (g: Game, back: () => void): Page => ({
  back,
  wide: 760,
  high: 690,
  atEnd: true, // (what he wrote last)
  get backKeys() { return [keyLayout.journal]; },
  build(p) {
    title(p, t('diary.title'), { kicker: t('journal.title') });
    writeDiary(p, g);
    footer(p, '\u00a0', back);
  },
});
