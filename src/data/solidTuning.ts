/**
 * How a great adversary's body stands in the investigator's way (systems/solid.ts, docs/BOSS_SOLID.md). The author, 2026-12-31: "Every part of the
 * boss should have collision, so the investigator can't clip through." Pure data.
 */

export const SOLID = {
  // Pushed by a part that comes into him. His own step is never a push: it ends at the skin, or slides along it.
  give: 0.1, // metres a frame at the most: a sprint's pace, so he is moved aside, not thrown (STANCE.give, which it goes by)
  start: 0.03, // metres a frame it begins at...
  ramp: 0.012, // ...and gains each frame it goes on
  ram: 0.3, // metres a frame: of the step a body takes in a blow of its own (a charge, a lunge), as much as this is laid on top: he is borne before it, not run through
  aside: 0.7, // before a body that walks on at him, how much of the push goes to the side he stands nearer: he comes round it, and is not ground along in front
  skin: 0.004, // metres he may be within a part and count as clear of it

  // A blow is a hit, not a push.
  lead: 5, // frames before a blow may strike from which its limbs no longer move him: he is where he was as it is judged

  // What a dodge goes through while nothing can touch it: limbs, and only such as a man could be thrown past. Never the trunk, never a colossus's leg.
  thin: 0.6, // metres: the radius of a part he may roll through

  // A body that yields.
  yields: 0.05, // metres a frame a body gives him back when he stands between it and a wall
  meets: 0.02, // metres within a part at which a body that walks at him has met him, and walks no further

  // The way out.
  jammed: 0.06, // metres he is still within a part when no short push frees him: he is taken to the nearest free place then
  seek: { steps: 9, step: 0.3, ways: 16, every: 12 }, // that place: so many rings about him, so far apart, looked at from so many sides, and looked for again after so many frames
  waits: 24, // frames he presses against a part and gets nowhere before it is asked whether there is a way out at all...
  maze: { cell: 0.3, most: 5000 }, // ...by walking the free ground about him in steps of this many metres, over so many places at the most
  lets: 40, // frames for which, where there is none, he is let out: through limbs first, and if that does not free him, through anything

  blend: 9, // frames a body takes from the pose it was in to a new clip's, as the picture does (render/models/modelPlayer.ts `MODEL_PLAY.blend`)
  front: 1.3, // radians off its front within which a body that is met further out than its circle counts from its skin how far off he is (systems/tactics.ts)
  aim: 0.6, // metres nearer than its middle's skin a part must be before one who strikes turns to the part
};

/**
 * The parts that are limbs, by name: what a body strikes with, and what may be rolled through where it is thin. All else is its trunk: what it is made of,
 * what it wears close, what it sits in. (`trunk` alone is a serpent's body in one, a trunk to feel with in others: those are thin.)
 */
const LIMB = /^(arm|fore[LR]|foreleg|forefoot|forepaw|foreclaw|hand|sleeve|mitten|thigh|shin|foot|feet|paw|claw|leg|bare|limb|haunch|hind|hoof|shoulder|fist|elbow|tail|fin|wing|rattle|coil|rope|feeler|tentacle|tatter|tier|tress|braid|stalk|roots|root[LR]|skirt[LR]|pod|neck_|flute|sword|cane|key|sceptre|instrument|viol|lash|support|eyestalk|weed|flap|creep|mist|fungi|small_|proboscis|snout|tongue|beard|lock|horn|crest|beak|trunk[LR]|mouth_|hem|nimbus)/;
const FEELS = 0.25; // metres: a `trunk` thinner than this is one it feels about with

export const isLimb = (part: string, radius: number): boolean => LIMB.test(part) || (part === 'trunk' && radius < FEELS);

/** Bodies with no parts to be met at (data/hurt/policy.ts: light, vapour, a thing never seen whole) are met as one upright round; these at another breadth than their own, metres. */
export const ROUNDS: Readonly<Record<string, number>> = {};
