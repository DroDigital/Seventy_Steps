/**
 * Floors over floors (2026-12-31, docs/CHAMBERS.md): what "above" and "below" are worth to the rules, where a place has more than one floor at a point
 * of its plan. The open land and the dungeons of square rooms have one, and read none of these but `step`.
 */
export const STOREY = {
  step: 0.45, // metres of a stair's tread or a sill that a foot goes up by itself: a floor so much over the asker's height is still the floor they stand on
  apart: 2.2, // metres from one body's feet to another's, over which (and over the height of the lower) they are not near each other: neither struck, pushed, taken nor talked to
  heard: 1 / 3, // the share of its reach at which a step, a shot or a call is heard through one floor; through two it is not
  sample: 0.5, // metres between the points at which a ray asks for the floors it may have gone through
  head: 1.7, // metres over a floor at which a body's ears and voice are
} as const;
