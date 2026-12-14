/**
 * The set pieces built in code for Yog-Sothoth, Azathoth, the Daemon Pipers, Nyarlathotep (2026-12-12; render/lore/index.ts gathers them, data/lore/kitsPlacesE.ts
 * says their sizes): each a `(p, c) => Piece[]` in its own frame, feet at the origin, its length along x, its front toward +z, drawn to
 * fit the box `p.w`, `p.d`, `p.h` that is its collider. What moves of itself (render/motion.ts `moving`) is a piece of its own. Each
 * place's builders are in a file of their own (placesEYog.ts, placesEAzathoth.ts, placesEPipers.ts, placesENyarlathotep.ts, over
 * placesEKit.ts). Render only.
 */

import { azaDancer, azaSeams, azaVortex } from './placesEAzathoth';
import { nyaPharaoh, nyaSlave } from './placesENyarlathotep';
import { pipDrum, pipFlute, pipPlayer } from './placesEPipers';
import { yogCongeries, yogGlobe, yogKey, yogRings } from './placesEYog';
import type { ShapeFn } from './types';

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  yog_globe: yogGlobe, yog_congeries: yogCongeries, yog_rings: yogRings, yog_key: yogKey,
  aza_vortex: azaVortex, aza_seams: azaSeams, aza_dancer: azaDancer,
  pip_player: pipPlayer, pip_drum: pipDrum, pip_flute: pipFlute,
  nya_slave: nyaSlave, nya_pharaoh: nyaPharaoh,
};
