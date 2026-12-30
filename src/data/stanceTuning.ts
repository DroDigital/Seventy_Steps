/**
 * A stance broken, and the opening it can leave (docs/FX_FIDELITY.md, "The other moments"; drawn by render/stanceFx.ts): the two signs that
 * are the same for every creature, told apart by their shape and never by their colour. What flies outward: its guard or its poise is gone, and
 * it reels. What hangs in the air round one spot: strike there, now; one piece drops for each part of the time that has gone.
 */

import type { Rgb } from '../render/palette';

export const STANCE = {
  body: [1, 0.94, 0.78] as Rgb, // bone, with a lamp behind it: the same whoever it is
  glow: 1.05,
  /** What flies off the place it was struck. */
  broken: {
    pieces: [7, 13] as readonly [number, number], // of an ordinary creature, of a horror
    speed: [2.4, 5.2] as readonly [number, number], // m/s
    size: [0.045, 0.018] as readonly [number, number], // metres, and more to a metre of its height (2026-12-28: they were as long as a hand, and beside blood that is blood they were paper darts)
    most: 0.42, // metres at most
    life: 0.5, falls: 12, drag: 0.9,
    dust: { to: 0.42, up: 0.1, life: 0.7 }, // shares of its height, seconds: what its feet drag up as it reels
    loud: 0.7, // how much of what a horror is made of is thrown with them (0..1)
  },
  /** What hangs round the spot to strike. */
  open: {
    pieces: 8,
    round: [0.27, 0.06] as readonly [number, number], // metres out from the spot, and more to a metre of its height
    widest: 0.85,
    far: 0.075, // ...and at least so much for each metre between it and who would strike: it is read across an arena
    size: 0.52, // of that, how long each is
    at: 0.7, // of its height: its breast...
    highest: 1.55, // ...but never higher over the ground than this many metres: where a blade reaches
    tall: 5, // metres from which a body may stand on legs a blade goes between: where there is nothing of it at the spot it is what is nearest to who would strike...
    low: 2.4, // ...of what is no higher than this over the ground
    off: 0.2, // metres off its body, toward who would strike
    comes: 0.14, // seconds they take to go out to their places
    spare: 0.94, // of the opening, by which the last has dropped: a blow begun as it goes still lands in it
    turns: 0.35, // rad/s: they hang, and go slowly round
    falls: 7,
    light: 0.8,
  },
  /** A blow met by a guard, and one turned aside: slivers off the edge, few and small. */
  met: { blocked: 4, parried: 9, size: 0.07, speed: 4.5, life: 0.34 },
} as const;
