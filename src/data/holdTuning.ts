/** How the investigator's struggle in a grip is played (2026-12-29, docs/PLAYER.md "Held"; render/playerHeld.ts). Frames are the simulation's, angles radians, lengths metres. */

import type { HoldStyle } from './holdStyles';

export const HELD = {
  /** As he wrenches at it: how fast that comes on and goes off (a share a frame), how much quicker and how much further from the middle of the struggle his body goes, his hips by themselves, and how far he has a part of him turned already when half of that is left. */
  wrench: { rate: 0.16, quicker: 0.5, larger: { body: 0.4, torso: 0.45, chest: 0.45, head: 0.15 }, hips: 0.45, most: 0.7 },
  /** Each hurt: how long it is in a part of him, how much later his head and his limbs have it than his ribs, how far each is thrown, how far his knees give, and how far they jerk up where he hangs. */
  hurt: { frames: 14, late: { head: 2, limbs: 3 }, ribs: 0.24, aside: 0.09, head: 0.34, arms: 0.2, sink: 0.05, knees: 0.09 },
  /** Lifted: between which heights his legs go from standing to hanging, and how high his boots are kept at the least. */
  lift: { legs: [0.02, 0.15] as const, clear: 0.05 },
  /** Let go up there: how fast he falls (m/s², as heavy as all else falls in the game), the frame of `dropped` on which his boots are down (`FALL` in tools/player/clips/held.py), the fewest and the most frames he is in the air for it, and the frames by which he is down who is thrown or tears himself out. */
  fall: { gravity: 24.4, lands: 18, frames: [8, 40] as const, thrown: 22, down: 12 },
  /** Dead in it: from how high he falls to his death, the frame of `death` he is in when his boots strike (his knees have gone), over how many frames he crumples into it, and over how many his struggle runs down who is on his back. */
  dies: { least: 0.2, from: 43, crumples: 9, limp: 16 },
  stale: 0.3, // seconds without him drawn, between the grip and what follows it, after which nothing is left of it
  caught: 9, // frames for which his boots are brought where he struggles, as at the start of any move (poseBlend.ts), before they are kept where they stand
  change: 10, // frames from one grip into another
  bows: 16, // frames over which he is dragged over toward what is smaller than he is
  felled: { frames: 13, back: 0.1, late: 1.1 }, // thrown down to be pinned: how long, how far back off his heels he goes on the way, and how quick the ground's jolt is
  /** His free hand: how far it is open (more than 0) or closed (less) on what holds him, how much and how fast it works at it, and how far a hurt springs it. */
  hand: {
    closed: { throat: -0.62, clasp: -0.35, borne: -0.92, wrapped: -0.66, engulfed: 0.6, pinned: 0.3, clung: -0.7, shoulder: -0.68 } satisfies Record<HoldStyle, number>,
    works: 0.16,
    rate: 0.24,
    sprung: 0.7,
  },
  /** His hand brought to what has him: how long it takes, where his palm is from the wrist (out of the hand, down it), and how far his left wrist is bent (about its z, and its x) and his forearm turned for it, each way; how fast that hand turns, and how fast the arm swings, radians a second; how near his shoulder his wrist comes; and, for a place across him (from so far to his left to so far to his right of the middle of his ribs), the way his elbow goes, on his ribs. */
  reach: { seconds: 0.13, palm: [0.03, 0.085] as const, flex: [-0.7, 0.8], lean: [-0.24, 0.43], twist: [-1.35, 1.2], turn: 14, swing: 26, near: 0.19, across: [-0.12, 0.12], elbow: [0.65, 0.05, 0.75] },
} as const;

/** One coil about who is held (render/heldCoil.ts): what is left of a strand once its own bones have brought it to him. */
export interface HoldCoil {
  from: 'L' | 'R'; // the side of him its maker's strand lies on: from there the coil goes on behind his back
  root: number; // metres, from the middle of that strand to its outside where the coil goes on from it...
  thick: number; // ...and of the coil itself
  turns: number;
  height: readonly [begins: number, ends: number]; // metres over his waist
  off: number; // metres it lies farther out than a coil close on his coat
  strands: number; // it is plaited or laid of so many...
  twist: number; // ...which go round it by so many radians over its length
  tint: readonly [dark: readonly [number, number, number], light: readonly [number, number, number]];
  tapers: number; // the share of it that grows thin toward its tip...
  free: number; // ...and that stands away from him
  crawls: number; // radians a second a ripple goes along it
  stirs: number; // metres of that ripple
}

/**
 * How a coil goes about him. `girth`: metres from the middle between his sides to the outside of his coat, to his side and fore and aft, and how far before that middle the coat's own is (measured on his
 * body in the clip `held.wrapped`); `joins` and `swells`: the shares of its length over which it comes off the strand, and goes from that one's thickness to its own.
 */
export const COILED = { girth: [0.195, 0.175, 0.06], joins: 0.14, swells: 0.3, waits: 0.1, winds: 0.34, slips: 0.3, bites: 0.05, gives: 0.06, falls: 0.3, opens: 0.55 } as const;

const BRAID = { root: 0.036, thick: 0.03, strands: 3, twist: 34, tint: [[0.035, 0.035, 0.045], [0.14, 0.14, 0.17]], tapers: 0.45, free: 0.14, crawls: 2.4, stirs: 0.006 } as const;

/** The grips whose strands go round him, and the coils of each ("that hideous web of hair spun around her"; the rope no hand could let go of). */
export const HOLD_COILS: Readonly<Record<string, readonly HoldCoil[]>> = {
  gorgon_coil: [
    { ...BRAID, from: 'R', turns: 1.7, height: [0.22, 0.02], off: 0 },
    { ...BRAID, from: 'L', turns: 1.45, height: [0.22, 0.1], off: 0.03 },
  ],
  martin_rope: [{ from: 'L', root: 0.066, thick: 0.042, turns: 2.4, height: [0, 0.2], off: 0, strands: 3, twist: 40, tint: [[0.07, 0.11, 0.11], [0.23, 0.3, 0.28]], tapers: 0.05, free: 0.07, crawls: 0, stirs: 0 }],
};
