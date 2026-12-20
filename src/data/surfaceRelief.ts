/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): the texel-scale form a world texture shows to the lantern and the lamps, made beside its
 * colour from the generator's own structure (render/reliefForm.ts, render/reliefMaps.ts) and drawn by the world shader (render/shaders/relief.ts).
 * Off unless switched on (`?relief`, or `on` here). Only the kinds listed take it; every other kind is drawn as it always was, byte for byte.
 */
import type { TextureKind } from '../render/textures';

export interface ReliefTune {
  strength: number; // how far the slopes turn the normal the lantern and the lamps light (1: as made)
  depth: number; // the form's height, in texels of a 128-texel texture, from its lowest to its highest
  range: number; // the steepest slope a texel holds (texels over texels): a byte of 255 means it; steeper is held at it
  cavity: number; // how much of the sky's and the mist's light a hollow loses (0..1), before the floor
  floor: number; // the least share of that light any texel keeps (about 0.6)
  bevel: number; // texels: the fine form is rounded over this width, so a joint is a slope and not a cliff
  scales: readonly [fine: number, medium: number, broad: number]; // the weight of the slopes at each scale, summed
  invert: boolean; // the form is read upside down (a pattern whose dark is raised)
}

export const SURFACE_RELIEF = {
  on: false, // the one switch (render/reliefAtlas.ts `setRelief`); `?relief` turns it on
  budget: 2, // milliseconds of each frame the sets are made in, a row at a time (render/reliefAtlas.ts `reliefTick`), as the chunks are (spec §3D)
  near: [6, 14] as const, // metres from the eye: the relief eases out between these, as the parallax does (shaders/parallax.ts)
  lod: [0.5, 2] as const, // and as a texel falls below a pixel: gone by a quarter of one (mip level 2), so nothing crawls under the dither
  blur: { medium: 2, broad: 6, cavity: 1.25 }, // texels (of a 128-texel texture): the medium and broad scales, and the hollow's neighbourhood
  kinds: {
    cobble: { strength: 1, depth: 2.2, range: 0.9, cavity: 0.5, floor: 0.6, bevel: 1.5, scales: [1, 0.35, 0.2], invert: false },
    stone: { strength: 0.8, depth: 1.8, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false },
    dirt: { strength: 0.6, depth: 1.4, range: 0.45, cavity: 0.3, floor: 0.7, bevel: 2, scales: [1, 0.35, 0.2], invert: false },
  } as Partial<Record<TextureKind, ReliefTune>>,
};
