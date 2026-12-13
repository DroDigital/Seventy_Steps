/**
 * The sizes of the set pieces built in code for the Starry Wisdom church, Akeley's farmhouse, the Elder Things' city, the Great Race's archives (2026-12-12; render/lore/shapesWakingB.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`), `h` its height, as data/setKits.ts has the older ones. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  // "The Haunter of the Dark": the Starry Wisdom church
  sw_image: { w: 1.2, d: 0.9, h: 5 }, // one of the seven colossal images of black-painted plaster
  sw_chair: { w: 0.42, d: 0.42, h: 2.4 }, // one of the seven high-backed Gothic chairs
  sw_altar: { w: 0.62, d: 0.62, h: 1.9, round: true, foot: 0.62 }, // the curiously angled pillar, the box and the Trapezohedron on it
  sw_pulpit: { w: 1.5, d: 1.0, h: 4.2 }, // the hour-glass pulpit and its sounding-board
  sw_desk: { w: 0.9, d: 0.5, h: 1.2 }, // the vestry's desk and the record book in cryptogram
  sw_organ: { w: 1.8, d: 1.1, h: 4.9 }, // the organ of the loft
  // "The Whisperer in Darkness": Akeley's farmhouse and the Outer Ones' diggings
  ak_chair: { w: 0.48, d: 0.52, h: 1.25 }, // the Morris-chair, the gown, the waxen face and hands
  ak_shelf: { w: 1.5, d: 0.18, h: 2.44 }, // a rack of brain-cylinders
  ak_machine: { w: 0.9, d: 0.5, h: 1.5 }, // the machines: vacuum tubes, the sounding-board, the lens
  ak_stone: { w: 0.36, d: 0.32, h: 1.2 }, // the Black Stone on its easel
};
