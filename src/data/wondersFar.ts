/**
 * The living wonders of the three cold or buried realms (2026-12-31; docs/SKIES.md, Part II): the snow devils of the ice, what the basalt city remembers, and the people of blue-lit
 * K'n-yan who are only half there. Looked at, never fought; render only (render/wonders/). Colours are display sRGB, and none that is strong lies in an anomaly's hue
 * (tests/wondersFar.test.ts).
 */

import type { Vec3 } from './tuning';

/**
 * The snow devils of the ice (render/wonders/snowDevils.ts, devilLife.ts). At the Mountains of Madness has the plateau's wind and its "ice-dust"; the whirls themselves are what such a wind
 * does on such a plain.
 */
export const SNOW_DEVILS = {
  region: 'mountains',
  most: 3, // how many are about at once, and never none for long
  every: [3, 11] as readonly [number, number], // seconds from one's end to another's beginning
  from: 24, // metres from the eye: where one may begin...
  to: 92,
  near: 124, // ...beyond which none is drawn, and they thin over the last `rise` of it
  rise: 26,
  high: [10, 30] as readonly [number, number], // metres
  small: { one: 1 / 3, high: [4, 8] as readonly [number, number], wide: 0.55, runs: 20 }, // one in three is a small one: how high, how wide, and how many metres it runs before it falls
  apart: 46, // metres: never more than one is nearer to him than this
  wide: [0.9, 1.9] as readonly [number, number], // metres from the middle to its edge where it is widest, far up; its foot is a quarter of that
  stays: [26, 62] as readonly [number, number], // seconds it walks
  forms: 4.2, // seconds it takes to stand up
  falls: 3.4, // and to drop to nothing (in a fight: half that)
  pace: [1.1, 3.4] as readonly [number, number], // m/s
  spin: [4.4, 7.2] as readonly [number, number], // radians a second at its foot: the smaller the faster
  breaks: [9, 24] as readonly [number, number], // seconds from one breaking of its column to the next
  mends: 4.5, // seconds a break takes, from the first thinning till it is whole again
  shy: 8, // metres: it turns aside from whoever stands on the ice
  walls: 3.2, // metres it keeps from walls and rocks, and...
  court: 6, // ...from the edge of a horror's court
  snow: [0.8, 0.86, 0.94] as Vec3, // the colour of the snow in it
  thick: 1.5, // how much a metre of its thickest snow hides
  skirt: { reach: 4.6, high: 1.9, thick: 0.62, drag: 1.3 }, // metres: how far out its foot throws the snow (by how wide it is), how high; how much a metre of that hides; and how many times so far it trails behind one that runs
  grains: 620,
  moon: 0.95, // how strongly the moon lights it...
  glint: 1.3, // ...and, more, what of it stands before the moon
  aurora: { low: [0.3, 0.72, 1] as Vec3, high: [1, 0.66, 0.58] as Vec3, strong: 0.2, lap: 23 }, // what falls on it from over it: the curtains' blue and the rose at their hems, and the seconds of one's going over
  sound: { set: 'gust', gain: 0.16, range: 34, every: [5, 9] as readonly [number, number] },
} as const;

/** How a ghost of a body is drawn (shaders/ghostBody.ts): thin as breath on glass. */
export interface GhostLook {
  cool: Vec3; // the two ends of the film's sheen
  warm: Vec3;
  veil: number; // how much of the night's light it takes where one looks straight at it
  edge: number; // and how bright the edge of it is
  own: number; // how much of the living thing's own colours it still has
  hides: number; // of what is behind it
  sand: number; // how deep what blows through it cuts
  waver: number; // how far it goes out in patches that wander over it
}

/**
 * The city's memory (render/wonders/cityMemory.ts). The Shadow Out of Time: "enormous, iridescent cones, about ten feet high and ten feet wide at the base". For a dozen breaths they glide
 * between their ruins again, and something of their gardens stands with them.
 */
export const CITY_MEMORY = {
  region: 'pnakotus',
  asset: 'yithian',
  without: ['weapon'] as readonly string[], // parts of the living one that these have not
  first: 8, // seconds after one has come into the land
  rest: [34, 74] as readonly [number, number], // seconds between two of them
  comes: 5.5, // seconds it takes to come
  stays: [30, 42] as readonly [number, number],
  goes: 5,
  most: 6, // how many walk in it
  least: 3, // fewer than these and it is looked for elsewhere
  from: 17, // metres from him to the middle of it
  to: 30,
  lanes: [1.9, 5.2] as readonly [number, number], // metres from the middle of the old street to where they go
  long: 15, // metres of that street each way from the middle
  room: 1.25, // metres from the middle of one to the nearest wall
  pace: [0.55, 0.85] as readonly [number, number], // m/s
  shy: [7, 11] as readonly [number, number], // metres from him at which one is gone, and within which it begins to go
  size: [0.92, 1.04] as readonly [number, number],
  turns: 0.66, // how far through it is when one of them turns to whoever is looking
  gust: 0.14, // how loud the wind is that brings it
  light: { reach: 4.4, gain: 0.3, tint: [0.94, 0.92, 0.88] as Vec3 },
  // 2027-01-02: a far form half seen, as pale as old bone with a film over it that turns, and no longer blue glitter in a red land.
  look: { cool: [0.7, 0.81, 0.85], warm: [1, 0.84, 0.62], veil: 0.62, edge: 0.42, own: 0.34, hides: 0.5, sand: 0.6, waver: 0 } as GhostLook,
  garden: { most: 16, clear: 14, off: [6.2, 9.5] as readonly [number, number], step: 4.2, size: [0.75, 1.2] as readonly [number, number], look: { cool: [0.76, 0.82, 0.84], warm: [1, 0.88, 0.7], veil: 0.6, edge: 0.2, own: 0.5, hides: 0.42, sand: 0.55, waver: 0 } as GhostLook },
} as const;

/**
 * The dispersed (render/wonders/dispersed.ts). The Mound: the people of K'n-yan could dematerialise and put themselves together again. They go a few steps along their old paved ways, fray
 * into motes of the blue light, and are gathered up elsewhere.
 */
export const DISPERSED = {
  region: 'kn_yan',
  asset: 'kn_yan_dweller',
  without: ['sword'] as readonly string[], // parts of the living one that these have not
  most: 3,
  first: 5,
  every: [6, 17] as readonly [number, number], // seconds one is nowhere
  gathers: 3.6,
  walks: [6, 11] as readonly [number, number],
  frays: 4.2,
  from: 13, // metres from him at which one may gather
  to: 34,
  shy: 9.5, // metres: nearer than this it frays
  never: 8, // and nearer than this nothing of it is left
  pace: 0.82, // m/s
  pair: 0.3, // how often two go side by side...
  apart: 1.15, // ...so many metres from one another
  gait: { shoulders: 0.13, lean: 0.045, nod: 0.05, gaze: 0.34, arms: 0.3 }, // what its walk has over the living one's: how far the shoulders, the trunk, the head and the arms go by how far the legs are apart (radians to a radian), and how far it looks to either side (radians)
  room: 0.7,
  motes: { of: 46, size: 0.05, strong: 0.85, tint: [0.45, 0.76, 1] as Vec3 },
  light: { reach: 3.2, gain: 0.42, tint: [0.45, 0.72, 1] as Vec3 },
  look: { cool: [0.42, 0.74, 1], warm: [0.9, 0.95, 1], veil: 0.8, edge: 0.6, own: 0.45, hides: 0.44, sand: 0, waver: 0.4 } as GhostLook,
} as const;
