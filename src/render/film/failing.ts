/**
 * How the lamps of the reading room fail over Peaslee (2027-01-01; they all went out together, as at a switch): those of the hall first, then the one by his right arm, and then the one by the book, which
 * holds out longest and dies as a wire does that the current has left: redder as it gets darker, for half a second. And how the two on his table burn again, where there is no hall. Render only.
 */

import type { Rgb } from '../palette';

type Keys = readonly (readonly [at: number, burns: number])[];
interface Lamp {
  wavers: Keys;
  cools: number; // seconds in which what is left at the last of them goes down to a third
}
const FAR: Lamp = { wavers: [[0, 1], [0.04, 0.3], [0.08, 0.8], [0.14, 0.2]], cools: 0.07 };
const FIRST: Lamp = { wavers: [[0, 1], [0.03, 0.2], [0.07, 0.9], [0.14, 0.75], [0.18, 0.06], [0.24, 1], [0.31, 0.5], [0.35, 0.85], [0.45, 0.3]], cools: 0.13 };
const LAST: Lamp = { wavers: [[0.15, 1], [0.19, 0.5], [0.25, 0.97], [0.44, 0.86], [0.48, 0.3], [0.54, 0.8], [0.64, 0.52], [0.7, 0.66], [0.8, 0.36]], cools: 0.2 };

/** When there is only the moon. */
export const DARK_FROM = 1.3;

/** What a way through `keys` is at `s`: the first of them before it begins, the last once it is over. */
function along(keys: Keys, s: number): number {
  const n = keys.findIndex(([at]) => at > s);
  if (n <= 0) return keys[n < 0 ? keys.length - 1 : 0][1];
  const [[a, from], [b, to]] = [keys[n - 1], keys[n]];
  return from + ((to - from) * (s - a)) / (b - a);
}

/** How brightly lamp `i` of the room burns `s` seconds after the first wavering, 1 as ever. */
export function failing(i: number, s: number): number {
  const { wavers, cools } = i === 0 ? FIRST : i === 1 ? LAST : FAR;
  const [end, left] = wavers[wavers.length - 1];
  return s >= end ? left * Math.exp(-(s - end) / cools) : along(wavers, s);
}

/** Each of the two catches, is gone again, and holds; the one by the book a fifth of a second after the other. */
const AGAIN: readonly Keys[] = [
  [[0, 0], [0.03, 0.62], [0.07, 0.2], [0.12, 0.03], [0.17, 0.03], [0.2, 0.85], [0.27, 0.6], [0.38, 1.06], [0.62, 1]],
  [[0.2, 0], [0.235, 0.4], [0.28, 0.06], [0.4, 0.03], [0.43, 0.85], [0.5, 0.62], [0.63, 1.05], [0.88, 1]],
];
/** How brightly lamp `i` burns `s` seconds after the current is back: the two on the table; there are no others any more. */
export const again = (i: number, s: number): number => (i < AGAIN.length ? along(AGAIN[i], s) : 0);

/** The colour of a lamp's light as its wire cools: `tone` while it burns as it should. */
export function cooling(tone: Rgb, burns: number): [number, number, number] {
  const k = Math.min(1, Math.max(0, burns)) ** 0.45;
  return [tone[0], tone[1] * (0.4 + 0.6 * k), tone[2] * (0.12 + 0.88 * k)];
}
