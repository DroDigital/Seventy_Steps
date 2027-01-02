/**
 * How the foot of a mass goes over the ground (render/models/skinSole.ts, render/models/life/creep.ts; docs/BOSS_MOTION.md; 2026-12-28):
 * what is the same for every one of them. Seconds are a man's, as in motionTuning.ts: a larger body takes longer by the root of its
 * height against his. A lobe is held to be ahead or behind by the way the ground goes by under it: as the body turns on the spot, that
 * is along its rim.
 */

const DEG = Math.PI / 180;

/** Its skin, hung on the lobes as the model is read. */
export const SOLE = {
  low: 0.03, // of the height: nearer the floor than this the skin says where the rim of the foot is
  flat: 0.02, // of the height: up to there it goes wholly with the lobes, where the body's own data says nothing else
  within: 0.3, // of a lobe's width: how far off its even share its border may lie, to part it from the next where the rim folds in
  seam: [0.01, 0.4] as const, // of the narrower of the two: how far either side of a border the skin goes over from the one lobe to the other, on the floor and where it leaves off going with them
  hem: 0.07, // of the height: what else lies on the floor with its foot (a mouth) goes with the lobes only so high up, and is its own from there on
  at: 0.8, // of the way out to the rim: where the middle of a lobe is
  follows: 4, // the bones its skin hung on that a lobe goes with, when nothing else is asked of it, at the most
  clear: 0.03, // of the height: how far off the floor what it holds out of itself is borne up...
  eases: 0.05, // ...and how far over that it begins to be
  rides: 0.12, // how much of a lobe there has to be in the skin about a bone for what stands on it (an eye, a mouth) to go with that skin
} as const;

/** Its lobes, going. */
export const CREEP = {
  stands: 0.5, // seconds a lobe would stand: the quicker the body goes, the further it is put out for that...
  least: 0.14, // ...of the foot's radius, no less than this from where it comes down to where it is let go...
  most: [0.62, 0.62] as const, // ...and no more: outward and inward, of the radius, and along the rim, of the way to the next lobe. Past that it is only quicker
  leads: [0.3, 0.12] as const, // a lobe in front is put out so much further ahead of its place, and one behind trails so much further, than one at the side
  sees: 0.25, // of the time it is off the ground: so much beforehand it is let go, for by then the body has gone on
  swings: 0.24, // seconds a lobe is off the ground...
  quickest: 0.115, // ...and the least
  share: 0.62, // of the time it will stand: no longer than this it is off the ground, unless that is less than the least
  hurries: 2, // times as quick, at the most, those in the air come down when another has stood too long and has to wait for it: else it is drawn out behind the body as a flat strip
  rests: 0.09, // seconds it stands at the least, whatever the body does over it
  soon: 0.8, // of its stand: from there on it goes before it must, if one beside it will have to go too
  off: 0.4, // of all the lobes: no more are off the ground at once...
  stills: 0.25, // ...and as it goes nowhere, and only sets its foot right
  lift: 0.05, // of the height: how high the middle of a lobe comes off the floor
  goes: [0.1, 0.86] as const, // of the time it is off the ground: from when to when it goes over it. It is up before that, and comes down on the place where it stays
  sinks: 0.009, // of the height: so far it lies in the ground, by its weight: the flat of its underside, drawn out between two lobes, does not lie on it as a sheet does
  low: 0.6, // and of that, as it only sets its foot right
  peels: 14 * DEG, // how far it is tipped: up off its hinder edge, and down onto it again
  aside: 0.5, // of what it is put out by: how far off to the side of its line it may stand
  turned: 38 * DEG, // how far the body may turn over it
  still: 0.09, // of the radius: a lobe further off its place than this is brought home when the body stands
  gap: 0.36, // of the way to the next lobe at rest: no nearer than this one is set down to another that lies the way it goes
  uneven: 0.16, // how much each lobe's reach and time are its own
  evens: 0.05, // seconds over which the way it goes is evened out
  homes: 0.16, // seconds over which a lobe's place is: what sways over it does not call it
  leapt: [1, 20] as const, // of the radius, and metres a second: what has come further than that in one picture, and as quickly, was put there and took no step
} as const;

/** What a lobe does as it takes the weight and gives it up again. */
export const LOBE = {
  drawn: [0.86, 1.3] as const, // in the air it is drawn in, and up: across and in height
  fills: 0.4, // and as the body comes on over it, it swells by so much
} as const;

/** What its clip does with it on purpose. */
export const RISES = {
  goes: 0.075, // of the height: a side of it lifted higher than this in a blow or an act goes with that...
  comes: 0.03, // ...and is set down where it is when it comes lower
  clears: [0.008, 0.03] as const, // of the height: it stands while it is no higher than the first, and goes with its clip from the second on
  sunk: 0.1, // of the height: and what sinks so far under the floor as it dies has no foot any more...
  runs: 1.15, // ...nor what runs out flat over it then: its bones swollen to so much of their breadth
  none: [0.5, 0.95] as const, // its bones shrunk to less than so much of their size, as those of what is not to be seen yet: the lobe goes with them, till they have come to so much of it again
  lets: 0.05, // seconds it takes to go over to it, and back
  back: 0.05,
} as const;

/** A step aside from a blow, three metres in fourteen pictures: it is not thrown, it pours itself there. Shares of the whole way. */
export const POURS = {
  trails: 0.3, // the lobe furthest behind stays where it is till the body has come so far, and is drawn out after it...
  leads: 0.32, // ...and the one furthest before is put out at once to where it is to stay, and is there while the body has yet so far to come
  after: 0.09, // seconds behind the body that the last of it comes in
  draws: 0.5, // but of the foot's radius: how far each is drawn from where it belongs at the most, one way or the other. Silk and flesh are pulled out a little and come along; at three metres they were a plank
  heaved: 0.8, // ...and, of a foot that is pulled along by its arms, how much of what it goes before them is taken from it
  least: 0.1, // seconds the quickest of them takes
  high: 1.5, // how much higher they go than in its creeping: nothing of it is to skim the floor
} as const;

/** A blow that throws the whole of it over the ground, or whirls it round, faster than any foot could be set down: it is torn loose and flung, clear of the floor, and takes hold again where it comes to rest. */
export const SWEPT = {
  goes: [1.7, 1.2] as const, // of the foot's radius: how far the ground goes by in the least time in which each lobe could be let go once. Over the first it is flung, and under the second it stands again
  thrown: 1.7, // times: it is flung so much sooner where all of it goes one way, which draws it out long, than where it is whirled on the spot
  high: 0.8, // of `CREEP.lift`: how high it is borne up...
  within: 2, // ...so many times as high what lies within the ring and sits deep in it...
  rises: 0.05, // ...and the seconds it takes to
} as const;

/** One that is hauled along by feet of its own (`MotionSole.pulled`): each that has come down and takes hold calls on the lobes it pulls. */
export const HEAVES = {
  leads: [0.08, 0.08] as const, // as `CREEP.leads`: it is heaved along as one, and not drawn out
  share: 0.45, // of the time from one call to the next: so long a lobe is off the ground
  late: 0.08, // of that time: so much later than the first of them those at the side go, and the last twice that
  gone: 0.65, // of its stand: one that is through no more of it than this stays
  holds: [1.2, 1.7] as const, // times that: not called on, a lobe stands so long; and one of a heap that is heaved along as one
  least: 0.12, // seconds (a man's): two feet that come down within so long are one pull...
  most: 1.1, // ...and after so long it is not being hauled along: it goes by need again
  waits: 1.6, // times the time between the last two calls: or when it has waited so long for the next
} as const;
