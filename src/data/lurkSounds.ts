/**
 * What an ambush and a drop sound of (round 127; render/lurkFx.ts plays them): a foe springing from where it lay, and a body landing on stone
 * from a ledge's height. Data only.
 */

import { noise, tone, type Sound } from './sounds';

export const LURK_SOUNDS = {
  /** A rush, a scrape, and under them a low thud of its weight. */
  spring: [
    noise('bandpass', 700, 0.45, 0.5, { to: 1800, q: 1.1, attack: 0.05 }),
    noise('bandpass', 2400, 0.12, 0.25, { at: 0.08, q: 3 }),
    tone('sine', 62, 0.35, 0.5, { at: 0.05, to: 40, attack: 0.01 }),
  ],
  land: [
    tone('sine', 70, 0.28, 0.6, { to: 42, attack: 0.005 }),
    noise('lowpass', 600, 0.16, 0.6),
    noise('bandpass', 1500, 0.22, 0.2, { at: 0.04, q: 1.5 }), // the scuff of the boots
  ],
} satisfies Record<string, Sound>;
