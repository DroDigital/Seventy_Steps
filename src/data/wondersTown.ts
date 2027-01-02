/**
 * The living wonders of two towns (2027-01-01; docs/SKIES.md, Part II): the flock over the university, and the throng of Kingsport. Render only (render/wonders/flock.ts, throng.ts): they
 * read the game and write none of it. Colours are display sRGB (tests/wondersTown.test.ts).
 */

import type { Vec3 } from './tuning';

/**
 * The flock over Miskatonic's library (render/wonders/flockLife.ts). The Dunwich Horror, where Wilbur Whateley dies on its floor: "Outside the window the shrilling of the whippoorwills had
 * suddenly ceased, and above the murmurs of the gathering crowd there came the sound of a panic-struck whirring and fluttering. Against the moon vast clouds of feathery watchers rose and
 * raced from sight, frantic at that which they had sought for prey."
 */
export const FLOCK = {
  region: 'hub',
  house: 'library', // the dungeon they sit about
  of: 640, // how many there are
  every: [200, 340] as readonly [number, number], // seconds from one time to the next...
  first: [38, 60] as readonly [number, number], // ...and from when he first stands in their land to the first
  waits: 75, // seconds more they wait for him to look their way
  sees: 0.95, // radians to either side of where he looks that count as that
  roof: 7.4, // metres from the library's floor to its ridge
  near: 30, // metres from the middle of the library: nearer than this he could not see them for its walls
  far: 210, // and farther than this they would be specks

  // what is heard: their calling, a silence, and then their wings
  calls: [{ at: -15.5, gain: 0.5 }, { at: -8.4, gain: 0.85 }] as readonly { at: number; gain: number }[], // seconds before they go up (the recording is 7.3 s long)
  wings: [{ at: 0, gain: 0.8, pitch: 0.86 }, { at: 0.35, gain: 1, pitch: 1.05 }, { at: 0.95, gain: 0.9, pitch: 0.94 }, { at: 1.8, gain: 0.55, pitch: 1.12 }] as readonly { at: number; gain: number; pitch: number }[],
  range: 260, // metres at which that can no longer be heard

  // how they fly
  perch: [4, 36] as readonly [number, number], // metres from the middle of its roof they sit: on it, and in the trees about it
  burst: [0, 1.5] as readonly [number, number], // seconds over which most of them start...
  late: 4.5, // ...and the last
  leap: 9, // m/s upward as they start
  cruise: 12.5, // m/s
  race: 25, // and as they make off
  stalls: 6.5, // and never slower than this, once it is up
  hears: 7, // how many of its neighbours each one minds: starlings mind six or seven, however far off those are
  room: 2.1, // metres it keeps from them
  stirs: 5.2, // m/s²: how strongly the air folds them
  climbs: 2.4, // m/s upward as they make off
  turns: 17, // m/s²: how hard it can turn
  wide: 11, // metres from where the cloud is bound within which a bird goes its own way
  over: 15, // metres over the land below which none of them flies once it is up
  high: 24, // metres over the library they gather at
  before: [62, 104] as readonly [number, number], // metres from the eye at which they cross the moon
  sweep: 21, // metres to either side of it they swing
  dances: 15, // seconds they turn about before it
  gone: 330, // metres from the eye: out of sight

  // how one is drawn
  size: 1.3, // metres from wing tip to wing tip: larger than life, as the small lives of the world are (data/fauna.ts)
  least: 3.4, // and never fewer points across than this
  skin: [0.23, 0.21, 0.19] as Vec3, // dead leaves and bark
  bar: [0.52, 0.5, 0.48] as Vec3, // the pale bar near the tip of its wing
  catches: [0.65, 0.98] as readonly [number, number], // how full it must be turned to the moon before it pales, and when it is palest (the cosine)...
  sheen: 2.6, // ...and how brightly: a slow band of it runs through the cloud as it folds, and the rest is dark
} as const;

/** One street after another from where its `from` end lies (0 the first of its points, 1 the last) to the church. */
export interface ThrongWay { streets: readonly string[]; from: 0 | 1 }

/**
 * The throng of Kingsport (render/wonders/throngWays.ts, throng.ts). The Festival: "the throng of cowled, cloaked figures that poured silently from every doorway and formed monstrous
 * processions up this street and that [...] gliding across open courts and churchyards where the bobbing lanthorns made eldritch drunken constellations"; "seeing never a face and hearing
 * never a word. Up, up, up the eerie columns slithered"; and on the patches of snow by the church door "no mark of passing feet".
 */
export const THRONG = {
  region: 'providence',
  church: 'central_hill', // the civic they go to (data/townPlans.ts)
  ways: [{ streets: ['Green Lane', 'Water Street'], from: 0 }, { streets: ['Ship Street', 'Water Street'], from: 0 }, { streets: ['Back Street', 'Green Lane', 'Water Street'], from: 0 }] as readonly ThrongWay[],
  doors: 9, // and out of so many of the houses by the way
  out: 15, // metres from the way at the most
  fromDoors: 0.34, // the share of them that come from there
  clear: 1.55, // metres the middle of the way keeps from whatever stands by it, where there is room
  sign: 3.6, // and from an Elder Sign

  near: 104, // metres from the eye: beyond this none is drawn...
  rise: 16, // ...and they come up out of the dark over the last of it
  speed: 0.88, // m/s
  every: 1.95, // seconds from one to the next at the church door
  gaps: 0.16, // the share of companies of nine that do not come
  abreast: 0.62, // metres to either side of the middle they go
  apart: 0.95, // metres they keep from one another
  tall: [1.52, 1.96] as readonly [number, number], // metres...
  small: 0.13, // ...and the share of them that are smaller
  lamps: 0.62, // the share of them that carry a lantern
  hours: { dusk: 0.55, deep: 1, dawn: 0.35 }, // how many of them there are, as the night goes
  mist: 7, // metres at the way's beginning over which they come out of the mist

  shuns: 10.5, // metres from him: nearer than this they put out their lights and are gone...
  again: 14, // ...and they are not there again before he is so far off...
  after: 2.6, // ...and so many seconds have gone by
  gutters: 0.55, // seconds for a light to go out
  thins: 1.7, // seconds for one to go into the mist
  comes: 4.2, // and to come out of it

  crawls: 2.35, // radians of the wave that goes up one of them, for each metre it goes
  /** The celebrant sculpted for it (public/wonders/celebrant.s7m). Its picture is its own; the cloths only lean it a little, one from the next. */
  sculpt: {
    fine: 21, // metres within which it is drawn in all its folds
    large: 1.4, // how much larger its lantern is than it was sculpted: it is what is seen of it from afar
    own: 3.1, // how strongly that lights its cloth
    bright: 1.4, // its picture is of dark cloth, and the night is dark
    bowed: 0.42, bows: 0.58, // it was sculpted bowed so far (0 upright, 1 down); and how far the gait bends it from there
    flame: [0.027, 0.05, 0.31] as readonly [number, number, number], // in its lantern: half as broad, as high, and how far up it stands
    cloths: [[1.05, 1.08, 0.83], [0.94, 1.06, 0.95], [0.86, 0.89, 0.69], [1.16, 1.17, 0.9], [0.98, 0.97, 0.76], [0.8, 0.89, 0.78]] as readonly Vec3[], // (its picture leans to red and the moon to blue: together they made violet, and no cloth here is)
  },
  /** The one made in code, for want of that one: undyed wool, slate, peat, rust. */
  cloaks: [[0.33, 0.31, 0.28], [0.26, 0.275, 0.3], [0.25, 0.22, 0.19], [0.29, 0.235, 0.205], [0.21, 0.21, 0.225]] as readonly Vec3[],
  lamp: { tint: [1, 0.6, 0.24] as Vec3, reach: 3.3, gain: 1.15, own: 1.9, horn: 1.15, pip: 0.2, strong: 0.95, before: 0.2, most: 46, haze: [0.7, 0.15] }, // `haze`: the mist lit about it, metres and how strongly: what is seen of it past the back of whoever bears it
  porch: { shuts: 12, opens: 3.2, closes: 1.3 }, // the church's door: metres from it at which it is shut to him, and the seconds it takes
  /** "Death-fires danced over the tombs, revealing gruesome vistas, though queerly failing to cast any shadows": over the graves by that church. */
  fires: { tint: [0.42, 0.66, 1] as Vec3, size: 0.34, strong: 0.5, reach: 1.9, gain: 0.5, of: 0.75, every: 9 },
} as const;
