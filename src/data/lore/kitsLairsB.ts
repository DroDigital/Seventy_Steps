/**
 * The sizes of the set pieces built in code for Red Hook's vaults, the old captain's house, the Whateley farmhouse, the Waite house, the sculptor's tower, the Rue d'Auseil (2026-12-12; render/lore/shapesLairsB.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`), `h` its height, as data/setKits.ts has the older ones. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  // The Terrible Old Man's: the table of peculiar bottles, the dresser of them, the painted stones and gnarled trees of his yard, his Spanish gold.
  lb_bottle_table: { w: 1.0, d: 0.45, h: 1.5 },
  lb_idol_stone: { w: 0.55, d: 0.55, h: 1.9, round: true },
  lb_gnarled_tree: { w: 0.42, d: 0.42, h: 5.2, round: true, foot: 0.42 },
  lb_gold_chest: { w: 0.55, d: 0.35, h: 0.9 },
  // Red Hook: Lilith's carven golden pedestal.
  lb_gold_pedestal: { w: 1.1, d: 1.1, h: 1.7, round: true },
  // The Whateleys': Old Whateley's folios, the twin's ooze, the pen it burst out of.
  lb_pen: { w: 2.7, d: 1.9, h: 3.2 },
  lb_folios: { w: 0.25, d: 0.18, h: 0.4, walk: true },
  lb_ooze: { w: 1.4, d: 1.0, h: 0.05, walk: true },
  // The Waites': the case of forbidden books behind its grille, the boxes over the buried thing.
  lb_buried_boxes: { w: 0.95, d: 0.75, h: 1.4 },
  // The sculptor's: the marble head of Hypnos, the blocks, the couch.
  lb_hypnos_head: { w: 1.3, d: 1.2, h: 4.95 },
  lb_marble_block: { w: 0.6, d: 0.5, h: 1.1 },
  lb_couch: { w: 1.0, d: 0.45, h: 1.0 },
  // Erich Zann's: the music-rack and the viol on its chair, the iron bedstead, the washstand.
  lb_viol_rack: { w: 0.7, d: 0.5, h: 1.3 },
  lb_iron_bed: { w: 0.5, d: 1.0, h: 1.0 },
  lb_washstand: { w: 0.45, d: 0.25, h: 1.2 },
  lb_sheets: { w: 0.4, d: 0.4, h: 0.06, walk: true },
  lb_sheets_sill: { w: 0.4, d: 0.4, h: 0.06, walk: true },
  lb_splinters: { w: 1.0, d: 0.6, h: 0.06, walk: true },
  lb_telescope: { w: 0.45, d: 0.45, h: 1.6 },
  lb_sculpt_stand: { w: 0.35, d: 0.35, h: 1.4 },
};
