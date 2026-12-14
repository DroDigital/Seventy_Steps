/**
 * The set pieces built in code for the Starry Wisdom church, Akeley's farmhouse, the Elder Things' city, the Great Race's archives (2026-12-12; render/lore/index.ts gathers them, data/lore/kitsWakingB.ts
 * says their sizes): each a `(p, c) => Piece[]` in its own frame, feet at the origin, its length along x, its front toward +z, drawn to
 * fit the box `p.w`, `p.d`, `p.h` that is its collider. What moves of itself (render/motion.ts `moving`) is a piece of its own. Render only.
 * One file to each place: shapesStarryWisdom.ts.
 */

import { AK_SHAPES } from './shapesAkeley';
import { AR_SHAPES } from './shapesArchives';
import { EC_SHAPES } from './shapesElderCity';
import { SW_SHAPES } from './shapesStarryWisdom';
import type { ShapeFn } from './types';

export const SHAPES: Readonly<Record<string, ShapeFn>> = { ...SW_SHAPES, ...AK_SHAPES, ...EC_SHAPES, ...AR_SHAPES };
