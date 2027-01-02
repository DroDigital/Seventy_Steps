/**
 * The set pieces built in code for Yig, Nug and Yeb, Bokrug, the Other Gods (2026-12-12; render/lore/index.ts gathers them, data/lore/kitsPlacesC.ts
 * says their sizes): each a `(p, c) => Piece[]` in its own frame, feet at the origin, its length along x, its front toward +z, drawn to
 * fit the box `p.w`, `p.d`, `p.h` that is its collider. What moves of itself (render/motion.ts `moving`) is a piece of its own. Render only.
 * The builders are in a file to each place: shapesYig.ts, shapesNug.ts, shapesIb.ts, shapesHatheg.ts (what they share, kitPlacesC.ts).
 */

import { hkBarzai, hkEclipse, hkSkystone } from './shapesHatheg';
import { ibBeing, sarDoom } from './shapesIb';
import { nugStele, nugTwin } from './shapesNug';
import { yigDen, yigEye, yigFather, yigPole, yigStook } from './shapesYig';
import type { ShapeFn } from './types';

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  yig_father: yigFather, yig_pole: yigPole, yig_stook: yigStook, yig_den: yigDen, yig_eye: yigEye,
  nug_twin: nugTwin, nug_stele: nugStele,
  ib_being: ibBeing, ib_doom: sarDoom,
  hk_eclipse: hkEclipse, hk_skystone: hkSkystone, hk_barzai: hkBarzai,
};
