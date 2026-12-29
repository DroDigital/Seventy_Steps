/** What the simulation has to know of how the bodies in a care's scene move (render/careActs/; docs/IN_YOUR_CARE.md 4.6). */

/** Seconds one who sits or lies takes to get up by himself, once nothing is asked of him any more: he is not to be moved before. */
export const CARE_RISE = 2.6;
/** How far off the hand is held out from, metres between their roots: standing, and to one who is low. */
export const CARE_NEAR = { stands: 1.2, low: 0.95 } as const;
/** One who is dragged by the heels: metres from the root of whoever drags him to his. */
export const CARE_HAULED = 1.15;
/** ...and where his heels are held, in the frame of whoever drags him: ahead, up, and to either side. */
export const CARE_HEELS = { ahead: 0.44, up: 0.62, aside: 0.1 } as const;
/** One who hangs on to a bollard: metres from its middle. */
export const CARE_HANGS = 0.45;
/** ...and where he is laid hold of as he sleeps, by whoever stands beside his shins: his left ankle in that one's right hand, seconds from the frame of the grip on, to its left, up, and ahead; torn loose at the last. (The clip: tools/creatures/creatures/innsmouth_hybrid_care.py `TAKES`.) */
export const CARE_TAKES = [[0, -0.12, 0.1, 0.64], [0.233, -0.15, 0.44, 0.45], [0.333, -0.16, 0.52, 0.42]] as const;
/** Where he does not come away, because he has his arms round something: his heels, up, ahead, and how far they are drawn to and fro, in a clip of so many frames. */
export const CARE_HEAVE = { move: 'hybrid_heave', up: 0.6, ahead: 0.28, draws: 0.1, frames: 102 } as const;
/** The cap one of the six has lost: where it lies on the planks before him, in his own frame, and the frames of `hybrid_hat` at which it is off, lies there, is in his hand, and is on again. */
export const CARE_HATS = { lies: [-0.2, 0.05, 0.56], off: 2, down: 16, picks: 56, on: 106 } as const;
