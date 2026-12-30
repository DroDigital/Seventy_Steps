/**
 * The page *In my hand*, which is called *The Book* once he has signed it (2026-12-29; docs/OUTSIDENESS.md 3.4): a leaf of the same notebook as
 * the ways out of the dream (waysOut.ts, waysCss.ts), in the investigator's own hand. What was put right is struck through with the pen; what was
 * well done since has taken the ink out of the last lines, and they can still be read; what he signed is written larger. What stands on it is
 * systems/bookWords.ts's.
 */

import { keyLayout } from '../core/bindings';
import { t } from '../core/i18n';
import type { Game } from '../systems/components';
import { bookPage, type BookPage, type PageLine } from '../systems/bookWords';
import { captionSize } from './captions';
import { handOf, OWN } from './hands';
import type { Page } from './menuKit';
import { box, el, footer, title } from './menuParts';
import { typeset } from './typeset';

/** The ink of a line of which so much is left: brown and thin, but dark enough to be read on the paper when nothing is (menu_shots.mjs `--check`). */
const FULL = [38, 31, 44] as const;
const PALE = [104, 84, 60] as const;
export const inkOf = (left: number): string => `rgb(${FULL.map((c, i) => Math.round(PALE[i]! + (c - PALE[i]!) * Math.max(0, Math.min(1, left)))).join(',')})`;

function writeLine(leaf: HTMLElement, line: PageLine): void {
  const p = box(leaf, `entry${line.step ? ' step' : ''}${line.ink < 1 ? ' pale' : ''}`, '', 'p');
  if (line.ink < 1) p.style.setProperty('--ink', inkOf(line.ink));
  el(p, line.struck ? 's' : 'span').append(typeset(line.text));
  if (line.place) el(p, 'small', ` ${line.place}.`);
  if (line.note) el(p, 'small', ` ${line.note}`);
}

/** The leaf itself: whole, or as it lies in the journal (`small`), where only its last lines and its foot are seen. Null where nothing is written yet. */
export function writeBook(host: HTMLElement, g: Game, small = false): BookPage | null {
  const page = bookPage(g);
  if (!page) return null;
  const hand = handOf(OWN);
  const leaf = box(host, small ? 'ways book small' : 'ways book');
  Object.assign(leaf.style, { fontFamily: hand.face, fontSize: captionSize((small ? 13.5 : 16) * hand.size) });
  if (page.head) el(leaf, 'p', page.head).className = 'whose';
  for (const line of small ? page.lines.slice(-LAST) : page.lines) writeLine(leaf, line);
  const foot = box(leaf, 'pagefoot');
  for (const line of page.foot) el(foot, 'p', line);
  if (page.small) el(foot, 'small', page.small);
  return page;
}
const LAST = 3; // lines seen of it in the journal's list, with what the page says under them

/** The page held open. */
export function openBook(g: Game, back: () => void): Page {
  return {
    back,
    wide: 760,
    high: 690,
    atEnd: true, // (what was written last, and what the page says of itself)
    get backKeys() { return [keyLayout.journal]; },
    build(p) {
      title(p, bookPage(g)?.title ?? '', { kicker: t('journal.title') });
      writeBook(p, g);
      footer(p, '\u00a0', back);
    },
  };
}
