/**
 * Who is asleep at St. Mary's (2026-12-26; they were the ward's own): eleven of the town, two of them children, bare-headed and in the hospital's linen. They lie in the ward (setWard.ts), and go
 * down the stair they all speak of (descent.ts). Render only.
 */

import type { Rgb } from '../palette';
import { actor, type Actor } from './filmCast';
import type { Lain } from './pillow';
import { linen } from './redress';
import { thinned } from './strands';

export interface Sleeper {
  who: string;
  child?: boolean;
  hair?: Rgb;
  hatless?: boolean; // they wear none in the world either
  dressed?: boolean; // as they were found
}

/** Down the window side from the near end, then down the other. The last bed has nobody in it. */
export const ASLEEP: readonly (Sleeper | null)[] = [
  { who: 'willett', hair: [0.63, 0.61, 0.57] }, { who: 'carter', child: true }, { who: 'zamacona', hatless: true }, { who: 'carter', hair: [0.6, 0.58, 0.54] }, { who: 'wilmarth' }, { who: 'zamacona', hair: [0.3, 0.19, 0.11] },
  { who: 'wilmarth', hair: [0.42, 0.34, 0.26] }, { who: 'willett', hair: [0.56, 0.54, 0.5] }, { who: 'gilman', hair: [0.16, 0.1, 0.07] }, { who: 'zamacona', hair: [0.64, 0.62, 0.58] }, { who: 'carter', child: true, hair: [0.4, 0.27, 0.16] }, null,
];

/** And Nathaniel Peaslee, over his book in the library (setReading.ts). */
export const PEASLEE: Sleeper = { who: 'peaslee', hatless: true, dressed: true };

/** A child's share of a man's height. */
export const CHILD = 0.68;
const NIGHTSHIRT: Rgb = [0.62, 0.6, 0.55];
const WASHED = linen(NIGHTSHIRT);

/** Where the heads of the grown lie in their beds, and the children's: the middle across, the crown along, and half the breadth, metres (as the figures lie there). */
const HEADS: Readonly<Record<string, readonly [x: number, crown: number, half: number]>> = {
  willett: [-0.013, -0.861, 0.099], zamacona: [-0.018, -0.927, 0.107], carter: [-0.002, -0.968, 0.088], wilmarth: [-0.012, -0.904, 0.091], gilman: [-0.018, -0.961, 0.096],
};
const SMALL = [-0.009, -0.883, 0.06] as const;

/** What of the pillow one of them fills. */
export function lain(s: Sleeper): Lain {
  const [x, crown, across] = s.child ? SMALL : HEADS[s.who];
  const along = across * 1.32;
  return { x, z: crown + along - 0.012, across, along, shoulders: crown + 0.33 * (s.child ? CHILD : 1) };
}

const SCANT = 0.3; // of the strands of their beards and hair (strands.ts), for one who is never seen from near

/** The hair of whoever is said to have none of their own. */
export const HAIR: Rgb = [0.3, 0.24, 0.19];

/** One of them, in the hospital's linen; `near`: whether a lens goes up to their face. */
export function sleeper(s: Sleeper, near = false): Actor {
  const a = actor(s.who, s.dressed ? {} : { worn: WASHED, cuff: NIGHTSHIRT, bare: s.hatless ? undefined : (s.hair ?? HAIR) });
  if (!near) thinned(a.f, SCANT);
  return a;
}
