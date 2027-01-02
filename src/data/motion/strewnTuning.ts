/**
 * The arms a mass has strewn about itself on the ground, and creeps among (render/models/life/strewn.ts; docs/BOSS_MOTION.md; 2026-12-29):
 * what is the same for every such body. Seconds are a man's, as in motionTuning.ts: a larger body takes longer by the root of its height
 * against his. Lengths are shares of the body's height, or, where it says so, of the arm.
 */

const DEG = Math.PI / 180;

/** Its arms, lying and stepping. */
export const STREWN = {
  low: 0.012, // how near its place on the ground its clip has a joint for that to be laid there...
  leaves: 0.03, // ...and how high up it has to be taken to be off it again
  deep: 0.03, // where one leaves the body no higher than this, that goes down into the ground, and takes it down with it
  flung: 0.12, // of its length a second: as it strikes, only what goes along the ground no quicker than this is laid there
  rakes: 1.1, // of the arm, a second: a blow that has it go along the ground quicker than this means to
  stretch: 1.05, // what of it is off the ground may be drawn out to so many times its length before the next joint is peeled off the ground after it...
  folds: 0.58, // ...and pushed together to so much of it
  bends: 48 * DEG, // the furthest one link of it is bent on the one before, where its clip does not bend it so...
  eases: 8 * DEG, // ...and how much further than its clip has it, where that does
  square: -0.1, // the cosine of the sharpest bend it goes down onto the ground in: past that it is peeled off further
  least: 2, // with fewer joints than this on the ground (its tip is one) it lies no longer
  alone: 0.004, // of the height: ...and one that is down there by itself is carried so high over it
  sweeps: 0.06, // heights a second: ...as is one that goes over the ground quicker than this, off it: it is carried and not drawn along it
  pull: { by: 55, most: 440, hurries: 0.6, told: 2 } as const, // metres a second each second: how hard what of it is off the ground is drawn to where it is to be (muscle against weight: the same for every size); the most, where it has to be there by a strike; in how much of its time it is there at the soonest, to be over its place as it comes down; and how much quicker than it can follow the pace of that is taken in
  slackens: 0.12, // seconds in which one that was drawn out has its length again
  skids: 0.55, // how much of the way it still went as it came down it has left a frame later
  clears: 0.32, // how high it is carried over the ground, of what it still has to go along it...
  skims: 0.12, // ...or of what it goes in so many seconds at the pace it has, if that is more: what goes quickly does not sweep the ground
  stiff: { much: 0.12, passes: 2, from: 0.06, takes: 0.15 } as const, // flesh is stiff: how much of the way to what its neighbours are off their clip's place by a joint off the ground is brought, how many times over; from how quick a going on (heights a second) it is all of that, and in how long
  wrings: 0.2, // seconds in which it is turned about its own length as its clip has it
  settles: 0.05, // and in which one that came down is quite down
  sways: 720 * DEG, // how fast a link whose clip has it under the ground may be turned round over that, a second
  lead: 0.3, // of the arm: the furthest ahead of its place it is laid as the body goes on...
  round: 0.44, // ...and, radians, as it comes round
  early: 0.12, // seconds before it comes down from which on it is over the very place, and only comes down there
  high: 0.35, // of the arm: what its clip has as high as this is not yet on its way there
  near: 0.008, // how near the place it has to be to be laid
  stands: 0.42, // seconds it would lie, for one that no loop takes up again
  middle: 0.45, // of the arm: from there out it goes where it is to be laid, and what is before that bridges the way there
  bow: 0.75, // how much of what it is too long by between body and ground goes up in an arch (the rest is in its bends)
  step: { over: 0.42, quick: 0.27, lag: 0.38, up: 0.2, apart: 0.09, most: 5 } as const, // a step of its own: the seconds it takes, at leisure and when it is pulled; how much of that its end is behind; how high it is thrown, of the arm; seconds from one to the next; and how many may be up at once
  strays: 0.05, // laid so far from where its clip has it, it is laid anew when the body rests
  pulled: 0.93, // how near the end of its reach it is before that, as the body goes on
  feels: { every: [0.16, 0.5], far: 0.035, ends: 0.7, up: 0.13, over: 0.55 } as const, // at rest one of them now and then is taken up, feels about and is laid down a little to the side: the seconds between, and how far; how many of these times it is its end alone, how high that is raised, of the arm, and the seconds it takes
} as const;
