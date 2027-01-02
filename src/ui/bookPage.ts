/**
 * The page *In my hand*, which is called *The Book* once he has signed it (2026-12-29; docs/OUTSIDENESS.md 3.4): a leaf of the same notebook as
 * the ways out of the dream (waysOut.ts, waysCss.ts), in the investigator's own hand. What was put right is struck through with the pen; what was
 * well done since has taken the ink out of the last lines, from their ends, and they can still be read; beside them stands since when; what he
 * signed is written larger, in the ink such a book is signed in. What has changed since he last held it open changes before his eyes. What stands
 * on it is systems/bookWords.ts's.
 */

import { keyLayout } from '../core/bindings';
import { t } from '../core/i18n';
import { pageSeen } from '../systems/book';
import type { Game } from '../systems/components';
import { bookPage, type BookPage, type PageLine } from '../systems/bookWords';
import { captionSize } from './captions';
import { handOf, OWN } from './hands';
import type { Page } from './menuKit';
import { box, el, footer, title } from './menuParts';
import { typeset } from './typeset';

/** The ink of a word of which so much is left: brown and thin, but dark enough to be read on the paper when nothing is. */
const FULL = [38, 31, 44] as const;
const PALE = [100, 71, 39] as const;
type Ink = (left: number) => string;
const inkBetween = (full: readonly number[], pale: readonly number[]): Ink => (left) => `rgb(${full.map((c, i) => Math.round(pale[i]! + (c - pale[i]!) * Math.max(0, Math.min(1, left)))).join(',')})`;
export const inkOf = inkBetween(FULL, PALE);
/** ...and where it is seen with no paper under it, in a talk. */
const LIT = inkBetween([222, 190, 124], [124, 107, 81]);

/** How much of each word is left, where so much is left of the line: the ink goes from its end, and one word is between. */
export function inkOfWords(words: readonly string[], left: number): number[] {
  const all = words.reduce((n, w) => n + w.length, 0);
  let at = 0;
  return words.map((w, i) => {
    const share = (left * all - at) / Math.max(1, w.length);
    at += w.length;
    const most = left < 1 && i === words.length - 1 ? 0.35 : 1; // (however little has gone, it is seen)
    return Math.max(0, Math.min(most, share));
  });
}

const GOES = { after: 0.9, word: 0.16 } as const; // seconds: before the first word of a line goes (the last of them), and from one to the next

/** The words of a line; each has its own ink. Where some has gone since he last saw it, it goes now, from the last word back. */
function inked(p: HTMLElement, line: PageLine, late: number, ink: Ink = inkOf): void {
  const words = typeset(line.text).split(' ');
  const now = inkOfWords(words, line.ink);
  const before = line.was && !line.struck ? inkOfWords(words, line.was.ink) : now;
  const host = el(p, line.struck ? 's' : 'span');
  let gone = 0;
  const from = before.reduce((n, was, i) => n + (was > now[i]! ? 1 : 0), 0);
  words.forEach((word, i) => {
    if (i) host.append(' ');
    if (now[i] === 1 && before[i] === 1) return void host.append(word);
    const w = el(host, 'span', word);
    w.style.color = ink(now[i]!);
    if (before[i]! <= now[i]!) return;
    w.className = 'goes';
    w.style.setProperty('--was', ink(before[i]!));
    w.style.animationDelay = `${(late + (from - ++gone) * GOES.word).toFixed(2)}s`;
  });
}

function writeLine(leaf: HTMLElement, line: PageLine, late: number): void {
  const fresh = !!line.was;
  const p = box(leaf, `entry${line.step ? ' step' : ''}${line.step && !line.struck ? ' stands' : ''}${line.ink < 1 ? ' pale' : ''}${line.slipped ? ' slipped' : ''}${fresh ? ' fresh' : ''}`, '', 'p');
  if (fresh) p.style.setProperty('--late', `${late.toFixed(2)}s`);
  inked(p, line, late);
  if (line.place && (line.struck || !line.note)) el(p, 'small', ` ${line.place}.`);
  if (line.note) el(p, 'small', ` ${typeset(line.note)}`).className = 'since';
  if (line.until) el(leaf, 'small', typeset(line.until)).className = 'until';
}

/** A line of it by itself, with no paper under it: what goes pale as somebody is answered well. `still`: it has gone. */
export function writePaling(host: HTMLElement, line: PageLine, still: boolean): void {
  inked(box(host, 'paling', '', 'div'), still ? { ...line, was: undefined } : line, 1.1, LIT);
}

/** The line as he knows it from the last time, where it has changed since: it changes when he holds the page open, and not in the journal's list. */
const asKnown = (line: PageLine): PageLine => (line.was ? { ...line, ...line.was, note: undefined, was: undefined, slipped: undefined } : line);

/** The leaf itself: whole, or as it lies in the journal (`small`), where only its last lines and its foot are seen. Null where nothing is written yet. */
export function writeBook(host: HTMLElement, g: Game, small = false): BookPage | null {
  const page = bookPage(g);
  if (!page) return null;
  const hand = handOf(OWN);
  const leaf = box(host, small ? 'ways book small' : 'ways book');
  Object.assign(leaf.style, { fontFamily: hand.face, fontSize: captionSize((small ? 13.5 : 16) * hand.size) });
  if (page.head) el(leaf, 'p', page.head).className = 'whose';
  let late = GOES.after + 0.5 * page.lines.filter((l) => l.was).length; // (the last of them goes first)
  for (const line of small ? page.lines.slice(-LAST).map(asKnown) : page.lines) {
    if (line.was) late -= 0.5;
    writeLine(leaf, line, late);
  }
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
    opensAt: '.fresh', // ...or what has changed
    get backKeys() { return [keyLayout.journal]; },
    build(p) {
      title(p, bookPage(g)?.title ?? '', { kicker: t('journal.title') });
      const page = writeBook(p, g);
      if (page?.lines.some((l) => l.was)) g.events.emit('Paling', {});
      pageSeen(g);
      footer(p, '\u00a0', back);
    },
  };
}
