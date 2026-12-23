/**
 * The set pieces built in code for Tsath, the Stairs of Slumber, Ulthar to Kadath, risen R'lyeh, the Mi-Go cities, the Ultimate Void (2026-12-12; render/lore/index.ts gathers them, data/lore/kitsDeep.ts
 * says their sizes): each a `(p, c) => Piece[]` in its own frame, feet at the origin, its length along x, its front toward +z, drawn to
 * fit the box `p.w`, `p.d`, `p.h` that is its collider. What moves of itself (render/motion.ts `moving`) is a piece of its own. Render only.
 */

import { troop, TROOP } from '../growths';
import { scaleRgb, type Rgb } from '../palette';
import type { ShapeFn } from './types';

const CORPSE: Rgb = [0.9, 0.87, 0.72]; // the light of what grows in lightless N'kai: a dead white, in a hall as blue as the caverns over it
const STALK = 0.42; // of it on what the caps light under them

/** N'kai's fungus (2026-12-23): a troop of toadstools as high as a man's chest, the one thing that shines about the toad-god. (A baked model stood there, a hexagon on a post, white from edge to edge.) */
const fungus: ShapeFn = (p, c) => troop(p.seed, CORPSE, scaleRgb(c, 0.55)).map(({ kind, geo }) => {
  geo.scale(p.w / TROOP.r, p.h / TROOP.h, p.d / TROOP.r);
  if (kind === 'faint') { const lit = geo.getAttribute('color'); for (let i = 0; i < lit.count; i++) lit.setXYZ(i, lit.getX(i) * STALK, lit.getY(i) * STALK, lit.getZ(i) * STALK); }
  return { mat: kind === 'soil' ? 'rock' : 'glow', geo };
});

export const SHAPES: Readonly<Record<string, ShapeFn>> = { nk_fungus: fungus };
