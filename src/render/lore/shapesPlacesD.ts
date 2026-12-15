/**
 * The set pieces built in code for Cthulhu, Hastur, Zkauba, the Ancient Ones (2026-12-12; render/lore/index.ts gathers them, data/lore/kitsPlacesD.ts
 * says their sizes): each a `(p, c) => Piece[]` in its own frame, feet at the origin, its length along x, its front toward +z, drawn to
 * fit the box `p.w`, `p.d`, `p.h` that is its collider. What moves of itself (render/motion.ts `moving`) is a piece of its own. Render only.
 */

import { ANCIENTS } from './shapesAncients';
import { CARCOSA } from './shapesCarcosa';
import { RLYEH } from './shapesRlyeh';
import { YADDITH } from './shapesYaddith';
import type { ShapeFn } from './types';

export const SHAPES: Readonly<Record<string, ShapeFn>> = { ...RLYEH, ...CARCOSA, ...YADDITH, ...ANCIENTS };
