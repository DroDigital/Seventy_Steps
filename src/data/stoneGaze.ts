/**
 * A petrifying gaze as it is seen (2026-12-22, asked: "make the gaze effect look way better"; it was a grey sheet over the whole picture
 * with black lines wandering on it). The rule is as it was (systems/reality.ts `petrify`): in his sight the investigator turns to stone in
 * eight seconds, and out of it the stone wears off. What is seen of it is four things, each of the rule's own matter:
 *  - his sight is a light: it falls from his eyes over all he can see and stops at what stands in its way, so the stones' shadows are the
 *    places he cannot see, and what lies in it goes pale (`light`, `shafts`; render/shaders/stoneGaze.ts, render/stoneGaze.ts);
 *  - his look, when he bends it on them, comes as three beams, one from each eye as its lid lifts (`beams`);
 *  - the investigator turns to stone from the boots up (`body`; render/shaders/figureStone.ts);
 *  - and their own eyes set: a cracked skin of stone creeps in from the edges of sight (`crust`).
 * Colours are display sRGB. Data only.
 */

import type { Vec3 } from './tuning';

export const STONE_GAZE = {
  /** The light his sight falls as: old bone, a little sick. */
  colour: [0.84, 0.81, 0.66] as Vec3,
  /** What it leaves of a colour it lies on: the grey of ash. */
  chalk: [0.86, 0.84, 0.76] as Vec3,
  /** What it does to what it falls on, at no stone and at the whole of it; `stare`: what his bent look adds at its height. */
  light: {
    pale: [0.62, 0.9] as const, // the share of its own colour a thing gives up (what burns gives up none)
    gain: [0.6, 0.95] as const, // and the light it takes, against its own brightness
    stare: 0.4,
    reach: [26, 44] as const, // metres from him at which it begins to fail, and is gone (the rule's own reach is 45)
    spill: 0.45, // the share of it that falls outside the way he looks
    cone: [0.93, 0.72] as const, // the cosines of the angle off that way it is whole within, and is down to its spill by
    clear: [5.6, 7.6] as const, // metres from his middle it begins, and is whole: his own body is behind it
    turn: 0.35, // seconds his look trails the investigator by
    search: { swing: 0.16, period: 5.2 }, // and hidden from him, how far it goes to and fro about the place they went (radians), and how long one swing takes
    edge: 0.045, // the breadth of a shadow's edge for each metre it has run past what casts it
  },
  /** The dust that shows it: how thick (at no stone, at the whole of it, and what a stare adds), and how it is broken into shafts. */
  shafts: { gain: [0.28, 0.46] as const, stare: 0.34, reach: 34, streaks: [11, 6.5] as const, drift: 0.09, broken: 0.72, near: [0.8, 3.4] as const },
  /** The three beams of his bent look: their half breadth at the eye and at the investigator (metres), and how bright. */
  beams: { wide: [0.26, 0.62] as const, gain: 0.62, glare: 0.62, lift: [12, 36] as const, height: [40, 70] as const, fall: 24 },
  /** The investigator going to stone: metres the edge is ragged by, and the grey they set to. */
  body: { ragged: 0.11, colour: [0.51, 0.465, 0.44] as Vec3, vein: [0.78, 0.72, 0.66] as Vec3, top: 1.86 },
  /** The stone that closes over the edges of sight: how many pieces its cracks part it into across the picture's height, the share of stone it first shows at, how ragged its lip is and how thick, how far before it sight dries. */
  crust: { across: 3.6, from: 0.17, open: 1.75, ragged: 0.2, ahead: 0.13, lip: 0.05, deep: 0.34, colour: [0.585, 0.562, 0.54] as Vec3, seconds: { shut: 0.35, hold: 0.45, open: 1.1 }, left: 0.42 },
  /** Dust of it: motes a second in the light about the investigator, flakes as the stone takes them and as it lets go of them, and all at once as a stare breaks on them. */
  dust: { motes: 26, flakes: 22, shed: 34, burst: 30 },
};
