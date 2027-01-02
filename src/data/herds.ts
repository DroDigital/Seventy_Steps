/**
 * The companies of the ground (2027-01-01, asked for: "consider adding more variation for all the different biomes/regions"; docs/FAUNA_REALMS.md): which
 * beasts keep to a piece of open ground, in what company, and where such a piece is looked for. A haunt (fauna.ts) is a thing one sits on; a herd's is a
 * place: a lawn by a walk, the edge of a wood, a shore. world/herds.ts finds it, render/herdLife.ts gives them their lives. Data only.
 */

import type { CritterId } from './fauna';

/** What a piece of ground has to be. Metres; what is not named is not asked. */
export interface HerdGround {
  /** From the edge of the nearest way: no nearer than the first, no farther than the second (so that they are seen from it). Below zero: on the way itself, as the pigeons are on a street. */
  road?: readonly [least: number, most: number];
  /** From the nearest standing tree. */
  wood?: readonly [least: number, most: number];
  /** From the nearest thing built. */
  wall?: readonly [least: number, most: number];
  /** From the edge of water, the sea's or a pool's. */
  water?: readonly [least: number, most: number];
  /** How much water they stand in (the sea's as it lies, or a pool's). */
  depth?: readonly [least: number, most: number];
  /** Over the sea. */
  height?: readonly [least: number, most: number];
  /** Over the ground about it, some fifteen metres off on every side: a rise, a dune's crest. */
  crest?: readonly [least: number, most: number];
  /** The steepest it may be: metres up to a metre along. */
  slope: number;
  /** They are of the marsh's pools (data/marsh.ts), and of no other ground: one company to a pool, strung along its brink, at the height over its water, or the depth in it, that `depth` says. */
  pool?: boolean;
  /** They keep to the tide's edge: wherever one is looked for, it is found straight down from there, where the ground lies so many metres over the water. */
  tide?: number;
  /** They lie in a row along the edge of a planted bed (world/bedRows.ts), at either end of it so much more of the edge as they draw on by. */
  row?: { ends: number };
}

/** Something a company knows of before it is to be seen (render/forebodings.ts): metres off at which its heads are up, and at which it goes. */
export interface OmenKnown {
  who: string;
  hears: number;
  flees: number;
}

/** What is the way of those that are not as the rabbits are (data/lifeTuning.ts HERD_LIFE has theirs). */
export interface HerdWays {
  /** What they do where they stand, as their bodies have it, and how often each. */
  rests: readonly (readonly [act: string, share: number])[];
  /** Seconds they stay at one place; metres to the next; metres they keep from one another. */
  feeds: readonly [least: number, most: number];
  stroll: readonly [least: number, most: number];
  apart: number;
  /** The one that saw somebody first strikes the ground with its foot, now and then. */
  stamps?: boolean;
  /** Radians a second they turn at as they stroll, and as they run. */
  turns: readonly [strolling: number, running: number];
}

export interface HerdRule {
  critter: CritterId;
  count: readonly [least: number, most: number];
  /** One company is looked for in each square of so many metres, in `share` of the squares. */
  every: number;
  share: number;
  /** Metres about its middle they keep to. */
  spread: number;
  /** Metres from one of them to the next, where they are larger than what a company's own ground says. */
  apart?: number;
  /** How high the growth is where they feed: they have bitten it down (none: they stand in it as it is, and it hides them). */
  bitten?: number;
  ground: HerdGround;
  /** Others of their kind that are with them: at the most so many, and in what share of the companies. */
  with?: readonly { critter: CritterId; most: number; share: number }[];
  ways?: HerdWays;
  knows?: readonly OmenKnown[];
}

/** Does and a young one, and now and then a buck. */
const DEER: HerdWays = { rests: [['browse', 0.42], ['graze', 0.3], ['stand', 0.28]], feeds: [9, 24], stroll: [2, 6], apart: 2.4, stamps: true, turns: [1.1, 3.2] };
const KANGAROOS: HerdWays = { rests: [['stand', 0.45], ['graze', 0.38], ['alert', 0.17]], feeds: [10, 26], stroll: [1.5, 4.5], apart: 2.6, turns: [0.9, 2.6] };

/** Metres a company keeps from the post of a foe, from a site's own ground, and from where somebody trades, camps or is buried. */
export const HERD_CLEAR = { post: 15, pad: 5, place: 9 } as const;

/** Each realm's. None on the Stairs of Slumber, in the Black Wood or beyond the Gate: that nothing lives there is what one should notice. */
export const HERDS: Readonly<Record<string, readonly HerdRule[]>> = {
  hub: [{ critter: 'rabbit', count: [2, 5], every: 46, share: 0.75, spread: 5, bitten: 0.11, ground: { road: [2.5, 15], wall: [4, 60], slope: 0.2 } }],
  dunwich: [{ critter: 'bullfrog', count: [3, 11], every: 64, share: 0.85, spread: 12, ground: { pool: true, depth: [-0.13, 0.075], slope: 1 } }],
  innsmouth: [
    { critter: 'crab', count: [3, 8], every: 21, share: 0.85, spread: 4.5, ground: { water: [0, 13], depth: [-0.85, 0.06], tide: 0.3, slope: 0.6 } },
    { critter: 'heron', count: [1, 2], every: 24, share: 0.9, spread: 3.2, ground: { water: [0, 13], depth: [-0.24, -0.02], tide: 0.12, slope: 0.4 } }, // along the whole of the shore, in the wash: the swell comes up its legs and goes again. Deeper in they are gone, and it is a duck
  ],
  yuggoth: [{ critter: 'grazer', count: [5, 13], every: 38, share: 0.95, spread: 6.5, apart: 0.68, ground: { road: [4.8, 60], wall: [2.4, Infinity], slope: 0.6, row: { ends: 1.1 } } }], // along the beds' edges
  rlyeh: [
    { critter: 'crab_pale', count: [3, 8], every: 26, share: 0.8, spread: 4.5, ground: { water: [0, 13], depth: [-0.85, 0.06], tide: 0.3, slope: 0.6 } },
    { critter: 'fish', count: [1, 1], every: 64, share: 0.2, spread: 9, ground: { pool: true, depth: [0.025, 0.085], slope: 1 } }, // (left there by the sea as the city rose: the water does not cover it)
    { critter: 'crab_pale', count: [2, 6], every: 52, share: 0.5, spread: 4, ground: { wall: [0.6, 7], slope: 0.4 } },
  ],
  mountains: [{ critter: 'seal', count: [2, 6], every: 64, share: 0.62, spread: 15, apart: 2.5, ground: { pool: true, depth: [-0.55, -0.1], slope: 0.4 } }], // by the black water in the ice
  arkham: [{ critter: 'rabbit_far', count: [1, 4], every: 64, share: 0.7, spread: 7, bitten: 0.12, ground: { road: [3, 20], slope: 0.22 } }],
  providence: [{ critter: 'pigeon', count: [5, 11], every: 52, share: 0.8, spread: 3.4, bitten: 0.05, ground: { road: [-6, 0.6], wall: [1.2, 13], slope: 0.16 } }], // on the stones of the street, before the houses
  vermont: [{
    critter: 'deer', with: [{ critter: 'deer_young', most: 1, share: 0.8 }, { critter: 'deer_buck', most: 1, share: 0.4 }], count: [3, 6], every: 96, share: 0.9, spread: 8, bitten: 0.3, ways: DEER,
    knows: [{ who: 'mi_go', hears: 120, flees: 34 }, { who: 'dark', hears: 70, flees: 16 }], ground: { road: [6, 30], wood: [3, 12], wall: [10, Infinity], slope: 0.32 },
  }],
  pnakotus: [{ critter: 'kangaroo', count: [3, 6], every: 60, share: 0.85, spread: 8, ways: KANGAROOS, ground: { road: [9, 60], wall: [5, Infinity], crest: [0.38, 30], slope: 0.34 } }],
};
