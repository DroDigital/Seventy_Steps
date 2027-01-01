/**
 * The companies of the ground (2027-01-01, asked for: "consider adding more variation for all the different biomes/regions"; docs/FAUNA_REALMS.md): which
 * beasts keep to a piece of open ground, in what company, and where such a piece is looked for. A haunt (fauna.ts) is a thing one sits on; a herd's is a
 * place: a lawn by a walk, the edge of a wood, a shore. world/herds.ts finds it, render/herdLife.ts gives them their lives. Data only.
 */

import type { CritterId } from './fauna';

/** What a piece of ground has to be. Metres; what is not named is not asked. */
export interface HerdGround {
  /** From the edge of the nearest way: no nearer than the first, no farther than the second (so that they are seen from it). */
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
  /** The steepest it may be: metres up to a metre along. */
  slope: number;
}

export interface HerdRule {
  critter: CritterId;
  count: readonly [least: number, most: number];
  /** One company is looked for in each square of so many metres, in `share` of the squares. */
  every: number;
  share: number;
  /** Metres about its middle they keep to. */
  spread: number;
  /** How high the growth is where they feed: they have bitten it down (none: they stand in it as it is, and it hides them). */
  bitten?: number;
  ground: HerdGround;
}

/** Metres a company keeps from the post of a foe, from a site's own ground, and from where somebody trades, camps or is buried. */
export const HERD_CLEAR = { post: 15, pad: 5, place: 9 } as const;

/** Each realm's. None on the Stairs of Slumber, in the Black Wood or beyond the Gate: that nothing lives there is what one should notice. */
export const HERDS: Readonly<Record<string, readonly HerdRule[]>> = {
  hub: [{ critter: 'rabbit', count: [2, 5], every: 46, share: 0.75, spread: 5, bitten: 0.11, ground: { road: [2.5, 15], wall: [4, 60], slope: 0.2 } }],
  arkham: [{ critter: 'rabbit_far', count: [1, 4], every: 64, share: 0.7, spread: 7, bitten: 0.12, ground: { road: [3, 20], slope: 0.22 } }],
  providence: [{ critter: 'pigeon', count: [5, 11], every: 52, share: 0.8, spread: 3.4, bitten: 0.05, ground: { road: [-4, 5], wall: [1.5, 11], slope: 0.16 } }], // on the stones before the houses
  innsmouth: [{ critter: 'heron', count: [1, 2], every: 34, share: 0.8, spread: 3.2, ground: { depth: [0.05, 0.2], slope: 0.2 } }], // along the whole of the shore, where the tide is out
};
