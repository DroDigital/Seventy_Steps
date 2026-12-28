/**
 * What goes through the air, whatever the body (docs/BOSS_MOTION.md; 2026-12-28, the author: "make sure the bosses feet/grounding never
 * slides even when it turns on the spot"): one that is borne up as it goes and comes down to stand (`BORNE`), the toes it stands on
 * (`TOES`), one that is carried aside from a blow with no legs to spring with (`DART`), a body that bends up its length for want of a
 * trunk (`COLUMN`), and what is laid over the loops it plays (`LOOPS`). How far each holds of one creature is its own (`borne`, `hover`,
 * `rig` in its entry). Seconds and speeds are a man's: a taller body is slower by the root of its height against his.
 */

/** Borne up by its wind, and let down by it (render/models/life/borne.ts). */
export const BORNE = {
  goes: 0.42, // metres a second: slower than this it leans over where it stands, or puts a toe out; quicker, it is in the air
  turns: 44, // degrees a second: the same of its turning
  ends: 0.5, // of both, under which it may come down again
  hears: 0.022, // seconds over which its speed is evened: a picture is enough to be gone by, half a one is not...
  feels: 0.2, // ...and its turning: it stands on toes that give, and is not blown off them by ten degrees
  stands: 0.34, // seconds it has to have stood before it comes down: it circles, backs off and comes on many times a minute, and is not to bob at each of them
  blow: 0.18, // and in a blow, that it means to stand for
  lands: 0.62, // seconds it takes to come down and be still: with less than that until it strikes it stays in the air till that is over
  up: 21, // how quickly it goes up, radians a second: clear of the ground in three or four pictures...
  upDamp: 0.86,
  down: 8, // ...and how slowly it comes down: it sinks past where it will stand, on its toes, and settles
  downDamp: 0.4,
  drops: 0.2, // seconds before a blow that is to land on the ground (`MotionBorne.lands`) in which its wind lets go of it, however it was borne till then...
  drop: 15, // ...and how quickly that is, radians a second
  strikes: 0.4, // of its height in the air, what it has left as it strikes: it can be struck where it is drawn...
  sinks: 0.3, // ...and the seconds before that in which it sinks to it, into the blow
  heaves: { every: 2.3, up: 0.02, far: 0.016, rolls: 4 }, // what the wind does with one it has up (`MotionBorne.heaves`), never twice alike: seconds from one swell of it to the next, how far that has it up and down and aside (shares of its height), and over, degrees
  low: 0.45, // of its wandering in the air, what is left of it as it stands on its toes
} as const;

/** What it stands on (render/models/life/toes.ts). Lengths are shares of the body's height. */
export const TOES = {
  strains: 0.075, // how far any toe may be drawn out from under where it belongs before all of it has to come up...
  twists: 26, // ...and how far round, degrees
  steps: 0.03, // how far off a toe that stands is set right by a step of its own, while the rest stand...
  round: 7, // ...and how far round, degrees
  apart: 0.085, // seconds from one such step to the next: never two that are neighbours, and never more than two
  over: 0.27, // seconds one takes
  arch: 0.034, // how high it is lifted for it
  whole: 0.75, // ...and of that, how high the lowest of it is
  heels: 10, // and how far its end hangs down meanwhile, degrees
  feels: { every: [1.6, 4], over: 0.5, arch: 0.045 }, // now and again, as it stands about nothing, one is lifted higher and feels for the ground: seconds between, seconds it takes, how high
  leads: 0.55, // of a step's time, how much of the turn to come it is set down ahead for
  raised: 0.036, // how far its clip, or what is laid on that, has to lift the body for the toes to be off the ground with it...
  set: 0.02, // ...and how near the ground they are down again
  slams: 0.035, // seconds they then take: it comes down on all of them at once...
  carries: { for: 0.085, most: 0.085 }, // ...and so many seconds ahead of itself, if it is carried on as it lands, for its weight to come over them: never further than this share of the height
  frees: 0.05, // seconds after it is let go in which a toe is clear of the ground, by itself, though the body is hardly up yet
  clear: 0.045, // and nothing of it is ever nearer the ground than this
  peels: 0.007, // how far off the ground a toe is before it is carried along with the body: till then it is where it stood
  trails: 0.24, // of the way the body goes in the air, how much a toe is left behind by...
  back: 13, // ...and how quickly it is drawn after it again, radians a second
  damp: 0.5,
  lifts: 30, // how quickly it is lifted after it
  behind: 0.085, // how far behind it may be at the most
  hangs: { in: 0.026, down: 0.004, tips: 15 }, // in the air they draw together and hang, their ends down: degrees
  tilts: 0.55, // of the body's own leaning, how much they lean with it
  sweeps: 5, // their ends are swept back by the wind, degrees for each metre a second of a man's size...
  most: 24, // ...at the most
  stirs: 5, // and wander, degrees
  first: 0.02, // seconds until the first toe reaches down as it is let down...
  next: 0.075, // ...from that one to the next...
  lands: 0.18, // ...and that each takes
  there: 0.8, // of that, in which it is over the spot: the rest of the way it goes straight down
} as const;

/** How the skin near the ground is given to the toes (render/models/skinToes.ts). */
export const TOE_SKIN = {
  seam: 7, // degrees to each side of the middle between two toes, over which it goes from the one to the other
  within: [0.05, 0.12] as const, // shares of the height from the middle of the body, over which the skin begins to be a toe's at all: under the middle of it there is no toe
} as const;

/** One that is carried aside from a blow, and has nothing to spring with (render/models/life/dart.ts): it leans into its way at once and is gone, hangs back against its own speed as it stops, and rights itself. */
export const DART = {
  leans: [[0, 0.35], [3.5, 1], [9, 0.85], [15, -0.6], [20, -0.18], [27, 0]] as const, // by frame, of `deg`
  deg: 21,
  hips: 0.5, // of what its top leans, how much its foot does
  head: 0.35, // and its head beyond that
  springs: 32, // how quickly it follows that, radians a second
  lifts: 0.012, // of its height, how far it is borne up in the middle of it
} as const;

/** A body with no trunk (render/models/life/column.ts). */
export const COLUMN = {
  near: 0.6, // of the way between two joints of a column, about the middle of it, what stands beside it goes over from the one to the other
} as const;

/** What is laid over a loop (render/models/life/loops.ts). */
export const LOOPS = {
  over: 0.13, // seconds in which it comes on and goes off with its loop
} as const;
