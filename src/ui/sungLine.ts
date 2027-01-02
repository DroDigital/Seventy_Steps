/**
 * The words of what is sung in the sky in a later night (docs/OUTSIDENESS.md 4.6; when it is sung: systems/claimSung.ts), at the foot of the picture. It begins as the night itself began,
 * with the crickets; then each word of a couplet comes as it is sung, and the two lines stand together until the last of them is out. What is sung at a step of the Tall Man's path one
 * knows, or does not understand: there it is written what he hears. Somebody's noise drives the words away with the voices, and what had not been sung yet never comes.
 * The tale's own words in English; in another language as they would be sung in it (data/lang/story/outside/sung.ts). `sungWords` is pure.
 */

import { story } from '../core/i18n';
import { NOTES_OF, SUNG_AFTER, type ClaimAgain } from '../data/claimNights';
import { RHYME } from '../data/claimSong';
import { CRICKETS_STOP, SUNG_NEARER } from '../data/cutscenesClaim';
import type { Singing } from '../systems/claimSung';
import { CAPTION_BAND } from './captions';
import type { CentreColumn } from './centreColumn';
import { el, setStyle } from './hudKit';

const NOTES = 7; // to a line
const TIMES = {
  comes: 0.45, // seconds in which a word comes
  early: 0.12, // and how long before its note
  crickets: [0.15, SUNG_AFTER + 0.2], // when it is written that they have stopped
  stays: 1.7, // seconds the words stand after the last note
  fades: 0.9, // in which they go then...
  turns: 0.45, // ...in which the crickets' line makes room for them...
  driven: 0.5, // ...and when they are driven away
} as const;

export interface SungRow {
  readonly words: readonly { readonly text: string; readonly at: number }[];
  readonly until: number; // the song's second at which it has gone...
  readonly goes: number; // ...and how long it takes to
  readonly line: 0 | 1; // the upper, or the lower
}

/** How many syllables a word has, as near as its vowels tell: a mute e at the end counts for none. */
export function syllables(word: string): number {
  const letters = word.toLowerCase().replace(/['’]/g, '');
  const groups = letters.match(/[aeiouyàâäáéèêëíîïóôöúùûüœ]+/g)?.length ?? 0;
  return Math.max(1, groups - (groups > 1 && /[^aeiouyàâäáéèêëíîïóôöúùûüœ]es?[^\p{L}]*$/u.test(letters) ? 1 : 0));
}

/** The words of it with the second of the song at which each is to be read. */
export function sungWords(what: ClaimAgain, n: number): readonly SungRow[] {
  const notes = NOTES_OF[what];
  const last = notes.at(-1)!;
  const until = last.at + last.held + TIMES.stays;
  const crickets: SungRow = { words: [{ text: story(CRICKETS_STOP), at: TIMES.crickets[0] }], until: TIMES.crickets[1], goes: TIMES.turns, line: 0 };
  if (what === 'step') return [crickets, { words: [{ text: story(SUNG_NEARER[n - 1]!), at: notes[0]!.at }], until, goes: TIMES.fades, line: 0 }];
  return [crickets, ...RHYME[n - 1]!.map((line, row): SungRow => {
    const words = story(line).split(/\s+/); // (a French colon keeps its space: it is a word of its own, and comes with the one before it)
    const counts = words.map((w) => (/\p{L}/u.test(w) ? syllables(w) : 0));
    const all = counts.reduce((a, b) => a + b, 0);
    let sung = 0;
    return {
      until,
      goes: TIMES.fades,
      line: row as 0 | 1,
      words: words.map((text, i) => {
        const at = (Math.min(sung, all - 0.01) / all) * NOTES;
        const note = notes[row * NOTES + Math.floor(at)]!;
        sung += counts[i]!;
        return { text, at: note.at + (at % 1) * note.held };
      }),
    };
  })];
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
