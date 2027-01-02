/**
 * The words of what is sung in the sky in a later night (docs/OUTSIDENESS.md 4.6; when it is sung: systems/claimSung.ts), at the foot of the picture. It begins as the night itself began,
 * with the crickets; then each word of a couplet comes as it is sung, and the two lines stand together until the last of them is out. What is sung at a step of the Tall Man's path one
 * knows, or does not understand: there it is written what he hears. Somebody's noise drives the words away with the voices, and what had not been sung yet never comes. At the Court nobody
 * sings the last two lines: one of the flutes has begun again, and he has the words to it.
 * The tale's own words in English; in another language as they would be sung in it (data/lang/story/outside/sung.ts). `sungWords` is pure.
 */

import { localeId, story } from '../core/i18n';
import { NOTES_OF, SUNG_AFTER, type ClaimAgain } from '../data/claimNights';
import { RHYME } from '../data/claimSong';
import { CRICKETS_STOP, FLUTE_AGAIN, SUNG_NEARER } from '../data/cutscenesClaim';
import type { Singing } from '../systems/claimSung';
import { CAPTION_BAND } from './captions';
import type { CentreColumn } from './centreColumn';
import { el, setStyle } from './hudKit';

const NOTES = 7; // to a line
const TIMES = {
  comes: 0.45, // seconds in which a word comes
  early: 0.12, // and how long before its note
  crickets: [0.05, SUNG_AFTER + 0.4], // when it is written that they have stopped...
  flute: 0.95, // ...and at the Court, that a flute has not: after its first note
  before: 0.1, // and how long before the first word that is gone there
  stays: 1.7, // seconds the words stand after the last note
  fades: 0.9, // in which they go then...
  turns: 0.4, // ...in which the crickets' line makes room for them...
  driven: 0.5, // ...and when they are driven away
} as const;

export interface SungRow {
  readonly words: readonly { readonly text: string; readonly at: number }[];
  readonly until: number; // the song's second at which it has gone...
  readonly goes: number; // ...and how long it takes to
  readonly line: 0 | 1; // the upper, or the lower
}

const VOWELS = 'aeiouyàâäáéèêëíîïóôöúùûüœ';
const GROUPS = new RegExp(`[${VOWELS}]+`, 'g');
const MUTE = new RegExp(`[^${VOWELS}]e(s?)$`);

/** How many of the notes a word takes: its syllables, as near as its vowels tell. An e at the end is mute in English, and in French where the line ends with it or a vowel follows; elsewhere it is sung. */
export function syllables(word: string, next: string | undefined, language: string): number {
  const bare = (w: string): string => w.toLowerCase().replace(/[^\p{L}]/gu, '');
  const letters = bare(word);
  const groups = letters.match(GROUPS)?.length ?? 0;
  const e = groups > 1 ? MUTE.exec(letters) : null;
  const mute = !!e && (language === 'en' || (language === 'fr' && (next === undefined || (!e[1] && VOWELS.concat('h').includes(bare(next)[0]!)))));
  return Math.max(1, groups - (mute ? 1 : 0));
}

/** A line's words with the note each begins on (0 is the first), and what share of that note has gone by then. */
export function sungTo(line: string, language: string): readonly { text: string; note: number }[] {
  const words: string[] = [];
  for (const w of line.split(/\s+/)) {
    if (/\p{L}/u.test(w) || !words.length) words.push(w);
    else words[words.length - 1] += `\u00a0${w}`; // (a colon that keeps its space, as in French, comes with the word before it)
  }
  const counts = words.map((w, i) => syllables(w, words[i + 1], language));
  const all = counts.reduce((a, b) => a + b, 0);
  let sung = 0;
  return words.map((text, i) => {
    const note = (sung / all) * NOTES;
    sung += counts[i]!;
    return { text, note };
  });
}

/** The words of it with the second of the song at which each is to be read. */
export function sungWords(what: ClaimAgain, n: number): readonly SungRow[] {
  const notes = NOTES_OF[what];
  const last = notes.at(-1)!;
  const until = last.at + last.held + TIMES.stays;
  const first: SungRow = what === 'court'
    ? { words: [{ text: story(FLUTE_AGAIN), at: TIMES.flute }], until: notes[0]!.at - TIMES.before, goes: TIMES.turns, line: 0 }
    : { words: [{ text: story(CRICKETS_STOP), at: TIMES.crickets[0] }], until: TIMES.crickets[1], goes: TIMES.turns, line: 0 };
  if (what === 'step') return [first, { words: [{ text: story(SUNG_NEARER[n - 1]!), at: notes[0]!.at }], until, goes: TIMES.fades, line: 0 }];
  return [first, ...RHYME[n - 1]!.map((line, row): SungRow => ({
    until,
    goes: TIMES.fades,
    line: row as 0 | 1,
    words: sungTo(story(line), localeId()).map(({ text, note }) => {
      const on = notes[row * NOTES + Math.floor(note + 1e-6)]!;
      return { text, at: on.at + Math.max(0, note - Math.floor(note + 1e-6)) * on.held };
    }),
  }))];
}

const share = (x: number): number => Math.min(1, Math.max(0, x));

export interface SungLine {
  /** Each drawn frame: `page` the page's milliseconds, `held`: something lies over the picture. */
  update(page: number, now: Singing | undefined, held: boolean): void;
  /** Words of it stand there, or will in a moment: nothing else is said beside them. */
  readonly busy: boolean;
}

export function createSungLine(column: CentreColumn): SungLine {
  const slot = column.slot();
  const it = el('', '', slot.root);
  it.className = 'heard sung';
  let song: Singing | null = null;
  let rows: { row: SungRow; root: HTMLElement; words: HTMLElement[] }[] = [];
  let driven = 0; // the page's milliseconds at which it was driven away, or was over
  const build = (now: Singing): void => {
    rows = sungWords(now.what, now.n).map((row) => {
      const root = el(`grid-area:${row.line + 1}/1`, '');
      const band = document.createElement('span');
      band.style.cssText = CAPTION_BAND;
      const words = row.words.map(({ text }, i) => {
        const word = document.createElement('span');
        word.textContent = text;
        if (i) band.append(' ');
        band.append(word);
        return word;
      });
      root.append(band);
      return { row, root, words };
    });
    it.replaceChildren(...rows.map((r) => r.root));
  };
  return {
    get busy() {
      return song !== null;
    },
    update(page, now, held) {
      const sings = now?.drowned === null ? now : null;
      if (sings && sings !== song) {
        [song, driven] = [sings, 0];
        build(sings);
      }
      if (!song) return;
      if (!sings && !driven) driven = page;
      const left = driven ? 1 - (page - driven) / (TIMES.driven * 1000) : 1;
      slot.show(left > 0 && !held);
      if (left <= 0) {
        song = null;
        return;
      }
      setStyle(it, 'opacity', left.toFixed(2));
      if (driven) return;
      for (const { row, root, words } of rows) {
        const seen = (at: number): number => share((song!.t - at + TIMES.early) / TIMES.comes);
        setStyle(root, 'opacity', Math.min(seen(row.words[0]!.at), share((row.until - song.t) / row.goes)).toFixed(2));
        words.forEach((word, i) => setStyle(word, 'opacity', seen(row.words[i]!.at).toFixed(2)));
      }
    },
  };
}
