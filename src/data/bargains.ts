/**
 * The five white stones (2026-12-28; docs/OUTSIDENESS.md 3.2, docs/THE_TALL_MAN.md): "the old white stone stands in a place queerly void of all
 * plant-life". Each stands off the way to one of the great horrors, on a ring of ground where nothing grows, from the night of the thing in the sky
 * on. Something is laid on it; it helps in that fight; and when the fight is over, or where it is over already, the Echoes of somebody who died there
 * come up out of the ground. Nobody speaks there, no god and no tall man, and what it is good for is said on the prompt before the hand is held to it.
 *
 * Three of the dead are the tales' own (Walter Brown, Walker Clay, Parker), one is whoever is standing there, and one has no name. What
 * is laid down and what comes up is seen and written, in the investigator's words, never spoken. (systems/bargains.ts; not in the demo.) Data only.
 */

/** What is laid down: a share of the Echoes one carries, and `least` at the least; Echoes; doses of the Reagent; draughts of Laudanum; or so much of the mind, which does not come back until the next rest. */
export type Price = { share: number; least: number } | { echoes: number } | { doses: number } | { laudanum: number } | { mind: number };

export interface Bargain {
  realm: string; // the land it stands in (data/regions.ts)
  price: Price;
  press: string; // the prompt: what is asked, held for a second
  asks: string; // what there is to see of it before that
  laid: string; // what is seen of it when it has been laid down
  comes: string; // and what comes up, with the Echoes, when the horror is down
}

/** What it buys, the same for all five: an eighth on every blow in that fight, a dose made up when the horror first changes, and afterwards a level's worth of Echoes for that land. It stands under the prompt. */
export const BUYS = { blows: 1.125, doses: 1, levels: 1 } as const;
export const BUYS_SAID = {
  alive: 'It will weigh on your side in the fight here: every blow an eighth heavier, and a dose of the Reagent when the horror changes.',
  fallen: 'What it was good for is over. The Echoes of somebody who died here will come up at once.',
} as const;

/** By the horror it stands by (its roster id): `bargainKey(id)`, `stoneDeed(id)`. */
export const BARGAINS: Readonly<Record<string, Bargain>> = __DEMO__ ? {} : {
  shub_niggurath: {
    realm: 'black_wood', price: { share: 0.1, least: 100 },
    press: 'Hold: lay down a tenth of your Echoes',
    asks: 'A white stone, as high as my belt. The top of it has been worn hollow by hands.',
    laid: 'They lie in the hollow and shine. Something calls in the wood, and I look up. When I look down the hollow is dry.',
    comes: "The moss lifts, and lets go of a farmer's hat with W. Brown inked in the band, and of the Echoes that he had.", // (the late Walter Brown, who kept their road for them)
  },
  nug: {
    realm: 'kn_yan', price: { doses: 2 },
    press: 'Hold: set down two doses of the Reagent',
    asks: 'A white stone, with two round places worn in the top, side by side. A bottle would stand in each.', // (Nug, and Yeb)
    laid: 'I set them down and turn my back. I hear one cork drawn, and then the other.',
    comes: 'A pickaxe comes up by the handle. W. Clay is burnt into the wood, and his Echoes are on the iron.', // (Walker Clay, who did not come home)
  },
  cthulhu: {
    realm: 'rlyeh', price: { echoes: 400 },
    press: 'Hold: lay down four hundred Echoes',
    asks: 'A white stone, dry where everything else drips. It leans, and nothing rolls off it.',
    laid: 'They run together in the middle, uphill, and go in. There is no hole.',
    comes: "A corner of the stones opens that I had taken for a shut one. It gives up a seaman's cap with Parker sewn in it, still warm, and somebody's Echoes.", // ("swallowed up by an angle of masonry which shouldn't have been there")
  },
  yog_sothoth: {
    realm: 'spheres', price: { mind: 25 },
    press: 'Hold: leave a little of your mind here',
    asks: 'A white stone, and it is warm, like a chair that somebody has just left. It does not want anything I carry.',
    laid: 'There was something that I was going to think of next.',
    comes: 'Echoes come up out of the ground, and they are mine. I do not remember that time.', // ("Past, present, future, all are one in Yog-Sothoth")
  },
  ancient_ones: {
    realm: 'pale_lattice', price: { laudanum: 1 },
    press: 'Hold: set down a dose of Laudanum',
    asks: 'A white stone, of the height of a night-table. There is a ring on it already, where a small bottle stood.',
    laid: 'The bottle stands there, full. I do not see it change. It is empty.',
    comes: 'Somebody lay down here before me, and did not get up. What he had comes out of the ground, folded.',
  },
};

/** When it has all been done and had: what is read on it from then on. */
export const STONE_SPENT = 'A white stone. The top of it is bare.';
