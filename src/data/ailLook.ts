/**
 * How the five afflictions and the weapon oils look on a blade and on a body (2026-12-29, docs/AFFLICTIONS.md §2 and §4): every number that
 * render/ailFx.ts, render/bladeCoat.ts and shaders/ailed.ts draw them by. Render only; what they do is data/afflictions.ts's to say. Data only.
 */

import type { AfflictionId } from './afflictions';
import type { BladeOilId } from './bladeOils';

/** Where along each weapon's own line its steel is, from the hand's end to the point (metres in the weapon's frame, whose business end is −y). The stick the blade is in takes no oil. */
export const BLADE_SPAN: Readonly<Record<string, readonly [from: number, to: number]>> = {
  cane_drawn: [-0.125, -0.93],
  axe: [-0.67, -0.94],
  razor: [-0.115, -0.31],
  rapier: [-0.165, -1.1],
  cutlass: [-0.125, -0.76],
};

/** An oil on a blade: how wet it looks, how it glows, how far it goes white, and what comes off it a second while it is fresh. */
export interface OilLook {
  tint: number; // how much of its own colour it has where it stands thick; where it is thin the steel is seen through it
  dark: number; // and how far the steel is darkened under it
  glow: number; // its own light, whatever the night
  rime: boolean; // it stands on the steel in needles
  drips: number; // drops off the point and the edge
  breath: number; // smoke, cold mist, motes
}
export const OIL_LOOK: Readonly<Record<BladeOilId, OilLook>> = {
  leech: { tint: 0.9, dark: 0.35, glow: 0.03, rime: false, drips: 2.6, breath: 0 },
  aconite: { tint: 0.86, dark: 0.3, glow: 0.05, rime: false, drips: 2, breath: 0.6 },
  phosphorus: { tint: 0.7, dark: 0.1, glow: 0.45, rime: false, drips: 0.8, breath: 20 },
  rime: { tint: 0.5, dark: 0, glow: 0.04, rime: true, drips: 0, breath: 17 },
  moontree: { tint: 0.8, dark: 0.25, glow: 0.16, rime: false, drips: 0.9, breath: 3 },
};

export const COAT_FX = {
  thins: 0.45, // the share of itself it has at the end of its minute, before it dries
  spent: 0.12, // and what is left as the last of it goes
  flicker: 9, // beats a second as it runs out: the sign that it does
  trail: 0.8, // how much of the oil's colour the track of a blow takes (render/swingTrails.ts)
  splash: 7, // drops a landing blow throws off the blade
  cloth: [[15, 0], [19, 0.13], [23, 0.13], [29, 0.26], [37, 0.66], [46, 1]] as readonly (readonly [frame: number, along: number])[], // how far along the steel the cloth has come, by the frame of the move `coat` (tools/player/clips/coat.py)
} as const;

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

/** What a body does by what has hold of it, for all that is drawn from it (render/ailShown.ts). */
export const AIL_BODY = {
  trails: { per: 0.16, most: 1.1, ease: 9, jump: 30 }, // how far what burns or hangs on it is left behind: of its own length for each metre a second, at the most, how quickly it follows a change, and the metres a second past which it was set down elsewhere
  leap: { most: 0.55, comes: 0.16, goes: 0.5 }, // how much taller its fire stands as it catches, and for how long
  heart: { slow: 1, fast: 2.2, dies: 5 }, // beats a second with no blood lost to see, and with the wound at its worst; and how quickly a beat dies away
  twitch: { every: [0.7, 2.6], lasts: 0.13 }, // seconds between two, and how long one is
} as const;

/** What wraps a body (render/ails/): under how much of an affliction none of it is drawn; and how far the fire of a body stands off it: metres for a metre of its height, to that power (a great body's is taller, but not by as much), and at the most. */
export const AIL_LAYERS = {
  least: 0.02,
  fire: { per: 0.38, grows: 0.8, most: 7 },
} as const;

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
