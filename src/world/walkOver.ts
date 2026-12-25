/**
 * What a set piece walked over may stand to (2026-11-27, asked: "right at Bokrug's entrance there is a stone path where the player's legs
 * are clipping through ... make sure similar issues don't occur anywhere else"). A piece set `walk` has no collider, so a body's feet stay
 * on the ground under it: the flags of Bokrug's way in were 48 cm deep, laid on the ground, and their top stood half way up the shins.
 * Now a piece laid on the floor that is walked over is either paving (wide for its depth: flags, decks, tiles, a dais), sunk until its face
 * is a hand's breadth proud of the ground; or clutter (bricks, bones, books, roots), sunk to the ankle, however tall (a piece
 * made solid would add a collider, and the land's plan lays its props, posts and secrets about the colliders it finds). Plants are walked through as the land's bushes are, and anything not laid on the floor (a banner hung, a lily on
 * water, a stair down a bank) is the planner's own. Pure: world/placeKit.ts and world/arenaSet.ts ask it; tests/walkOver.test.ts walks it.
 */

export const WALK_OVER = {
  flush: 0.04, // metres paving's face stands above the ground
  ankle: 0.3, // what clutter is sunk to
  flat: 2.5, // paving is at least this many times as wide (its narrower way) as it is deep
  laid: 0.2, // metres off the floor a piece is set at, at most, to count as laid on it
  step: 0.45, // a built piece no higher than this off the floor is stepped over
  sunk: 0.35, // metres clutter may be sunk and still be seen for what it is: deeper, and it stands instead, solid, wherever it is out of the fight's way (2026-12-22, `standsInstead`)
  way: 6.5, // metres to either side of the way in from the gate that nothing is stood in
  head: 1.7, // a piece set off the floor whose foot is lower than this, and whose top is over the ankle, stands in a body's way: it is solid
} as const;

/** Things that grow: walked through, as the open world's bushes and reeds are. */
const SOFT = /lily|reed|bush|grass|fern|weed|flower|kelp|moss_tuft/;

/** What is laid to be walked on, whatever its depth (the Black Man's flat stepping stones down his way). */
const PAVING = /floor|flat|tile|deck|dais|pallet|plank|slab|flag(?!_)|paving/;

/** A heap of what has fallen: clutter, however wide it lies (2026-12-22: as broad as paving, every heap of bricks was sunk until four centimetres of it showed). */
const HEAP = /brick|rubble|debris|crater|heap/;

/** What stands wholly on a solid the world lays for it, and is light over that: never a solid of its own (2026-12-24: the Colour's shaft, 64 m of glow over its well, whose stones world/arenaPlace.ts holds, was a wall no one saw, a metre wider than the well at its corners). */
const HELD = /^col_shaft$/;

/** Whether a model or kit is paving: laid to be walked on, whatever its depth. */
export const isPaving = (id: string): boolean => PAVING.test(id);

/** Whether a model or kit is a thing that grows, walked through. */
export const isSoft = (id: string): boolean => SOFT.test(id);

/** Whether a model or kit is a flight of steps (a stair on flat ground is sunk to the ankle as clutter is; on a bank it is its planner's). */
export const isStair = (id: string): boolean => /stair|steps/.test(id);

/**
 * How a piece `id` set at `foot` metres off the floor, `h` tall and `w` by `d` (half extents) is to be walked over: `drop`, metres it
 * is lowered (0 or less), `walk`, whether it is still walked through (false: it stands, a solid thing), and `laid`, that it is paving
 * (`Prop.laid`: drawn where it is planned, 2026-12-22).
 */
export function walkOver(id: string, w: number, d: number, h: number, foot: number): { drop: number; walk: boolean; laid?: true } {
  if (SOFT.test(id)) return { drop: 0, walk: true };
  if (Math.abs(foot) > WALK_OVER.laid) { // not laid on the floor: walked under or over where it stands clear of a body, and solid where it stands in one's way (2026-12-14, asked: every piece of a court as solid as it is drawn)
    const meets = foot < WALK_OVER.head && foot + h > WALK_OVER.ankle && !isStair(id) && !PAVING.test(id);
    return { drop: 0, walk: !meets };
  }
  const top = foot + h;
  const paving = !isStair(id) && (PAVING.test(id) || (!HEAP.test(id) && 2 * Math.min(w, d) >= WALK_OVER.flat * h));
  if (paving) return { drop: Math.min(0, WALK_OVER.flush - top), walk: true, laid: true };
  return { drop: Math.min(0, WALK_OVER.ankle - top), walk: true };
}

/**
 * Whether clutter that would be sunk by `drop` (negative) stands instead, solid (2026-12-22): her young along the grove's wall, mushrooms as tall as a man, were sunk
 * until a hand's breadth of their caps showed, and with them skulls in heaps, headstones and fallen columns. It does where it is `reach` metres (its half breadth) and
 * more clear of the fight's ring, `R` about the middle, and of the way in to it: `a` metres along the court's front, `c` to its left.
 */
export function standsInstead(drop: number, a: number, c: number, reach: number, R: number): boolean {
  return drop < -WALK_OVER.sunk && Math.hypot(a, c) - reach > R && (a < 0 || Math.abs(c) - reach > WALK_OVER.way);
}

/** Where the floor is in the own frame of a built piece laid flat and walked over, `h` tall: it is sunk until its top is a hand's breadth proud (`flush`), so what lies on the floor in it is built from here, not from its foot. */
export const floorOf = (p: { h: number }): number => Math.max(0, p.h - WALK_OVER.flush);

/**
 * Whether a built piece asked to be walked through may be (2026-12-14, asked: every piece as solid as it is drawn): a built piece is not
 * lowered as a model is, so it is walked through only where it is soft, held by another's solid, a flight, laid as paving, no higher than a
 * step, or hung clear over a body's head; anything else in a body's way stands, solid.
 */
export function walkedThrough(id: string, w: number, d: number, h: number, foot: number): boolean {
  if (SOFT.test(id) || HELD.test(id) || isStair(id) || PAVING.test(id)) return true;
  if (foot >= WALK_OVER.head || foot + h <= WALK_OVER.step) return true;
  return Math.abs(foot) <= WALK_OVER.laid && 2 * Math.min(w, d) >= WALK_OVER.flat * h;
}
