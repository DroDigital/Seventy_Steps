/**
 * What is heard of the gifts and the prices of both roads (2027-01-02; systems/bothRoads.ts; docs/OUTSIDENESS.md 7.2, 8.2). The low note is three overtones of the one tone that is sung in the
 * night sky (data/claimSong.ts), so that whoever has heard the one knows the other; the rest are small things: glass against a button, silver on skin, somebody clearing his throat, brown
 * paper. Made here until somebody records them (each goes by a key of its own, `road:...`). Render only.
 */

import { TONE } from '../../data/claimSong';
import { noise, tone, type Layer, type Sound } from '../../data/sounds';
import type { GameEvents } from '../../systems/gameEvents';

export type RoadSound = GameEvents['RoadSound']['what'];

/** One swell of it: the third, the fourth and the sixth of its voices, a hair apart as they are in the sky. */
const NOTE: Sound = [
  tone('sine', TONE * 3, 2.9, 0.42, { attack: 0.5, vibrato: [0.7, 7] }),
  tone('sine', TONE * 4, 2.6, 0.3, { at: 0.08, attack: 0.55, vibrato: [0.6, 8] }),
  tone('triangle', TONE * 6, 2.2, 0.1, { at: 0.16, attack: 0.6, vibrato: [0.8, 9], filter: { type: 'lowpass', hz: 620, q: 0.7 } }),
  tone('sine', TONE * 2, 3, 0.2, { attack: 0.4 }),
];

/** A throat cleared: the breath held back, and let go twice. `hz`: whose. */
const throat = (hz: number, soft: number): Sound => [0, 0.2].flatMap((at, i): Layer[] => [
  noise('bandpass', 620 - 90 * i, 0.15, 0.3 * soft, { at, to: 420, q: 0.9, attack: 0.02 }),
  tone('sawtooth', hz * (1 - 0.1 * i), 0.14, 0.2 * soft, { at: at + 0.01, to: hz * 0.74, attack: 0.02, vibrato: [31, 90], filter: { type: 'bandpass', hz: 540, q: 1.1 } }),
]);

const SOUNDS: Readonly<Record<Exclude<RoadSound, 'dog' | 'horse'>, { sound: Sound; gain: number; range: number }>> = {
  note: { sound: NOTE, gain: 0.55, range: 40 },
  coat: { sound: [noise('bandpass', 1300, 0.16, 0.14, { q: 0.7, attack: 0.04 }), tone('sine', 2350, 0.22, 0.14, { at: 0.17 }), tone('sine', 3910, 0.12, 0.07, { at: 0.17 }), noise('bandpass', 900, 0.2, 0.08, { at: 0.26, q: 0.8, attack: 0.05 })], gain: 0.7, range: 12 },
  silver: { sound: [noise('highpass', 3600, 0.42, 0.2, { to: 5200, attack: 0.02 }), noise('bandpass', 1500, 0.2, 0.12, { at: 0.03, q: 1.2 }), noise('bandpass', 700, 0.18, 0.16, { at: 0.16, to: 1100, q: 0.8, attack: 0.07 })], gain: 0.6, range: 12 }, // (and the breath he draws in)
  throat: { sound: throat(118, 1), gain: 0.5, range: 14 },
  cough: { sound: [...throat(96, 1), noise('bandpass', 760, 0.2, 0.5, { at: 0.62, to: 480, q: 0.7, attack: 0.01 }), noise('bandpass', 700, 0.24, 0.36, { at: 0.86, to: 430, q: 0.7, attack: 0.01 })], gain: 0.9, range: 60 },
  paper: { sound: [noise('highpass', 2400, 0.1, 0.2, { attack: 0.01 }), noise('bandpass', 3100, 0.24, 0.16, { at: 0.12, to: 1900, q: 0.7, attack: 0.03 }), noise('highpass', 2900, 0.12, 0.14, { at: 0.42, attack: 0.02 })], gain: 0.6, range: 12 },
};

interface Ears {
  recipe(key: string, sound: Sound, o?: { at?: GameEvents['RoadSound']['at']; gain?: number; range?: number; vary?: number }): boolean;
  dog(at: NonNullable<GameEvents['RoadSound']['at']>, n: number): void;
  horse(): void;
}

/** `n`: the how-manieth, for a dog that is not the last one. */
export function soundsOfRoads({ what, at }: GameEvents['RoadSound'], n: number, ears: Ears): void {
  if (what === 'dog') return void (at && ears.dog(at, n));
  if (what === 'horse') return ears.horse();
  const { sound, gain, range } = SOUNDS[what];
  ears.recipe(`road:${what}`, sound, { at, gain, range, vary: what === 'note' ? 0 : 0.25 });
}
