/**
 * How the matter of a horror's blow stands and moves (docs/FX_FIDELITY.md; render/bodyTrails.ts, render/fxSheets.ts, render/bodyFx.ts):
 * the sheet a striking limb draws through the air, the curtain it lifts off the water, the crown that stands where it comes down, the foam
 * that runs out. Lengths are shares of the body's own height unless they say metres, so a horror of eleven metres and one of three throw
 * what is theirs. Numbers only: tune them here.
 */

import type { Chip } from './matterKinds';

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
  tall: [1.8, 11] as readonly [number, number], // metres of body between which the next two are told: a man-high one's hand is no slower to the eye for being slower
  least: [1.9, 3.5] as readonly [number, number], // m/s its tip must go at to draw one
  full: [9, 16] as readonly [number, number], // ...and at which the sheet is whole
  life: [0.34, 0.62] as readonly [number, number], // seconds a piece of it lasts: at the least speed, and at the full
  carry: 0.22, // of the limb's own speed that the water keeps
  drag: 2.6, // per second
  fall: 7, // m/s²
  step: 0.035, // of the body's height between two of its rows: a turn between two pictures is rounded, not cornered
  drops: 34, // a second, for each limb at full speed
  broad: [1.9, 1] as readonly [number, number], // how broad it is against the limb's own edge, for a man-high body and for a great one: a hand's breadth is lost at the distance it is fought at
  open: { from: 0.012, goes: 0.42 }, // of the span: how far apart its two sides start, and go on a second, where the limb sweeps level and the sheet would be seen edge on. Water keeps to the way it was thrown
  second: { in: 0.3, whole: 0.62, life: 1.2 }, // the second of its two matters goes within the first: how far in from the tip, how much of a sheet it is, how long it lasts against it
} as const;

/** The curtain a limb lifts off the water as it passes low over it. */
export const SKIM = {
  least: 5, // m/s over the water that it must go at
  low: 0.16, // of the body's height over the water that a tip still lifts it
  up: 0.2, // how high it is thrown, at full speed...
  along: 0.3, // ...and how much of the limb's speed goes with it
  life: 0.85, // seconds
  dry: 0.62, // ...and of the ground, where it is dust that it lifts
} as const;

/** How large a drop is, of the body's height: a body of eleven metres throws them by the bucket. */
export const DROP = [0.009, 0.021] as const;

/** A lump of anything: metres up to which it is as large as its thrower makes it, and how much of what is past that it keeps. A thing forty metres tall throws more of them, not boulders with faces. */
export const LUMP: { readonly whole: Readonly<Record<Chip | 'speck', number>>; readonly past: number } = { whole: { chunk: 0.28, sliver: 0.3, flake: 0.18, drop: 0.12, speck: 0.26 }, past: 0.1 };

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
  place: 0.6, second: 0.62, // how much of the ground itself comes up with what the horror throws, and of the second of its two matters
} as const;

/** A body no taller than a man strikes as large as one of `least` metres; from `from` up, as large as it is. */
export const WHOLE = { least: 2.4, from: 4 } as const;

/** Ground that bursts (`up`: metres at the least, at the most, and for each metre of its radius), and what a shot does as it breaks (each: metres, and for each metre of its size). */
export const SPLASH = {
  burst: { up: [0.9, 4.4, 0.85] as readonly [number, number, number], life: 0.9, bits: [8, 7] as readonly [number, number] },
  shot: { wide: [0.45, 1.9] as readonly [number, number], up: [0.4, 1.25] as readonly [number, number], life: 0.7, place: 0.5, bits: [9, 24] as readonly [number, number], span: 4.6 },
} as const;

/** What a caster draws in: the most specks a frame over the first, and the seconds each takes. */
export const GATHERED = { most: 2, life: [0.26, 0.44] as readonly [number, number], piece: [0.03, 0.06] as readonly [number, number], pieces: 0.4 } as const; // (`piece`: metres across, what is a thing and not a speck; `pieces`: how many of these to one speck)

/** The air drawn in to where a polyp's arms will close (render/airDrawnIn.ts). Metres and seconds. */
export const AIR_IN = {
  frames: 30, // before they close
  pieces: [5, 16] as readonly [number, number], // a frame, as it begins and at the last
  from: [2.2, 1.35] as readonly [number, number], // how far round it is drawn from, then and then
  of: 1.2, widest: 1.8, // ...for arms that take in so many metres round where they close; for wider ones so much wider, at the most
  high: 1.9, // as high as a man
  to: 1.1, // the height it is drawn to: his breast
  turns: 0.55, // how far round it goes for each metre in
  life: [0.22, 0.38] as readonly [number, number],
  billow: { one: 5, size: [0.5, 0.85] as readonly [number, number], alpha: 0.3, low: 0.35 }, // one piece in so many is a billow of dust along the ground, no higher than `low`
  speck: [0.022, 0.045] as readonly [number, number], stretch: 0.55, // the rest are grit, drawn out along its way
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
  rib: { up: 0.11, life: 1.1 }, // on dry ground: how high the ribs of air stand, of the height, and how long they last against the water's walls
  shiver: { in: 2, out: 9, dry: 0.3, to: 2.1, up: [1.6, 4.2] as readonly [number, number] }, // the flood leaps under it: drops a frame as the breath is drawn and as it is given (`dry`: of those, grit off the ground), how far out (of the height), m/s
} as const;

/** What a hand leaves on whoever it meets. */
export const STRUCK = { drops: 14, up: 0.6, wide: 0.5, life: 0.4 } as const; // metres and seconds

/** What a caster does that is no blow (render/castFx.ts). Metres and seconds, but where they say frames. */
export const CAST = {
  gather: { range: [0.9, 5] as readonly [number, number], per: 0.42 }, // how far round its hand it draws in from: of its height, held between these
  seethe: { least: 0.3, most: 1.6, up: [0.8, 2.6] as readonly [number, number] }, // pieces a frame that a mark lifts, waiting and as it bursts; m/s
  wave: { every: 0.16, ahead: 0.42, up: [0.35, 0.42] as readonly [number, number] }, // a front that runs out: seconds between two walls of it, seconds each goes on; how high: at the least, and for each metre of its breadth
  pull: { every: 0.09, life: 0.8, bits: 3, arc: [0.35, 0.8] as readonly [number, number] }, // the ground drawn in to a vortex: seconds between two arcs of it, how long each takes, pieces a frame, how much of the round each is (radians either side)
  beam: { size: 0.85, every: 0.1 }, // where a beam ends: how large it breaks, and, of one that sweeps, how often
  leaves: 4, // seconds what lies on the ground stays there
} as const;

/** An ordinary creature that comes down dead (render/foeFallFx.ts): the speed its joints fall at as it goes down, that at which it is stopped (m/s), how low they are by then (of what they stood at), and how hard the ground is struck (0..1). */
export const FALLEN = { fast: 0.7, slow: 0.35, low: 0.75, hard: 0.35 } as const;
