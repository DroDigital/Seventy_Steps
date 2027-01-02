/**
 * The hands people write in (2026-12-28): a sheet somebody holds up instead of speaking, a page they hand over (data/asks/types.ts `HandedPage`).
 * Print is print in this game (IM Fell English: a note, a tome); what somebody writes before one's eyes is a hand, and two people do not write
 * alike. Two faces, both period and both plain to read at the size of a caption: a schooled pen (La Belle Aurore) and a rounder, heavier one
 * (Cedarville Cursive). Both are Kimberly Geswein's, under the SIL Open Font License 1.1 (public/fonts/CREDITS-HANDS.md, with the licences beside it).
 * Their capital I is the round one the schools of the time taught, which is read as an S now ("S killed her"): it is the game's own, a plain one
 * (tools/fonts/hand_capital.py), and stands before them for that letter alone.
 * They are fetched when the talks are made (ui/dialogue.ts) and not before the title: until one has come, or if none does, the period face's
 * italic stands in for it.
 */

import { PERIOD } from './hudKit';

export interface HandFile {
  family: string;
  file: string; // under public/fonts
  range?: string; // the characters it is used for (CSS unicode-range); all it has, if none
}
/** The capital I of every hand. */
const CAPITAL = 'Seventy Hands';
export const HAND_FILES: readonly HandFile[] = [
  { family: 'La Belle Aurore', file: 'LaBelleAurore-Regular.woff2' },
  { family: 'Cedarville Cursive', file: 'CedarvilleCursive-Regular.woff2' },
  { family: CAPITAL, file: 'SeventyHands-Regular.woff2', range: 'U+0049' },
];

export interface Hand {
  face: string; // a CSS font-family
  size: number; // × the size print is set in there: a hand's letters are small for its size
  unsteady: number; // how far a word strays from its line (0: it does not), in hundredths of an em
}

const hand = (family: string, size: number, unsteady = 0): Hand => ({ face: `'${CAPITAL}','${family}',${PERIOD}`, size, unsteady });
const PEN = hand('La Belle Aurore', 1.3);
const ROUND = hand('Cedarville Cursive', 1.2);

/** Whose hand is not the schooled one: by their ids (data/speakers.ts). */
const OF: Readonly<Record<string, Hand>> = {
  ed: { ...PEN, unsteady: 5 }, // "too far gone": his own hand, written with fingers that will not hold a pencil
  akeley: ROUND,
  johansen: ROUND,
  operator: ROUND,
  peaslee: ROUND, // (the one line of another hand that stays in the investigator's notebook: data/wrongs.ts)
};

/** Whoever is asked for by this name writes as the investigator does: what is written down in the journal. */
export const OWN = 'investigator';

/** The hand somebody writes in. */
export const handOf = (who: string): Hand => OF[who] ?? PEN;

let asked = false;
/** Fetches the hands, once. A hand that does not come leaves the period face in its place. */
export function loadHands(): void {
  if (asked || typeof document === 'undefined' || !document.fonts || typeof FontFace === 'undefined') return;
  asked = true;
  for (const f of HAND_FILES) {
    const face = new FontFace(f.family, `url(${import.meta.env.BASE_URL}fonts/${f.file}) format('woff2')`, f.range ? { unicodeRange: f.range } : undefined);
    face.load().then(
      (loaded) => void document.fonts.add(loaded),
      () => undefined,
    );
  }
}

/** Where the word `k` of a line lies in an unsteady hand: a little off the line and a little aslant, the same each time it is drawn. */
export function stray(h: Hand, k: number): string {
  if (!h.unsteady) return '';
  const wave = (n: number): number => Math.sin(k * n + 1.7) * Math.cos(k * 0.61 * n);
  return `display:inline-block;transform:translateY(${((wave(2.3) * h.unsteady) / 100).toFixed(3)}em) rotate(${(wave(3.7) * h.unsteady * 0.34).toFixed(2)}deg)`;
}
