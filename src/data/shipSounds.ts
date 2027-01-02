/**
 * What the Alert sounds like (2026-12-23; render/audio/shipAudio.ts plays it): her engine, a stroke at a time, faster and harder as the steam mounts;
 * the water along her side; the telegraph's bell as an order is rung; and, recorded (data/samples.ts), her whistle, her gun and her side stove in.
 */

import { noise, tone, type Sound } from './sounds';

/** One stroke: the exhaust up her funnel, the iron under it. The down-stroke is the heavier. */
export const ENGINE_STROKES: readonly Sound[] = [
  [noise('lowpass', 620, 0.24, 0.5, { to: 130, attack: 0.012 }), tone('sine', 62, 0.16, 0.5, { to: 38 }), noise('bandpass', 2100, 0.11, 0.05, { at: 0.02, q: 0.8 })],
  [noise('lowpass', 480, 0.2, 0.36, { to: 120, attack: 0.016 }), tone('sine', 54, 0.13, 0.32, { to: 36 }), noise('bandpass', 1700, 0.09, 0.035, { at: 0.03, q: 0.8 })],
];

/** The engine room's telegraph: the handle's clack, the bell struck twice. */
export const TELEGRAPH: Sound = [
  noise('bandpass', 1900, 0.04, 0.3, { q: 3 }),
  ...[0.09, 0.27].flatMap((at) => [tone('sine', 1568, 0.7, 0.1, { at }), tone('sine', 3270, 0.4, 0.045, { at }), tone('sine', 4620, 0.22, 0.02, { at })]),
];

export const SHIP_MIX = {
  strokes: [1.5, 5.2], // strokes a second: lying to, and with all her steam up
  engine: [0.2, 0.62], // a stroke's level, the same
  engineRange: 75, // metres
  wash: 0.16, // the water along her side at full speed
  washFull: 13, // m/s
  washRange: 48,
  washHz: [1000, 3000], // Hz the wash's top is let through to, dead slow and at full speed
  bell: 0.3,
  whistle: 0.55,
  whistleRange: 260,
  gun: 1,
  gunRange: 300,
  stove: 0.9,
  shoulders: 0.7, // her side against him
  landed: 0.75, // her ball going home
} as const;
