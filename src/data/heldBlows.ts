/**
 * Held blows (docs/REBALANCE.md, rule 4): a horror met past the first hours sometimes draws out the wind-up of one of its slow blows, so that a
 * roll thrown as the blow begins comes too soon. What is drawn out is only the gathering: the last `sign` frames before it lands always play at
 * their own speed, so one sign always means one moment, and the body slows and quickens through it without ever standing still. Pure data.
 */

import type { PunishBand } from './bossPunish';

export interface Hold {
  chance: number; // of the blow being held, each time it is struck
  frames: readonly [number, number]; // how much longer its wind-up is then
}

/** By band; the first horrors hold nothing: one learns to read a blow from them. */
export const HOLDS: Readonly<Partial<Record<PunishBand, Hold>>> = {
  middle: { chance: 0.35, frames: [12, 20] },
  deep: { chance: 0.45, frames: [14, 26] },
  last: { chance: 0.5, frames: [16, 30] },
};

export const HELD = {
  blows: 2, // how many of a horror's blows may be held: its slowest
  least: 40, // frames of wind-up a blow has at least to be one of them
  sign: 20, // the last frames before it lands, never touched
  from: 4, // and the first, which show what it is
  most: 0.95, // the most the drawn-out stretch grows by, as a share of itself: past twice its length its middle would stand still
};
