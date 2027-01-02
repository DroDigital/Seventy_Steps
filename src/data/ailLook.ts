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

/**
 * How a body carries itself under each, at its whole (render/ails/carriage.ts): radians it is bowed, sways, shakes, writhes or is jerked by, a man's metres it sinks by, and times a second. `late`: the power of the gauge by which it comes. `heaves`: for how much of the time
 * between two hurts of the poison it heaves. `his`: how much of it there is on the investigator, who has to be steered; `comes`, `goes`: a second, how quickly it is given way to and left off, for a blow of its own.
 */
export const AIL_CARRY = {
  frost: { late: 1.3, bow: 0.2, shake: 0.034, hz: 8.6, arms: 0.24, teeth: 5 },
  poison: { bow: 0.3, sway: 0.05, heaves: 0.9, heave: 0.34, drop: 0.045, gapes: 0.3 },
  bleed: { bow: 0.18, beat: 0.035, drop: 0.012, list: 0.1, sway: 0.03 },
  burn: { writhe: 0.13, back: 0.12, arms: 0.34, screams: 0.4 },
  delirium: { hangs: 0.3, jerk: 0.34, sway: 0.05, gapes: 0.22 },
  his: 0.6,
  armed: 0.35, // how much of it goes into an arm of his that has something in its hand
  comes: 4,
  goes: 14,
  least: 0.01, // less than this of it on a body is not laid at all
} as const;

/**
 * What wraps a body and what grows on it (render/ails/): under how much of an affliction none of it is drawn; and of each, metres for a metre of the body's height, to that power (a great body's is bigger, but not by as much), and at the most. `many`: how many
 * of them on one body (`his`: on one in clothes). `thread`: how long and how thick a thread is, of those metres, how many a second it draws out, and how far its drop falls.
 */
export const AIL_LAYERS = {
  least: 0.02,
  fire: { per: 0.38, grows: 0.8, most: 7 },
  crystals: { per: 0.088, grows: 0.8, most: 2.4, many: 230, his: 46 },
  boils: { per: 0.034, grows: 0.8, most: 0.7, many: 130, his: 30 },
  blood: { per: 0.15, grows: 0.8, most: 3, many: 46, thread: [1.5, 0.028, 0.5, 0.5] },
  bile: { per: 0.15, grows: 0.8, most: 3, many: 26, thread: [2.2, 0.036, 0.28, 0.35] },
  eyes: { per: 0.044, grows: 0.8, most: 1.1, many: 12 },
  ghosts: { per: 0.15, grows: 0.8, most: 3.2, seen: 0.6 },
} as const;

/** The colours of what comes of them, in the picture's own measure; blood is the creature's (data/gore.ts). */
export const AIL_COLOURS = {
  bile: [0.56, 0.52, 0.14],
  blood: [0.62, 0.075, 0.04], // a person's
} as const;

/** Ice that shoots up about the feet of one who freezes: how many spikes, how tall for a man's measure (metres), how long they stand (seconds), how many there can be at once (the oldest give way). */
export const AIL_ICE = { spikes: 15, tall: [0.14, 0.5], stands: 5.5, most: 240 } as const;

/** What one leaves on the ground who is frozen, burns or is poisoned: seconds each spreads and lasts; how far apart one who goes leaves them and how wide each is, as it takes hold and after (metres, for a man's measure); how many there can be at once. */
export const AIL_GROUND = {
  kinds: {
    rime: { spreads: 1.6, lasts: 17, first: 2.3, each: 0.95, apart: 0.8 },
    soot: { spreads: 0.5, lasts: 42, first: 1.7, each: 0.75, apart: 0.7 },
    bile: { spreads: 0.7, lasts: 34, first: 0.8, each: 0.3, apart: 1.1 },
  },
  from: 0.3, // how much of it there must be on a body for it to leave any
  most: 320,
} as const;

/** What squats on the head of one out of their mind: from how much of it, its size for a metre of their height (to that power) and at the most; on the investigator's own it is smaller, for he is seen past it. */
export const AIL_SHADOW = { from: 0.3, per: 0.5, grows: 0.8, most: 4.5, his: 0.8 } as const;

/** What rises, falls and burns about a body in the hold of one. Rates are a second, for a body of a man's height. */
export const AIL_FX = {
  far: 55, // metres past which none of it is drawn
  burst: { beats: [1, 0.62, 0.36], beat: 0.45, drops: 15, gush: 1.3, sparks: 34, shards: 18, puffs: 8 }, // `beats`: how strong each spurt is, `beat` seconds apart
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
  },
  dead: { rests: 1.5, wide: 2.2, smoke: 5, smokes: 9, least: 0.25 }, // one who died of fire or of the cold: seconds until the ground under it takes the mark and how wide that is (metres for a man's height); how much smoke stands on it, and for how many seconds
  frost: { mist: 6, flakes: 4, breath: 2.3 }, // `breath`: seconds between two
  leaves: { burn: 16, frost: 14, poison: 8 }, // what comes off a body in all as one of them goes from it: smoke (steam, where it is water that puts it out), drops of melting rime, a last sick breath
  bite: { weak: 9, turned: 5 },
} as const;

/** How near an anomaly the picture has the investigator while delirium holds them (`FxState.anomalyProximity`): as in the thick of a bank of dream. */
export const AIL_PICTURE = 0.8;
