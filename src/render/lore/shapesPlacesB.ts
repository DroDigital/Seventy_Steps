/**
 * The set pieces built in code for the Gorgon, Martin's Beach, Shub-Niggurath, the Colossus (2026-12-12; render/lore/index.ts gathers them, data/lore/kitsPlacesB.ts
 * says their sizes): each a `(p, c) => Piece[]` in its own frame, feet at the origin, its length along x, its front toward +z, drawn to
 * fit the box `p.w`, `p.d`, `p.h` that is its collider. What moves of itself (render/motion.ts `moving`) is a piece of its own. Render only.
 * One file to a place: shapesGorgon.ts (Riverside), shapesMartins.ts, shapesShub.ts (the Black Wood), shapesColossus.ts (Gizeh); placesBKit.ts what they share.
 */

import { COLOSSUS_SHAPES } from './shapesColossus';
import { GORGON_SHAPES } from './shapesGorgon';
import { MARTINS_SHAPES } from './shapesMartins';
import { SHUB_SHAPES } from './shapesShub';
import type { ShapeFn } from './types';

export const SHAPES: Readonly<Record<string, ShapeFn>> = { ...GORGON_SHAPES, ...MARTINS_SHAPES, ...SHUB_SHAPES, ...COLOSSUS_SHAPES };
