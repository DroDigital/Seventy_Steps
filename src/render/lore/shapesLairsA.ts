/**
 * The set pieces built in code for Munoz's rooms, the castle's cellars, the Outsider's crypt, the old churchyard, the deserted house, the tomb in the swamp, the Shunned House (2026-12-12; render/lore/index.ts gathers them, data/lore/kitsLairsA.ts
 * says their sizes): each a `(p, c) => Piece[]` in its own frame, feet at the origin, its length along x, its front toward +z, drawn to
 * fit the box `p.w`, `p.d`, `p.h` that is its collider. What moves of itself (render/motion.ts `moving`) is a piece of its own. Render only.
 */

import { SHAPES as ALCHEMIST } from './lairsAAlchemist';
import { SHAPES as HOUND } from './lairsAHound';
import { SHAPES as MUNOZ } from './lairsAMunoz';
import { SHAPES as OUTSIDER } from './lairsAOutsider';
import { SHAPES as SHUNNED } from './lairsAShunned';
import { SHAPES as SWAMP } from './lairsASwamp';
import { SHAPES as UNNAMABLE } from './lairsAUnnamable';
import type { ShapeFn } from './types';

export const SHAPES: Readonly<Record<string, ShapeFn>> = { ...MUNOZ, ...ALCHEMIST, ...OUTSIDER, ...HOUND, ...UNNAMABLE, ...SWAMP, ...SHUNNED };
