/**
 * The set pieces built in code for the University Library, the Witch House, Sentinel Hill, Y'ha-nthlei, Curwen's catacombs (2026-12-12; render/lore/index.ts gathers them, data/lore/kitsWakingA.ts
 * says their sizes): each a `(p, c) => Piece[]` in its own frame, feet at the origin, its length along x, its front toward +z, drawn to
 * fit the box `p.w`, `p.d`, `p.h` that is its collider. What moves of itself (render/motion.ts `moving`) is a piece of its own. Render only.
 */

import type { ShapeFn } from './types';
import { CURWEN_SHAPES } from './wakingACurwen';
import { SENTINEL_SHAPES } from './wakingASentinel';
import { WITCH_SHAPES } from './wakingAWitch';
import { YHANTHLEI_SHAPES } from './wakingAYhanthlei';

export const SHAPES: Readonly<Record<string, ShapeFn>> = { ...WITCH_SHAPES, ...SENTINEL_SHAPES, ...YHANTHLEI_SHAPES, ...CURWEN_SHAPES };
