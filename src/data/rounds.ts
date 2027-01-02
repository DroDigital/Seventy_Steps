/**
 * The beasts that go a round (2027-01-01; docs/FAUNA_REALMS.md): one alone, with errands of its own, that is in no one place. A herd (herds.ts) has a piece
 * of ground; such a one has places it knows, and ways between them that it has gone so often that they are worn: along a wall, by a walk, through the gap
 * between two houses. world/rounds.ts finds them, render/roundLife.ts sends it along them. Data only.
 */

import type { CritterId } from './fauna';
import type { HerdGround } from './herds';

export interface RoundRule {
  critter: CritterId;
  /** One is looked for in each square of so many metres, in `share` of the squares. */
  every: number;
  share: number;
  /** How many places it knows: a round of fewer than the first is none. */
  stops: readonly [least: number, most: number];
  /** Metres from one of them to the next. */
  leg: readonly [least: number, most: number];
  /** What the ground is at each. */
  ground: HerdGround;
  /** How high the growth is on the ways between them, which it has worn. */
  worn: number;
}

/** Each realm's. */
export const ROUNDS: Readonly<Record<string, readonly RoundRule[]>> = {
  hub: [{ critter: 'fox', every: 180, share: 0.8, stops: [7, 26], leg: [6, 19], ground: { road: [1.6, 16], wall: [-2, 6], slope: 0.28 }, worn: 0.14 }],
};
