/**
 * The leaf *What Is Sung* (2027-01-02; docs/OUTSIDENESS.md 4.6): the ten lines of it in the investigator's hand, two and two, and in the other column
 * where he was when he heard them. What he has not heard is a dotted rule, as long as the line will be. In another language than the tale's own each
 * line has under it, small, how it would be sung in that. At its head he has drawn the piece of sky in which it is: two constellations, and a point
 * between them which is on no map; and with every couplet that he knows he has gone over the point once more. What stands on it: systems/sungPage.ts.
 */

import { keyLayout } from '../core/bindings';
import { t } from '../core/i18n';
import type { Game } from '../systems/components';
import { sungPage, type SungLine } from '../systems/sungPage';
import { captionSize } from './captions';
import { handOf, OWN } from './hands';
import type { Page } from './menuKit';
import { box, el, footer, title } from './menuParts';
import { pencilFilter } from './stoodMarks';

/** How long a line is in this hand, in its own ems: near enough for a blank. */
const lengthOf = (text: string): number => Math.round(text.length * 3.9) / 10;

function writeLine(host: HTMLElement, line: SungLine): void {
  const p = box(host, line.heard ? 'verse' : 'verse blank', '', 'p');
  if (!line.heard) {
    const rule = box(p, 'rule', '', 'span');
    rule.style.width = `${lengthOf(line.text)}em`;
    rule.setAttribute('role', 'img'); // (for whoever has the page read to them: a rule is not heard)
    return rule.setAttribute('aria-label', t('sung.blank'));
  }
  const words = el(p, 'span', line.text);
  words.lang = 'en';
  if (line.own) box(p, 'own', line.own, 'span');
}

const star = (x: number, y: number, r = 1.7): string => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const STARS: readonly (readonly [x: number, y: number, r?: number])[] = [
  [6, 20], [22, 14, 2.2], [39, 19], [54, 12], [70, 20, 2.6], [84, 31], [118, 22, 2.2], [132, 34], [150, 30], [158, 46, 2.9], [140, 58], [120, 52], [152, 74], [108, 66],
];
/** The Water-Snake's tail, and the sails and the keel of the Ship, as a hand sets them down that knows the sky. */
const FIGURES = '<path d="M6 20 22 14 39 19 54 12 70 20 84 31M118 22 132 34 150 30 158 46 140 58 120 52 118 22M140 58 152 74M120 52 108 66"/>';
/** What he has added to the point between them with each couplet. */
const AGAIN = [
  'M100 40c-4-1-4-7 0-7s4 6 0 7z',
  'M100 44c-9 0-11-15 0-15s10 15 0 15zM99 25v-4M101 48v5',
  'M89 30l-4-4M111 43l4 4M88 43l-4 3M112 30l4-4M86 36.500h-5M114 36.500h6',
  'M100 51c-17 1-21-28 0-29s19 28 0 29z',
  'M94 20l-2-7M106 20l2-7M93 53l-3 7M107 53l3 8M82 27l-6-4M82 46l-6 4M118 27l5-3',
];

function drawSky(leaf: HTMLElement, known: number): void {
  const again = AGAIN.slice(0, known).map((d) => `<path d="${d}"/>`).join('');
  const stars = STARS.map(([x, y, r]) => star(x, y, r)).join('') + star(100, 36.5, 1.5);
  box(leaf, 'skymap').innerHTML = `<svg viewBox="0 0 166 82" aria-hidden="true"><defs>${pencilFilter('sketch')}</defs><g filter="url(#sketch)" fill="none" stroke="currentColor" stroke-width="1.100" stroke-linecap="round" stroke-linejoin="round">${FIGURES}<g fill="currentColor" stroke="none">${stars}</g>${again}</g></svg>`;
}

/** The leaf itself: whole, or as it lies in the journal (`small`). Whether there is such a leaf yet. */
export function writeSung(host: HTMLElement, g: Game, small = false): boolean {
  const page = sungPage(g);
  if (!page) return false;
  const hand = handOf(OWN);
  const leaf = box(host, small ? 'ways sung small' : 'ways sung');
  Object.assign(leaf.style, { fontFamily: hand.face, fontSize: captionSize((small ? 13.5 : 16) * hand.size) });
  if (!small) drawSky(leaf, page.filter((c) => c.note).length);
  for (const { lines, note } of page) {
    const pair = box(leaf, 'couplet');
    const sung = box(pair, 'lines');
    for (const line of lines) writeLine(sung, line);
    if (note) box(pair, 'where', note, 'p');
  }
  return true;
}

/** The leaf held open. */
export const openSung = (g: Game, back: () => void): Page => ({
  back,
  wide: 760,
  high: 690,
  get backKeys() { return [keyLayout.journal]; },
  build(p) {
    title(p, t('sung.title'), { kicker: t('journal.title') });
    writeSung(p, g);
    footer(p, '\u00a0', back);
  },
});
