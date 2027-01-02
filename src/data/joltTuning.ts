/** How a living foe's body answers a blow that did not kill it (docs/IMPACT.md §2; render only: render/models/modelStruck.ts). */

export const JOLT = {
  wince: 6, // newton-seconds its own muscles add to any blow: it recoils from the hurt as well as from the weight, so a razor's nick is seen (a man's; what is smaller has less of them)
  heft: 0.5, // how far a body's weight tells: a reflex is not measured by it alone (0: by it alone; 1: all bodies alike), against a man's
  man: 90, // kg
  // the leverage of a blow about each joint from the part it met to the hips
  gain: { tip: 1.3, trunk: 3.5 }, // how much of a blow's turning a joint is seen to give: the part struck, and the last joint before the hips
  most: { tip: 18, trunk: 12 }, // radians/s a joint is thrown at, never quite reached: the same two
  twist: 3.5, // a trunk turns about its own length so many times as easily as it is bent (a blow on the shoulder turns it)
  later: 0.028, // seconds each joint inward answers after the one before it
  spring: { stiff: 150, damp: 15 }, // how a joint comes back: it goes a little past its place, and settles
  trunkSpring: { stiff: 90, damp: 12.5 }, // the trunk, slower
  // the trunk closes about the place: what stands over the wound goes toward it (struck in the belly it doubles up, from behind it arches, in the chest its head comes down), while the hips are driven from it
  fold: { gain: 26, most: 22, over: 0.2, head: 0.7 }, // radians/s for every m/s the blow gives the body, at a man's size; the most of it, never quite reached; within what share of the trunk's length a joint goes from below the wound to over it; the neck's share
  // what hangs from the trunk (arms, wings, a tail, a jaw) stays where it was while that is thrown from under it, and comes swinging after
  loose: { share: 0.75, most: 14, later: 0.02, spring: { stiff: 70, damp: 7.5 } }, // of what a dead limb would do; radians/s; seconds from each of its joints to the next
  past: 0.16, // radians short of the furthest its dead joint goes (data/dollTuning.ts) that a living one does
  rock: { gain: 4, most: 3, aloft: 2, stiff: 45, damp: 9.5 }, // the whole body carried off its line over feet that stay: of the speed the blow gives it (and more: at this game's size the truth would not be seen), m/s, never quite reached; and how much further one goes that hangs in the air
  clip: 0.2, // how much of its own clip of being struck is seen in its trunk and its legs beside this, which says how those are bent (its mouth and its hands keep all of it)...
  clipWhole: 400, // kg: ...up to here; a body heavier than this feels less of the blow, and keeps the more of its clip
  buckle: 2.4, // m/s the hips drop at when a leg is struck, for a man-sized body and the heaviest blow
  tight: 0.985, // how nearly straight a leg may be drawn before the hips must come down to it
  solve: 40, // the most passes in which a leg finds its foot again (one that is almost straight takes many; most take three)
} as const;
