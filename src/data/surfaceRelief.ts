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
  deep: number; // 2026-12-21: metres from the form's lowest to its highest, as the eye sees it (the parallax: render/shaders/relief.ts reliefMarch)
  joints?: JointRead; // a PS1 pattern read by the joints that run its length, its brightness kept only in part over the faces (reliefForm.ts)
  pool?: number; // 2026-12-21, the review: the share of the wettest level (`water`) its hollows hold standing water to: what is laid or hard holds it in its joints, what is soft drinks it (none given: 0, no standing water)
}

export const SURFACE_RELIEF = {
  on: false, // the switch before the game reads its settings, and in the tests and tools (render/reliefAtlas.ts `setRelief`); main.ts then follows Settings › Display
  budget: 2, // milliseconds of each frame the sets are made in, a row at a time (render/reliefAtlas.ts `reliefTick`), as the chunks are (spec §3D)
  near: [9, 20] as const, // metres from the eye: the slopes and the cavity ease out between these (2026-12-21: from [6, 14], which left the floor before the camera flat)
  lod: [0.75, 2.5] as const, // and as a texel falls below a pixel, by the texel's area on the screen (2026-12-21: no longer its longest side, which a glancing look stretches)
  // 2026-12-21, the parallax: the face's uv moved to where the eye's ray truly meets the form, and the key light's ray from there tested against it
  // (render/shaders/relief.ts reliefMarch), so a joint sinks into the stone and its far wall hides its floor at a glancing look, and a crest throws
  // its shadow over the hollow beside it away from the lantern and the lamps
  deep: {
    near: [12, 26] as const, // metres from the eye it eases out between
    glance: [0.035, 0.12] as const, // the cosine of the eye's angle to the face it eases in between: none along the face itself, where it would smear
    tilt: 0.12, // the least cosine the ray's slant is reckoned at (a slant of about 8 to 1), so a glancing ray is long but bounded
    reach: 16, // texels: the farthest the eye's ray may carry the uv along the face; past it the ray is shortened
    steps: [6, 40] as const, // the fewest and most steps into the form: about one and a half to a texel of the ray's length, the texel of the mip the form is read at (2026-12-21, the review: a far face takes fewer; the fewest from 10)
    shadow: { steps: 10, soft: 7, reach: 24 }, // the key light's ray: its most steps (as few as 3, counted as the eye's are), how sharply an occluding crest darkens (by the share of the depth it stands over the ray), its farthest reach in texels
  },
  // 2026-12-21, the review: how the relief takes a light and what lies in its hollows (render/shaders/relief.ts, common.ts `turnedShare`)
  wrap: 0.15, // the light added to a turned facet's own and the flat face's before one is taken over the other: how dark a slope turned from a light is (0: black); a facet never takes more than a face turned full to the light
  gloss: [0.3, 0.75] as const, // the form a highlight shows from and shows whole at: none at a hollow's floor, whole on a crest (grit and dust lie in the joints)
  blend: 0.12, // shares of the form: the band where two layers meeting by their forms part (the higher shows: a road's edge, a patch, the ground's turned copies)
  water: 0.25, // the share of the form the hollows fill to with standing water at the wettest (rain, a realm's damp, a road's ruts, a drowned hall), as a puddle, by each kind's `pool` (0.4 stood wide pale channels between the setts; every kind's hollows filled stood pale pools of sky in leaf litter and turf)
  dirt: 0.85, // the share of a road's form its drifted dirt fills to at the dirtiest: in the joints first, the setts' tops clean
  coat: { level: 1.6, share: 0.6 }, // a realm's coat (data/coats.ts) in the hollows first: the level it fills to, by its veil's share (1.6 keeps about its share on the setts), and how much of the veil is so laid
  blur: { medium: 2, broad: 6, cavity: 1.25 }, // texels (of a 128-texel texture): the medium and broad scales, and the hollow's neighbourhood
  kinds: {
    // what is laid and built: joints sunk and faces proud
    cobble: { strength: 1, depth: 2.2, range: 0.9, cavity: 0.5, floor: 0.6, bevel: 1.5, scales: [1, 0.35, 0.2], invert: false, deep: 0.06, pool: 1 },
    stone: { strength: 0.8, depth: 1.8, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.05, pool: 1 },
    slab: { strength: 1, depth: 2.8, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.045, joints: { width: 2.2, faces: 0.3, floor: 0.4, tilt: 0.35 }, pool: 1 },
    brick: { strength: 0.9, depth: 2, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.035, pool: 1 },
    rock: { strength: 0.9, depth: 2.4, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1.5, scales: [1, 0.5, 0.35], invert: false, deep: 0.08, pool: 1 },
    tile: { strength: 0.7, depth: 1.2, range: 0.7, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.25, 0.1], invert: false, deep: 0.014, pool: 1 },
    plaster: { strength: 0.6, depth: 1.4, range: 0.6, cavity: 0.35, floor: 0.65, bevel: 1, scales: [1, 0.3, 0.15], invert: false, deep: 0.012 },
    // wood: planks, boards and slates lapped or butted, their grain left to the colour
    wood: { strength: 0.6, depth: 1, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.75, scales: [1, 0.3, 0.1], invert: false, deep: 0.012, joints: { width: 1.4, faces: 0.2, floor: 0.3, tilt: 0.12 }, pool: 0.6 },
    clapboard: { strength: 0.8, depth: 2.5, range: 0.9, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.3, 0.1], invert: false, deep: 0.028 },
    shingle: { strength: 0.8, depth: 2.2, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 0.75, scales: [1, 0.3, 0.15], invert: false, deep: 0.03 },
    panel: { strength: 0.8, depth: 2.4, range: 0.9, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.35, 0.2], invert: false, deep: 0.022 },
    parquet: { strength: 0.5, depth: 0.8, range: 0.5, cavity: 0.25, floor: 0.75, bevel: 0.75, scales: [1, 0.2, 0.1], invert: false, deep: 0.006 },
    libraryCrest: { strength: 0.6, depth: 1, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.6, scales: [1, 0.2, 0.05], invert: false, deep: 0.012 },
    libraryRunner: { strength: 0.35, depth: 0.6, range: 0.4, cavity: 0.2, floor: 0.8, bevel: 0.5, scales: [1, 0.15, 0.05], invert: false, deep: 0 }, // (2026-12-21, the review: no parallax: a pile of 4 mm is less than a texel, and moving the uv by it only stirred the weave into dashes)
    // the ground: soft, broad, gentle
    dirt: { strength: 0.6, depth: 1.4, range: 0.45, cavity: 0.3, floor: 0.7, bevel: 2, scales: [1, 0.35, 0.2], invert: false, deep: 0.03, pool: 0.6 },
    grass: { strength: 0.5, depth: 1.6, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.75, scales: [1, 0.4, 0.25], invert: false, deep: 0.035 },
    mud: { strength: 0.5, depth: 1.4, range: 0.45, cavity: 0.3, floor: 0.7, bevel: 2, scales: [1, 0.4, 0.25], invert: false, deep: 0.03, pool: 1 },
    rot: { strength: 0.5, depth: 1.2, range: 0.45, cavity: 0.3, floor: 0.7, bevel: 1.5, scales: [1, 0.35, 0.2], invert: false, deep: 0.025, pool: 0.5 },
    sand: { strength: 0.5, depth: 1, range: 0.35, cavity: 0.15, floor: 0.85, bevel: 2, scales: [0.6, 0.5, 0.4], invert: false, deep: 0.02 },
    snow: { strength: 0.4, depth: 1.2, range: 0.35, cavity: 0.15, floor: 0.85, bevel: 2.5, scales: [0.5, 0.5, 0.5], invert: false, deep: 0.03 },
    gravel: { strength: 0.8, depth: 2, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.15], invert: false, deep: 0.045 },
    leaves: { strength: 0.6, depth: 1.2, range: 0.7, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.3, 0.1], invert: false, deep: 0.03 },
    flesh: { strength: 0.5, depth: 1.6, range: 0.5, cavity: 0.3, floor: 0.7, bevel: 1.5, scales: [1, 0.4, 0.25], invert: false, deep: 0.03, pool: 1 },
    // none for hide, water and cloth: a horse's coat, the water's own surface and a figure's cloth are not this work's (docs/SURFACE_MAPS.md)
  } as Partial<Record<TextureKind, ReliefTune>>,
};
