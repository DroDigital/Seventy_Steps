/**
 * The sizes of the set pieces built in code for the Gorgon, Martin's Beach, Shub-Niggurath, the Colossus (2026-12-12; render/lore/shapesPlacesB.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`, or `foot` where it stands on less than it spreads), `h` its height, as data/setKits.ts has the older ones. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  // Riverside ("Medusa's Coil"): render/lore/shapesGorgon.ts
  rv_column: { w: 0.85, d: 0.85, h: 10.6, round: true, foot: 0.66 }, // a column of the Ionic portico, to the attic
  rv_pediment: { w: 13.4, d: 1.6, h: 5.6, walk: true }, // its entablature and pediment, laid on the columns' heads
  rv_column_fallen: { w: 5.2, d: 1.1, h: 1.4 }, // the fifth column, rotted and fallen
  rv_rafters: { w: 15.8, d: 4.8, h: 5.2, walk: true }, // the burnt roof's frame over the half storey, laid on the walls
  rv_painting: { w: 1.3, d: 0.8, h: 2.6, walk: true }, // Marsh's canvas on its easel in the attic studio
  rv_hair: { w: 1.8, d: 2.3, h: 8.4 }, // Marceline's hair, out of a window and coiled on the porch
  rv_oak: { w: 10, d: 10, h: 10, round: true, foot: 1.3 }, // a great dead oak, bearded with moss
  // Martin's Beach: render/lore/shapesMartins.ts
  mb_inn: { w: 17, d: 6, h: 20 }, // the Wavecrest Inn
  mb_crag: { w: 15.2, d: 6.9, h: 7.35 }, // and the crag it stands on
  mb_lifeline: { w: 7, d: 0.8, h: 2.2 }, // the life-line and the men on it
  mb_cradle: { w: 7, d: 2.2, h: 4.2 }, // the floating museum's cradle, come ashore
  // the Black Wood (Shub-Niggurath): render/lore/shapesShub.ts
  sn_young: { w: 1.9, d: 1.9, h: 11, round: true, foot: 1.9 }, // one of the Thousand Young
  sn_horn: { w: 6, d: 6, h: 30 }, // a horn of the Black Goat, out of the earth
  sn_altar: { w: 2.4, d: 1.3, h: 1.9 }, // her altar before the cave's closed mouth
  // Gizeh ("Under the Pyramids"): render/lore/shapesColossus.ts
  col_sphinx: { w: 13, d: 33, h: 31 }, // the Great Sphinx
  col_bearer: { w: 0.6, d: 0.6, h: 3.4 }, // one of the procession of composite mummies
  col_censer: { w: 0.7, d: 0.7, h: 7 }, // a censer on its chains from a column's bracket
  col_pyramid: { w: 23, d: 23, h: 29.4 }, // a pyramid of Gizeh in its courses
};
