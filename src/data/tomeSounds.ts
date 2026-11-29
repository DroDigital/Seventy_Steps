/**
 * The sound of a tome shutting itself when its page is put away (2026-11-29; render/tomeViews.ts): the riffle of its leaves falling to, the clap
 * of its boards, the breath of dust it lets out, and a low voice under it that sinks away as the book goes. A recipe of the same layers as
 * data/sounds.ts, played with a little variation drawn each time. Data only.
 */

import { noise, tone, type Sound } from './sounds';

const RIFFLE = [0, 0.06, 0.12, 0.18, 0.24, 0.29, 0.34, 0.38, 0.42] as const; // the leaves, faster as the boards come together

export const TOME_SHUT: Sound = [
  ...RIFFLE.map((at, k) => noise('bandpass', 2600 + 240 * (k % 3), 0.04, 0.1 + 0.012 * k, { at, q: 2.5 })), // each leaf
  noise('lowpass', 420, 0.22, 0.6, { at: 0.48, to: 110, q: 0.9 }), // the clap of the boards
  tone('sine', 96, 0.34, 0.5, { at: 0.48, to: 42 }), // and its weight
  noise('highpass', 3800, 0.5, 0.07, { at: 0.5, attack: 0.08 }), // the dust it breathes out
  tone('sawtooth', 73, 1.4, 0.12, { at: 0.5, to: 49, attack: 0.25, vibrato: [5, 3], filter: { type: 'lowpass', hz: 520, to: 160 } }), // the voice under it, sinking
  tone('sine', 1174, 0.9, 0.05, { at: 0.55, to: 880, attack: 0.2 }), // a thin high note, as of glass
];
