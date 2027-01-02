/**
 * How the five afflictions look on a body (2026-12-29, docs/AFFLICTIONS.md §2): every number that render/ailFx.ts and shaders/ailed.ts draw
 * them by; and where the steel of each weapon is (how an oil looks on it is data/oilLook.ts). Render only; what they do is data/afflictions.ts's to say. Data only.
 */

import type { AfflictionId } from './afflictions';

/** Where along each weapon's own line its steel is, from the hand's end to the point (metres in the weapon's frame, whose business end is −y). The stick the blade is in takes no oil. */
export const BLADE_SPAN: Readonly<Record<string, readonly [from: number, to: number]>> = {
  cane_drawn: [-0.125, -0.93],
  axe: [-0.67, -0.94],
  razor: [-0.115, -0.31],
  rapier: [-0.165, -1.1],
  cutlass: [-0.125, -0.76],
};

/**
 * How a gauge that fills is seen on the body (2027-01-02, asked: the looks "scale smoothly in proportion to the gauge, reaching full intensity at completion and remaining nearly imperceptible at low levels"): its share of the whole, to
 * this power. A quarter full 7 in 100 of the look, half full 27, three quarters 58.
 */
export const AIL_SWELL = 1.9;

/** How quickly what is seen of each goes after what there is of it: the share of the way a second, coming and going. Nothing of it is ever seen to jump, neither at a blow nor at a dose of Reagent. */
export const AIL_EASE: Readonly<Record<AfflictionId, { comes: number; goes: number }>> = {
  bleed: { comes: 12, goes: 0.9 }, // (a burst: the blood stays on a body a while)
  poison: { comes: 5, goes: 1.6 },
  burn: { comes: 7, goes: 2 },
  frost: { comes: 5, goes: 1.6 },
  delirium: { comes: 9, goes: 1.8 },
};

/** What rises, falls and burns about a body in the hold of one. Rates are a second, for a body of a man's height. */
export const AIL_FX = {
  far: 55, // metres past which none of it is drawn
  burst: { drops: 16, gush: 1.3, sparks: 18, shards: 16, puffs: 9, motes: 10 },
  bleed: { drips: 2.4, hurried: 5, opens: 9 },
  poison: { beads: 5, vapour: 1.6 },
  burn: {
    flames: 9,
    tall: [0.22, 0.46], // a flame against the body's height...
    most: 2.4, // ...and metres at the most
    before: [0.3, 0.75], // how far before it every other one stands, metres for a man's height, and how tall, of its own
    surge: [0.9, 0.3], // how much taller they all go up as it catches, and for how many seconds
    sparks: 9,
    smoke: 5,
    light: 0.55,
    halo: 0.8,
    // On a creature that is a model it burns on the skin itself: how many places of a man's height and at the most, metres tall (`most` times that on a great body), seconds each lasts before the fire is
    // elsewhere, within how many they catch, and between which shares of its height. As many of them burn, and each as high, as there is fire on it.
    skin: { each: [16, 36], tall: [0.32, 0.64], most: 4.5, lasts: [0.7, 1.5], within: 0.35, low: 0.12, high: 0.96 },
  },
  frost: { mist: 6, flakes: 4, breath: 2.3 }, // `breath`: seconds between two
  leaves: { burn: 16, frost: 14, poison: 8 }, // what comes off a body in all as one of them goes from it: smoke (steam, where it is water that puts it out), drops of melting rime, a last sick breath
  delirium: { motes: 7, eyes: 3 },
  bite: { weak: 9, turned: 5 },
} as const;

/** How near an anomaly the picture has the investigator while delirium holds them (`FxState.anomalyProximity`): as in the thick of a bank of dream. */
export const AIL_PICTURE = 0.8;
