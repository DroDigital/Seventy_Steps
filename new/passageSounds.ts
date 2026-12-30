/**
 * The sound of a journey (2026-12-29; docs/VEIL.md, docs/SOUND.md), made to the length of what is seen of it (passage.ts): the world is drawn under in
 * one breath, and a lid closes over it, far down; in the dark there is a low hum, which brightens as the seventy lights come; then the sign takes
 * light from its root to its crown, the lantern's flame catches, and the other place is let out as that breath was taken in. Each way has a voice of
 * its own in it: a gate's light rings, the dead let their last breath go, and the way down to the dream goes down. render/audio/passageAudio.ts plays them.
 */

import { FLAME_SWELLS, OPENS_AFTER, OPENS_IN, type WayId } from './passage';
import { chord, noise, notes, tone, type Sound } from './sounds';

/** What is played of these recipes' own level. */
export const PASSAGE_GAIN = 0.62;

/** A breath drawn in: it swells, and brightens, until it is stopped. */
const breath = (seconds: number, from: number, to: number, gain: number): Sound => [
  noise('bandpass', from, seconds, gain, { to, q: 1.1, attack: seconds * 0.88 }),
  noise('highpass', 4200, seconds, gain * 0.13, { attack: seconds * 0.8 }), // (the grains of it)
];
/** The water closes over us, felt more than heard. */
const lid = (at: number, gain: number): Sound => [
  tone('sine', 66, 1.8, gain, { at, to: 36, attack: 0.03 }),
  noise('lowpass', 340, 1.2, gain * 0.5, { at, to: 80, attack: 0.04 }),
];

/** The stair goes down by whole tones, each a little sooner on the one before. */
const DOWN = [659.3, 587.3, 523.3, 466.2, 415.3, 370, 329.6];

/** The world goes, in `s` seconds. */
export function goes(way: WayId | 'title', s: number): Sound {
  if (way === 'gate') return [...breath(s, 420, 2500, 0.42), ...chord('sine', [587.3, 880, 1318.5, 1760], s + 0.7, 0.26, { attack: s * 0.9, vibrato: [5, 12] }), tone('sine', 82.4, s, 0.2, { to: 123.5, attack: s * 0.85 }), ...lid(s, 0.4)];
  if (way === 'death') return [noise('lowpass', 1100, s + 0.5, 0.34, { to: 130, attack: s * 0.2 }), noise('highpass', 5200, s + 0.4, 0.03, { attack: s * 0.35 }), tone('sine', 55, s + 1.6, 0.42, { to: 27.5, attack: s * 0.5 })];
  if (way === 'dream') return [...breath(s, 260, 900, 0.3), ...notes('sine', DOWN.map((hz, i) => [s * (1 - (1 - i / DOWN.length) ** 0.8), hz, 1.7]), 0.085, { attack: 0.02 }), tone('sine', 110, s + 1.2, 0.26, { to: 49, attack: s * 0.4 }), ...lid(s, 0.42)];
  return [...breath(s, 230, 1700, 0.52), tone('sine', 55, s, 0.24, { to: 82.4, attack: s * 0.85 }), ...lid(s, 0.55)];
}

/** The lantern's flame takes: a soft gust, and a warmth under it. */
const catches = (at: number): Sound => [noise('lowpass', 240, 0.5, 0.5, { at: at - 0.09, to: 1300, attack: 0.09 }), tone('sine', 74, 0.6, 0.34, { at: at - 0.09, to: 116, attack: 0.09 })];
/** The other place is let out: the breath, the other way about. */
const letOut = (at: number, seconds: number, gain: number): Sound => [
  noise('bandpass', 1900, seconds, gain, { at, to: 230, q: 1, attack: seconds * 0.16 }),
  tone('sine', 98, seconds + 0.5, gain * 0.35, { at, to: 65.4, attack: seconds * 0.3 }),
];
/** The sign takes light, from its root to its crown. */
const STROKE = notes('sine', [[0, 329.6, 0.9], [0.045, 493.9, 1], [0.09, 659.3, 1.2]], 0.06, { attack: 0.02 });

/** The other place comes. */
export function comes(way: WayId | 'title'): Sound {
  const [after, out] = [OPENS_AFTER[way], OPENS_IN * 1.15];
  if (way === 'gate') return [...breath(after + 0.2, 380, 2400, 0.4), ...chord('sine', [880, 1318.5, 1760], after + 0.8, 0.14, { attack: after, vibrato: [5, 12] }), ...letOut(after, out, 0.42)];
  if (way === 'dream') return [tone('sine', 220, after + 0.35, 0.2, { to: 55, attack: 0.08 }), ...catches(FLAME_SWELLS.down), ...letOut(after, out, 0.36)];
  if (way === 'death') return [...STROKE, ...catches(FLAME_SWELLS.by), ...letOut(after, out, 0.3), tone('sine', 55, 2.2, 0.3, { to: 110, attack: 0.9 })]; // (a rise out of it: it was the waking's own sound from the first)
  return [...STROKE, ...catches(FLAME_SWELLS.by), ...letOut(after, out, 0.42)];
}

/** The hum of the dark: its tones (Hz), how loud, and how much of that only comes with the lights; the water in it, which wanders; how it comes and goes (seconds). */
export const HUM = {
  tones: [[55, 0.05, 0], [55.55, 0.036, 0], [82.6, 0.016, 0.4], [110.3, 0.012, 1], [165.2, 0.007, 1]] as readonly (readonly [hz: number, gain: number, lit: number])[],
  water: { hz: 190, gain: 0.05, wanders: 0.35, every: 7 },
  comes: 0.7,
  goes: 0.4,
} as const;
