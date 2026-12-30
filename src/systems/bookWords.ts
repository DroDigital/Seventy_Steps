/**
 * The page the investigator does not remember writing, in words (2026-12-29; docs/OUTSIDENESS.md 3.4): a line for each thing he did for the tall
 * man or as he would have had it done, with the place; his three steps among them; and at its foot how much room there is, or how much holds what
 * he signed. Nothing on it is a figure, and nothing on it judges. What a line weighs is seen in its ink: what was put right is struck through, and
 * what was well done since has taken the ink out of the last lines before it. How it is drawn is ui/bookPage.ts's. Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { DEEDS } from '../data/deeds';
import { OUTSIDE, WEIGHT } from '../data/outside';
import { slippedKey } from '../data/outsideKeys';
import { getRegion } from '../data/regions';
import { letGoNow } from './book';
import type { Game } from './components';
import { ended } from './endings';
import { byHis } from './fairCopy';
import { canSayName } from './byHand';
import { heldBy, heraldOpen, lastStep, lineOf, outsideness, pageLines, signed } from './outsideness';
import { inWords } from './roads';
import { wanting } from './steps';

/** One line of it. */
export interface PageLine {
  text: string;
  place?: string;
  ink: number; // how much of it is left (0..1): what is wholly gone can still be read
  struck: boolean;
  step?: true; // one of the three steps: written larger
  note?: string; // what stands small beside it
}

export interface BookPage {
  title: string;
  head?: string; // whose copy it is, where it is his
  lines: readonly PageLine[];
  foot: readonly string[]; // sentences: how much room there is, and what is held
  small?: string;
}

/** What it is called: his own hand, until he has signed. */
export const bookTitle = (g: Game): string => t(signed(g, 1) ? 'book.his' : 'book.mine');

const LIGHTEST = Math.min(...Object.values(WEIGHT));

const placeName = (realm: string | undefined): string => story(getRegion(realm ?? '')?.name ?? '');

/** What holds the last step he took, or that nothing does any more; and whether that one can be undone by saying so. */
function holdLines(g: Game): string[] {
  const n = lastStep(g);
  const by = heldBy(g);
  if (!n || by === null) return [];
  const lines = Math.floor(by / LIGHTEST) + 1; // (so many of the lightest kind, and the page is not full any more)
  const held = by < 0 ? t(`book.loose${n}`) : lines === 1 ? t(`book.last${n}`) : lines > 9 ? t('book.firm') : t(`book.hold${n}`, { n: inWords(lines) });
  return [held, ...(n === 3 && by >= 0 ? [t('book.never')] : [])];
}

/** How much room there is for what comes next. */
function roomLines(g: Game): string[] {
  const next = wanting(g);
  if (!next && !lastStep(g)) return [];
  const lines = next ? next.lines : Math.ceil(Math.max(0, OUTSIDE.herald - outsideness(g)) / LIGHTEST);
  if (!next && !lines) return heraldOpen(g) ? [t('book.throne')] : [];
  if (!next && !signed(g, 3)) return []; // (the free demo: his page goes no farther there)
  if (lines) return [lines === 1 ? t('book.roomOne') : lines > 9 ? t('book.roomMany') : t('book.room', { n: inWords(lines) })];
  return [t('book.full'), t(next?.lands ? 'book.lands' : 'book.want')];
}

/** The foot of the page, which stands on the Elder Sign's as well: the first of it is what matters most now. */
export function bookFoot(g: Game): string[] {
  if (!g.overworld || ended(g) || !pageLines(g).length) return [];
  return [...holdLines(g), ...roomLines(g)];
}

/** The page as it stands. Null before there is anything on it. */
export function bookPage(g: Game): BookPage | null {
  const lines = pageLines(g);
  if (!g.overworld || !lines.length) return null;
  const { told } = g.overworld;
  return {
    title: bookTitle(g),
    ...(byHis(g) && { head: t('book.copy') }),
    lines: lines.map((l): PageLine => l.step
      ? { text: t(`book.step${l.step}`), ink: 1, struck: l.struck, step: true, ...(l.struck && told.has(slippedKey(l.step)) && { note: t('book.slipped') }) }
      : { text: story(lineOf(g, l.deed!)), place: placeName(DEEDS[l.deed!]?.realm), ink: l.struck || !l.weight ? 1 : l.left / l.weight, struck: l.struck }),
    foot: [...bookFoot(g), ...(signed(g, 1) || __DEMO__ || ended(g) ? [] : [t('ways.if')])],
    small: t('book.word'),
  };
}

/** What an Elder Sign's page says of it: what let go in the dark of this rest; else the foot of the page. And whether he can say his own name there. */
export function signBook(g: Game): { lines: readonly string[]; canSay: boolean } {
  const slip = letGoNow(g);
  return { lines: [...(slip ? [t(`book.slip${slip}`)] : []), ...bookFoot(g)].slice(0, 2), canSay: canSayName(g) };
}
