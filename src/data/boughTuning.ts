/**
 * The boughs that move with no wind (2026-12-06, asked: "the orchard's boughs only move; they strike no one"). "The Colour Out of Space":
 * "amid that tense, godless calm the high bare boughs of all the trees in the yard were moving. They were twitching morbidly and
 * spasmodically, clawing in convulsive and epileptic madness at the moonlit clouds". The dead trees of the Colour's yard (its orchard,
 * the lane's two, the rim's trunks: world/places/colour.ts) twitch while its fight is on, and stir a little before it, by a term of the
 * world shader's own (render/shaders/twitch.ts; render/atm/boughs.ts tells it where and how hard). Picture only: no volume, no blow.
 */

export const BOUGHS = {
  /** The horrors whose yards have such trees, and how far from the heart of each fight they are moved (metres). */
  yards: { colour_out_of_space: 95 } as Readonly<Record<string, number>>,
  /** The models whose boughs these are (the dead trees of the kit; elsewhere they stand still: nothing tells the shader to move them). */
  models: ['gt_dead_3', 'gt_dead_4', 'gt_dead_5', 'gt_dead_6', 'gt_dead_8', 'gt_dead_9'] as readonly string[],
  from: 0.3, // the share of a tree's height below which nothing of it moves: its trunk stands
  calm: 0.22, // how much of the twitching there is before the fight is joined
  ease: 1.6, // seconds from the one to the other
  metres: 0.6, // how far a bough's tip is thrown at the height of a fit, at a tree of the model's own size
  lift: 0.7, // how much of that is upward ("clawing ... at the moonlit clouds")
  fit: 0.9, // radians a second: how often a tree's fit comes (each tree on its own time)
  jerk: 13, // radians a second: the spasm within a fit
  rest: 0.18, // what of the jerk stays between fits
} as const;
