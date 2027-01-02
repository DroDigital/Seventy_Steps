/**
 * The small black one that keeps the investigator company, by how far it has grown (2027-01-02; docs/OUTSIDENESS.md 8.4): how large it is, and how its parts stand to each other. A kitten
 * is not a small cat: its head is a third of it and its ears are too large, its belly hangs between legs that are short and stand wide apart, and its tail is a spike. It is the body of the cat of
 * the streets (`cat.s7m`), its bones moved and its skin drawn after them by these numbers (render/company/companyBody.ts), so that it does all that body does. Data only.
 */

/** The steps at which it is there (data/standing.ts `kitten`, 1 to 4). */
export type Grown = 1 | 2 | 3 | 4;

export interface KittenBuild {
  size: number; // times the cat's own (0.55 m to the tips of its ears)
  legs: number; // how long its legs are, of a cat's of that size
  trunk: number; // ...how long its back
  girth: readonly [across: number, deep: number]; // ...how thick its body
  apart: number; // ...and how far its legs stand from each other
  head: number;
  snout: number; // how far its face stands out, of what such a head's would
  ears: number; // upon what the head is
  neck: number;
  tail: readonly [long: number, root: number, tip: number]; // how long it is, and how thick where it begins and where it ends
  paws: number;
  trips: number; // the share of its walks in which it falls over its own feet
  pace: number; // m/s it walks at; its legs go the faster for being short
  run: number; // ...and runs: quicker than he walks (4.2), or it would be behind him the whole way and never seen
}

export const KITTEN: Readonly<Record<Grown, KittenBuild>> = {
  1: { size: 0.47, legs: 0.84, trunk: 0.86, girth: [1.16, 1.1], apart: 1.3, head: 1.5, snout: 0.88, ears: 1.22, neck: 0.72, tail: [0.56, 1.1, 0.5], paws: 1.3, trips: 0.34, pace: 0.62, run: 4.9 },
  2: { size: 0.58, legs: 1.02, trunk: 0.97, girth: [0.94, 0.92], apart: 1.08, head: 1.24, snout: 0.95, ears: 1.26, neck: 0.95, tail: [0.84, 0.86, 0.7], paws: 1.2, trips: 0.1, pace: 0.85, run: 5.1 },
  3: { size: 0.86, legs: 1, trunk: 1, girth: [0.94, 0.94], apart: 1, head: 1.06, snout: 1, ears: 1.1, neck: 1, tail: [1, 0.94, 0.9], paws: 1.05, trips: 0, pace: 1, run: 5.6 },
  4: { size: 1.04, legs: 1, trunk: 1, girth: [0.97, 0.97], apart: 1, head: 1, snout: 1, ears: 1.04, neck: 1, tail: [1.04, 1, 1], paws: 1, trips: 0, pace: 1.05, run: 6 },
};

/** Its coat: blacker than the streets' black one, its band with it; what is left of the sheen is for the lamp. */
export const KITTEN_COAT = { colour: [0.088, 0.084, 0.094], contrast: 0.7 } as const;
