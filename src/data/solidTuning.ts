/**
 * How a great adversary's body stands in the investigator's way (systems/solid.ts, docs/BOSS_SOLID.md). The author, 2026-12-31: "Every part of the
 * boss should have collision, so the investigator can't clip through." Pure data.
 */

export const SOLID = {
  // Pushed by a part that comes into him. His own step is never a push: it ends at the skin, or slides along it.
  give: 0.1, // metres a frame at the most: a sprint's pace, so he is moved aside, not thrown (STANCE.give, which it goes by)
  ramp: 0.018, // metres a frame it gains each frame it goes on
  deeper: 1, // and by how much more of both for each metre he stands within a part, up to one metre: what has come down about him, a colossus's foot, has him out again the sooner
  bears: 0.1, // metres a frame: a part that comes at him (a tail as the body turns) bears him before it at its own speed, up to this, on top of that...
  strides: 0.2, // ...one of a body that towers, whose foot comes down further off at one step than he walks in a second, and whose rim sways as far, up to this...
  towers: 10, // (metres: such a body is higher than this)
  ram: 0.25, // ...and in a blow of the body's own (a charge, a lunge) up to this: he is borne before it, not run through
  most: 0.22, // metres a frame: the most that all this together moves him, but in a charge. What comes faster goes over him: borne before the foot of a striding giant he was carried five metres in a quarter of a second (2027-01-02)
  idles: 0.1, // ...and this, of one that does nothing: an arm of Ghatanothoa's that came down and went round as he waited took who stood before him six metres along with it in half a second
  ploughs: 1.5, // metres: a body broader than this (its circle's radius) bears him so as it charges; a lesser one comes no further than his skin till its blow has met him
  faces: 0.6, // radians off its front within which a body at rest does not turn a part against him: he is before it, and it need not herd him round...
  herds: 0.07, // ...and metres a frame at which what touches him comes round at him otherwise: a giant's arms swept faster than he could be moved
  herdsFor: 1.2, // metres it puts him round so, and then it has done with it: an arm that lies between it and him would drive him before it the whole way round, and it would never face him...
  herdsOn: 0.005, // ...but by this much more each frame: it goes on coming round at him, far slower than he walks
  aside: 0.7, // before a body that walks on at him, how much of the push goes to the side he stands nearer: he comes round it, and is not ground along in front
  skin: 0.004, // metres he may be within a part and count as clear of it
  gains: 0.02, // the share of a step of his that has to be left of it, the way he goes, for him to take it: else he leans on what is there, and stands...
  regains: 0.5, // ...and this much of it, for so many frames after a part has moved him, if it goes back in where he was: between two limbs that breathe he was shaken to and fro at every step...
  settles: 20,
  stirs: 0.04, // (metres a frame: what puts him out faster than this is no breath but a foot that comes down, and he walks on out from under it)

  // A blow is a hit, not a push.
  lead: 5, // frames before a blow may strike from which its limbs no longer move him: he is where he was as it is judged
  trail: 14, // ...and for which, once it can strike no more, those of a blow that another follows in the same breath go by him still: one that has struck him does not drag him round with it to the body's side, out of the way of the next

  keeps: 0.3, // metres within a blow's reach that the limbs of one that draws back for it leave him at: they do not put him out of it before it is struck

  back: 4, // one who stands before a body whose blow is on its way is borne straight back before it, and not round to its side where the blow goes by him, if that frees him within this many times the shortest way
  slips: 5, // and one it turns to for a blow, with a limb between them (Yig's tail, laid across before him), goes so many times as far out along that limb as it puts him aside: round the end of it, and is not carried round before it

  // What a dodge goes through while nothing can touch it: limbs, and only such as a man could be thrown past. Never the trunk, never a colossus's leg.
  thin: 0.6, // metres: the radius of a part he may roll through

  // A body that yields.
  yields: 0.05, // metres a frame a body gives him back when he stands between it and a wall
  meets: 0.02, // metres within a part at which a body that walks at him has met him, and walks no further
  stays: 0.25, // metres he must be off its skin before one that has come up to him walks on

  // The way out.
  jammed: 0.06, // metres he is still within a part when no short push frees him: he is taken to the nearest free place then
  seek: { steps: 14, step: 0.35, spread: 0.12, ways: 16, every: 12 }, // that place: so many rings about him, so far apart and further the further off, looked at from so many sides, and looked for again after so many frames
  waits: 36, // frames he presses against a part and gets nowhere before it is asked whether there is a way out at all...
  waitsMarked: 4, // ...or so few in which any of it slows him where the ground he stands on is marked for a blow, or burns: then thin limbs let him by...
  leaves: 1.5, // ...as far as so many metres ahead of where he presses
  paces: 1.2, // metres about a place within which he may go to and fro...
  pacesFor: 60, // ...for so many frames before it is asked as well...
  asks: 12, // ...and, where the answer was no, so many before it is asked again
  maze: { cell: 0.3, most: 900, cone: 0.35 }, // ...by walking the free ground about him in steps of this many metres: where he comes to more places than this it is no pocket; and a way out is toward where he presses, within the cone of this cosine
  lets: 40, // frames for which, where there is none, the limbs that the way out leads through let him by (thin ones, or if there is no way through those, others; if that does not free him, whatever stands where he presses), and then till he is clear of them

  sees: 45, // metres past its reach within which a body he comes near is followed limb by limb as it is drawn, for what he walks into and for what his ball finds: wider than a fight's floor, so that its life goes on a step at a time from the first (2027-01-02: 8, and how it had stood while it came on was the picture's, and another on another screen)

  front: 1.3, // radians off its front within which a body that is met further out than its circle counts from its skin how far off he is (systems/tactics.ts)...
  leans: 1.5, // ...wholly so at its skin, and the less the further off he is, up to so many metres
  before: 0.35, // radians off the way to its middle within which what of it he is nearest to is before him: he faces its middle then, as he does any other foe...
  reaches: 1.1, // ...if it is no further off than this many metres, which his blade comes to; else he turns to what is nearest (systems/stance.ts `strikeAt`)...
  beside: 1, // ...so many metres nearer for each radian that it is further round...
  keepsTo: 0.8, // ...and what he has turned to he keeps to for so many metres more
};

/** How the parts of a body that is not drawn as its model go from one clip's pose to another's (systems/solidPose.ts): in about the time the picture takes (data/motion/motionTuning.ts `BLEND`). */
export const POSING = {
  man: 0.17, // seconds, for a body of a man's height; a larger one longer as it is...
  over: [0.15, 0.5] as const, // ...within these
  trails: 1, // metres (of its model's) that what hangs from a body may trail past its own reach as it goes
};

/**
 * The parts that are limbs, by name: what a body strikes with, and what may be rolled through where it is thin. All else is its trunk: what it is made of,
 * what it wears close, what it sits in. (`trunk` alone is a serpent's body in one, a trunk to feel with in others: those are thin.)
 */
const LIMB = /^(arm|fore[LR]|foreleg|forefoot|forepaw|foreclaw|hand|sleeve|mitten|thigh|shin|foot|feet|paw|claw|leg|bare|limb|haunch|hind|hoof|shoulder|fist|elbow|tail|fin|wing|rattle|coil|rope|feeler|tentacle|tatter|tier|tress|braid|stalk|roots|root[LR]|skirt[LR]|pod|neck_|flute|sword|cane|key|sceptre|instrument|viol|lash|support|eyestalk|weed|flap|creep|mist|fungi|small_|proboscis|snout|tongue|beard|lock|horn|crest|beak|trunk[LR]|mouth_|hem|nimbus)/;
const FEELS = 0.25; // metres: a `trunk` thinner than this is one it feels about with

export const isLimb = (part: string, radius: number): boolean => LIMB.test(part) || (part === 'trunk' && radius < FEELS);

/** Limbs of one kind go together: the arm with the hand that strikes, on its own side; the tail with the coil it ends. */
const KIN = [/^(arm|fore[LR]|hand|sleeve|mitten|claw|paw|elbow|fist|shoulder|foreleg|forefoot|forepaw|foreclaw)/, /^(thigh|shin|foot|leg|hind|haunch|hoof)/, /^(head|jaw|face|maw|mask|neck|snout|throat|proboscis|tongue|hood|cleft|beak)/, /^(tail|rattle|coil)/];
const CORE = /^(mass|body|belly|hips|chest|breast|torso|robe|mantle|cloud|core|root$|rim|domes|stone|cloth|shroud|cape|cloak|coat|womb|globe|middle|vapour|column|rump|back|plate)/;
const WINGED = /^wing.*?([LR])\d*$/;
/**
 * The name of its own by which a limb is met that its maker cut in one with the trunk (Lilith's wings are drawn with her chest, and only their bones say what they are): what hangs on `bone`
 * of `part`; undefined where the part's name says it. Read by the bake (tools/creatures/hurt_bake.mjs).
 */
export const ownLimb = (part: string, bone: string): string | undefined => (CORE.test(part) && WINGED.test(bone) ? `wing${WINGED.exec(bone)![1]}` : undefined);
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

/** A body with no parts to be met at (data/hurt/policy.ts: light, vapour) is met as one upright round; these at another breadth than their own, metres: as far out as they are drawn at a man's height, in the mean of all sides. */
export const ROUNDS: Readonly<Record<string, number>> = {
  colour_out_of_space: 1.6, // (1.5 to 1.7: the column and what streams about it)
};
