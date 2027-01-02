/**
 * How every great adversary's life over its clips behaves, whatever its body (docs/BOSS_MOTION.md): the numbers that are the layer's own
 * and not one creature's. Seconds are a man's: a taller body takes longer by the root of its height against his (a pendulum's law: a
 * giant's step, breath and stop are slow because its limbs are long). Lengths are shares of the leg or of the height, angles radians.
 */

import type { CastKind } from './motionTypes';

const DEG = Math.PI / 180;

/** The way it goes, read from picture to picture (render/models/life/pace.ts). */
export const PACE = {
  man: 1.8, // metres: the height every time here is said for
  smallest: 0.3, // and the least a body is reckoned as: quicker than this there are too few pictures in what it does to show it
  even: 0.07, // seconds over which its speed is evened out: the simulation starts and stops it between one step and the next
  least: 0.12, // metres a second under which no way is read off it
  wheel: 0.11, // seconds its feet take to follow the way it goes when that comes round...
  round: 460 * DEG, // ...and the most they come round in a second
  back: [115 * DEG, 65 * DEG] as const, // further off its facing than this it walks backward, and nearer than this it walks ahead again
  come: 0.13, // seconds its hips and chest take to come round toward the way it goes...
  flings: 9 * 3600 * DEG, // ...and by how much the speed of that may change in a second, radians a second: nine degrees a picture more or less than in the last
  most: 62 * DEG, // and the furthest any part of it does
  aside: 0.22, // how much shorter a step to the side is
  behind: 0.82, // and how long one backward is, against one ahead
  lengthen: 0.22, // seconds its stride takes to grow or shorten with its speed
  sidelong: 0.6, // how much of a speed to the side counts toward breaking into a run
  backing: 0.75, // and of one backward
} as const;

/** Its feet on the ground (render/models/life/feet.ts). */
export const FEET = {
  most: 0.52, // of the leg: how far a foot that bears weight is left behind before it is taken up, whatever else goes on
  sweeps: 2.2, // and how many times that one in the air may have to go to where it is to be
  apart: 0.55, // of their own distance, how near the two feet of a pair may come to one track as it goes sidelong
  low: 0.014, // of the leg: nearer than this to where it stands, a foot is on the ground
  sunk: 0.005, // of its height: how deep in the ground a sole may stand whose maker has it there...
  hovers: 0.03, // ...and from how high over it one is let down that was left hanging there as it stands
  sits: { most: 0.1, over: 0.045, lets: 0.07 }, // of the leg: how far one that bears weight is let down where its clip has it hang over the ground at that moment; the seconds that takes, and those in which it is lost again as it is taken up
  held: 0.12, // of the leg: higher than this off the ground as the body stands, a foot stands on nothing: it is a hand that holds something
  clear: 0.03, // of the leg: the least a foot in its swing is lifted off it...
  scuffs: 0.3, // ...how much of that is left one that goes by right under its own hip, where its leg is folded as far as it goes: the body is not hoisted for it...
  skims: 0.008, // ...of the height: but so much at the least, or it is a foot dragged along...
  rise: 3, // ...and how suddenly: the more, the sooner it is that high, and the longer it stays so
  carried: 0.4, // of the leg a second: a blow that has a foot go along the ground quicker than this means to...
  drawn: [0.06, 0.03] as const, // ...and it is picked up for that: so high at the most, of the leg, and so many metres for each it goes a second
  under: [0.1, 0.35] as const, // of the leg: how deep in the ground its clip has a foot that is no longer held to it, and from where on not at all...
  deep: [0.03, 0.1] as const, // ...and metres, at the least: a rat's paw a centimetre deep does not come up out of the ground
  falls: 0.08, // of the leg: how high the hip of one that falls dead is, for its foot to be out of the ground altogether...
  drowns: [0.4, 0.7] as const, // ...but for one its clip has so deep in it, of the leg: it goes down into it, feet first
  loosen: 0.12, // seconds a foot no longer held takes to go to where its clip has it
  air: 0.16, // seconds a foot lifted by its clip outside a gait takes to go to its new place (one in a gait has its swing for it)
  longest: 0.6, // and the longest it ever takes
  cut: 0.1, // and the seconds in which one at a step of its own, that its clip takes over, comes down from as high as it was
  sets: { at: 0.28, late: 0.5, crossed: 0.02 }, // where in its swing a foot is best taken up as it sets off, how much that weighs against a standing foot left behind, and against stepping across itself
  twist: 50 * DEG, // the most a foot is left turned from where its leg would have it, before it is taken up
  rest: 0.1, // seconds it stands before it sets its feet right
  stands: [0.09, 15 * DEG] as const, // of the leg, and of a turn: how far off a standing foot may be before it takes a step of its own
  wheels: [0.35, 1.9] as const, // as it wheels, the shortest and the longest step of any foot against the others'
  glides: 1.25, // how many times quicker than its legs can go it may be carried before its feet are let slide
  strikes: [0.3, 34 * DEG] as const, // the same in a blow, a reel or a leap aside, when it has other things to do
  settle: 0.32, // seconds such a step takes, and in a blow
  quick: 0.22,
  sooner: 0.6, // of a body larger than a man, the power of its own time that such a step as it stands takes
  lands: 0.26, // and of a foot in the air as the body stops
  on: [0.045, 0.16] as const, // how much further on than where it is to stand that one comes down: as far as it was going in so many seconds, and of the leg at the most
  lead: 0.42, // how much of a step's own time ahead of the body the foot comes down as the body goes on
  next: 0.5, // how far through one foot's step the next may begin
  lift: 0.075, // of the leg: how high it is picked up
  tip: 24 * DEG, // how far its heel comes up first
  eases: [0.88, 0.975, 0.94] as const, // of the thigh and the shin together: from where on the heel comes up as the body goes on past the foot, how near straight the leg gets for that, and how far its knee has folded again by the time the foot leaves the ground
  folds: 0.45, // of its stance: from where on it folds
  rises: 640 * DEG, // the quickest a heel comes up, a second...
  rolls: 420 * DEG, // ...and the most of that it keeps as the foot is taken up
  flat: 0.7, // of what is left of its swing: how long it takes to be flat again
  unroll: 0.07, // seconds a heel takes to come down on a standing foot
  straight: [0.988, 0.955] as const, // of the thigh and the shin together: how near straight a leg may be as its foot stands (past that the hips are brought down for it), and as the foot is taken up...
  bends: 0.03, // (seconds from the one to the other)
  near: 0.14, // ...unless its clip has it straighter: which holds the less the further its foot is from where its clip has it, and at this much of its length no more
  swift: [3, 4.5] as const, // carried so fast that the ground goes by further than a foot may be left behind in so many pictures, no foot stands on it; and one in the air is not set down until it would last so many
  raised: [0.12, 0.4] as const, // of the leg: how high off the ground a limb its clip lifts outside a gait begins to go with the body, and from where on it wholly does
  lets: 0.25, // held to the ground less than so far, a leg goes over to how its clip has it
  rears: [0.04, 0.16] as const, // of the leg: how far out of its reach the spot of a forefoot is as a beast that goes nowhere rears up off it before the foot begins to go with the body, and from where on it wholly does
  picks: 0.5, // seconds one that was thrown off its feet takes to have them under it again
  touches: 0.06, // of the leg: lower than this over the ground, a foot nothing held comes down where it is as it is held again...
  bears: 0.09, // ...and stands there for so many seconds at the least
  grown: [0.5, 0.85] as const, // of its own length: a leg its clip draws in shorter than this is none to stand on
  strain: 0.012, // of the leg: further out of its reach than this a foot is picked up before its loop would, or, that long before, takes a step of its own
  reach: [0.975, 0.95] as const, // of the thigh and the shin together: how near straight a leg may be as its foot comes down, and as it is taken up
  sinks: 0.02, // of the leg: how much lower the hips may be brought for that
  shortest: 0.12, // of the leg: the least its foot is let go either way from the middle of its line, and the least a step of its own is worth in a walk
  soon: 0.55, // of its stance: what is left of it when a foot out of reach is better swung early than stepped
} as const;

/** A belly that lies on the ground, or goes close over it (render/models/life/belly.ts). */
export const BELLY = {
  ways: 8, // it is felt for under each of its bones straight down, and on the slant in so many directions...
  slant: 0.5, // ...so steep: metres up for one out
  goes: [0.025, 0.08] as const, // of the height a second: from how fast it goes over the ground on it begins to be lifted, and from where on it is wholly
  up: 0.06, // seconds it takes to be lifted: the simulation has it at its full pace between one picture and the next
  waits: 0.25, // seconds it has to have lain still before it is let down...
  down: 0.5, // ...and those it takes
  eases: 0.5, // of how far it is to be clear, how much before that it begins to be held up
  falls: [3, 5] as const, // the frames before its clip throws it on the ground in which it is let come down there (and it lies as long after that), and those in which it is lifted off it again
} as const;

/** A giant's hands on the ground (render/models/life/hands.ts), in shares of the arm. */
export const LEANS = {
  high: [0.2, 0.4] as const, // how high its shoulder is over the ground before it begins to bear on its hand, and from where on it wholly does
  raised: [0.03, 0.12] as const, // how high off the ground a hand begins to go with the body, and from where on it wholly does
  rakes: 1.2, // a second: a blow that has a hand go along the ground quicker than this means to
  sweeps: 0.8, // a second: and one that goes along it as quick as this all the while it is down is never set down there at all, however slow it is as it turns about
  wrist: 48 * DEG, // the furthest the arm goes over a hand that lies there before it goes along
  drawn: [0.09, 0.2] as const, // how high a hand that goes along with the body is kept over the ground, at the most and for every metre a second it goes there
  lands: 0.05, // seconds a hand takes to be quite down, or up...
  comes: 0.12, // ...and before it is down it is let come so near the ground, from as high as it was kept
  settles: 0.05, // and it settles from how it was turned in the air to how it lies, fingers and all
  lets: 0.3, // and one that is taken up to be as its clip has it
  hurries: 4, // arm's lengths a second: the quickest a man's would go to where it is next to come down (a giant's goes that much slower as it is bigger)
} as const;

/** A standing foot that the body goes on past (render/models/life/roll.ts). */
export const ROLL = {
  toes: 62 * DEG, // how far off the ground its heel is at the most as the leg behind runs out of length, the toes where they were
  wheels: 30 * DEG, // and of one that comes round where it stands: it takes a step sooner
  heel: 26 * DEG, // and its toes, as the body goes back from it
  share: 0.35, // the body going to the side of it, how much of that way it rolls: the rest is over its toes, or its heel
  turns: 122 * DEG, // the body going further round from the way it points than this, it is over its heel...
  eases: 26 * DEG, // ...and so near to that it hardly rolls at all: it is taken up instead
  under: 0.1, // of the leg: how much further ahead of the ankle than it is the hip is reckoned: a leg straight over its foot stands up on its toes
  picks: { most: 20 * DEG, over: 0.18, toes: 0.45 }, // on its way over the ground it picks up its toes, where they would brush over it, by this at the most; how much of that way it takes to do so, and to let them down; and how much of their own length ahead of its ankle they are to be for that
  loose: 4 * DEG, // rolled no further than this it may roll any other way at once...
  comes: 200 * DEG, // ...and further, the way it rolls comes round by no more than this in a second
} as const;

/** A small beast's bounds, in shares of one, from where its hind feet strike (render/models/life/bound.ts). */
export const BOUNDS = {
  hands: 0.56, // when the first of its hands comes down...
  hand: 0.09, // ...how long after it the other does...
  foot: 0.035, // ...and one hind foot after its fellow
  stays: 0.85, // of the speed it begins to bound at: as long as it is faster than this it goes on
  longest: 0.42, // the most of a bound a foot is on the ground
  trails: [0.3, 0.94] as const, // of a foot's way over the ground: from when on it is brought forward under the body, and when it is there
  high: 0.22, // of the leg: how high it is drawn up for that...
  tucks: 2.4, // ...and how soon: the more, the sooner, and the longer
  rears: 0.17, // when its nose is highest...
  rocks: 0.05, // ...and how gently it goes over from its haunches to its hands between the two (the sine of its slope)
  gathers: 0.96, // and its back most gathered
  gathered: 0.3, // how high it goes with its back gathered, between its hands and its hind feet, against the leap between those and its hands
  unlike: 0.4, // how much higher or lower than the others a bound may be
  comes: 0.05, // seconds its body takes to go over to bounding at a man's size...
  goes: 0.2, // ...and back
  sits: [15, 45] as const, // degrees its trunk is up: from the first on it sits up, and past the second its hind feet cannot be behind its hips at all
  drops: [0.05, 0.38] as const, // sitting up it sets off so long before its hands come down; or, backward, from here, so that its hind feet are the first to come down
  leaves: 0.02, // of the one great leap out of the way of a blow: how long its hind feet are still down in it
  flat: 0.09, // seconds in which it is down on all fours, from sitting up
} as const;

/** Coming round where it stands (render/models/life/wheel.ts). */
export const WHEEL = {
  most: 2.2, // of the pace its loop was made for: no quicker than this it steps, however fast it is brought round; what is wanting is made up in longer steps
  hurries: 1.6, // ...but for one whose forepaws would be set down on each other: it takes so many times as many steps at the most, and shorter ones
  first: 0.12, // how far through its swing the foot that goes first is as it begins
  turned: 0.94, // of the most a foot may be turned from its leg: how far round ahead one is set down at the most
  begins: 0.3, // of the pace at which its turning loop is laid on whole (MODEL_PLAY.turn): brought round so fast it steps round by that...
  ends: 0.12, // ...and no longer when it is slower than this: it sets its feet right one by one
} as const;

/** The hips brought down so that a leg can reach, and the whole body held up by a leg that folds no further (render/models/life/legs.ts). */
export const DROP = {
  most: 0.09, // of the leg
  down: 0.05, // seconds
  up: 0.16,
  holds: 0.02, // seconds in which a leg folded right up stops it...
  frees: 0.1, // ...and in which it sinks again as that leg has room
} as const;

/** A rope in its teeth (`Motion.limp`: render/models/life/limp.ts): the seconds, about, in which it falls slack again after it was thrown. */
export const LIMP = { falls: 0.14 } as const;

/** What goes on legs is not pressed into the ground, nor thrown into it (render/models/life/onLegs.ts). */
export const ON_LEGS = {
  eases: 0.012, // of its height: from so near the ground on it is borne up, little by little
  stands: 0.03, // what is deeper in the ground than this as it stands belongs there
  drowns: [0.3, 0.6], // and with its clip so deep in it, it is borne up less and less, and not at all
  about: 0.3, // of the bones to both sides of a knee: how far its skin is felt for how thick it is there
  most: 100 * DEG, // the furthest an elbow is turned up for it...
  turns: 34, // ...and how soon, radians a second of a man's: not in one picture (a dying man's knee went over from side to side as he rolled on it)
} as const;

/** How far what is held still wanders of itself, degrees: a chest, a head, a hand (render/models/life/still.ts). */
export const UNREST = 1.5;

/** Its weight as it starts, stops and turns (render/models/life/posture.ts). */
export const HEFT = {
  lag: 14, // how stiffly the hips are held to where the simulation has it, radians a second: they are left behind as it starts and ride on as it stops
  share: 0.8, // of a jump in its speed, how much of it they feel
  most: 0.07, // of the height, the most they are off by
  gather: 0.16, // seconds over which its gathering speed is felt as a lean...
  leans: 0.24, // ...and over which it comes to lean into the pace it goes at, as it would keep it
  comes: 0.055, // seconds its trunk takes to come over into either
  turn: 0.105, // seconds the hips are behind the facing as it turns...
  turned: 17 * DEG, // ...at the most this far
  leads: 0.06, // and the chest before it: the shoulders go round after the head, and take the rest with them...
  led: [7 * DEG, 15 * DEG] as const, // ...at the most this far of one that looks where it goes, and of one that has no head to
  winds: 0.09, // seconds they take to
  banks: [6 * DEG, 13 * DEG] as const, // and how far over it leans to the side it turns to, on its feet and in the air (one that looks where it goes half as far)
  dips: 0.012, // of the height, how far it goes down into its knees for that
} as const;

/**
 * A step aside from a blow (render/models/life/slip.ts), frames of the simulation's: it is carried for the first fourteen (`EVADE`,
 * systems/bossArena.ts; tests/bossMotion.test.ts holds the two together), and stands till the twenty-sixth. Of each pair of numbers the
 * first is for the foot furthest behind the way it goes, and the second for the one furthest before; lengths are of the leg.
 */
export const SLIP = {
  frames: 26,
  carried: 14,
  far: 3.2, // metres it is carried
  strides: 8, // of its legs: further than this it cannot step, and springs
  steps: [1, 2] as const, // ...and so few of them, or fewer, are one stride, that it takes with a foot always on the ground; so many, or more, a leap
  rides: { over: 16, size: 0.4, most: 22 } as const, // the frames a man's body takes to go that way, from a stand and to one; the power of its size that a larger one takes longer; and the most (the simulation has it there in `carried`, and lets it be struck from the twelfth on, where it is drawn: by then that is to be near where its own blows set out from, a third of a metre behind in a man and a tenth of the height in a giant)
  stopped: 0.05, // seconds in which one that is stopped on its way is drawn where the simulation has it
  push: 0.54, // of its leg: how far the body goes before the foot behind it is drawn off the ground: that one drives it
  stretch: 0.55, // and how far out it can set down the one in front
  lifts: 0.8, // the frame in which that one leaves the ground, at a man's size
  swings: 8, // the frames it takes to come down, at the least
  then: 1, // how long it has been down, at the least, before the foot behind is taken up...
  brings: 8.5, // ...and how many frames that is brought in over, at the least
  lands: 19, // when it is set down, at the soonest
  gathers: 22, // from when on it may set its feet right again
  reach: [-0.3, 0.34] as const, // how far out it is in the air, the way it goes...
  ends: [-0.02, 0.2] as const, // ...and as it comes down
  high: [0.13, 0.11] as const, // of the leg: how high the lowest of it is carried over the ground
  low: 0.2, // ...and how much of that is left for one who throws nothing of himself into it (`Motion.slips`)...
  near: 0.3, // ...and of how far off its feet are put, and how far it is pushed: under a robe to the floor they stay together, or they kick it wide
  treads: 0.35, // and how much less, of one that takes the whole of it in a stride
  flat: [2.2, 4] as const, // how soon it is up there, and how late it leaves it: the more the sooner (2: a ball that is thrown). The one behind is still on its toes as it is drawn after him
  tips: [38, -10] as const, // degrees its heel is up: the foot behind trails its toes, the one before it comes down heel first
  soon: 0.45, // of its swing: how long a foot takes from where it was left to that course
  staff: { push: 0.32, soon: 0.07, trails: -0.1, high: 0.12, tips: 16 }, // a cane is no foot: it is leant on till the body has gone so far (of the arm and the cane); it is caught up at once (seconds), and its tip trails after its hand (of the arm and the cane, and degrees)
  plants: [0.013, 0.12] as const, // seconds in which a hand that was up is set down for it (`MotionSteps.plants`), and is up again after it
  heeds: 0.35, // of one that has a clip for it: how much of what hangs from it swings after it, for the clip has the most of that: an arm had it twice over, and shot out
  own: 36, // frames over which it does what is its own in it (`Motion.aside`): what comes last is still on its way home as it stands
  springs: 44, // how quickly its posture follows these, radians a second
  hips: 0.35, // of what its chest does, how much its hips do
  level: 0.35, // and of all that, how much a body does that lies along its spine
  across: 0.7, // of how far a hand swings out from the body, how far it swings in across it
  body: { // by frame: how far it sinks (of the height); how far its chest bows toward the blow it backs from, and at any time; how far it leans the way it goes, and hangs back against it before it lands; its arms put out, its elbows bent, its shoulders up; and how far its hands are left behind the way it goes, or carried on past it: degrees
    sinks: [[0, 0.016], [3, 0.07], [8, 0], [12, -0.008], [17.5, 0.098], [21, 0.07], [28, 0.01]],
    bows: [[0, 5], [3, 16], [9, 11], [15, 5], [19, -2], [27, 0]],
    hunkers: [[0, 2], [3, 9], [8, 2], [13, 5], [18, 15], [22, 9], [28, 2]],
    leans: [[0, 1], [4, 14], [9, 4], [13, -5], [18, 14], [23, 4], [28, -1]],
    out: [[0, 1], [4, 6], [9, 11], [15, 10], [20, 6], [28, 0]],
    bend: [[0, 4], [3.5, 20], [9, 10], [14, 14], [19, 24], [28, 3]],
    hunch: [[0, 2], [3.5, 9], [9, 3], [17, 9], [28, 0]],
    drags: [[0, 0], [4, 15], [9, 21], [13, 9], [18, -22], [23, -12], [30, 3]],
  },
  stride: { sinks: 0.62, bows: 0.6, hunkers: 0.8, leans: 0.6, out: 0.3, bend: 0.7, hunch: 0.8, drags: 1 }, // and how much of each there is of a body that takes it in one stride
  spring: { // one that springs: how high in the middle of it, metres (what a body rises that is so long in the air); how far its nose is up as it goes and down as it comes, degrees; how far it sinks where it lands, of the leg, and over which frames
    rounds: 0.8, // of its run's loop, that it goes through in the air
    stays: 0.07, // seconds it stays as it has come down, before it turns to its quarry again
    high: 0.067, nose: [16, 12] as const, sinks: 0.3, over: [14, 24] as const,
    behind: 0.17, // of the height: how far its hips may be behind where the simulation has it as it drives itself off (it cannot be struck then)
  },
} as const;

/** Its look (render/models/life/gaze.ts). */
export const GAZE = {
  keep: 0.35, // of the turning of the head its loops have, how much is kept while it looks at its quarry (a creature's own `keep` over it)
  busy: 0.4, // in a move of its own its head does what the move has it do, and is drawn this much of the way to its quarry
  aims: ['throw', 'ray', 'stare', 'draw'] as readonly CastKind[], // ...but at who a thing is thrown at, or stared at, it looks...
  aimed: 0.3, // ...and has so much of that left
  thrown: [12 * DEG, 34 * DEG] as const, // so far over its quarry a blow has it look before that is a head thrown back (`MotionGaze.throws`), and from there on it is one wholly
  lost: [14 * DEG, 40 * DEG] as const, // who is so far off where it looks has gone round it, from the one little by little to the other wholly...
  finds: 2.2, // ...and is looked for so many times as quickly as it looks about
  reels: [0.68, 1] as const, // of its clip: as it reels it looks at nobody till the one, and has found him again by the other
  gathers: 14400 * DEG, // how quickly a head can be set turning or stopped for its look, a second each second (four degrees a frame each frame)
  plumb: 0.85, // of a bowed head's turn, how much what hangs from it by its own weight does not follow (`MotionGaze.plumb`)
} as const;

/** A gallop, against a walk (render/models/life/gait.ts): how near together in a loop a pair of hind feet come down in one. */
export const BOUND = 0.28;

/** How much more of its carriage a body has at a run than at a walk (render/models/life/carriage.ts), each part by so many times: less from side to side, the feet nearer one line. */
export const RUN = { hips: 1.25, chest: 1.75, list: 1.1, sway: 0.75, bob: 1.7, arms: 1.75, elbow: 1.5 } as const;

/** And how a step goes through the trunk and the arms (the same). */
export const SWUNG = {
  over: 0.12, // seconds a walk's carriage takes to become a run's, at a man's size
  stops: 0.17, // and to swing out as it stops
  arms: 0.35, // radians of the loop the arms come after the legs
  elbow: 0.45, // and the elbow after its arm
  inward: 0.45, // how far the hand comes in across the body, of how far the elbow bends
  nod: 2.4, // radians the chest nods for a fall as deep as the body is tall
  nods: 0.7, // and how much later than the fall, radians of a step
  shrug: 3.2, // the same of the shoulders, that come after the chest
  shrugs: 0.6,
} as const;

/** The body behind a blow that strikes at nothing (render/models/life/cast.ts, castPoses.ts). Frames are the simulation's, a man's. */
export const CASTS = {
  behind: { ahead: 0, up: 0, aside: 0, lean: 1.5, turn: 2, tilt: 2, nod: 3.5, cock: 4, raise: 2.5, off: 4.5, reach: 3.5, swell: 0, shake: 0 }, // how many frames each part of it comes after the hips
  minds: 0.3, // a clip whose own trunk turns about this much of what the poses would turn it, or more, says which way it goes with it
  full: 24, // frames: with so long before it goes off a body goes all the way; with less, less far
  hurried: 0.45, // and with none at all, so much of it
  hips: 0.4, // of what the chest is turned by, how much the hips are
  head: 0.12, // and the head: its look stays where it was
  arm: 0.17, // of the height: an idle arm whose hand goes this far in the clip is not idle
  shakes: 7.1, // times a second it trembles
  heaves: 2.3, // and heaves
  sinks: 0.09, // how far its hips go up and down with that, shares of the height for each radian of it
  lasts: { throw: 9, call: 16, stamp: 7, pass: 6, cry: 14, stare: 14 } as Readonly<Partial<Record<CastKind, number>>>, // how long at the least a body is about a thing that is over in a frame
  settles: 14, // and how long before its clip is over it is done with it at the latest
  coils: 5, // of one that holds what it has gathered for the blow that comes of it (`MotionCasts.coils`): how long before its clip is over it has all of it
  drops: 0.16, // and the seconds in which it lets go of that if another thing comes
  beats: { draw: 27, storm: 30 } as Readonly<Partial<Record<CastKind, number>>>, // how long one heave of it takes: as many as there is time for
  steps: { // the foot that goes with it: when (of the time before it goes off; 1: to come down as it does), how far out (of the height; none: it is stamped where it stands), how high (of the leg), and until when (as a pose's `at`)
    throw: { at: 0.6, ahead: 0.125, high: 0.09, until: 2.4 },
    ray: { at: 0.5, ahead: 0.09, high: 0.07, until: 2.3 },
    cry: { at: 0.82, ahead: 0.09, high: 0.08, until: 2.4 },
    stare: { at: 0.45, ahead: 0.09, high: 0.05, until: 2.4, slow: 2 },
    draw: { at: 0.5, ahead: -0.1, high: 0.07, until: 2.3 },
    stamp: { at: 1, ahead: 0, high: 0.17, until: 2 },
  } as Readonly<Partial<Record<CastKind, { at: number; ahead: number; high: number; until: number; slow?: number }>>>,
  over: 0.24, // seconds such a step takes
  shuffles: 0.3, // of the leg a second: a foot its clip moves quicker than this has something of its own to do
} as const;

/** How near a strike the life laid over a clip gives way to it: a blow lands where it was made to (render/models/life/strike.ts). */
export const STRIKE = {
  before: 7, // frames over which it goes before the first the blow strikes at
  after: 9, // and comes back after the last
  longer: 2, // how many times that a giant may take
  soft: 0.3, // what is left of the loose parts' swing within it
} as const;

/** How the parts of a body come after one another in a clip (render/models/life/curve.ts). */
export const LATE = {
  room: 4, // how many times its lateness a part has to come home in, before a frame that must be as it was made
  most: 9 * DEG, // and how far off its own turn it may be for coming late, however quickly it is flung
} as const;

/** What a joint may not do in a clip, and is mended where it does (render/models/life/mend.ts). */
export const JOLT = {
  most: 12, // degrees a frame that a joint's turning changes by, at the most, from one frame to the next, in a blow or an act
  loop: 3, // and in a loop, where nothing is that quick
  over: 1.25, // how far past that it is let go
  wide: 3, // frames about a moment that it is drawn through, at the most (the width of a bell curve)
  wideLoop: 6, // and in a loop
  eases: 24, // frames over which it goes from the one to the other
  elsewhere: 0.06, // of the height: what is put further than this in one frame is put somewhere else
  trembles: 4, // frames about each moment that what trembles is drawn through, all the way
} as const;

/** How long one clip takes to become the next, by the size of the body (render/models/life/modelLife.ts). */
export const BLEND = {
  man: 0.17,
  within: [0.15, 0.5] as const,
  head: 0.8,
  arms: 1.15,
  ends: 1.4, // fingers, tails
  falls: 1.1, // the most seconds what hangs takes to come down where one clip becomes another (`Motion.bends`, `falls`)
  strike: 0.85, // of the time to its strike, the most a blow's beginning is blended over
  past: 10 * DEG, // how far any part goes on past the new pose by the speed it had in the old
  swells: 0.08, // and a size, of the whole of it
} as const;

/** What lies in a hand (render/models/life/held.ts). */
export const HELD = {
  near: 0.025, // of the height: how far off the middle of a palm a thing may be and still lie in it
  lets: 0.03, // and over how much further than that it is let go of
} as const;

/** What of it lies on the ground where it comes down to it (`Motion.lies`: render/models/lying.ts). */
export const LIES = {
  sinks: 0.7, // of its own thickness: how high over the ground the middle of a limb lies that gives a little under its own weight
  keel: 0.85, // and of how far its own skin hangs down under that, where that is more
  least: 0.004, // of the height: what no volume tells the thickness of is taken to lie so high
  rises: 0.55, // the sine of how steeply a link comes up again whose joint its clip has under the ground
  bows: 35, // degrees at a joint: the bow in which one that hangs from above comes down to lie
  bends: 48, // and the most it is bent at any one joint, if it does not curl further of itself...
  folds: 56, // ...and the most one that is swept round is left behind the one that draws it
  follows: 0.8, // how far a link that falls over goes the way of the one that bears it, and not its own
  swings: 9, // how quickly the end of one that hangs is dragged round on the ground to the side it would fall to, radians a second (halfway from straight down to where it lies; at once from there)
  eases: 24, // and what the ground makes of a link comes on and goes off again as quickly as this, radians a second...
  gives: 0.01, // of the height: how far under the ground the end of one may come for that, in the moment it is thrown down
  sweeps: 7, // ...but none is swept round over it faster than this, radians a second, more than it moves of itself
  hauls: 8, // how quickly one that comes up out of the ground is drawn out of it, a second, of a limb a metre long (a longer one takes its time)
} as const;

/** One that dies and goes down on the ground (render/models/life/deathFall.ts). Shares are of its height. */
export const DEATH_FALL = {
  near: 0.012, // what of its skin is nearer the ground than this touches it...
  under: 0.12, // ...and what is deeper in it than this has gone down into it...
  sinks: 0.2, // ...and with so much of its skin all of it has: nothing holds it there
  feet: 6, // how much more than any other of its skin what it stood on says of where it lies: a beast that sinks down over its feet is not pushed off them
  still: 0.002, // a second: what slides no faster than this does not slide
  passes: 6, // how often the middle of all that slides is looked for again
  alike: 0.06, // a second: what slides so much otherwise than the rest counts half as much as what slides with it...
  more: 0.3, // ...and by how much more of its skin is to slide one way than stays, for all of it to slide
  takes: 0.012, // seconds, a man's, in which the whole of it is got going by that
  eases: 0.015, // how near the floor a hand is before it is borne up
  goes: 0.03, // and how high a shoulder is that is out of the ground
  keeps: 0.55, // of its limb: how far off where its clip has it a hand or a foot is kept where it came down
  folds: 0.008, // seconds in which an arm gives as his weight comes on a hand that lies so
  lets: 0.12, // and the seconds, a man's, in which it goes back to that, lifted
} as const;

/** One that comes up out of the ground, or goes down into it (render/models/life/buried.ts). */
export const BURIED = {
  out: 0.5, // of how thick a part of its back is: with its joint so high over the ground it is out of it
  least: 0.02, // of the height: what lies nearer the ground than this at rest is of the ground, and is not held by it
} as const;

/** What it holds up off the ground (`Motion.upheld`: render/models/life/upheld.ts). */
export const UPHELD = {
  eases: 0.04, // of the height: how far over where it is stopped it begins to be borne up, and how far under that it is so altogether
  hangs: 0.3, // how much a link that hangs straight down does of it, against one that stands out level
  root: 3, // links from its root over which it comes to do its whole share: it is stiffest there
  out: 0.6, // of its links, by how many of the first the way it stands out from its body is told
  bows: [0.5, 0.2] as const, // how much one that hangs is swung out that way as it is raised, and by how much of its length it is by then
  steepest: 0.9, // the sine of how steeply any of it may be made to stand
} as const;

/** Small hands that go along on the ground of themselves (`Motion.scuttles`: render/models/life/scuttle.ts). Seconds are a man's, lengths shares of the height. */
export const SCUTTLE = {
  reach: 0.09, // how far behind its place under the body one may be left before it is taken up, and how far ahead of that it is laid...
  turns: 5, // ...and, degrees, how far round
  early: 0.4, // of these, by how much more it may lie ahead of it
  late: 1.4, // and at so many times as much it goes, whatever those beside it do
  stays: 0.4, // for how long one is laid ahead at the most, however slowly the body goes
  over: 0.13, // how long a step of one takes, at leisure...
  quick: 0.065, // ...and at the quickest
  lift: 0.03, // how high it is taken
  sinks: 0.03, // one that its clip has lower than it was made by less than this lies on the ground all the same (as one clip goes over into the next it is swung past the ground)
  still: 0.03, // a body that goes no faster than this a second stands
  wanders: 0.22, // of its reach: how far from where its clip has it one may lie as the body stands...
  rests: 1.6, // ...for about so many seconds
  most: 2, // and so many go at once then
  evens: 0.05, // over how long the body's pace is told
  taps: [2.6, 16] as const, // as the body stands each finger is lifted once in so many seconds, by so many degrees at the most
} as const;

/** What has come off it lies where it fell (`Motion.falls`: render/models/life/fallen.ts), shares of the height. */
export const FALLEN = {
  off: [0.03, 0.08] as const, // how far its clip has it off the joint it was made on: from here on it is less its bearer's, and from here none of it...
  goes: 0.12, // ...as it is, these seconds later, of one that has come half as far and lies there
  eases: 0.008, // and how softly it comes to lie on the ground
} as const;

/** What is stiff in a hand is turned up in it where it would go into the floor (`Motion.wields`: render/models/life/wielded.ts). */
export const WIELDS = {
  eases: 0.004, // of the height: how softly it comes to rest on that
  out: 0.15, // of its own length: how far what hangs straight down leans out from the body, so that it knows which way to go...
  goesOn: 0.4, // ...and how far the way it was turned up last
  passes: 3,
} as const;

/** A staff somebody leans on as he dies (render/models/life/leant.ts). Shares are of the height. */
export const LEANT = {
  eases: 0.004, // how softly its foot comes to rest on the floor
  lands: 0.005, // so near the floor it has come down...
  lifts: 0.03, // ...and so high over it he has taken it up again
} as const;

/** What drags over the ground is held by it (`Motion.lies` and `Motion.trails`: render/models/dragged.ts). */
export const DRAGS = {
  gives: 0.75, // of a link's length: how far its far end may be left behind where it would lie
  bends: 0.9, // radians: and the furthest it is bent for that at one joint
  folds: 0.95, // and with all else that bends it there
  wrings: 0.95, // the cosine of how nearly straight back it is folded where there is no telling how it is wrung; bent square it is not wrung at all
  opens: 0.05, // seconds in which one that is folded further than that, as what bears it is drawn round, is let out of it
  follows: 60, // a second: how soon it is drawn after where the ground has it
  creeps: 0.3, // of the body's height a second: how fast that end is drawn along as it is pulled that far; at half of it, a thirtieth as fast
  lifts: 0.025, // of the height: how far off the ground it is let go altogether
  steep: [0.2, 0.55] as const, // a link that comes down as steeply as the first of these (how much of its length is level) stands on its end and is not held; from the second on it lies
  lashes: [1.5, 4] as const, // radians a second its body moves it of itself: from here it is let go, and from here altogether...
  again: 0.35, // ...and the seconds it takes to come to lie again
  takes: 0.08, // seconds the ground takes to have hold of what comes down to it
  lets: 0.14, // and to let go of what is lifted
  lost: 2.5, // of its length: further than this from where it was, it has been put elsewhere
} as const;

/** Where a body goes down into the ground (`Motion.plunges`: render/models/life/plunge.ts), that is held there as a foot is. Seconds are a man's, and longer for what is larger. */
export const PLUNGES = {
  gives: 0.26, // of the height: how far off where its life would have it the ground holds it...
  wrings: 0.6, // ...and by how many radians its back is wrung: then it is heaved round
  most: 1.25, // of either: and no quicker thing than a turn on its heel draws it out further than this
  leads: 0.4, // of either: so far past where it would be it is brought, for the body to go on over it
  goes: 0.03, // of its height a second (or radians): from here it goes, and does not only stand and stir
  heaves: 0.07, // seconds, about, it takes to be brought there...
  grips: 0.035, // ...and the ground to let go of it, and to have hold of it again
  there: 0.12, // of either: as near as this it has come there
  rests: 0.6, // of either: further off than this it does not stay when the body stands...
  waits: 0.5, // ...so many seconds
  steep: [0.35, 0.7] as const, // it is not held where it goes in flatter than the first of these (1: straight down), and altogether from the second...
  stands: [0.22, 0.4] as const, // ...nor with its back lower than this over the ground, of the height, and altogether from here: it is diving
  lets: 0.05, // seconds in which that comes on and goes off
  near: 0.16, // of the height: a joint nearer than this to the place bends the less for it
  passes: 3, // how many times over its joints are bent to reach the place
  each: 0.5, // and by how much of what is wanting, each of them
} as const;

/** A serpent's body on the ground (`Motion.serpent`: render/models/life/serpent.ts and what it is made of). Metres are the model's own; shares are of its height. */
export const SERPENT = {
  gap: 0.12, // metres between the points of the track he goes
  corner: { rounds: 10, within: [1.0, 1.8] } as const, // how much the bend next to the trunk is let out as he goes off, and how many metres of him that takes in
  wave: { long: 3.6, wide: 0.4, over: 5 } as const, // the waves he goes in: from one to the next, how far to each side, and over how many points to both sides which way he goes there is seen
  bent: { round: 0.5, over: [3, 5], within: 2.6, rounds: 3, opens: 40 } as const, // the tightest bend his flesh goes into, metres from its middle; over how many points to both sides that is seen to; how many metres behind the trunk he is limber; how many times over a picture, and how quickly, a second, he opens
  flung: { takes: 0.07, bends: 1.1, eases: 1.2 } as const, // how soon the coil he leaps out of is thrown open behind him, seconds; how far round the end of him trails then, radians; and from how many metres behind the trunk on that is all of it
  free: 1.05, // metres of him behind the trunk's foot that bear the trunk and are off the ground as he goes: there the next bend is made
  bears: 0.07, // and how high they are held
  eases: 14, // how quickly that span is drawn straight as he goes off another way, a second
  sinks: 0.008, // and how far below where it lies he may be drawn
  drops: [0.12, 0.05] as const, // seconds what he holds up takes to come down as his walk goes over into his standing or back, and what is left of that is taken up in as he does something of himself
  lifted: [0.02, 0.05] as const, // from how high over where it lies on a part is its clip's, and how much higher it is that altogether
  leaves: 0.02, // how far the trunk goes from the coil before the body is drawn out after it...
  stops: 0.12, // ...how slowly he goes, heights a second, that is to lay it round him again...
  leftOver: [0.12, 0.4] as const, // seconds after he has stopped that his clip still has something of his walk in it, and in which the coil is its own again
  shoots: 0.6, // ...and how fast, in a blow, to shoot out of it
  near: 0.38, // nearer than this to the coil he is to lie in, he is not laid round anew but gathered in
  soon: 0.7, // seconds before a blow strikes in which it is all done quicker
  takes: 0.22, // seconds what he was off the one way of lying is taken up in, going over to another
  follows: [45, 26] as const, // how quickly a link comes round to the way it is to lie, radians a second: on the ground, and as it is lifted over that...
  lashes: 120, // ...and one that a blow whips
  bends: 9, // radians a second at the most of its way's own coming round that it goes along with at once: what leaps further is followed
  mends: 0.55, // how much of what the links before it have left it off his track a link makes good at once
  whips: { takes: [0.03, 0.12, 0.15, 0.3] } as const, // seconds in which a lash takes him up as it strikes, and otherwise; how many before it strikes that is quick, and over how many more it is less so
  joins: [0.35, 0.4] as const, // how much of what such a one is off the place its blow has it at each link of it makes good, and no more than this of its own length
  folds: [1.7, 0.15] as const, // radians two links of his are bent on each other at the most, or this much more than they are where he lies in his coil
  folded: 2.0, // and radians that they may be for a moment, as one of them comes round
  fits: 5, // times over that the joints are set as far apart as his links are long
  over: 0.86, // of the two thicknesses, how high one part lies over another it crosses
  climbs: 30, // how quickly it is up there, radians a second
  rears: 0.12, // and how far the trunk is raised at the most by what of him it goes over
  spins: { // the coil running round along its own curve
    stands: 0.4, // radians he may be turned before it begins to
    hurries: 0.05, // and as a blow comes that is struck with it
    done: 0.03,
    most: 0.75, // and the furthest it is left behind
    lifts: 0.7, // how fast it or the trunk goes round, radians a second, as the span between them is all off the ground
    gathers: 13, // how quickly it gathers speed and loses it, radians a second each second
  },
  steps: { // and picked up and set down again, joint by joint
    stands: 0.03, // how far off a joint may lie
    far: 0.14, // and how far before it goes out of its turn
    next: 0.3, // how far through its step the next begins at the latest...
    apart: 0.03, // ...and how much further than the next one, of a step's time, it may be on its way
    over: 0.2, // seconds a step takes
    high: [0.014, 0.045] as const, // how high it goes, the least and the most
    rears: 0.35, // but no more than this of the link that bears it: the short ones of his tail would stand on end
    air: 0.08, // seconds what is in the air takes to go to where its clip has it
    whips: 0.015, // and in a blow it strikes with
  },
  winds: { // laid round him again
    speed: 3.5, // how fast the bend goes round him, radians a second
    hurries: 1.6, // and how much faster as a blow comes
    turns: 0.3, // seconds the coil takes to come round after him
    opens: 0.8, // seconds a loop takes to open about the trunk
    round: 3.6, // radians round it that are laid at once, at the most: where he lies off further round than that, it is the other way about, back from where the coil begins
    bend: 1.25, // how wide the bend is, metres
    grows: 1.2, // radians it goes in which it grows to that
    takes: 2.5, // metres a second of his track that are taken up as the loop widens to where they lie
    high: 0.28, // how high it is lifted...
    eases: 0.7, // ...and how many metres of him to each side of it are taken up with it
  },
} as const;

/** Skin hung in part on a bone it has nothing to do with (`Motion.skin`: render/models/skinStray.ts). */
export const STRAY = {
  near: 0.03, // of the height: how far off that bone's flesh it still keeps to it...
  far: 0.12, // ...and from where on it is let go
  least: 0.1, // how much of it has to hang on the limb it is of for it to be let go at all...
  whole: 0.6, // ...and wholly
  takes: 0.1, // of the height: skin that is far from the bones it strays on is that limb's whose flesh is no further off (`claims`)
  gives: 0.6, // where two were made as one (`folds`): how far each point at the seam comes to hang as those about it do, a round
} as const;

/** What it does of its own accord (render/models/life/habit.ts). */
export const HABITS = {
  quiet: 0.5, // seconds it has said nothing before it has its mind on anything else
  lets: 0.45, // and how long it takes to let go of what it was about, where its words want the same limb
} as const;

/** What takes hold of it and lets it go, seconds: the life laid over it goes as it dies and in an act of its whole body. */
export const HOLD = {
  dying: 0.25,
  whole: 0.22,
  act: 0.65, // what is left of it under an act laid over what it does
  within: 0.8, // and in one of the whole body: that has its feet, but it breathes, looks and follows through (what needs the feet is off)
  limp: 0.8, // how much its loose parts still follow as it dies
  back: 0.5, // and how long it takes to come back
} as const;
