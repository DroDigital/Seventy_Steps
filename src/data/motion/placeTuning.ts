/**
 * The numbers of a body set in its place (2026-12-28; placeTypes.ts): how a heavy thing with no feet is walked round on its corners
 * (systems/wardrobe.ts), and how hands go along the edge of a hole (render/models/life/grips.ts).
 */

const DEG = Math.PI / 180;

/** A window, a wardrobe: rocked up on one lower corner, its other end swung round and let down, and then from that one. */
export const WALKED = {
  feels: 0.07, // seconds over which it knows how fast it is to come round
  full: 1.5, // radians a second at which it goes as quickly as it can (its brain turns it at two)...
  late: 16 * DEG, // ...and if it is further behind than this it goes quicker still...
  hastes: 0.72, // ...down to this much of the time
  over: [0.38, 0.2] as const, // seconds a step takes, slow and at its quickest
  waits: [0.2, 0.02] as const, // and how long it stands dead still between two
  lets: [8 * DEG, 2.5 * DEG] as const, // how far off it stands and does nothing about it
  most: 36 * DEG, // the furthest it is swung round in one
  gives: 8 * DEG, // and how much further than it was meant to, if who it turns to goes on
  off: 0.29, // metres its middle may stand off its place, at half a step (the last step before a blow is let go further)
  lifts: [0.045, 0.125] as const, // how high the end that swings is off the floor, metres, in a small step and in the longest
  corner: 0.35, // how much of that tilt is over to its front or its back, so that it goes on a corner and not on a whole edge
  swings: [0.12, 0.9] as const, // the part of a step it is swung round in: up before it, and down after it
  rises: 0.34, // the part of it the end takes to go up...
  falls: 0.7, // ...and from where on it falls
  last: 0.3, // seconds before a blow strikes: whatever it is off then it makes good, and lands with the blow...
  again: 0.13, // ...in two steps, if that is more than one can be: so long for the second
  aimed: 4 / 60, // and it is turned no more from so long before the blow on (actions.ts: `track`)
  least: 0.05, // no step is quicker than this
  true: 0.6 * DEG, // as near as it need be to strike
  settles: 0.55, // seconds after which one left standing askew...
  askew: 1.6 * DEG,
  aside: 0.07, // ...or so many metres off its place is set to rights...
  homes: 22 * DEG, // ...in two steps, there and back, of no more than this...
  idle: 0.12, // ...if it is not to come round quicker than this, of `full`
  bounds: 0.16, // how high the end that came down jumps again, of how high it was; and again, of that
  bound: 0.1, // seconds that takes
  leaps: 40 * DEG, // turned by more than this in one tick it was not turned, but put so
} as const;

/** A thing on feet of wood, thrown (render/models/life/place.ts). */
export const ROCKED = {
  heavy: 1.4, // by how many times more than what it sits through it is to be tipped, before it goes most of the way
  tips: 0.012, // radians: rocked further than this, it comes down with a knock
  off: 0.02, // metres: with a corner this far off the floor it is being walked, and is not rocked off it
} as const;

/** Hands along the edge of a hole, one at a time. */
export const GRIPS = {
  feels: 0.07, // seconds over which it knows how fast it comes round
  full: 1.9, // radians a second at which its hands go as quickly as they can...
  idle: 0.12, // ...and slower than this it is not to come round at all
  needs: 0.35, // and faster than this neither of them is let go of for what its clip would do with it meanwhile
  over: [0.34, 0.16] as const, // seconds a hand is off the floor, slow and at its quickest
  bears: 0.05, // seconds both are down between two
  hurries: 0.7, // the other is not waited for once it is so far on its way, by an arm that has no more to give...
  lacks: 0.007, // of the height: an arm that comes this short of its hand, the hand is taken up
  strains: 0.02, // ...nor at all by one that has had none for so many seconds
  round: [0.08, 0.84] as const, // the part of its way it is carried round in: up off the floor before it, and straight down after it
  lifts: 0.1, // of the body's height: how high it is picked up
  trails: 26, // degrees its fingers hang as it is
  spreads: 0.2, // and how much of that they are raised again as it comes down, to be laid flat
  settles: 0.7, // seconds after which one left well off its own place goes back to it
  askew: 14, // degrees that is
  heaves: [2.5, 5, 3.5] as const, // degrees the body bows, hangs back and leans over the arm that bears it, as the other goes
  lets: [0.15, 0.2] as const, // of the height: its clip has it so high as the second, and a hand is let go of; and has it back lower than the first
  snatched: [0.05, 0.1] as const, // and as much of the arm's length drawn in by a wound
  frees: 0.16, // seconds in which its clip has it then...
  flung: 0.03, // ...and in which, where a blow flung it up
  lands: 0.2, // ...and in which one that comes down again is laid to the floor
  long: 0.985, // how straight an arm may be drawn, of its length...
  within: 0.93, // ...and how much of that from its shoulder, at the most, a hand is laid down...
  folds: 0.5, // ...and how near it may come to lie to that
  slack: 0.035, // of the height: so much nearer the edge a hand is laid than its clip has it, that the arm has something to give
  elbow: [1, 0.7] as const, // which way it bends: up, and out from the hole
  falls: [-0.25, 1.5] as const, // and as it dies and its arms no longer bear it: a little down, and out to the side...
  dies: [0.3, 0.8] as const, // ...from when to when, seconds
  fingers: 0.15, // how much of what its clip does with its fingers they do as they lie there
} as const;
