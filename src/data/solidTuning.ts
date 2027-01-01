/**
 * How a great adversary's body stands in the investigator's way (systems/solid.ts, docs/BOSS_SOLID.md). The author, 2026-12-31: "Every part of the
 * boss should have collision, so the investigator can't clip through." Pure data.
 */

export const SOLID = {
  // Pushed by a part that comes into him. His own step is never a push: it ends at the skin, or slides along it.
  give: 0.1, // metres a frame at the most: a sprint's pace, so he is moved aside, not thrown (STANCE.give, which it goes by)
  ramp: 0.012, // metres a frame it gains each frame it goes on
  bears: 0.08, // metres a frame: a part that comes at him (a tail as the body turns) bears him before it at its own speed, up to this, on top of that...
  ram: 0.25, // ...and in a blow of the body's own (a charge, a lunge) up to this: he is borne before it, not run through
  ploughs: 1.5, // metres: a body broader than this (its circle's radius) bears him so as it charges; a lesser one comes no further than his skin till its blow has met him
  faces: 0.6, // radians off its front within which a body at rest does not turn a part against him: he is before it, and it need not herd him round...
  herds: 0.07, // ...and metres a frame at which what touches him comes round at him otherwise: a giant's arms swept faster than he could be moved
  aside: 0.7, // before a body that walks on at him, how much of the push goes to the side he stands nearer: he comes round it, and is not ground along in front
  skin: 0.004, // metres he may be within a part and count as clear of it

  // A blow is a hit, not a push.
  lead: 5, // frames before a blow may strike from which its limbs no longer move him: he is where he was as it is judged

  keeps: 0.3, // metres within a blow's reach that the limbs of one that draws back for it leave him at: they do not put him out of it before it is struck

  // What a dodge goes through while nothing can touch it: limbs, and only such as a man could be thrown past. Never the trunk, never a colossus's leg.
  thin: 0.6, // metres: the radius of a part he may roll through

  // A body that yields.
  yields: 0.05, // metres a frame a body gives him back when he stands between it and a wall
  meets: 0.02, // metres within a part at which a body that walks at him has met him, and walks no further

  // The way out.
  jammed: 0.06, // metres he is still within a part when no short push frees him: he is taken to the nearest free place then
  seek: { steps: 14, step: 0.35, spread: 0.12, ways: 16, every: 12 }, // that place: so many rings about him, so far apart and further the further off, looked at from so many sides, and looked for again after so many frames
  waits: 24, // frames he presses against a part and gets nowhere before it is asked whether there is a way out at all...
  maze: { cell: 0.3, most: 5000 }, // ...by walking the free ground about him in steps of this many metres, over so many places at the most
  lets: 40, // frames for which, where there is none, he is let out: through limbs first, and if that does not free him, through anything

  front: 1.3, // radians off its front within which a body that is met further out than its circle counts from its skin how far off he is (systems/tactics.ts)
  aim: 0.6, // metres nearer than its middle's skin a part must be before one who strikes turns to the part
};

/** How the parts of a body go from one pose to another (systems/solidPose.ts): the picture's own times (render/models/modelPlayer.ts `MODEL_PLAY`, render/models/life `BLEND`), held to them by tests/bossSolidPose.test.ts. */
export const POSING = {
  sets: [0.25, 0.12] as const, // metres a second over which it goes, and under which it has stopped
  stays: 40, // frames after it stopped within which it goes on in its stride from where it was
  veers: 0.2, // how much of a change of the way it goes its stride takes up a frame
  rounds: 0.1, // how much of a change in how fast it comes round what hangs from it takes up a frame...
  most: 1.5, // ...and how many times as far as it was seen to trail it may trail
  man: 0.17, // seconds a body of a man's height takes from the pose it was in to a new clip's, a larger one longer as it is...
  over: [0.15, 0.5] as const, // ...within these
  before: 0.85, // and into a blow no more than this much of the time until it strikes
  bows: 1, // of the seconds its stoop takes (down, and up again)
  act: [0.12, 0.3] as const, // seconds the act of a change of phase is laid on over, and taken off at its end
  trails: 1, // metres (of its model's) that what hangs from it may trail past its own reach as it goes
};

/**
 * The parts that are limbs, by name: what a body strikes with, and what may be rolled through where it is thin. All else is its trunk: what it is made of,
 * what it wears close, what it sits in. (`trunk` alone is a serpent's body in one, a trunk to feel with in others: those are thin.)
 */
const LIMB = /^(arm|fore[LR]|foreleg|forefoot|forepaw|foreclaw|hand|sleeve|mitten|thigh|shin|foot|feet|paw|claw|leg|bare|limb|haunch|hind|hoof|shoulder|fist|elbow|tail|fin|wing|rattle|coil|rope|feeler|tentacle|tatter|tier|tress|braid|stalk|roots|root[LR]|skirt[LR]|pod|neck_|flute|sword|cane|key|sceptre|instrument|viol|lash|support|eyestalk|weed|flap|creep|mist|fungi|small_|proboscis|snout|tongue|beard|lock|horn|crest|beak|trunk[LR]|mouth_|hem|nimbus)/;
const FEELS = 0.25; // metres: a `trunk` thinner than this is one it feels about with

export const isLimb = (part: string, radius: number): boolean => LIMB.test(part) || (part === 'trunk' && radius < FEELS);

/** Limbs of one kind go together: the arm with the hand that strikes, on its own side. */
const KIN = [/^(arm|fore[LR]|hand|sleeve|mitten|claw|paw|elbow|fist|shoulder|foreleg|forefoot|forepaw|foreclaw)/, /^(thigh|shin|foot|leg|hind|haunch|hoof)/, /^(head|jaw|face|maw|mask|neck|snout|throat|proboscis|tongue|hood|cleft|beak)/];
const CORE = /^(mass|body|belly|hips|chest|breast|torso|robe|mantle|cloud|core|root$|rim|domes|stone|cloth|shroud|cape|cloak|coat|womb|globe|middle|vapour|column|rump|back|plate)/;
const side = (part: string): string => /[a-z_]([LR])\d*$/.exec(part)?.[1] ?? '';

/**
 * Whether `part` is of the limb that delivers a blow told to be struck `by` a part (data/bossMoveKit.ts): itself, one of its pair by the pair's plural, or
 * what goes with it on its side. Of a blow of which nothing is told, or that is struck by nothing the body has, any limb. Never what the body is made of: a
 * body that comes down whole on him moves him before it.
 */
export function strikesWith(part: string, by: string | undefined, parts: readonly string[], radius: number): boolean {
  const stem = by === 'feet' ? 'foot' : by?.replace(/s$/, '');
  const pair = new RegExp(`^${stem}_?([LRab]\\d*|\\d+)$`);
  const told = by === undefined ? [] : parts.includes(by) ? [by] : parts.filter((p) => pair.test(p));
  if (!told.length) return isLimb(part, radius);
  if (CORE.test(part)) return false;
  return told.includes(part) || told.some((t) => KIN.some((k) => k.test(t) && k.test(part)) && (!side(t) || !side(part) || side(t) === side(part)));
}

/** Bodies with no parts to be met at (data/hurt/policy.ts: light, vapour, a thing never seen whole) are met as one upright round; these at another breadth than their own, metres: as far out as they are drawn at a man's height, in the mean of all sides. */
export const ROUNDS: Readonly<Record<string, number>> = {
  the_unnamable: 1.35, // (drawn 1.2 to 1.75 metres out: its shimmer, and what of it shows as it strikes)
  colour_out_of_space: 1.6, // (1.5 to 1.7: the column and what streams about it)
};
