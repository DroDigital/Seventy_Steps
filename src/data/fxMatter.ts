/**
 * How the matter of a horror's blow stands and moves (docs/FX_FIDELITY.md; render/bodyTrails.ts, render/fxSheets.ts, render/bodyFx.ts):
 * the sheet a striking limb draws through the air, the curtain it lifts off the water, the crown that stands where it comes down, the foam
 * that runs out. Lengths are shares of the body's own height unless they say metres, so a horror of eleven metres and one of three throw
 * what is theirs. Numbers only: tune them here.
 */

type Rgb = readonly [number, number, number];

/** Water as it is thrown: its colour where it is deep and where light comes through it, its foam, and the little light it gives of itself (a blow has to be seen at night: data/waterTuning.ts SURGE). */
export const FX_WATER = {
  deep: [0.13, 0.25, 0.32] as Rgb,
  thin: [0.34, 0.56, 0.63] as Rgb,
  foam: [0.8, 0.88, 0.91] as Rgb,
  mist: [0.95, 0.94, 0.9] as Rgb, // breath: grey under the moon's blue, where the foam's own colour went as blue as a gas flame
  glow: 0.16,
  accent: 0.22, // how much of the horror's own light is in its foam
} as const;

/** The sheet behind a striking limb: laid from the edge of what strikes, carried on the way it went, falling and tearing as it thins. */
export const TRAIL = {
  before: 12, after: 8, // frames before the blow's first live frame and past its last that the limb is followed
  least: 3.5, // m/s its tip must go at to draw one
  full: 16, // ...and at which the sheet is whole
  life: [0.34, 0.62] as readonly [number, number], // seconds a piece of it lasts: at the least speed, and at the full
  carry: 0.22, // of the limb's own speed that the water keeps
  drag: 2.6, // per second
  fall: 7, // m/s²
  step: 0.035, // of the body's height between two of its rows: a turn between two pictures is rounded, not cornered
  drops: 34, // a second, for each limb at full speed
} as const;

/** The curtain a limb lifts off the water as it passes low over it. */
export const SKIM = {
  least: 5, // m/s over the water that it must go at
  low: 0.16, // of the body's height over the water that a tip still lifts it
  up: 0.2, // how high it is thrown, at full speed...
  along: 0.3, // ...and how much of the limb's speed goes with it
  life: 0.85, // seconds
} as const;

/** How large a drop is, of the body's height: a body of eleven metres throws them by the bucket. */
export const DROP = [0.009, 0.021] as const;

/** Where a limb comes down: a crown of water about it, the foam that runs out, its drops. */
export const CROWN = {
  touch: 0.045, // of the body's height over the ground or the water that counts as come down
  slow: 2, // m/s: a limb set down slower than this throws nothing
  within: [16, 10] as readonly [number, number], // frames before the blow lands and past its end that a limb coming down is the blow's...
  drop: 7, // m/s: ...and how fast one must come down at any other time of it
  from: 0.045, to: 0.14, // its radius as it opens and as it falls
  up: 0.19, // how high it stands
  life: 0.72, // seconds
  lean: 0.55, // how far its lip falls outward, of its height
  foam: { to: 0.34, wide: 0.12, life: 1.5 },
  drops: 26,
  dry: 0.55, // on dry ground: only what he carries on him
} as const;

/** A blow that goes out all round the body (`reach` nought): a wall of it at the blow's own radius. */
export const RING = { from: 0.16, up: 0.3, life: 0.85, lean: 0.7, foam: { wide: 0.16, life: 1.7 }, drops: 90 } as const;

/** A body that drives forward: the bow wave at its breast, peeled off to either side, and the water it shoves up before it. */
export const BOW = {
  ahead: 0.16, side: 0.12, up: 0.19, out: 5.5, life: 0.85, // (`out`: m/s it is thrown aside)
  least: 3, // m/s it must go at
  shove: { every: 5, lead: 0.16, arc: 74, from: 0.13, to: 0.27, up: 0.13, life: 0.62, lean: 0.9 }, // frames between two; the seconds it stands ahead of him; degrees either side
} as const;

/** A wall of water thrown by the body's own fall (a tidal surge): the sea drawn back to it, then the arc it stands up as it goes. */
export const SURGE_FX = {
  draw: { before: 74, stop: 14, every: 12, from: 1.05, to: 0.24, wide: 0.1, life: 1 }, // frames before it goes; of the height
  wall: { arc: 62, from: 0.22, to: 0.52, up: 0.36, life: 0.95, lean: 0.8 }, // degrees either side of ahead
  drops: 70,
} as const;

/** A voice that strikes the mind: the breath drawn in at the mouth and blown out of it, and the front of it running over the water. */
export const VOICE = {
  breath: 28, // frames it is drawn in for
  reach: 0.42, // of the height it is drawn from
  spray: 9, // a frame, as it is given
  speed: 13, // m/s
  front: { up: 0.075, lean: 1.4, every: 9, to: 3.1, life: 0.95 }, // the low walls that run out before it, one every nine frames; how far, of the height: a voice that carries eighty metres has to be seen from where he stands who hears it
  shiver: { in: 2, out: 9, to: 2.1, up: [1.6, 4.2] as readonly [number, number] }, // the flood leaps under it: drops a frame as the breath is drawn and as it is given, how far out (of the height), m/s
} as const;

/** What a hand leaves on whoever it meets. */
export const STRUCK = { drops: 14, up: 0.6, wide: 0.5, life: 0.4 } as const; // metres and seconds
