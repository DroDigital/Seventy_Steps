/**
 * The sizes of the set pieces built in code for Yog-Sothoth, Azathoth, the Daemon Pipers, Nyarlathotep (2026-12-12; render/lore/shapesPlacesE.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`), `h` its height, as data/setKits.ts has the older ones. What hangs, floats or turns
 * overhead is walked (no collider); a figure stands on its foot. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  yog_globe: { w: 1, d: 1, h: 2, round: true, walk: true }, // a globe of the congeries let go (its radius `w`)
  yog_congeries: { w: 11, d: 11, h: 26, walk: true }, // the congeries in the Gate, its middle at half its height
  yog_rings: { w: 10.6, d: 10.6, h: 24.4, walk: true }, // the three rings, about the same middle
  yog_key: { w: 1.7, d: 0.4, h: 11, walk: true }, // the silver key, its bit in the table-like rock
  aza_vortex: { w: 70, d: 70, h: 46, walk: true }, // the vortex over the court
  aza_seams: { w: 74, d: 49, h: 1.2, walk: true }, // its arms cut in the floor (`w` the outer radius, `d` the inner)
  aza_dancer: { w: 5, d: 5, h: 20, walk: true }, // an ultimate god, rocking
  pip_player: { w: 5.5, d: 5.5, h: 34, round: true, foot: 5 }, // the amorphous flute-player
  pip_drum: { w: 1.7, d: 1.7, h: 4, round: true, foot: 1.5 }, // a vile drum and its beater
  pip_flute: { w: 1.1, d: 1.1, h: 24, walk: true }, // a flute of black stone, leaning
  nya_slave: { w: 1.1, d: 0.9, h: 6.3, round: true, foot: 0.8 }, // a giant black slave of the column
  nya_pharaoh: { w: 3.3, d: 2.5, h: 19 }, // the Pharaoh in his temple's gate, on his plinth
};

/** The arms of Azathoth's vortex on the ground (world/places/azathoth.ts lays the spires by them, render/lore/placesEAzathoth.ts cuts them). */
export const AZA_VORTEX = {
  arms: 7,
  /** The bearing in radians of arm `k` at radius `r`, winding from the fight's edge `r0` to its last spire `r1`. */
  angle: (k: number, r: number, r0: number, r1: number): number => ((k * 360) / 7 + 12 + (50 * (r - r0)) / (r1 - r0)) * (Math.PI / 180),
  /** The wall's radius, from the arms' ends. */
  wall: (_r0: number, r1: number): number => r1 - 15.5,
};
