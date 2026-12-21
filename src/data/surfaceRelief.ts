/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): the texel-scale form a world texture shows to the lantern and the lamps, made beside its
 * colour from the generator's own structure (render/reliefForm.ts, render/reliefMaps.ts) and drawn by the world shader (render/shaders/relief.ts).
 * Settings › Display › Surface relief turns it on in the game (`SETTINGS.relief`, on); `?relief` or `?relief=0` holds it for a session. Every kind listed
 * takes it; hide, water and cloth do not, and are drawn as they always were.
 */
import type { JointRead } from '../render/reliefForm';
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
  joints?: JointRead; // a PS1 pattern read by the joints that run its length, its brightness kept only in part over the faces (reliefForm.ts)
}

export const SURFACE_RELIEF = {
  on: false, // the switch before the game reads its settings, and in the tests and tools (render/reliefAtlas.ts `setRelief`); main.ts then follows Settings › Display
  budget: 2, // milliseconds of each frame the sets are made in, a row at a time (render/reliefAtlas.ts `reliefTick`), as the chunks are (spec §3D)
  near: [6, 14] as const, // metres from the eye: the relief eases out between these, as the parallax does (shaders/parallax.ts)
  lod: [0.5, 2] as const, // and as a texel falls below a pixel: gone by a quarter of one (mip level 2), so nothing crawls under the dither
  blur: { medium: 2, broad: 6, cavity: 1.25 }, // texels (of a 128-texel texture): the medium and broad scales, and the hollow's neighbourhood
  kinds: {
    // what is laid and built: joints sunk and faces proud
    cobble: { strength: 1, depth: 2.2, range: 0.9, cavity: 0.5, floor: 0.6, bevel: 1.5, scales: [1, 0.35, 0.2], invert: false },
    stone: { strength: 0.8, depth: 1.8, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false },
    slab: { strength: 0.8, depth: 1.6, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, joints: { width: 1.6, faces: 0.15 } },
    brick: { strength: 0.9, depth: 2, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false },
    rock: { strength: 0.9, depth: 2.4, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1.5, scales: [1, 0.5, 0.35], invert: false },
    tile: { strength: 0.7, depth: 1.2, range: 0.7, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.25, 0.1], invert: false },
    plaster: { strength: 0.6, depth: 1.4, range: 0.6, cavity: 0.35, floor: 0.65, bevel: 1, scales: [1, 0.3, 0.15], invert: false },
    // wood: planks, boards and slates lapped or butted, their grain left to the colour
    wood: { strength: 0.6, depth: 1, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.75, scales: [1, 0.3, 0.1], invert: false, joints: { width: 1.4, faces: 0.2 } },
    clapboard: { strength: 0.8, depth: 2.5, range: 0.9, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.3, 0.1], invert: false },
    shingle: { strength: 0.8, depth: 2.2, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 0.75, scales: [1, 0.3, 0.15], invert: false },
    panel: { strength: 0.8, depth: 2.4, range: 0.9, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.35, 0.2], invert: false },
    parquet: { strength: 0.5, depth: 0.8, range: 0.5, cavity: 0.25, floor: 0.75, bevel: 0.75, scales: [1, 0.2, 0.1], invert: false },
    libraryCrest: { strength: 0.6, depth: 1, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.6, scales: [1, 0.2, 0.05], invert: false },
    libraryRunner: { strength: 0.35, depth: 0.6, range: 0.4, cavity: 0.2, floor: 0.8, bevel: 0.5, scales: [1, 0.15, 0.05], invert: false },
    // the ground: soft, broad, gentle
    dirt: { strength: 0.6, depth: 1.4, range: 0.45, cavity: 0.3, floor: 0.7, bevel: 2, scales: [1, 0.35, 0.2], invert: false },
    grass: { strength: 0.5, depth: 1.6, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.75, scales: [1, 0.4, 0.25], invert: false },
    mud: { strength: 0.5, depth: 1.4, range: 0.45, cavity: 0.3, floor: 0.7, bevel: 2, scales: [1, 0.4, 0.25], invert: false },
    rot: { strength: 0.5, depth: 1.2, range: 0.45, cavity: 0.3, floor: 0.7, bevel: 1.5, scales: [1, 0.35, 0.2], invert: false },
    sand: { strength: 0.5, depth: 1, range: 0.35, cavity: 0.15, floor: 0.85, bevel: 2, scales: [0.6, 0.5, 0.4], invert: false },
    snow: { strength: 0.4, depth: 1.2, range: 0.35, cavity: 0.15, floor: 0.85, bevel: 2.5, scales: [0.5, 0.5, 0.5], invert: false },
    gravel: { strength: 0.8, depth: 2, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.15], invert: false },
    leaves: { strength: 0.6, depth: 1.2, range: 0.7, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.3, 0.1], invert: false },
    flesh: { strength: 0.5, depth: 1.6, range: 0.5, cavity: 0.3, floor: 0.7, bevel: 1.5, scales: [1, 0.4, 0.25], invert: false },
    // none for hide, water and cloth: a horse's coat, the water's own surface and a figure's cloth are not this work's (docs/SURFACE_MAPS.md)
  } as Partial<Record<TextureKind, ReliefTune>>,
};
