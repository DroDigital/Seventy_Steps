/**
 * Three of the realms' living wonders (2027-01-01; docs/SKIES.md, Part II; render/wonders/): R'lyeh's water that falls upward, the Shapes over the Shore Beyond, and what was always there and is
 * seen when the mind goes. Looked at, never fought: they read the game and write none of it. Colours are display sRGB; none that is strong may lie in an anomaly's hue
 * (tests/wondersDeep.test.ts).
 */

import type { Vec3 } from './tuning';

/** The water that falls upward (render/wonders/upWater.ts). */
export const UP_WATER = {
  region: 'rlyeh',
  near: 44, // metres from the eye: beyond this no stone is read and no drop is made
  rise: 12, // over the last so many of them they thin out
  /** How it falls. */
  pull: 2.7, // m/s²: a quarter of the earth's, or nobody would see it let go
  most: 7.2, // m/s: what the air lets it come to
  high: [7, 15] as readonly [number, number], // metres up by which a drop is gone into the dark
  leans: 0.17, // radians its "up" lies off ours at the most: no two stones are agreed on it
  leanOver: 19, // metres from one such up to the next
  /** A drop: how long it gathers on the stone, its half width (metres), how many seconds from one to the next, and how many of them stop in the air, how high, and for how long. */
  gathers: [1.5, 3.1] as readonly [number, number],
  size: [0.016, 0.034] as readonly [number, number],
  every: [5, 9.5] as readonly [number, number],
  stops: 0.3,
  stopAt: [0.75, 2.5] as readonly [number, number],
  stopFor: [1.3, 3.6] as readonly [number, number],
  great: 0.09, // the share of them that are great drops, and how much larger those are
  greatBy: 2.7,
  shutter: 0.03, // seconds: a drop is drawn out by the way it goes in them
  /** Where drops leave the ground: one place to so many metres each way, on the land, and where water stands. */
  ground: { cell: 1.35, near: 27, dry: 0.45 },
  pool: { cell: 0.9, near: 34, full: 0.62, ring: 0.62, lasts: 1.5 },
  sea: { cell: 2.3, near: 40, deep: 3.2 },
  /** The stones: how many drops leave the crest of one, how far apart; the share of them that run with water, and how many threads stand up from such a one. */
  stone: { drops: 9, apart: 0.34, runs: 0.46, threads: [2, 7] as readonly [number, number], high: 1.1 },
  thread: {
    width: 0.027, // metres, half of it, where it leaves the stone
    start: 0.42, // m/s there
    breaks: [0.7, 2.1] as readonly [number, number], // metres up where it comes apart in drops
    beads: 0.125, // seconds from one of those to the next
    sway: 0.03, // of its height
    swells: 5.5, // seconds from one fuller stretch of it to the next
  },
  film: { off: 0.022, near: 30, speed: 0.7, fine: 5 }, // the sheet that runs up a wall: metres off the stone, how near it is made, m/s, rivulets to a metre
  fight: 0.1, // the share of it that is left while there is a fight
  light: { sky: 2.8, haze: 2, moon: 1.3, lamp: 0.9, lantern: 0.75, all: 0.35, through: 2.4, tight: 4, most: 0.95 }, // what a drop gives back of each (data/rainTuning.ts has the rain's)
  tint: [0.9, 0.97, 1] as Vec3,
} as const;

/**
 * The Shapes over the Shore Beyond (render/wonders/shapes4.ts): bodies of four dimensions that turn in two planes at once. Where each hangs, in metres from the realm's south-west corner, and how
 * high; its size (metres from its middle to its farthest point); how far along the fourth way it is looked at from (the nearer the more it swells as it comes round); how long it takes
 * to go round in each plane, seconds; how thick its threads are, metres.
 */
export interface ShapeDef {
  form: 'cell24' | 'cell8' | 'cell16' | 'duocylinder';
  at: readonly [x: number, z: number];
  high: number;
  size: number;
  eye: number;
  turns: readonly [number, number];
  lingers: number; // how many times in a turn it comes to a figure the eye can hold, and goes slower through it
  thread: number;
  near: Vec3; // its colour where it is nearest along the fourth way...
  far: Vec3; // ...and where it is farthest
  strong: number;
}
export const SHAPES = {
  region: 'beyond',
  bodies: [
    { form: 'cell24', at: [566, 486], high: 80, size: 58, eye: 1.75, turns: [412, 618], lingers: 6, thread: 0.3, near: [1, 0.9, 0.72], far: [0.5, 0.81, 1], strong: 1.15 },
    { form: 'duocylinder', at: [168, 478], high: 44, size: 30, eye: 1.56, turns: [290, 517], lingers: 4, thread: 0.13, near: [1, 0.84, 0.78], far: [0.56, 0.83, 1], strong: 1 },
    { form: 'cell8', at: [246, 312], high: 25, size: 16.5, eye: 1.7, turns: [236, 381], lingers: 4, thread: 0.12, near: [0.98, 0.96, 0.9], far: [0.46, 0.79, 1], strong: 1 },
    { form: 'cell24', at: [384, 352], high: 9.5, size: 5.4, eye: 1.8, turns: [188, 305], lingers: 6, thread: 0.045, near: [1, 0.88, 0.66], far: [0.54, 0.83, 1], strong: 1 },
    { form: 'cell16', at: [480, 130], high: 40, size: 27, eye: 1.9, turns: [330, 205], lingers: 4, thread: 0.18, near: [1, 0.82, 0.74], far: [0.6, 0.85, 1], strong: 1.1 },
  ] as readonly ShapeDef[],
  /** The strongest of a thread, and one farthest off along the fourth way; the film seen flat and seen along, and by the threads it hangs from; the light that goes along a thread. */
  light: { thread: 0.74, least: 0.07, film: 0.1, edge: 0.4, by: 0.3, pulse: 0.35 },
  film: [[0.44, 0.79, 1], [1, 0.84, 0.52], [1, 0.7, 0.6]] as readonly [Vec3, Vec3, Vec3], // what a film as thin as a soap bubble's gives back, as it thickens
  shore: { strong: 1.05, tight: 1.8, rough: 0.22, least: 0.55 }, // their image in the wet sand: how strong, how near its own plane the sand must lie (metres), how it is broken up, and how wet the sand is at the least
  fight: 0.45,
  /**
   * The Dreams in the Witch House: "a rather large congeries of iridescent, prolately spheroidal bubbles and a very much smaller polyhedron of unknown colours and rapidly shifting surface angles",
   * which seemed to take notice of him and to follow him about. Here two such go along the shore: they keep off by so many metres, and come nearer to whoever stands still.
   */
  pair: {
    bubbles: 26, size: 3.7, breadth: [0.34, 1.3] as readonly [number, number], long: 1.5, turns: [47, 71] as readonly [number, number],
    off: 46, comes: 22, still: 7, pace: 1.5, high: 6.5, low: 4.4, rim: 0.95, body: 0.06,
    small: { size: 0.8, eye: 1.5, turns: [9.5, 14.2] as readonly [number, number], about: 6.2, lap: 37, thread: 0.022 },
  },
} as const;

/**
 * What was always there (render/wonders/inkThings.ts). From Beyond: "great inky, jellyish monstrosities which flabbily quivered in harmony with the vibrations from the machine. They were present in
 * loathsome profusion, and I saw to my horror that they overlapped; that they were semi-fluid and capable of passing through one another and through what we know as solids." They are of the
 * waking earth, and are seen when the mind goes: each from a loss of its own on, always the same ones in the same places.
 */
export const INK = {
  regions: ['hub', 'arkham', 'dunwich', 'innsmouth', 'providence', 'vermont', 'mountains', 'pnakotus', 'kn_yan', 'rlyeh'] as readonly string[],
  mind: [0.35, 0.94] as readonly [number, number], // how far gone it must be for the first of them, and for the last
  comes: 0.1, // over how much more of that each comes into sight
  wakes: 7, // seconds a whole mind's loss takes to show them, and to hide them again
  cell: 15, // metres of land to a square, and how many keep to each
  each: 2,
  great: { cell: 46, share: 0.8 }, // and the great ones, high up
  near: 74, // metres from the eye at which they are gone, and over how many they fade
  fade: 22,
  size: [0.75, 2.1] as readonly [number, number], // metres from the middle of its hem to the hem
  greatSize: [4.2, 7.5] as readonly [number, number],
  /** They hang over head height, or are not near: the lowest of one over the ground; the share of them that go low, and how near those may be seen, metres. */
  clear: 3.1,
  high: [0, 7] as readonly [number, number],
  greatHigh: [7, 17] as readonly [number, number],
  low: { share: 0.3, over: 0.7, from: 13, to: 21 },
  lens: [3.5, 8] as readonly [number, number], // metres from the eye: nearer than the first there is none, past the second all of it
  roam: [2.5, 6] as readonly [number, number],
  lap: [46, 95] as readonly [number, number], // seconds round its way
  beat: [4.6, 8.2] as readonly [number, number], // seconds from one pull of its bell to the next
  quiver: { every: 8.5, lasts: 3.2, rate: 5.2, deep: 0.05 }, // all of them at once: seconds from one bout to the next and through it, how quick, and how deep (of its size)
  film: { flat: 0.085, edge: 0.3, most: 0.36, rim: 0.3 }, // how much of what is behind it it takes: seen flat, seen along, at the most; and its cold edge, as a share of the night's own light
  cold: [0.7, 0.83, 0.95] as Vec3,
} as const;
