/**
 * The title's wordmark, planned (playtest round 20; logo.ts draws it): SEVENTY STEPS cut in stone under
 * a small Elder Sign. When the title opens the letters take fire, from the middle of the name outward
 * (2026-12-30: the lights that bring it are thrown out from behind it), and the sign
 * crowns them. (Round 38: the flight of seventy treads beneath it is gone: it read as cheap.) All of
 * it is a function of the seconds since the title opened, and of the great heart that beats behind it
 * (render/deep/score.ts), so any moment can be drawn. Pure: no canvas.
 */

import { flash } from '../render/deep/score';

export const LOGO = {
  size: [256, 82] as const, // logical pixels, drawn at two screen pixels each
  words: [
    { text: 'SEVENTY', size: 23, track: 9, baseline: 41, first: 1.02, gap: 0.115 }, // each letter: its size (px), the space between letters, its baseline row, when the middle one takes fire and how much later each beside it (s)
    { text: 'STEPS', size: 33, track: 8, baseline: 71, first: 1.1, gap: 0.13 },
  ],
  sigil: { at: 1.62, y: 15 }, // when the Elder Sign above the words comes alight, and its middle row
  breathe: 0.28, // Hz the resting glow breathes at
  behind: { from: 0.012, apart: 0.011 }, // the light of a beat goes by behind the name: beats until it is at the middle letters, and from one to the next
};

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const smooth = (x: number): number => x * x * (3 - 2 * x);

/** How many letters it is from the middle of its word. */
const aside = (w: 0 | 1, k: number): number => Math.abs(k - (LOGO.words[w].text.length - 1) / 2);

/** When letter `k` of word `w` takes fire. */
export const letterTime = (w: 0 | 1, k: number): number => LOGO.words[w].first + LOGO.words[w].gap * aside(w, k);

/** How lit letter `k` of word `w` is at `t`: 0 before it takes fire, a flash of about 1.6 within a moment of it, then 1 breathing. */
export function letterLight(w: 0 | 1, k: number, t: number): number {
  const x = t - letterTime(w, k);
  if (x <= 0) return 0;
  const rest = 0.94 + 0.06 * Math.sin(t * Math.PI * 2 * LOGO.breathe + k * 0.9 + w * 2);
  return rest * smooth(clamp(x / 0.12, 0, 1)) + Math.exp(-x * 3.5);
}

/** How lit the Elder Sign above the words is at `t`. */
export function sigilLight(t: number): number {
  const x = t - LOGO.sigil.at;
  if (x <= 0) return 0;
  return (0.85 + 0.15 * Math.sin(t * Math.PI * 2 * LOGO.breathe)) * smooth(clamp(x / 0.35, 0, 1)) + Math.exp(-x * 3.5);
}

/** How much of a beat's light there is behind letter `k` of word `w` (0..1), `beats` after the first: it comes from the heart behind the middle of the name, and goes out to either side. */
export function letterBehind(w: 0 | 1, k: number, beats: number): number {
  const late = beats - LOGO.behind.from - LOGO.behind.apart * aside(w, k);
  return late < 0 ? 0 : flash(late - Math.floor(late));
}

/** The seconds after which nothing more takes fire: the wordmark is whole. */
export const SETTLED = Math.max(LOGO.sigil.at + 1, ...LOGO.words.map((_, w) => letterTime(w as 0 | 1, 0) + 1));
