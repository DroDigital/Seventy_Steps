/**
 * The Silver Vials (2026-12-28, asked: "The silver vials in boss rooms should only spawn after a boss is killed ... make the silver vials more
 * visible and also give them a fancy new model and floating animation"). When one comes, how it rises, how it hangs, and the light and the sound
 * it is found by. Shared by the simulation (systems/keptVials.ts: when) and the picture (render/lootVial.ts, render/vialViews.ts: how).
 */
import { noise, tone, type Sound } from './sounds';

type Rgb = readonly [number, number, number];

/** When a horror's vial comes. Frames, 60 a second. */
export const KEPT_VIAL = {
  every: 10, // frames between looks at what has fallen
  wait: 50, // after the fall, and after the scene that is made of it, before anything stirs: the body is seen to go down first
  ready: 138, // from its first light until it can be taken: whoever stands on the spot still sees it rise
} as const;

/** How it rises out of the floor, in seconds from its first light. */
export const VIAL_RISE = {
  gather: 0.95, // the silver runs in from where the horror fell
  mark: [0, 0.8] as const, // the ring on the floor opens
  up: [0.6, 1.9] as const, // the vial climbs out of it, turning
  turns: 2.25, // whole turns as it climbs, the last of them slow
  over: 0.1, // metres past its height it swings before it settles
  open: [1.35, 2.2] as const, // the arms let go of each other and the hoops swing out
  bright: 1.6, // the moment it is whole: a ring of light over the floor, and the chord
  done: 2.4,
} as const;

/** How it hangs in the air. */
export const VIAL_HANG = {
  height: 0.88, // metres from the floor to the middle of the glass: a hand's reach
  bob: 0.055, // metres up and down...
  bobHz: 0.21, // ...this often, with a slower swell under it so that no two rises are the same
  turn: 0.42, // radians a second
  lean: 0.075, // radians it leans as it goes round
  drip: 3.4, // seconds from one drop at the needle's point to the next
} as const;

/** The light it is found by: silver, with the Reagent's green only at its heart (a green that lit the room would read as madness's). */
export const VIAL_LIGHT = {
  silver: [0.8, 0.92, 0.95] as Rgb,
  reagent: [0.45, 1, 0.6] as Rgb,
  reach: 70, // metres from the eye its column is drawn at
  column: { from: 0.95, height: 5.2, each: 36, radius: 0.32, gain: 0.34, full: 9 }, // it stands on the vial, not on the floor, so many soft discs up it; past `full` metres from the eye it widens, or it would be a thread
  near: { from: 2.5, to: 8, share: 0.4 }, // metres from the eye between which its glow eases to this share: from close by the vial itself is seen
  core: { radius: 0.36, gain: 0.4, beat: 0.3 }, // the glow of the glass, and how much more at each beat
  pool: { radius: 1.2, gain: 0.24 }, // on the floor under it
  power: 0.95, // what it throws on the walls and the floor, as a share of the moon's in a secret's scene
  beat: 0.16, // ...and how much more at each beat
  lamp: 30, // metres from the investigator within which it lights anything
  motes: { every: 11, life: 2.4, reach: 30 }, // the silver that climbs about it: frames between them
} as const;

/** It comes: a breath drawn in, then glass ringing upward over a low swell, let ring. */
export const VIAL_COMES: Sound = [
  noise('bandpass', 900, 1.5, 0.16, { to: 3600, q: 1.4, attack: 1.1 }),
  tone('sine', 146.8, 2.6, 0.13, { attack: 1.2, to: 147.4 }),
  ...[587.3, 880, 1108.7, 1760, 2217.5].flatMap((hz, i) => [
    tone('sine', hz, 2 - i * 0.2, 0.07, { at: 1.5 + i * 0.085, attack: 0.008 }),
    tone('sine', hz * 2.76, 0.5, 0.012, { at: 1.5 + i * 0.085, attack: 0.004 }), // (a struck glass's own overtone, not a string's)
  ]),
];

/** A drop off the needle into its ring of light. */
export const VIAL_DROP: Sound = [tone('sine', 1180, 0.09, 0.2, { to: 1960 }), tone('sine', 2640, 0.42, 0.07, { at: 0.035, to: 2620 }), noise('bandpass', 3000, 0.02, 0.16, { q: 3 })];

/** How loud each is, and how far off it is heard, metres. */
export const VIAL_LEVEL = { comes: 0.95, far: 60, drop: 0.32, near: 13 } as const;
