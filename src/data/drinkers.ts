/**
 * The beasts that come out of a wood to drink (2027-01-01; docs/FAUNA_REALMS.md). The Dream-Quest of Unknown Kadath: "quaint lumbering buopoths come shyly out of that wood to
 * drink". Each has a pool (data/marsh.ts), a place among the trees where it is at home, and the way between the two, which it has trodden. world/drinkPlaces.ts
 * finds them, render/drinkLife.ts has it live by them. Data only.
 */

import type { CritterId } from './fauna';

export interface DrinkerRule {
  critter: CritterId;
  /** Its young, and the share of the places a mother comes to with one. */
  young: CritterId;
  families: number;
  /** The share of the pools that could have one that do. */
  share: number;
  /** Metres from one pool that has one to the next. */
  apart: number;
  /** Metres its home lies from the water, by the way it goes. */
  home: readonly [least: number, most: number];
  /** It is in the wood where so many trees stand within so many metres. */
  wood: { trees: number; within: number };
  /** Metres its way, and the place it drinks at, keep from any post of a foe's, and from a road's edge. */
  foe: number;
  road: number;
  /** Metres to either side of its middle that it needs. */
  body: number;
  /** Metres its lip is ahead of its middle as it kneels (at a size of 1), and under the ground it stands on. */
  lip: readonly [ahead: number, under: number];
  /** How high the growth is on its way. */
  worn: number;
}

/** Each realm's: the demo has none of them. */
export const DRINKERS: Readonly<Partial<Record<string, DrinkerRule>>> = __DEMO__ ? {} : {
  dreamlands: { critter: 'buopoth', young: 'buopoth_young', families: 0.7, share: 0.7, apart: 40, home: [15, 36], wood: { trees: 4, within: 9 }, foe: 17, road: 4, body: 0.75, lip: [2.1, 0.17], worn: 0.12 },
};
