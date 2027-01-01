/**
 * The realms' living wonders (2026-12-31; docs/SKIES.md, Part II): what is out there to be looked at, and never fought. Render only (render/wonders/): they
 * read the game and write none of it. Colours are display sRGB; none of them, where it is strong, may lie in an anomaly's hue (tests/wonders.test.ts).
 */

import type { Vec3 } from './tuning';

/** How a wonder gives way to a fight: seconds it takes to draw off when a foe is roused within `reach` metres, and to come again when it is over. */
export const PEACE = { reach: 26, off: 1.2, back: 6 } as const;

/**
 * The drifting medusae of the Dreamlands: the thing in the title's water (docs/TITLE.md), in small, and out in the air. No tale has them: they are invented, as the author asked,
 * out of the title's own thing and Celephaïs' "sea that reaches to the sky".
 */
export const MEDUSAE = {
  region: 'dreamlands',
  near: 104, // metres from the eye: beyond this none is drawn, and they come up out of the dark over the last `rise` of it
  rise: 34,
  cell: 60, // metres: the land is laid out in such squares...
  share: 0.62, // ...so many of which are some company's
  count: [4, 8], // how many go together
  size: [0.42, 0.95], // metres from the middle of the bell to its hem
  height: [2.3, 7.5], // metres over the ground or the water
  roam: 15, // how far the company's own way takes it from the middle of its square, metres...
  lap: 300, // ...and the seconds that takes it
  beat: [4.6, 7.4], // seconds from one pull to the next: the larger the slower (the title's is 7.27)
  push: 0.62, // m/s a pull gives, for each metre of its size and half a metre more
  drag: 0.5, // of its way it loses a second as it glides
  sink: 0.11, // m/s² it sinks by between
  turn: 0.55, // how fast it turns its crown to where it would go
  shy: 3, // metres: nearer than this it turns aside from whoever walks among them
  still: 5, // seconds he must have stood still before one or two come and look
  look: 2.5, // metres from him they go round at
  touch: 0.85, // metres from its hem: it is touched, and rings
  rest: 5, // seconds before it can ring again
  answer: 7, // m/s: how fast the light goes from it to the others
  start: 9, // metres: a blow or a shot this near makes them start away
  light: { reach: 4.6, bySize: 5, gain: 3 }, // how far its light falls on what is about it, and how strongly
  /** The colour of its bell, and of its heart. */
  tints: [
    [[0.36, 0.62, 1], [1, 0.72, 0.36]],
    [[1, 0.64, 0.28], [1, 0.9, 0.66]],
    [[1, 0.52, 0.4], [1, 0.82, 0.5]],
    [[0.4, 0.78, 1], [0.94, 0.9, 1]],
  ] as readonly (readonly [Vec3, Vec3])[],
} as const;

/** And a great one, alone and slow, high over the land: one to a square of `cell` metres. */
export const GREAT_MEDUSA = { cell: 256, share: 0.8, size: [2.6, 3.8], height: [15, 24], roam: 60, lap: 900, beat: 12.5, near: 190, rise: 50 } as const;

/** Where the growing ones are looked for (render/wonders/beds.ts): so many beds to a chunk of the land, each of so many plants strewn about its middle, on ground nobody has built or walked bare. */
export interface BedDef {
  region: string;
  beds: number; // how many a chunk holds, one with another
  count: readonly [number, number];
  spread: number; // metres from the middle of a bed to its farthest
  size: readonly [number, number];
  /** On open ground, or about the feet of trees. */
  at: 'open' | 'trunk';
}

/**
 * The lamp-flowers of the Dreamlands' meadows: invented, as the author asked, to stand under the medusae. Shut, a bud is a paper lantern with a dim light in it. When somebody comes near they
 * open, petal after petal, the nearest first, and turn their heads to follow; when a medusa goes over they open to her; and when there is a fight they shut.
 */
export const LAMP_FLOWERS = {
  bed: { region: 'dreamlands', beds: 3, count: [7, 15], spread: 5.5, size: [0.62, 1.25], at: 'open' } satisfies BedDef,
  near: 58, // metres from the eye: beyond this none is drawn (they sink out of sight over the last `rise` of it)
  rise: 14,
  wake: 7.5, // metres from him: nearer than this it opens
  under: 4.5, // and nearer than this to a medusa, on the level
  opens: 0.42, // of the way a second
  shuts: 0.12,
  turns: 0.9, // how fast the head comes round
  leans: 0.55, // and how far over
  petal: 0.42, // the longest of its petals, of its height
  light: { reach: 2.4, gain: 1.5, most: 40 },
  /** Its petals at their foot and at their tips, and its lamp. */
  tints: [
    [[0.76, 0.42, 0.44], [0.84, 0.8, 0.8], [1, 0.82, 0.56]],
    [[0.46, 0.56, 0.74], [0.24, 0.42, 0.88], [0.8, 0.9, 1]],
    [[0.62, 0.36, 0.22], [0.9, 0.7, 0.42], [1, 0.7, 0.34]],
  ] as readonly (readonly [Vec3, Vec3, Vec3])[],
} as const;

/**
 * The white lotos that goes out on the Dreamlands' sea (render/wonders/lotos.ts). What the Moon Brings: "white lotos-blossoms fluttered one by one in the opiate night-wind and dropped despairingly
 * into the stream, swirling away horribly under the arched, carven bridge, and staring back with the sinister resignation of calm, dead faces." They open in the shallows, go out turning on the
 * tide, close and go under; and each that is near him keeps its face to him as it goes.
 */
export const LOTOS = {
  region: 'dreamlands',
  near: 74,
  shallow: [0.12, 1.3] as readonly [number, number], // metres of water where one comes up
  of: 7, // the most of one square of 16 m
  size: [0.5, 0.95] as readonly [number, number],
  petal: 0.5, // the longest of its petals, of its size
  broad: 1.7, // and how much broader they are than the lamp-flower's
  life: 150, // seconds from the shallows till it goes under
  out: 26, // metres it goes in that time
  swirl: 2.2, // and how far it is carried to either side of its way
  spins: 0.16, // radians a second it turns
  stares: 13, // metres within which it looks back
  tint: [1, 0.94, 0.86] as Vec3, // the light in it
  light: { reach: 2.6, gain: 1.1, most: 24, sheen: 0.2 },
} as const;

/**
 * What shines of itself among the trees and stones (render/wonders/glowGrowths.ts):
 * - `dream`: the enchanted wood, whose "low prodigious oaks twine groping boughs and shine dim with the phosphorescence of strange fungi" (The Dream-Quest of Unknown Kadath). Their light goes
 *   slowly over the wood in waves, and gathers a little where someone stands.
 * - `foxfire`: Vermont's dead wood, which shines cold at night. No tale tells of it; what does is told by it: now and then a darkness goes over the hill, tree after tree, as if something flew
 *   there (The Whisperer in Darkness).
 * - `gardens`: Yuggoth's "fungoid gardens" (the same): their caps light by turns, one answering another, and let go their spores when someone comes near.
 */
export interface GrowthDef extends BedDef {
  form: 'troop' | 'shelf';
  sculpt?: 'dream_fungi' | 'foxfire' | 'gardens'; // what stands there in that form's place, if it has been read (render/wonders/sculpts.ts)
  shines?: readonly [gills: number, caps: number];
  tone: Vec3; // its light
  skin: Vec3; // and its own colour by the moon
  soil: Vec3;
  way: 'waves' | 'passing' | 'turns';
  dim: number; // how bright it is between
  bright: number;
  near: number;
  light: { reach: number; gain: number; most: number };
}
export const GROWTHS: Readonly<Record<'dream' | 'foxfire' | 'gardens', GrowthDef>> = {
  dream: { region: 'dreamlands', beds: 0.4, count: [1, 4], spread: 1.1, size: [0.34, 0.95], at: 'trunk', form: 'troop', sculpt: 'dream_fungi', shines: [1.2, 0.62], tone: [0.42, 0.72, 1], skin: [0.5, 0.52, 0.56], soil: [0.2, 0.17, 0.15], way: 'waves', dim: 0.3, bright: 0.95, near: 62, light: { reach: 2.6, gain: 1.3, most: 36 } },
  foxfire: { region: 'vermont', beds: 0.34, count: [3, 7], spread: 0.35, size: [0.6, 1.3], at: 'trunk', form: 'shelf', sculpt: 'foxfire', shines: [1.1, 0.42], tone: [0.5, 0.84, 1], skin: [0.42, 0.4, 0.36], soil: [0.16, 0.13, 0.1], way: 'passing', dim: 0.5, bright: 0.85, near: 70, light: { reach: 1.8, gain: 1, most: 40 } },
  gardens: { region: 'yuggoth', beds: 5, count: [2, 6], spread: 4, size: [0.55, 1.9], at: 'open', form: 'troop', sculpt: 'gardens', shines: [1.1, 0.35], tone: [1, 0.56, 0.42], skin: [0.42, 0.34, 0.36], soil: [0.2, 0.15, 0.16], way: 'turns', dim: 0.16, bright: 1.05, near: 66, light: { reach: 4, gain: 1.4, most: 32 } },
};
/** How the light goes over them: metres from one wave to the next and seconds it takes to go by; the dark that passes over a wood, how wide, how fast (m/s) and every how many seconds; how long one cap's turn is. */
export const GROWTH_WAYS = { wave: 34, lap: 9, dark: { wide: 13, speed: 15, every: 46 }, turn: 2.6, answers: 7 } as const;

/** St Elmo's fire on the heath about the Colour's well (render/wonders/elmo.ts). Its hue wanders between these three, all pale. */
export const ELMO = {
  boss: 'colour_out_of_space',
  near: 52, // metres from the eye
  full: 150, // metres from the well within which every bare tree burns
  out: 300, // ...and beyond which none does
  tips: 34, // of one tree
  size: 0.17,
  strong: 1.15,
  light: 0.9,
  every: 13, // seconds between two surges
  runs: 95, // metres from one to the next
  rest: 0.16, // what is left of it between them
  tints: [[0.66, 0.86, 1], [1, 0.9, 0.62], [0.93, 0.8, 0.86]] as readonly Vec3[],
} as const;

/** The fireflies of Dunwich's hollows (render/wonders/swarms.ts). */
export const SWARMS = {
  region: 'dunwich',
  square: 40,
  often: 0.55,
  of: 74,
  wide: 15,
  high: [0.25, 2.6] as readonly [number, number],
  near: 72,
  size: 0.1,
  strong: 1.7,
  light: 1.4,
  tint: [1, 0.86, 0.3] as Vec3,
  beat: 1.05, // seconds from one flash to the next
  flashes: 6,
  rests: 5, // beats of dark after them
  runs: 17, // m/s the wave goes over the meadow
  shy: 2.6,
  still: 3, // seconds he must stand still for them to come back about him
} as const;

/** The light in Innsmouth's shallows (render/wonders/seaGlow.ts). */
export const SEA_GLOW = {
  region: 'innsmouth',
  near: 52,
  deep: 0.75, // metres: the shore's threads lie where it is shallower
  most: 260,
  tint: [0.3, 0.8, 1] as Vec3,
  strong: 1.1,
  shore: 0.75,
  lap: 6.5, // seconds between two waves of it
} as const;
