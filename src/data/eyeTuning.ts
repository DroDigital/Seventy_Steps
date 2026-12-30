/**
 * How the eye in the dial behaves (docs/HUD.md "Always looking about" and "From one to the next"; 2026-12-29). The author: "the eyeball should be looking around constantly and more frantically
 * the lower sanity". So every number here runs on from one end of the mind to the other: it is given at five points of it (`at`), and between two of them the eye goes over from the one to the
 * other (ui/eyeGaze.ts), without a step where a band ends. Times are seconds, ranges [least, most]; a place it looks at is -1..1 across and down, of what `TURNS` says it can turn.
 */

/** Five points of the mind, and at each: how the eye looks about. */
export const GAZE = {
  at: [100, 70, 40, 15, 0],
  /** How long it holds a look. */
  holds: [[0.75, 1.9], [0.45, 1.25], [0.16, 0.58], [0.12, 0.46], [0.06, 0.3]],
  /** How far from the middle it goes of itself. */
  reach: [0.46, 0.6, 0.8, 0.92, 1],
  /** How long a leap takes: eyes leap, they do not glide. */
  dart: [0.1, 0.085, 0.06, 0.065, 0.045],
  /** How far past the place it lands, as a share of the leap; it comes back in `settles`. */
  over: [0.02, 0.06, 0.16, 0.12, 0.2],
  /** The tremor of a held look, in the same measure as its places. */
  tremor: [0.006, 0.014, 0.034, 0.026, 0.05],
  /** The chance that it looks again, at once, at the place it has just left. */
  twice: [0.1, 0.25, 0.4, 0.34, 0.42],
  /** The chance that it stops dead and stares at the player: seldom, for a stare is long and a look is not, and the last eye is never to be the one that rests the most. */
  stares: [0, 0.04, 0.06, 0.05, 0.04],
  /** The chance that a look is for what threatens (a foe locked on, a blow being wound up): a broken mind looks at what is not there. */
  minds: [0.88, 0.68, 0.36, 0.2, 0.12],
  /** The chance that nothing holds it and it rolls right over. */
  rolls: [0, 0, 0, 0.07, 0.11],
} as const;

export const LOOKS = {
  settles: 0.09,
  home: 0.2, // the chance that it comes back to the middle
  apart: 0.3, // two looks one after another are at least so far apart, of its reach: it is seen to move
  low: 0.62, // up and down it goes less far than to the sides
  stare: [1.1, 1.7], // how long it stares
  again: [0.16, 0.34], // how long it holds the place it looks at twice
  blow: 0.7, // how long it keeps to where a blow came from
  jolt: 0.95, // how long the pupil stays thrown wide after a loss that jolts
  roll: 0.62, // how long it takes to roll right over
  pinned: 0.55, // how long it looks at the player when it has just become another
  calm: 0.7, // in the quiet walk it holds a look so much longer
} as const;

/** How far it can turn, radians: to the sides, up and down. */
export const TURNS = { yaw: 0.92, pitch: 0.66 } as const;

/** How wide the pupil stands, in the ball's radii, at the same five points; by a lamp it is mending at it narrows by `lamp`; a jolt throws it `wide`; it is never quite still (`hippus`, a share). */
export const PUPIL = { at: [0.17, 0.26, 0.25, 0.23, 0.23], lamp: 0.66, wide: 0.41, hippus: [0.03, 0.07, 0.12, 0.1, 0.1] } as const;

/** The pupil of the Fractured eye divides and is one again: how long each way takes. */
export const DIVIDES = { takes: [1.1, 2.6], most: 0.985 } as const;

/** The small eyes in the skin of the last: how long each holds a look, how long it is open, how long shut, how long a lid takes. */
export const WATCHERS = { holds: [0.3, 1.7], open: [2.4, 8], shut: [0.25, 1.9], lid: 0.12 } as const;

/** What kindles in the pit while it stares: how long after it has gone still, how long it takes to come and to go. */
export const KINDLES = { after: 0.35, comes: 0.7, goes: 0.3 } as const;

/** How long one eye takes to become the next one's as the mind gives way, and as it mends; one that waits behind another goes twice as fast. */
export const BECOMES = { worse: 1.25, better: 1.9, waits: 2 } as const;

/** How long the next eye's skin takes to come to where the sanity says it should be, about; and how far round it has come at the band's ceiling and at its floor (0 the back of the ball, 1 the pupil). */
export const CREEP = { takes: 1.1, from: 0.44, to: 0.87 } as const;
