/**
 * How the five afflictions, the weapon oils and a hold sound (2026-12-29, docs/AFFLICTIONS.md §3): what each is, and no bell for any of them. One
 * that takes hold is heard once and plainly, on the investigator or where the creature stands; what wears on is heard at each hurt, softly; and
 * each ends with a sound of its own ending. Recipes of the layers of data/sounds.ts, each heard as its recordings (data/recordedAs.ts, 2027-01-02) and
 * played by render/audio/ailAudio.ts; a hold has his coat straining under its grip. tests/ailSounds.test.ts keeps each at the level of its class. Data only.
 */

import type { AfflictionId } from './afflictions';
import type { HoldStyle } from './holdStyles';
import { noise, tone, type Sound } from './sounds';

type PerAffliction = Readonly<Record<AfflictionId, Sound>>;

/** It takes hold. */
export const AIL_TAKES: PerAffliction = {
  // Cloth and skin parted, and the blood that comes: a wet rip, then its patter on the ground.
  bleed: [
    noise('bandpass', 1500, 0.13, 0.8, { to: 620, q: 1.1, attack: 0.004 }), noise('lowpass', 480, 0.2, 0.6, { at: 0.02, to: 160 }), tone('sine', 92, 0.22, 0.34, { at: 0.01, to: 46, attack: 0.004 }),
    ...[0.2, 0.27, 0.31, 0.4, 0.46, 0.57, 0.71].map((at, k) => noise('bandpass', 900 + 210 * (k % 3), 0.05, 0.4 - 0.035 * k, { at, to: 420, q: 2.6 })),
  ],
  // A stomach turning over: a slow bubble that will not come up, and a sour, sinking note.
  poison: [
    ...[0, 0.13, 0.22, 0.38, 0.52].map((at, k) => tone('sine', 128 + 22 * (k % 3), 0.15, 0.32 - 0.03 * k, { at, to: 236 + 30 * (k % 2), attack: 0.03 })),
    noise('bandpass', 420, 0.7, 0.5, { to: 210, q: 2.2, attack: 0.09 }), tone('triangle', 196, 0.95, 0.09, { at: 0.08, to: 147, attack: 0.16, vibrato: [4.5, 45] }), tone('triangle', 208, 0.95, 0.07, { at: 0.08, to: 151, attack: 0.16, vibrato: [3.7, 38] }),
  ],
  // It catches: the air drawn in, the whump of cloth taking fire, and its crackle.
  burn: [
    noise('bandpass', 500, 0.16, 0.36, { to: 1500, q: 0.9, attack: 0.12 }), noise('lowpass', 700, 0.5, 0.85, { at: 0.12, to: 130, attack: 0.012 }), tone('sine', 88, 0.42, 0.4, { at: 0.12, to: 40, attack: 0.01 }),
    noise('bandpass', 1700, 0.95, 0.26, { at: 0.18, to: 1000, q: 0.8, attack: 0.12 }), ...[0.24, 0.33, 0.37, 0.49, 0.6, 0.66, 0.83].map((at, k) => noise('highpass', 3300 + 260 * (k % 4), 0.022, 0.34, { at, attack: 0.001 })),
  ],
  // Rime running over a pane, and locking.
  frost: [
    ...[0, 0.045, 0.08, 0.13, 0.16, 0.22, 0.3].map((at, k) => noise('bandpass', 3100 + 420 * ((k * 5) % 7), 0.035, 0.36, { at, q: 5, attack: 0.001 })),
    noise('highpass', 4300, 0.42, 0.13, { to: 7200, attack: 0.09 }), tone('sine', 2350, 0.62, 0.05, { at: 0.12, to: 2310 }), tone('sine', 3130, 0.5, 0.034, { at: 0.2, to: 3080 }),
    noise('bandpass', 1250, 0.07, 0.75, { at: 0.36, q: 1.4, attack: 0.001 }), tone('sine', 118, 0.3, 0.32, { at: 0.36, to: 58, attack: 0.003 }), // it locks
  ],
  // The mind slips: two notes that were one drift apart, under a breath drawn backward.
  delirium: [
    tone('sine', 311, 1.35, 0.13, { to: 277, attack: 0.3, vibrato: [5.1, 30] }), tone('sine', 311, 1.35, 0.13, { to: 349, attack: 0.3, vibrato: [4.3, 34] }), tone('triangle', 104, 1.2, 0.14, { to: 78, attack: 0.2, vibrato: [2.2, 60] }),
    noise('bandpass', 700, 0.75, 0.4, { to: 2400, q: 2.4, attack: 0.66 }), noise('bandpass', 1900, 0.5, 0.16, { at: 0.7, to: 760, q: 3, attack: 0.03 }),
  ],
};

/** A hurt of one that wears on, on the investigator (soft: it comes twice a second). None for those that have no such hurt. */
export const AIL_BEATS: Readonly<Partial<Record<AfflictionId, Sound>>> = {
  bleed: [noise('bandpass', 1100, 0.045, 0.5, { to: 480, q: 2.8 }), tone('sine', 210, 0.06, 0.12, { at: 0.004, to: 120 })],
  poison: [tone('sine', 142, 0.14, 0.24, { to: 212, attack: 0.03 }), noise('bandpass', 380, 0.12, 0.32, { q: 2.5, attack: 0.03 })],
  burn: [noise('bandpass', 1500, 0.32, 0.3, { to: 900, q: 0.8, attack: 0.06 }), ...[0.03, 0.12, 0.17].map((at, k) => noise('highpass', 3500 + 300 * k, 0.02, 0.32, { at, attack: 0.001 }))],
};

/** It is gone. */
export const AIL_ENDS: PerAffliction = {
  bleed: [noise('bandpass', 1300, 0.2, 0.38, { to: 700, q: 0.9, attack: 0.05 }), noise('bandpass', 2300, 0.06, 0.24, { at: 0.17, q: 2 })], // a cloth pressed and tied off
  poison: [noise('bandpass', 900, 0.75, 0.32, { to: 420, q: 1, attack: 0.16 }), tone('sine', 116, 0.5, 0.09, { at: 0.05, to: 98, attack: 0.12 })], // the breath let go
  burn: [noise('highpass', 2500, 0.6, 0.26, { to: 4600, attack: 0.012 }), noise('bandpass', 900, 0.4, 0.26, { to: 360, q: 0.9 })], // beaten out of the cloth
  frost: [...[0, 0.06, 0.1, 0.17].map((at, k) => noise('bandpass', 2600 + 500 * (k % 3), 0.03, 0.42, { at, q: 4, attack: 0.001 })), noise('bandpass', 1300, 0.3, 0.2, { at: 0.08, to: 700, q: 1 })], // it cracks and falls from him
  delirium: [tone('sine', 277, 0.55, 0.09, { to: 311, attack: 0.1 }), tone('sine', 349, 0.55, 0.09, { to: 311, attack: 0.1 }), noise('bandpass', 1100, 0.5, 0.18, { to: 560, q: 1.2, attack: 0.1 })], // the two notes are one again
};

/** What a blow of the kind a creature is weak to adds to its landing, and one it turns: a crack that goes in, a dead knock. */
export const BITES: Readonly<Record<'weak' | 'turned', Sound>> = {
  weak: [noise('bandpass', 2300, 0.05, 0.7, { to: 1300, q: 1.6, attack: 0.001 }), tone('triangle', 640, 0.18, 0.13, { to: 420, attack: 0.002 }), tone('sine', 84, 0.18, 0.4, { to: 44, attack: 0.002 })],
  turned: [noise('lowpass', 520, 0.09, 0.8, { to: 240, attack: 0.002 }), tone('sine', 156, 0.12, 0.3, { to: 118, attack: 0.002 }), noise('bandpass', 3000, 0.05, 0.12, { at: 0.012, q: 3 })],
};

/** What closes on him, by what it is made of: a hand, two arms, a coil, a mouth. */
export const GRIPS: Readonly<Record<'clamp' | 'arms' | 'coil' | 'maw', Sound>> = {
  clamp: [noise('lowpass', 760, 0.12, 0.95, { to: 260, attack: 0.002 }), noise('bandpass', 1300, 0.2, 0.5, { at: 0.02, to: 700, q: 1.1, attack: 0.02 }), tone('sine', 112, 0.14, 0.3, { to: 66, attack: 0.003 })], // a hand clapped on wool, and its fingers shutting
  arms: [noise('lowpass', 420, 0.3, 1, { to: 130, attack: 0.008 }), noise('bandpass', 950, 0.36, 0.42, { at: 0.05, to: 520, q: 0.9, attack: 0.06 }), tone('sine', 84, 0.28, 0.42, { to: 48, attack: 0.006 })], // two bodies come together, and the arms lock
  coil: [noise('bandpass', 340, 0.55, 0.9, { to: 760, q: 1.6, attack: 0.16 }), noise('lowpass', 300, 0.24, 0.7, { at: 0.34, to: 140, attack: 0.02 }), tone('triangle', 74, 0.5, 0.2, { at: 0.06, to: 104, attack: 0.16 })], // wet rope drawn tight
  maw: [noise('bandpass', 620, 0.3, 0.7, { to: 260, q: 1.4, attack: 0.07 }), noise('lowpass', 360, 0.3, 1, { at: 0.16, to: 110, attack: 0.01 }), tone('sine', 96, 0.34, 0.4, { at: 0.16, to: 44, attack: 0.008 })], // drawn in, and shut over him
};

export interface HoldClose {
  grip: keyof typeof GRIPS;
  gain: number;
  pitch: number;
  coat: readonly [gain: number, pitch: number]; // his coat straining under it (data/samples.ts `coatStrain`)
}

/** A hold: its grip closing, by its kind. */
export const HOLD_CLOSES: Readonly<Record<HoldStyle, HoldClose>> = {
  throat: { grip: 'clamp', gain: 0.8, pitch: 1.06, coat: [0.5, 1.15] },
  clasp: { grip: 'arms', gain: 0.7, pitch: 1.04, coat: [0.75, 0.95] },
  shoulder: { grip: 'clamp', gain: 0.75, pitch: 0.94, coat: [0.6, 1.05] },
  borne: { grip: 'clamp', gain: 0.7, pitch: 0.88, coat: [0.8, 1] },
  wrapped: { grip: 'coil', gain: 0.65, pitch: 0.92, coat: [0.85, 0.82] },
  engulfed: { grip: 'maw', gain: 0.85, pitch: 0.96, coat: [0.4, 0.8] },
  pinned: { grip: 'arms', gain: 0.9, pitch: 0.88, coat: [0.5, 1] },
  clung: { grip: 'coil', gain: 0.5, pitch: 1.14, coat: [0.6, 1.2] },
};

/** He wrenches at it: his coat and his breath, higher the looser it is. */
export const WRENCH: Sound = [noise('bandpass', 900, 0.16, 0.62, { to: 1500, q: 1.1, attack: 0.03 }), noise('bandpass', 2400, 0.07, 0.28, { at: 0.07, q: 1.8 }), tone('sine', 128, 0.12, 0.16, { to: 92, attack: 0.02 })];

/** And is out of it: torn free, freed, thrown, let fall. */
export const HOLD_ENDS: Readonly<Record<'torn' | 'freed' | 'flung' | 'dropped', Sound>> = {
  torn: [noise('bandpass', 1500, 0.24, 0.85, { to: 3000, q: 0.9, attack: 0.012 }), noise('lowpass', 520, 0.16, 0.5, { at: 0.05, to: 170 }), noise('bandpass', 800, 0.42, 0.26, { at: 0.2, to: 1500, q: 1.3, attack: 0.2 })], // cloth given, and the first breath in
  freed: [noise('bandpass', 1200, 0.2, 0.5, { to: 700, q: 0.9, attack: 0.03 }), noise('bandpass', 800, 0.42, 0.26, { at: 0.14, to: 1500, q: 1.3, attack: 0.2 })],
  flung: [noise('bandpass', 620, 0.44, 0.75, { to: 1900, q: 1, attack: 0.09 }), noise('lowpass', 420, 0.3, 0.4, { to: 140, attack: 0.05 })],
  dropped: [noise('bandpass', 1000, 0.18, 0.45, { to: 520, q: 0.9, attack: 0.03 })],
};

/** How loud each is, against the recipes as written; metres it carries from a creature; and the least frames between two of one kind (a storm of small hurts is a patter, not a din). */
export const AIL_MIX = { takes: 0.62, foe: 0.5, beats: 0.3, ends: 0.42, bite: 0.5, opens: 0.3, wrench: 0.55, out: 0.62, range: 30, gap: 10 } as const;
