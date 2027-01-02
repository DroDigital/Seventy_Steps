/**
 * The page the investigator does not remember writing, in words (2026-12-29; docs/OUTSIDENESS.md 3.4): a line for each thing he did for the tall
 * man or as he would have had it done, with the place; his three steps among them; and at its foot how much room there is, or how much holds what
 * he signed. Nothing on it is a figure, and nothing on it judges. What a line weighs is seen in its ink: what was put right is struck through, and
 * what was well done since has taken the ink out of the last lines before it. How it is drawn is ui/bookPage.ts's. Pure: no Three.js.
 */

import { localeId, story, t } from '../core/i18n';
import { DEEDS } from '../data/deeds';
import { goodThing } from '../data/good';
import { OUTSIDE, WEIGHT } from '../data/outside';
import { slippedKey, turnedKey } from '../data/outsideKeys';
import { getRegion } from '../data/regions';
import { speakerDef } from '../data/speakers';
import { changed, lastPaled, letGoNow } from './book';
import type { Game } from './components';
import { ended } from './endings';
import { byHis } from './fairCopy';
import { canSayName } from './byHand';
import { heldBy, heraldOpen, lastStep, lineOf, outsideness, pageLines, signed, type Line } from './outsideness';
import { inWords } from './roads';
import { wanting } from './steps';

/** One line of it. */
export interface PageLine {
  text: string;
  place?: string;
  ink: number; // how much of it is left (0..1): what is wholly gone can still be read
  struck: boolean;
  step?: true; // one of the three steps: written larger
  slipped?: true; // ...that is struck out, and not by him
  note?: string; // what stands small beside it: since when it has been pale, or that he does not remember it
  until?: string; // what stands under the last of the lines that have gone pale by themselves
  was?: { ink: number; struck: boolean }; // as it stood when he last held the page open, where it has changed since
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

/** Names one after another, as the language chosen joins them; the article of one that does not begin the sentence is a small one. */
const ARTICLE = /^(The|Der|Die|Das|Le|La|Les|L['’]|El|Los|Las)(?=[ \p{Lu}])/u;
const namesOf = (names: readonly string[]): string =>
  new Intl.ListFormat(localeId(), { type: 'conjunction' }).format(names.map((n, i) => (i ? n.replace(ARTICLE, (a) => a.toLowerCase()) : n)));

/** Since when a line has been pale: who had an answer of him, who came through, what else was well done or put right; and that this is what it did. */
function sinceWhen(line: Line): string | undefined {
  const was = (line.struck ? [] : (line.by ?? [])).map((key) => goodThing(key));
  const said: string[] = [];
  for (const kind of ['said', 'kept'] as const) {
    const names = [...new Set(was.flatMap((w) => (w && 'who' in w && w.kind === kind ? [speakerDef(w.who)?.name ?? ''] : [])))];
    const known = names.filter(Boolean).map((n) => story(n));
    if (known.length) said.push(t(known.length > 1 ? `book.since.${kind}All` : `book.since.${kind}`, { name: namesOf(known) }));
    else if (names.length) said.push(t('book.since.some'));
  }
  for (const kind of ['declined', 'laid'] as const) if (was.some((w) => w?.kind === kind)) said.push(t(`book.since.${kind}`));
  if (!line.struck && line.by?.some((key) => key.startsWith(turnedKey('')))) said.push(t('book.since.righted'));
  return said.length ? [...said, t('book.since.pale').replaceAll(' ', '\u00a0')].join(' ') : undefined;
}

const inkOf = (l: Line): number => (l.step || l.struck || !l.weight ? 1 : l.left / l.weight);

/** The page as it stands. Null before there is anything on it. */
export function bookPage(g: Game): BookPage | null {
  const lines = pageLines(g);
  if (!g.overworld || !lines.length) return null;
  const { told } = g.overworld;
  const before = changed(g);
  const oldest = lines.filter((l) => l.old && !l.struck).at(-1); // (said once, at the last of them: that is as far as it goes)
  return {
    title: bookTitle(g),
    ...(byHis(g) && { head: t('book.copy') }),
    lines: lines.map((l): PageLine => {
      const then = before?.find((o) => (l.step ? o.step === l.step : o.deed === l.deed));
      const was = then && (inkOf(then) > inkOf(l) || then.struck !== l.struck) ? { ink: inkOf(then), struck: then.struck } : undefined;
      const slipped = l.step && l.struck && told.has(slippedKey(l.step));
      const note = slipped ? t('book.slipped') : sinceWhen(l);
      return {
        ...(l.step ? { text: t(`book.step${l.step}`), step: true } : { text: story(lineOf(g, l.deed!)), place: placeName(DEEDS[l.deed!]?.realm) }),
        ink: inkOf(l), struck: l.struck, ...(slipped && { slipped }), ...(note && { note }), ...(l === oldest && { until: t('book.old') }), ...(was && { was }),
      };
    }),
    foot: [...bookFoot(g), ...(signed(g, 1) || __DEMO__ || ended(g) ? [] : [t('ways.if')])],
    small: t('book.word'),
  };
}

/** The line that the last good thing took something out of, as it was before and is now: what stands for a moment under somebody's words when he has answered them well (ui/dialogue.ts). */
export function palingLine(g: Game): PageLine | null {
  const p = lastPaled(g);
  if (!p?.line.deed) return null;
  return { text: story(lineOf(g, p.line.deed)), ink: inkOf(p.line), struck: false, was: { ink: p.line.weight ? p.before / p.line.weight : 1, struck: false } };
}

/** What an Elder Sign's page says of it: what let go in the dark of this rest; else the foot of the page. And whether he can say his own name there. */
export function signBook(g: Game): { lines: readonly string[]; canSay: boolean } {
  const slip = letGoNow(g);
  return { lines: [...(slip ? [t(`book.slip${slip}`)] : []), ...bookFoot(g)].slice(0, 2), canSay: canSayName(g) };
}
