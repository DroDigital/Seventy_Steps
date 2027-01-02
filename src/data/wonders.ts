/**
 * The realms' living wonders (2026-12-31; docs/SKIES.md, Part II): what is out there to be looked at, and never fought. Render only (render/wonders/): they
 * read the game and write none of it. Colours are display sRGB; none of them, where it is strong, may lie in an anomaly's hue (tests/wonders.test.ts).
 */

import { CHORUS } from './chorus';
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

/**
 * How a medusa sounds when it is touched (render/wonders/medusaRing.ts): a glass rubbed at its rim, and under it a bowl struck once, both out of the game's own recordings. Each has the note of its
 * size, out of one row of five to the octave, so that whatever two ring together agree; and as the light comes to each of the others it answers, fainter.
 */
export const MEDUSA_RING = {
  row: [392, 440, 494, 587, 659, 784], // Hz, the largest's first
  glass: { set: 'medusaGlass', hz: 489, gain: 0.34 }, // the recordings' own pitch, and how loud
  bowl: { set: 'medusaBowl', hz: 574, gain: 0.2 },
  answer: 0.3, // of that, one that is only answering
  late: 0.07, // seconds the glass comes after the bowl
  range: 26, // metres it is heard over
  holds: 2.4, // seconds a note is taken: no other sounds it meanwhile
  /** The great one's: the lowest glass, far down, once in so many of its beats, as it draws its hem in. */
  great: { set: 'medusaDeep', rate: 0.42, gain: 0.1, range: 90, every: 2 },
} as const;

/** Where the growing ones are looked for (render/wonders/beds.ts): so many beds to a chunk of the land, each of so many plants strewn about its middle, on ground nobody has built or walked bare. */
export interface BedDef {
  region: string;
  beds: number; // how many a chunk holds, one with another
  count: readonly [number, number];
  spread: number; // metres from the middle of a bed to its farthest
  size: readonly [number, number];
  /** On open ground, or about the feet of trees. */
  at: 'open' | 'trunk';
  /** They grow in troops: a great one and lesser ones about it, close together. */
  troop?: true;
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
 * - `gardens`: Yuggoth's "fungoid gardens" (The Whisperer in Darkness): their caps light by turns, one answering another, and let go their spores when someone comes near.
 */
export interface GrowthDef extends BedDef {
  sculpt?: 'dream_fungi' | 'gardens'; // what stands there in the place of the forms made in code, if it has been read (render/wonders/sculpts.ts)
  shines?: readonly [gills: number, caps: number];
  tone: Vec3; // its light
  skin: Vec3; // and its own colour by the moon
  soil: Vec3;
  way: 'waves' | 'turns';
  dim: number; // how bright it is between
  bright: number;
  near: number;
  light: { reach: number; gain: number; most: number };
}
export const GROWTHS: Readonly<Record<'dream' | 'gardens', GrowthDef>> = {
  dream: { region: 'dreamlands', beds: 0.42, count: [4, 9], spread: 1, size: [0.24, 0.95], at: 'trunk', troop: true, sculpt: 'dream_fungi', shines: [1.2, 0.62], tone: [0.42, 0.72, 1], skin: [0.5, 0.52, 0.56], soil: [0.2, 0.17, 0.15], way: 'waves', dim: 0.3, bright: 0.95, near: 62, light: { reach: 2.6, gain: 1.3, most: 36 } },
  gardens: { region: 'yuggoth', beds: 1.5, count: [5, 9], spread: 1.8, size: [0.45, 1.9], at: 'open', troop: true, sculpt: 'gardens', shines: [1.4, 0.45], tone: [1, 0.56, 0.42], skin: [0.42, 0.34, 0.36], soil: [0.2, 0.15, 0.16], way: 'turns', dim: 0.16, bright: 1.05, near: 66, light: { reach: 4, gain: 1.4, most: 32 } },
};
/**
 * How the light goes over them (render/wonders/growthWays.ts): metres from one wave to the next and seconds it takes to go by; how long one cap's turn is, and how many have theirs in a round;
 * and the dark that passes over a wood: metres to either side of its way that it puts out, how soft its front is, how fast it goes (m/s), how far off it begins, how far aside of somebody it may
 * go, every how many seconds one comes, and how many the light takes to come back.
 */
export const GROWTH_WAYS = { wave: 34, lap: 9, turn: 2.6, answers: 7, dark: { wide: 34, edge: 3.5, speed: 15, from: 95, aside: 22, every: 48, back: 3.4 } } as const;

/** What the gardens let go of when somebody comes within `near` metres of a cap: so many spores, and the seconds they drift and the metres a second they rise, and seconds before it has more. */
export const SPORES = { near: 2.8, count: 16, life: [3.5, 7], rise: 0.3, size: 0.035, strong: 0.9, again: 14 } as const;

/** How far dead wood has to be in sight, for what shines on it to be worth having (world/deadwood.ts): metres from a path; or, with no path, the metres of a gap, looked for so many ways about. */
export const SIGHT = { path: 20, gap: 11, ways: 16 } as const;
/** The great mossed trunks by Vermont's roads (world/deadwood.ts): metres from the road's edge, metres from an Elder Sign for the first ones, how many at the most and how far apart, and how high each is. */
export const NURSE_LOGS = { region: 'vermont', off: [3, 8], sign: [14, 70], most: 12, apart: 85, tall: [1.15, 1.5] } as const;

/** One way some trees of a wood have shelves on them: how many of the trees, how many troops of six to each, and how high up, metres. */
export interface ShelfWay { often: number; troops: readonly [number, number]; high: readonly [number, number]; boughs?: number }
/**
 * The wood that shines (render/wonders/woodShine.ts): shelves of fungus in tiers, their gills alight and their caps dark, and their light on the bark and the moss below. `foxfire` on Vermont's dead and
 * fallen trees, and on the enchanted wood's oaks the phosphorescence they are told of. Foxfire as it is, a green at 525 nm, is the hue that an anomaly has here; what is told of it is that it is cold.
 */
export interface WoodShineDef {
  region: string;
  way: 'passing' | 'waves';
  tone: Vec3;
  dim: number;
  bright: number;
  near: number; // metres from the eye
  shines: readonly [gills: number, caps: number];
  size: readonly [number, number]; // of a troop: its largest shelf is half as wide, metres
  fallen: number; // how many of the stumps and logs that are seen from a path
  gaps: number; // and of all that is seen out of a gap alone, so much of that
  dead?: ShelfWay;
  living: Readonly<Record<string, ShelfWay>>; // by the tree's form
  wet: number; // how much the more it shines in rain
  breath: { reach: number; strong: number }; // the light about a troop, on its bark
  light: { reach: number; gain: number; near: number; most: number }; // and on the ground under it
  /** It goes dim when somebody comes within `near` metres (from `from` on), in so many seconds, to so much of it; and comes back once they have stood still for so long. */
  shy?: { near: number; from: number; to: number; off: number; still: number; back: number };
}
export const WOOD_SHINE: Readonly<Record<'foxfire' | 'oaks', WoodShineDef>> = {
  foxfire: {
    region: 'vermont', way: 'passing', tone: [0.47, 0.8, 1], dim: 0.8, bright: 1.1, near: 62, shines: [1.1, 0.3], size: [0.56, 0.86], fallen: 0.6, gaps: 0.35,
    dead: { often: 0.85, troops: [2, 3], high: [0.25, 3] }, living: {}, wet: 0.25,
    breath: { reach: 1.15, strong: 0.34 }, light: { reach: 2.4, gain: 2.2, near: 40, most: 40 },
    shy: { near: 4, from: 5.5, to: 0.16, off: 0.9, still: 1.6, back: 3.5 },
  },
  oaks: {
    region: 'dreamlands', way: 'waves', tone: [0.42, 0.72, 1], dim: 0.22, bright: 0.85, near: 56, shines: [1, 0.2], size: [0.4, 0.72], fallen: 0.4, gaps: 0.8,
    living: { greatoak: { often: 0.6, troops: [2, 3], high: [0.3, 3], boughs: 3 }, oak: { often: 0.24, troops: [1, 2], high: [0.3, 2.4], boughs: 2 } }, wet: 0,
    breath: { reach: 0.8, strong: 0.11 }, light: { reach: 2.4, gain: 1, near: 36, most: 24 },
  },
};

/** St Elmo's fire on the heath about the Colour's well (render/wonders/elmo.ts). Its hue wanders between these three, all pale. */
export const ELMO = {
  boss: 'colour_out_of_space',
  near: 52, // metres from the eye
  full: 150, // metres from the well within which every bare tree burns
  out: 300, // ...and beyond which none does
  tips: 120, // of one tree, the ends of its twigs first and then the wood next to them...
  apart: 0.25, // ...no two nearer than this, metres
  dead: { all: 80, none: 210 }, // metres from the well: nearer than the first every tree is dead (world/deadHeath.ts), beyond the second no more than elsewhere
  size: 0.23,
  seat: 0.45, // how far back along its twig its foot is, of its own half width (2027-01-02: a flame at the very end hung in the air over a crown whose last twigs are finer than a pixel)...
  back: 0.3, // ...and so many metres more on a tree 30 m off, where more of the twig is lost to the eye...
  dwindles: 0.45, // ...and by what share it is smaller there
  strong: 1.45,
  light: 2,
  lit: 34, // metres from the eye within which a tree lights what is about it
  every: 13, // seconds between two surges
  runs: 95, // metres from one to the next
  breath: { every: 31, takes: 9 }, // and a whole tree by itself, now and then, brightens and sinks together, slowly, as if something under it breathed: seconds from one to the next, and for one
  rest: 0.42, // what is left of it between them...
  stormRest: 0.7, // ...and in a thunderstorm
  tints: [[0.56, 0.82, 1], [1, 0.87, 0.55], [1, 0.72, 0.66]] as readonly Vec3[],
} as const;

/** The fireflies of Dunwich's hollows (render/wonders/swarms.ts). */
export const SWARMS = {
  region: 'dunwich',
  square: 40, // metres: the land is laid out in such squares, and so many of them have a swarm...
  often: 0.72,
  of: 300, // ...of so many
  wide: 19, // metres from its middle to its farthest
  high: [0.2, 2.4] as readonly [number, number], // over the ground
  near: 76, // metres from the eye
  size: 0.12,
  strong: 2,
  tint: [0.95, 1, 0.36] as Vec3,
  beat: CHORUS.beat, // seconds from one flash to the next: the bull-frogs' (data/chorus.ts)
  lasts: 0.5, // of that, a flash
  loose: 0.24, // seconds one may be before or behind another
  flashes: CHORUS.flashes,
  rests: CHORUS.rests, // beats of dark after them
  runs: CHORUS.runs, // m/s the wave goes over the land
  stroke: 30, // metres from the eye within which its stroke is drawn, and not its point alone
  lit: 30, // ...and within which it lights the grass; so many at once, metres each reaches, how strongly
  lights: 60,
  casts: 1.9,
  light: 1.5,
  shy: 2.6,
  still: 3, // seconds he must stand still for them to come back about him
} as const;

/** The light in Innsmouth's sea (render/wonders/seaGlow.ts, shaders/sea.ts). */
export const SEA_GLOW = {
  region: 'innsmouth',
  near: 52, // metres from the eye: whoever wades nearer than this strikes sparks
  deep: 0.75, // metres: where the photographs look for its edge
  most: 260,
  tint: [0.3, 0.8, 1] as Vec3,
  sea: 0.85, // how brightly the water itself burns where it breaks...
  comes: 8, // ...and the seconds it takes to come up as they come to that coast
  strong: 1.1, // and the sparks
} as const;
