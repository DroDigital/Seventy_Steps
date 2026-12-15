/**
 * The sizes of the set pieces built in code for the Colour Out of Space, the Black Man, Simon Orne, Edward Hutchinson (2026-12-12; render/lore/shapesPlacesA.ts draws them):
 * `w` and `d` half extents (a round one's radius is `w`), `h` its height, as data/setKits.ts has the older ones. Data only.
 */

import type { SetKit } from '../setKits';

export const KITS: Readonly<Record<string, SetKit>> = {
  col_tree: { w: 0.4, d: 0.4, h: 7, round: true }, // an orchard tree of the Gardners' gone grey, its boughs twitching (its collider its trunk)
  col_shaft: { w: 2.7, d: 2.7, h: 64, walk: true }, // the well's frame and the Colour pouring up out of it (the well's own collider holds it)
  col_stone: { w: 1.1, d: 1, h: 0.3, round: true, walk: true }, // the last of the stone from the sky, split, its globules in the break
  col_ridge: { w: 4, d: 0.15, h: 0.7, walk: true }, // the Colour's fire along a ridgepole
  bm_pyre: { w: 2.4, d: 2.4, h: 7.5, round: true }, // the sabbat's great balefire
  bm_book: { w: 0.5, d: 0.36, h: 0.5, walk: true }, // the Black Man's book, open on the white stone
  bm_cauldron: { w: 1.1, d: 1.1, h: 2.5, round: true, foot: 0.8 }, // the cauldron on its tripod over the embers
  orn_slate: { w: 0.42, d: 0.08, h: 1.05 }, // a Salem slate stone, the winged death's head in its tympanum
  orn_rack: { w: 1.5, d: 0.32, h: 2.5 },
  orn_gallows: { w: 5.2, d: 1.4, h: 16, round: true, foot: 0.85 }, // the hanging tree of Salem, three ropes from its limb (its collider the trunk) // the shelves of the Salts: 'Custodes' (v 0) or 'Materia' (v 1)
  hut_sarc: { w: 1.7, d: 0.8, h: 1.75 }, // the Sarcophagus of the Five Sphinxes
  hut_wheel: { w: 4.2, d: 1.6, h: 6.6 }, // the treadwheel over the shaft, turning of itself
  hut_lamp: { w: 0.4, d: 0.4, h: 2.3, round: true }, // the lamp of coloured glass that turns as it burns
  hut_window: { w: 0.9, d: 0.35, h: 3.4, walk: true }, // a donjon window lit from within in a colour that changes (high on a wall: no collider)
};
