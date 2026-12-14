/**
 * The set pieces built in code for the Colour Out of Space, the Black Man, Simon Orne, Edward Hutchinson (2026-12-12; render/lore/index.ts gathers them, data/lore/kitsPlacesA.ts
 * says their sizes): each a `(p, c) => Piece[]` in its own frame, feet at the origin, its length along x, its front toward +z, drawn to
 * fit the box `p.w`, `p.d`, `p.h` that is its collider. What moves of itself (render/motion.ts `moving`) is a piece of its own. Render only.
 * The Gardner place's in placesAColour.ts, the sabbat's in placesABlack.ts, the burying ground's and the Salts' in placesAOrne.ts, Castle
 * Ferenczy's in placesAHutch.ts; what they share in placesAKit.ts.
 */

import { bmBook, bmCauldron, bmPyre } from './placesABlack';
import { colRidge, colShaft, colStone, colTree } from './placesAColour';
import { hutLamp, hutSarcophagus, hutWheel, hutWindow } from './placesAHutch';
import { ornGallows, ornRack, ornSlate } from './placesAOrne';
import type { ShapeFn } from './types';

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  col_tree: colTree, col_shaft: colShaft, col_stone: colStone, col_ridge: colRidge,
  bm_pyre: bmPyre, bm_book: bmBook, bm_cauldron: bmCauldron,
  orn_slate: ornSlate, orn_rack: ornRack, orn_gallows: ornGallows,
  hut_sarc: hutSarcophagus, hut_wheel: hutWheel, hut_lamp: hutLamp, hut_window: hutWindow,
};
