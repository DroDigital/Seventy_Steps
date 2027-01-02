/**
 * How a great adversary's body takes a wound, whatever the body (docs/BOSS_MOTION.md; 2026-12-27, the author: "make every boss react
 * physically and anatomically in their own fitting correct best way and on different body parts differently"). First what was struck is
 * thrown, as far as its weight and its joints let it be (`THROW`), and all of it is driven a little over its feet (`KNOCK`); then what
 * bears it answers, as a living body does, by the part that was struck (`ANSWER`). How far each holds of one creature is its own
 * (`hurt` in its entry). Seconds and hertz are a man's: a taller body is slower by the root of its height against his. Degrees are for a
 * man's flesh and a plain blow of the investigator's; a heavy one is half as hard again.
 */

import type { MotionHurt } from './motionTypes';

/** How hard a blow is, from what it did: a light one of the investigator's comes to about 0.95, a heavy one to 1.4. */
export const FORCE = {
  least: 0.75, damage: 0.5, heavy: 0.25, kill: 0.3, most: 1.7,
  throws: { cut: 0.9, stab: 0.85, crush: 1.25, shot: 1.1, burn: 0.6 }, // an edge goes through, a club goes no further than the skin
  hurts: { cut: 1, stab: 1.1, crush: 1, shot: 1, burn: 1.2 },
  size: 0.55, // a body so many times a man's size is thrown the less by a man's blow: by this power of it (by its weight it would be hardly at all, and a blow that is not seen to land is no blow)...
  feels: 0.22, // ...and shows it the less by this one
  within: [0.09, 1.5] as const, // at the least, and of what is smaller than a man at the most
} as const;

/** What a blow does at once to whatever it lands on (render/models/life/jolt.ts): it is there in three pictures, and hangs there as the fight does. */
export const JOLT = {
  over: 0.022, // seconds in which what was struck is driven the most of its way: half of that is seen in the first picture after the blow...
  further: 0.5, // ...so much longer for each joint further up, which the shock comes to softened...
  size: 0.5, // ...and for what is heavy by this power of the time its size takes: the trunk of a giant does not jump, though the flesh of it does
  stays: 0.05, // seconds it hangs there: a plain blow stops the fight for three pictures...
  heavy: 0.017, // ...and a heavy one for four
  seen: 0.11, // of the height: how far the very place goes along the blow's way at the least, a plain blow on a man (ten pixels or so of the game's 360 lines: what goes no further than three is not seen to have gone)
  local: 0.45, // ...and for a taller body less by this power of its size: less so than what throws the whole of it (`FORCE.size`), for it is the flesh at that place and no more
  bends: [40, 16] as const, // degrees any one joint is turned for that, at the most: a light one, and a trunk a man's size (a taller one less, by its size)
  lever: 0.1, // of the height: ...where the blow has that much of a lever on it, and the less the less it has
  shoves: { hz: 2.1, damp: 0.72, along: 0.75, lifts: 0.3, most: { trunk: 0.07, limb: 0.045, joint: 0.025 } }, // where its joints do not give so far the flesh itself is knocked in: how that is back; how much of it what hangs from there goes along with, in a man (a taller one less, by its size); how far a lobe of a mass's foot comes off the floor as it starts in from the blade, of its way; and of the height, the most of it: in a trunk, in a limb (of a leg that bears it only what does not stand on the ground), and in an arm or a neck, that have a joint there
  through: 0.16, // of its height: how far under a skirt or the tails of a coat a leg may be for the blade that strikes those to find it
  sags: 0.36, // a struck leg gives: how far the hips go down after it, and...
  aside: 0.35, // ...along the blow's way, of that...
  falls: 2, // ...and how much longer they take to it than the leg: that is knocked from under them, they only drop
} as const;

/** What a blow does to the joints between where it landed and the hips (render/models/life/throw.ts). */
export const THROW = {
  across: 0.62, // of a slash, how much of its push goes the way the blade went: the rest goes straight away from who struck
  gives: 0.055, // how far a joint is turned by a push on what hangs from it, by the leverage and the weight of that
  most: 40, // degrees: no joint is thrown further, however light what hangs from it...
  whole: 46, // ...nor all that are thrown together, one upon the other...
  furthest: 0.3, // ...nor the end of what hangs from them, of the height
  hz: 1.75, // how quickly a man's trunk is back once it is let go, turns of its spring a second...
  light: 0.12, // ...and how much quicker what is lighter is
  within: [0.9, 4.5] as const, // (quicker than that a thing shivers from picture to picture)
  damp: [0.86, 0.42] as const, // how a trunk swings past, and a finger
  passes: 0.018, // seconds the shock takes from one joint to the next, in a man
  stands: 1.6, // what stands in jelly, a horn, a hoof (`MotionRig.rides`), goes over so much further than what has a joint
  lags: 0.5, // what hangs from the struck part is left behind by so much of what that is thrown
} as const;

/** How all of it is driven over its feet, where its own numbers do not say (`hurt.knock`). */
export const KNOCK: NonNullable<MotionHurt['knock']> = { far: 0.03, hz: 2, damp: 0.95 };

/** How it keeps its feet when it is driven further than they will bear: a foot goes out to catch it. */
export const CATCH = {
  from: 1.05, // a man does so for a heavy blow, and for none lighter
  far: 0.26, // of the leg, how far out it goes, by how hard the blow was...
  most: 0.36,
  over: 0.2, // seconds that step takes
  high: 0.06, // of the leg: how high the foot goes
  weight: 0.5, // of that way, how far the hips go over it
} as const;

/** When each part of its answer comes and goes, seconds. */
export const ANSWER = {
  waits: 0.05, // the throw comes first
  comes: 0.13,
  stays: 0.2, // and longer after a heavy blow
  goes: 0.42,
  looks: { waits: 0.16, stays: 0.42 }, // its look goes down to the place later, and stays there longer
  hands: { waits: 0.1, comes: 0.2, stays: 0.38, goes: 0.5 }, // and its hands
  heavy: 0.14, // so much longer
  busy: 0.35, // how much of all this is left while it is about a blow of its own: what it is about to do has to be read...
  early: 0.7, // ...so much while that is still far off (2026-12-29: most of a fight is blows, and a wound taken in one hardly showed)...
  room: [0.45, 1.1], // ...that is, so many seconds before it strikes, for a man's size: by then it has done with the wound
  thrown: 0.8, // ...and of the throw, which is what the blow does to it and not what it does itself...
  after: 0.85, // ...once the last of the blow has struck...
  reels: 0.5, // ...and in a reel, that has its own way of taking it
  reeling: 0.4, // (of that, how far its hands go to the place as it reels: its arms are flung out)...
  minds: { leaves: 14, reels: 20, before: 5.5 }, // (how quickly a hand that lies on a wound is off it for a blow of its own, radians a second of a man's; for a reel, that throws it up; and so much quicker, of the seconds till it strikes, that it has left it by then)...
  strikes: 0.12, // and in the frames a blow of its own strikes at, of the throw as well: it lands where it was made to
  over: 0.07, // seconds it takes to go from one of these to another
  bowed: 0.6, // how much less there is of it in one bowed down, its head where it can be struck
  dies: 0.3, // seconds a killing blow's throw goes on into its death
  loose: 0.6, // how much of all this there is for a blow into what only hangs from it: its hair, the tails of its coat
  labours: 0.22, // how much more spent it is by a wound: it breathes the harder for it
  most: 4, // answers at once: a newer one takes the place of the oldest
} as const;

/** How much of its own clip of being struck (which goes by the side it was struck from) plays under all this, by the part that was struck. */
export const FLINCH = { head: 0.6, trunk: 0.75, arm: 0.4, leg: 0.35, limb: 0.35, tail: 0.45, wing: 0.45, mass: 0.85 } as const;

/**
 * What the parts of an upright body do about a wound, degrees and shares of the height: `chest`, `head` and `hips` as a posture has them
 * (x leans ahead and looks down, y turns to its left, z leans to its right), `move` the hips, `hunch` the shoulders up and round, `arms`
 * how far the elbows bend and the upper arms go out from the ribs; said for a wound on its left.
 */
export const UPRIGHT = {
  belly: { chest: [23, 0, 0], head: [10, 0, 0], hips: [-9, 0, 0], move: [0, -0.022, -0.032], hunch: 7, arms: [22, -4] }, // it folds over it
  breast: { chest: [12, 0, 0], head: [14, 0, 0], hips: [-3, 0, 0], move: [0, -0.008, -0.02], hunch: 13, arms: [24, -5] }, // its breast caves, its shoulders come up and round it
  back: { chest: [-16, 0, 0], head: [-17, 0, 0], hips: [7, 0, 0], move: [0, -0.006, 0.022], hunch: -6, arms: [14, 18] }, // it arches away from it, its head thrown back and its arms out
  flank: { chest: [5, 7, -18], head: [6, 12, -9], hips: [0, -4, 7], move: [-0.022, -0.01, 0], hunch: 9, arms: [18, -6] }, // it bends round it
  head: { chest: [7, -9, 6], head: [14, -17, 7], hips: [0, -3, 0], move: [-0.01, -0.01, -0.006], hunch: 15, arms: [28, -2] }, // it ducks away, its shoulders up about its neck
  arm: { chest: [8, 13, -5], head: [12, 17, -5], hips: [0, 5, 0], move: [-0.01, -0.006, -0.006], hunch: 11, arms: [10, 0] }, // that shoulder is drawn back, and it bends over the arm
  leg: { chest: [13, 4, 9], head: [11, 8, 0], hips: [4, 5, -11], move: [-0.028, -0.05, 0], hunch: 3, arms: [10, 21] }, // the knee gives and that hip drops; its weight goes over to the other leg, its arms out for its balance
} as const;

/** And of a body that lies along its spine, on four legs or none. */
export const LEVEL = {
  belly: { chest: [-9, 0, 0], head: [12, 0, 0], hips: [-3, 0, 0], move: [0, -0.026, -0.052] }, // struck in the breast it is set back on its haunches, its chin tucked
  breast: { chest: [-12, 0, 0], head: [14, 0, 0], hips: [-3, 0, 0], move: [0, -0.016, -0.058] },
  back: { chest: [5, 0, 0], head: [-12, 0, 0], hips: [8, 0, 0], move: [0, -0.058, 0.045] }, // struck behind it tucks its rump and starts forward
  flank: { chest: [0, 14, 4], head: [4, 19, 0], hips: [0, -12, 7], move: [-0.058, -0.026, 0] }, // its spine bends away from it, its head and its rump come round to it
  head: { chest: [-4, -9, 0], head: [-9, -22, 9], hips: [0, 3, 0], move: [-0.026, -0.016, -0.032] }, // it throws its head up and aside
  arm: { chest: [7, 6, -8], head: [12, 14, 0], hips: [0, 0, 0], move: [-0.026, -0.058, -0.013] },
  leg: { chest: [5, 6, -9], head: [10, 17, 0], hips: [-4, -4, -11], move: [-0.026, -0.064, 0] }, // that quarter of it drops, and the leg is snatched up
} as const;

/** And of flesh with no bone in it: it draws back from the blade. */
export const SOFT = {
  belly: { chest: [-7, 0, 0], head: [-9, 0, 0], hips: [-4, 0, 0], move: [0, -0.016, -0.018] },
  breast: { chest: [-11, 0, 0], head: [-13, 0, 0], hips: [-3, 0, 0], move: [0, -0.008, -0.016] },
  back: { chest: [9, 0, 0], head: [12, 0, 0], hips: [4, 0, 0], move: [0, -0.01, 0.016] },
  flank: { chest: [0, 5, 11], head: [0, 8, 14], hips: [0, 3, 4], move: [-0.018, -0.01, 0] },
} as const;

/** How much of an answer a wound in a tail, in a wing or in a limb that is neither an arm nor a leg calls for, against one in the trunk. */
export const ENDS = { tail: 0.6, wing: 0.45, limb: 0.35 } as const;

/** Of how it is driven over its feet, how much of it a wound there does. */
export const DRIVEN = { head: 0.8, trunk: 1, arm: 0.6, leg: 0.5, limb: 0.35, tail: 0.5, wing: 0.6, mass: 1 } as const;

/** How a limb that is neither an arm nor a leg is drawn back from a wound in it, degrees and seconds (render/models/life/withdraw.ts). */
export const WITHDRAWN = {
  bends: 34, // from the body to the wound: all its joints there together, away from the blow
  curls: 105, // and from there to its tip, on itself
  most: 34, // of any one joint
  up: 0.55, // how much of the way it goes is up, against the way the blow drove
  waits: 0.03,
  passes: 0.022, // it runs along it from joint to joint
  comes: 0.13,
  stays: 0.22,
  goes: 0.75,
  spurts: 2, // it is drawn in, or starts out, so much quicker than it bends
  shortest: 0.75, // of its length, the most of it that is drawn in (`hurt.shrinks`)...
  thickens: 0.35, // ...and how much wider it is for each part of that
  tail: { bends: 22, curls: 58, most: 20, up: 0.35 },
} as const;

/** What hangs loose where a blow lands, its hair, its cords, a tail's end, the skirts of its coat: knocked the way the blow drove, it swings back of itself (render/models/modelKnock.ts). */
export const LOOSENED = {
  turns: 52, // degrees each joint of a hanging chain is swung at the place itself
  cloth: 0.21, // metres a garment is flung there, on a man
  reach: { chain: 0.19, cloth: 0.34, least: 0.34 }, // of the height, how far from the place it is felt, and metres at the least
  size: 0.3, // what hangs from a giant is the heavier: by this power of its height against a man's
  most: [2.6, 4] as const, // metres a second at the most: what a chain is given, and cloth
} as const;

/** What its legs do about a wound in one of them, or about a heavy one anywhere (render/models/life/legs.ts, feet.ts). */
export const LAMED = {
  knee: 15, // degrees the knee is knocked aside, about the line from the hip to the foot
  hz: 2.4,
  damp: 0.6,
  lift: 0.17, // of the leg: how high a foot that was struck is snatched up...
  knocked: 0.35, // ...and that of one that feels nothing, of how far it is knocked aside...
  starts: 0.6, // ...how soon (feet.ts: a foot that steps of its own will, 0.8): it is off the ground in the very next picture, and comes down with care...
  over: 0.36, // ...how long it is before it is set down again...
  high: 0.5, // ...and how much of that a heavy blow above the knee does
} as const;

/** Its hands about a wound (render/models/life/guard.ts). */
export const HANDS = {
  off: 0.018, // of the height: how far off the skin a palm is laid
  reach: [0.96, 1.2] as const, // of the arm, to the palm: a place no further than this it lays its hand on, and one further than that it does not try for
  across: [0.12, 0.5] as const, // how much rather the hand of the wound's own side goes than the other: to its body, and to its head
  sets: 0.05, // seconds in which it sets out: it is not at its full pace from one picture to the next
  tips: 20, // degrees its elbow is put over in one picture by the reach of the arm alone, from where on it is brought round instead
  later: 0.07, // seconds the second hand comes after the first, where both go
  behind: 0.25, // how far round behind it a hand goes after a wound: the cosine, of where it came from
  girdle: 0.09, // of the arm's length: how far its shoulder comes along with it
  rolls: 140, // degrees a forearm is rolled for its palm to come to the place, at the most, off how its clip has it...
  half: 0.5, // ...so much of it from the elbow on, the rest at the wrist
  turns: 70, // and degrees the wrist is turned for it...
  bends: 66, // ...with the hand no further off the forearm's line than this
  round: { own: 100, across: 48, face: 55, inner: -8, over: 0.5 }, // how far round its chest from straight ahead the flesh may face that a hand is laid on, degrees: on the hand's own side, on the other, the other side of its head, and of its other arm the side that is turned to the body (so much short of straight ahead); and how much rather that is taken from above
  closes: 0.55, // how far on its way a hand is that goes to hold an arm as its fingers begin to close round it...
  grips: 1.5, // ...how much nearer to its knuckles than to the middle of its palm that arm lies in it...
  shuts: 62, // ...and degrees, the most each joint of them bends for that
  beside: 18, // degrees further round, on its own side, where another hand lies on the spot already
  keeps: 0.3, // how much its fingers keep to the way they lie already, against the way its forearm points
  gathers: 14000, // degrees a second, each second: how quickly its turning may change (four a frame each frame)
  over: 0.3, // seconds, struck a second time somewhere else, in which a hand goes over from the one place to the other...
  runs: 0.07, // ...and in which it loses what way it had on it
  along: [0.15, 0.5] as const, // a wound on the trunk that faces up along it by more than this (the cosine) is on one that is bent over, and the half of its height is held instead: from the first on, and quite from the second
  free: 0.5, // an arm that swings less than this in its walk carries something, and does not let it go
  much: [0.42, 1.9] as const, // how far a hand goes to the place by how hard it was struck: from this on, and the whole way so many times sooner than at a heavy blow
  drawn: [0.3, 0.5, 0.42] as const, // where a struck arm is drawn in to, of the arm's length from its shoulder: inward, down, ahead
} as const;

/** Which way an elbow goes while its hand is about a wound. What pulls at it is weighed against its hanging. */
export const ELBOW = {
  out: 0.45, // which way it hangs: so much out from the body...
  back: 0.1, // ...and so much back, for one part down
  hangs: 0.5, // how much it wants to
  clears: 9, // how much it shuns the breast, the belly and the head, by how deep it would be in them, in arms' lengths
  thick: 0.09, // of the arm's length: how thick it is there
  turns: [95, 70] as const, // degrees an arm turns in its shoulder: inward (the hand to the belly and round to the back of the hip) and outward...
  shuns: 4, // ...and how much it shuns more than that
  easy: 22, // degrees a hand is bent back at the wrist with no pains...
  bends: 1.6, // ...and how much it shuns more than that
  keeps: 0.18, // how much it stays where it is
  straight: 0.08, // an elbow no further off the arm's line than this, of its length, is let be by and by
} as const;
