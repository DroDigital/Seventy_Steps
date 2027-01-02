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
  size: [0.011, 0.026] as readonly [number, number],
  every: [5, 9.5] as readonly [number, number],
  stops: 0.22,
  stopAt: [0.75, 2.5] as readonly [number, number],
  stopFor: [1.3, 3.6] as readonly [number, number],
  great: 0.06, // the share of them that are great drops, and how much larger those are
  greatBy: 2,
  shutter: 0.03, // seconds: a drop is drawn out by the way it goes in them
  /** Where drops leave the ground: one place to so many metres each way, on the land, and where water stands. */
  ground: { cell: 1.35, near: 27, dry: 0.45 },
  pool: { cell: 0.9, near: 34, full: 0.62, ring: 0.62, lasts: 1.5 },
  sea: { cell: 2.3, near: 40, deep: 3.2 },
  eaves: { cell: 5.4, near: 32, share: 0.62, threads: [1, 3] as readonly [number, number], wide: 0.95 }, // threads off the ground and the pools: one place to so many metres, and how many stand together there, how far apart
  /** The stones: how many drops leave the crest of one, how far apart; the share of them that run with water, and how many threads stand up from such a one. */
  stone: { drops: 9, apart: 0.34, runs: 0.46, threads: [3, 9] as readonly [number, number], high: 1.1 },
  thread: {
    width: 0.019, // metres, half of it, where it leaves the stone (2027-01-02: it was 0.033, whole for a man's height and as straight as a rule: a rod of light, and nobody took it for water)
    start: 0.42, // m/s there
    breaks: [0.12, 0.62] as readonly [number, number], // metres up where it comes apart in drops
    beads: 0.125, // seconds from one of those to the next
    sway: 0.085, // of its height
    trembles: 0.028, // metres it goes to either side besides, quickly, from its foot on
    swells: 5.5, // seconds from one fuller stretch of it to the next
  },
  /** The ground a thing of it leaves is wet there: metres from the middle of that to its edge (a drop's; a thread's), how much darker it is, and seconds a ring takes to cross it. */
  wet: { drop: [0.1, 0.2] as readonly [number, number], thread: [0.26, 0.5] as readonly [number, number], dark: 0.5, ring: 1.1 },
  film: { off: 0.022, near: 30, speed: 0.7, fine: 5 }, // the sheet that runs up a wall: metres off the stone, how near it is made, m/s, rivulets to a metre
  fight: 0.1, // the share of it that is left while there is a fight
  light: { sky: 1.3, haze: 1.7, moon: 0.7, lamp: 0.7, lantern: 0.6, all: 0.35, through: 2, tight: 4, most: 0.42 }, // what a drop gives back of each (data/rainTuning.ts has the rain's); `most`: and never more than this (2027-01-02: 0.95, the brightest thing of the night, in a green murk that had no such light to give it)
  tint: [0.73, 0.96, 0.87] as Vec3, // the mist's own green, as thin as water shows it
} as const;

/**
 * The Shapes over the Shore Beyond (render/wonders/shapes4.ts): bodies of four dimensions that turn in two planes at once, of films as thin as a soap bubble's.
 */
export type ShapeForm = 'cell24' | 'cell8' | 'cell16' | 'cell5' | 'duocylinder';
export interface ShapeDef {
  form: ShapeForm;
  at: readonly [x: number, z: number]; // metres from the realm's south-west corner
  high: number; // metres from the realm's own height to its middle
  size: number; // metres from its middle to its farthest point
  eye: number; // how far along the fourth way it is looked at from: the nearer, the more it swells as it comes round
  round: number; // how its films bulge: 0, flat as the body's faces are; 1, as they lie on the ball of four dimensions
  turns: readonly [number, number]; // seconds to go round in each plane
  lingers: number; // how many times in a turn it comes to a figure the eye can hold, and goes slower through it
  thread: number; // half the breadth of the seam where two films meet, metres
  tone: number; // which of the films' three lights it has most of (0..1, round)
  strong: number;
}
export const SHAPES = {
  region: 'beyond',
  /** Far out behind the towers, and so large that they stand before it: faint, and rising out of the mist. */
  vast: [
    { form: 'cell24', at: [1586, 740], high: 520, size: 450, eye: 1.5, round: 0.62, turns: [900, 1330], lingers: 6, thread: 1.6, tone: 0.05, strong: 0.46 },
    { form: 'duocylinder', at: [-980, 760], high: 400, size: 380, eye: 1.42, round: 1, turns: [760, 1210], lingers: 4, thread: 1, tone: 0.45, strong: 0.38 },
  ] as readonly ShapeDef[],
  /** One over the water, and one over the sand. */
  bodies: [
    { form: 'duocylinder', at: [150, 500], high: 33, size: 21, eye: 1.45, round: 1, turns: [290, 517], lingers: 4, thread: 0.1, tone: 0.3, strong: 0.72 },
    { form: 'cell8', at: [246, 300], high: 21, size: 11.5, eye: 1.5, round: 0.8, turns: [236, 381], lingers: 4, thread: 0.07, tone: 0, strong: 0.85 },
  ] as readonly ShapeDef[],
  /** And small ones about the land, no two at one height: one to a square of so many metres, in so many of them. */
  small: {
    cell: 52, share: 0.72, size: [0.7, 4.2] as readonly [number, number], clear: [2.5, 15] as readonly [number, number], eye: [1.4, 1.8] as readonly [number, number], round: [0.6, 1] as readonly [number, number],
    turns: [84, 210] as readonly [number, number], thread: 0.011, strong: 0.95, near: 135, rise: 40, most: 9,
    forms: ['cell24', 'cell8', 'cell16', 'cell5', 'duocylinder', 'cell24'] as readonly ShapeForm[],
  },
  /** A film: seen flat, seen along, and by the seams; where our own space cuts it; how much it takes of what is behind it, flat and along; how far it bends the stars, pixels. */
  film: { flat: 0.075, rim: 0.7, by: 0.1, cut: 0.2, wide: 0.055, dims: [0.07, 0.4] as readonly [number, number], bends: 7 },
  seam: { strong: 0.5, least: 0.05 }, // where two films meet: the brightest of it, and the faintest
  tints: [[0.44, 0.79, 1], [1, 0.84, 0.52], [1, 0.7, 0.6]] as readonly [Vec3, Vec3, Vec3], // what such a film gives back, as it thickens
  shore: { strong: 0.95, tight: 1.8, rough: 0.22, least: 0.55 }, // their image in the wet sand: how strong, how near its own plane the sand must lie (metres), how it is broken up, and how wet the sand is at the least
  lays: { reach: 3.2, more: 3, gain: 1.1, mist: 0.095 }, // the light of a near one: how far it reaches (its sizes, and metres), how strong it is on the ground, and in the mist under it
  fight: 0.45,
  /**
   * The Dreams in the Witch House: "a rather large congeries of iridescent, prolately spheroidal bubbles and a very much smaller polyhedron of unknown colours and rapidly shifting surface angles",
   * which seemed to take notice of him and to follow him about. Here two such go along the shore: they keep off by so many metres, and come nearer to whoever stands still.
   */
  pair: {
    bubbles: 26, size: 3.7, breadth: [0.34, 1.3] as readonly [number, number], long: 1.5, turns: [47, 71] as readonly [number, number],
    off: 46, comes: 22, still: 7, pace: 1.5, high: 6.5, low: 4.4, strong: 0.9,
    small: { size: 0.85, eye: 1.5, round: 0.5, turns: [9.5, 14.2] as readonly [number, number], about: 6.2, lap: 37, thread: 0.02 },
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
  cell: 18, // metres of land to a square, and how many keep to each
  each: 2,
  great: { cell: 44, share: 0.85 }, // and the great ones, high up
  near: 74, // metres from the eye at which they are gone, and over how many they fade
  fade: 22,
  size: [1, 3] as readonly [number, number], // metres from the middle of its hem to the hem
  greatSize: [5, 9.5] as readonly [number, number],
  /** They hang over head height, or are not near: the lowest of one over the ground; the share of them that go low, and how near those may be seen, metres. */
  clear: 3.1,
  high: [0, 7] as readonly [number, number],
  greatHigh: [6, 18] as readonly [number, number],
  low: { share: 0.3, over: 0.7, from: 13, to: 21 },
  lens: [3.5, 8] as readonly [number, number], // metres from the eye: nearer than the first there is none, past the second all of it
  roam: [2.5, 6] as readonly [number, number],
  lap: [46, 95] as readonly [number, number], // seconds round its way
  beat: [4.6, 8.2] as readonly [number, number], // seconds from one pull of its bell to the next
  quiver: { every: 8.5, lasts: 3.2, rate: 5.2, deep: 0.05 }, // all of them at once: seconds from one bout to the next and through it, how quick, and how deep (of its size)
  film: { flat: 0.1, edge: 0.2, most: 0.4, rim: 0.34 }, // how much of what is behind it it takes: seen flat, seen along, at the most; and its cold edge, as a share of the night's own light
  cold: [0.7, 0.83, 0.95] as Vec3,
} as const;
