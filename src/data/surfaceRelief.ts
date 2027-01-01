/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): the texel-scale form a world texture shows to the lantern and the lamps, made beside its
 * colour from the generator's own structure (render/reliefForm.ts, render/reliefMaps.ts) and drawn by the world shader (render/shaders/relief.ts).
 * Settings › Display › Surface relief turns it on in the game (`SETTINGS.relief`, on); `?relief` or `?relief=0` holds it for a session. Every kind listed
 * takes it; hide, water and cloth do not, and are drawn as they always were.
 */
import type { TextureKind } from '../render/textures';
import { SCAN_KINDS, SCANS, type ScanKind } from './groundScans';

export interface ReliefTune {
  strength: number; // how far the slopes turn the normal the lantern and the lamps light (1: as made)
  depth: number; // the form's height, in texels of a 128-texel texture, from its lowest to its highest
  range: number; // the steepest slope a texel holds (texels over texels): a byte of 255 means it; steeper is held at it
  cavity: number; // how much of the sky's and the mist's light a hollow loses (0..1), before the floor
  floor: number; // the least share of that light any texel keeps (about 0.6)
  bevel: number; // texels: the fine form is rounded over this width, so a joint is a slope and not a cliff
  scales: readonly [fine: number, medium: number, broad: number]; // the weight of the slopes at each scale, summed
  invert: boolean; // the form is read upside down (a pattern whose dark is raised)
  deep: number; // 2026-12-21: metres from the form's lowest to its highest: how far a face up close is sunk where its form is lowest (render/shaders/displace.ts), and what the form's shadow is cast by (render/shaders/relief.ts reliefMarch)
  pool?: number; // how much standing water the ground holds, 0..1 (data/rainTuning.ts PUDDLE: how readily a puddle stands on it, and how full a drowned hall's joints are): what is laid or hard holds it, what is soft drinks it (none given: 0, never any)
}

// 2026-12-31: the photographed grounds (data/groundScans.ts), their form read whole, fine and broad alike
const scanned = Object.fromEntries(SCAN_KINDS.map((kind) => {
  const [strength, deep, pool] = SCANS[kind].relief;
  return [kind, { strength, depth: 2, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 0.75, scales: [1, 0.45, 0.3], invert: false, deep, pool }];
})) as unknown as Record<ScanKind, ReliefTune>;

export const SURFACE_RELIEF = {
  on: false, // the switch before the game reads its settings, and in the tests and tools (render/reliefAtlas.ts `setRelief`); main.ts then follows Settings › Display
  budget: 2, // milliseconds of each frame the sets are made in, a row at a time (render/reliefAtlas.ts `reliefTick`), as the chunks are (spec §3D); under the loading veil, the chunks' share there
  near: [9, 20] as const, // metres from the eye: the slopes and the cavity ease out between these (2026-12-21: from [6, 14], which left the floor before the camera flat)
  lod: [0.75, 2.5] as const, // and as a texel falls below a pixel, by the texel's area on the screen (2026-12-21: no longer its longest side, which a glancing look stretches)
  // 2026-12-21: the key light's ray from where the form lies under the face, tested against it (render/shaders/relief.ts reliefMarch), so a crest throws
  // its shadow over the hollow beside it away from the lantern and the lamps. (The eye's own ray, the parallax that moved the uv to where it met the
  // form, was taken out the same day: up close the faces are displaced in truth, `displace`, and far off it only fattened the joints.)
  deep: {
    near: [12, 26] as const, // metres from the eye it eases out between
    tilt: 0.12, // the least cosine the light's slant is reckoned at (a slant of about 8 to 1), so a glancing ray is long but bounded
    shadow: { steps: 10, soft: 7, reach: 24 }, // the key light's ray: its most steps (as few as 3, about one and a half to a texel of the mip the form is read at), how sharply an occluding crest darkens (by the share of the depth it stands over the ray), its farthest reach in texels
  },
  // 2026-12-21, the faces displaced up close (render/displaceField.ts, render/displaceTess.ts, render/shaders/displace.ts): within `radius` of the eye
  // every face with a form is drawn again as patches of fine grids, each point moved into the face by its form (a kind's `deep` at a form of 0),
  // so a joint is a groove and a wall's corner, a jamb or a kerb shows its notches against what lies behind it; the flat face is drawn past it
  displace: {
    picture: 360, // the rows of the picture the reach and the grids are for: one with fewer (a slow machine's: render/autoQuality.ts) has the field reach less far in proportion, by grids as much coarser
    radius: 10, // metres from the eye: where the deepest joints sink about a pixel of the picture (0.0032 of the distance)
    share: { deep: 0.035, least: 0.5 }, // a material is displaced to the share of the radius its form's depth is of `deep` metres (all of it from there on), no less than `least`: a plank's joint of 12 mm is lost to the eye at five metres
    overlap: 0.25, // metres at the rim both are drawn over, displaced by nothing there (wide enough that a flat face snapped to the screen's pixels leaves no crack at a grazing look)
    fade: 0.25, // the share of the reach, inside the overlap, the displacement eases out over
    patch: 0.5, // metres: the longest side of a patch a face is cut into
    spacing: [1 / 64, 0.006, 0.12] as const, // a grid's spacing: a texel of a face's texture at the least, then 6 mm a metre from the eye (about two pixels), 12 cm at the most
    ridge: 0.0032, // the same along a ridge (a wall's corner, a jamb), which is seen against what lies behind it: a pixel
    band: 0.1, // metres from a ridge a point may be held to its neighbour's face (the deepest form of all is 8 cm), and the form is read finer
    pinWidth: 0.03, // metres from an open edge or a seam over which the displacement eases in
    // 2026-12-22, what lies right behind a face (render/displaceRoom.ts): the share of the way to it the face goes in at the most (the rest for
    // what is met between two corners of a patch), the degrees two faces may be turned from each other for one to hold the other, those they are near level
    // within (the way measured to the plane behind and not to its nearest point), and the metres over a buried patch what buries it may lie
    room: { share: 0.85, turn: 20, level: 6, over: 0.3 },
    creases: 16, // the most creases a patch carries, and pins
    pins: 16,
    flank: [0.4, 0.7] as const, // how steeply (rise over run) a form goes into its face where a texel begins to blend into those beside it, and blends from middle to middle: crisp, a texel hangs down a flank as a tooth; what is face and not flank (a brick's: 0.36 and under for three quarters of it) keeps its texels crisp
    away: 0.3, // the sine of the angle the eye must stand behind a one-sided patch for its points to be left alone
    merge: 3000, // triangles: a grid few patches ask for is drawn as a finer one that is drawn anyway where that adds fewer than these (a draw spared)
    moved: 0.35, // metres the eye moves before the patches are chosen again about it
    ahead: 3, // metres past its reach a mesh's faces are cut, so that a step waits for none, and
    again: 1, // metres the eye goes before they are gathered again
    read: 20, // metres past the reach the meshes are read, the nearest first
    lag: 0.5, // the share of the reach a mesh must be cut to for the field to come in to where it is cut; one further behind is drawn flat until it is ready
    scan: 0.25, // seconds between looks through the scene for the meshes about the eye
    settle: 0.4, // seconds a mesh must have stood still to be taken, and
    grow: 0.35, // seconds its displacement grows over from none, should it join a field already there
    spread: 20, // metres a second the field spreads out from the eye as it is first drawn, and after a jump
    rows: 512, // the table's rows (2,048 texels of 16 bytes each: 16 MB)
    sent: 48, // rows a frame given to the GPU at the most (32 KB each) before what they hold is drawn
    view: { margin: 30, turn: 12, near: 1.2, overlap: 2, fade: 10 }, // degrees past the picture's corner patches are chosen out to, the view turns before they are chosen again, metres about the eye chosen whichever way it looks, and degrees at that edge both are drawn over and the displacement eases out over
    back: 1.25, // metres behind a one-sided face's planes the eye stands for the face to be left out (its flat face drawn instead, should the eye come round before it)
    backSlack: 0.08, // metres of that taken as perhaps left out by the flat face's fragments: a face never with neither
    budget: 2, // milliseconds of each frame the meshes' arrays are handed to the worker in; and all of it is done in, where there is none (render/nearWorker.ts)
  },
  // 2026-12-21, the review: how the relief takes a light and what lies in its hollows (render/shaders/relief.ts, common.ts `turnedShare`)
  wrap: 0.15, // the light added to a turned facet's own and the flat face's before one is taken over the other: how dark a slope turned from a light is (0: black); a facet never takes more than a face turned full to the light
  gloss: [0.3, 0.75] as const, // the form a highlight shows from and shows whole at: none at a hollow's floor, whole on a crest (grit and dust lie in the joints)
  blend: 0.12, // shares of the form: the band where two layers meeting by their forms part (the higher shows: a road's edge, a patch, the ground's turned copies)
  dirt: 0.85, // the share of a road's form its drifted dirt fills to at the dirtiest: in the joints first, the setts' tops clean
  coat: { level: 1.6, share: 0.6 }, // a realm's coat (data/coats.ts) in the hollows first: the level it fills to, by its veil's share (1.6 keeps about its share on the setts), and how much of the veil is so laid
  blur: { medium: 2, broad: 6, cavity: 1.25 }, // texels (of a 128-texel texture): the medium and broad scales, and the hollow's neighbourhood
  kinds: {
    // what is laid and built: joints sunk and faces proud
    cobble: { strength: 1, depth: 2.2, range: 0.9, cavity: 0.5, floor: 0.6, bevel: 1.5, scales: [1, 0.35, 0.2], invert: false, deep: 0.06, pool: 1 },
    stone: { strength: 0.8, depth: 1.8, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.05, pool: 1 },
    slab: { strength: 1, depth: 2.8, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.045, pool: 1 },
    brick: { strength: 0.9, depth: 2, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.055, pool: 1 }, // (its joints lie at a quarter of the form, not at its floor as the stone's do: 5.5 cm sinks them as deep as those, 4.4; 3.5 cm sank them 2.8 in bricks half a metre long)
    rock: { strength: 0.9, depth: 3.3, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1.5, scales: [1, 0.5, 0.35], invert: false, deep: 0.08, pool: 1 },
    tile: { strength: 0.7, depth: 1.2, range: 0.7, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.25, 0.1], invert: false, deep: 0.014, pool: 1 },
    plaster: { strength: 0.6, depth: 1.4, range: 0.6, cavity: 0.35, floor: 0.65, bevel: 1, scales: [1, 0.3, 0.15], invert: false, deep: 0.022 }, // (2026-12-23: down to its laths)
    // wood: planks, boards and slates lapped or butted, their grain left to the colour
    wood: { strength: 0.6, depth: 1, range: 0.6, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.3, 0.1], invert: false, deep: 0.014, pool: 0.6 },
    joinery: { strength: 0.45, depth: 0.7, range: 0.5, cavity: 0.3, floor: 0.7, bevel: 0.75, scales: [1, 0.3, 0.1], invert: false, deep: 0.004 }, // (2026-12-31: a door's paint and grain; its panels are built)
    bark: { strength: 0.9, depth: 2, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.05 }, // (2026-12-22: a tree's: its plates, and the furrows between them; a limb under half a metre through has less of it, displaceMesh.ts `GIRTH`)
    clapboard: { strength: 0.8, depth: 2.5, range: 0.9, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.3, 0.1], invert: false, deep: 0.028 },
    shingle: { strength: 0.8, depth: 2.2, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 0.75, scales: [1, 0.3, 0.15], invert: false, deep: 0.03 },
    panel: { strength: 0.8, depth: 1.8, range: 0.9, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.35, 0.2], invert: false, deep: 0.022, pool: 0.6 },
    parquet: { strength: 0.5, depth: 0.8, range: 0.5, cavity: 0.25, floor: 0.75, bevel: 0.75, scales: [1, 0.2, 0.1], invert: false, deep: 0.006, pool: 0.6 },
    libraryCrest: { strength: 0.6, depth: 1, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.6, scales: [1, 0.2, 0.05], invert: false, deep: 0.012 },
    libraryRunner: { strength: 0.35, depth: 0.6, range: 0.4, cavity: 0.2, floor: 0.8, bevel: 0.5, scales: [1, 0.15, 0.05], invert: false, deep: 0 }, // (a pile of 4 mm is less than a texel: no depth of its own)
    // the ground: soft, broad, gentle
    dirt: { strength: 0.6, depth: 1.4, range: 0.45, cavity: 0.3, floor: 0.7, bevel: 2, scales: [1, 0.35, 0.2], invert: false, deep: 0.03, pool: 0.6 },
    grass: { strength: 0.5, depth: 1.6, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.75, scales: [1, 0.4, 0.25], invert: false, deep: 0.035, pool: 0.35 },
    mud: { strength: 0.5, depth: 1.4, range: 0.45, cavity: 0.3, floor: 0.7, bevel: 2, scales: [1, 0.4, 0.25], invert: false, deep: 0.03, pool: 1 },
    rot: { strength: 0.5, depth: 1.2, range: 0.45, cavity: 0.3, floor: 0.7, bevel: 1.5, scales: [1, 0.35, 0.2], invert: false, deep: 0.025, pool: 0.5 },
    sand: { strength: 0.5, depth: 1, range: 0.35, cavity: 0.15, floor: 0.85, bevel: 2, scales: [0.6, 0.5, 0.4], invert: false, deep: 0.02 },
    snow: { strength: 0.4, depth: 1.2, range: 0.35, cavity: 0.15, floor: 0.85, bevel: 2.5, scales: [0.5, 0.5, 0.5], invert: false, deep: 0.03 },
    gravel: { strength: 0.8, depth: 2, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.15], invert: false, deep: 0.045, pool: 0.4 },
    leaves: { strength: 0.6, depth: 1.2, range: 0.7, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.3, 0.1], invert: false, deep: 0.03, pool: 0.3 },
    flesh: { strength: 0.5, depth: 1.6, range: 0.5, cavity: 0.3, floor: 0.7, bevel: 1.5, scales: [1, 0.4, 0.25], invert: false, deep: 0.03, pool: 1 },
    // 2026-12-23: one stone, bone, and what one place alone is built of (render/texturePlaces.ts)
    hewn: { strength: 0.8, depth: 1.8, range: 0.8, cavity: 0.35, floor: 0.65, bevel: 1, scales: [1, 0.45, 0.3], invert: false, deep: 0.022, pool: 0.5 },
    bone: { strength: 0.6, depth: 1.4, range: 0.7, cavity: 0.35, floor: 0.65, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.012 },
    rubble: { strength: 1, depth: 2.6, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1.25, scales: [1, 0.4, 0.25], invert: false, deep: 0.08, pool: 1 },
    basalt: { strength: 0.9, depth: 2.2, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 0.75, scales: [1, 0.35, 0.2], invert: false, deep: 0.05, pool: 1 },
    octa: { strength: 1, depth: 2.4, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.045, pool: 1 },
    rosette: { strength: 1, depth: 2, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 0.75, scales: [1, 0.35, 0.2], invert: false, deep: 0.03, pool: 1 },
    keyed: { strength: 1, depth: 2.2, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 0.75, scales: [1, 0.35, 0.2], invert: false, deep: 0.035, pool: 1 },
    wrack: { strength: 1, depth: 2.4, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 1.25, scales: [1, 0.4, 0.25], invert: false, deep: 0.06, pool: 1 },
    elder: { strength: 1, depth: 2.4, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 0.75, scales: [1, 0.35, 0.2], invert: false, deep: 0.045 },
    frieze: { strength: 1, depth: 2.4, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 0.75, scales: [1, 0.35, 0.2], invert: false, deep: 0.05 },
    onyx: { strength: 0.5, depth: 1.2, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.75, scales: [1, 0.25, 0.1], invert: false, deep: 0.02 },
    drowned: { strength: 1, depth: 2.6, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1, scales: [1, 0.4, 0.25], invert: false, deep: 0.075, pool: 1 },
    obsidian: { strength: 1, depth: 2.2, range: 0.9, cavity: 0.25, floor: 0.7, bevel: 1, scales: [1, 0.5, 0.35], invert: false, deep: 0.05, pool: 0.5 },
    mycel: { strength: 1, depth: 2.6, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1, scales: [1, 0.4, 0.25], invert: false, deep: 0.06 },
    paper: { strength: 0.4, depth: 0.9, range: 0.5, cavity: 0.2, floor: 0.75, bevel: 0.75, scales: [1, 0.3, 0.15], invert: false, deep: 0.008 },
    boards: { strength: 0.8, depth: 1.8, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 0.75, scales: [1, 0.35, 0.15], invert: false, deep: 0.03 },
    marble: { strength: 0.4, depth: 0.9, range: 0.5, cavity: 0.25, floor: 0.75, bevel: 0.75, scales: [1, 0.25, 0.1], invert: false, deep: 0.012 },
    tomette: { strength: 0.8, depth: 1.4, range: 0.8, cavity: 0.35, floor: 0.65, bevel: 0.75, scales: [1, 0.3, 0.15], invert: false, deep: 0.014, pool: 1 },
    encaustic: { strength: 0.6, depth: 1, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.75, scales: [1, 0.25, 0.1], invert: false, deep: 0.01, pool: 1 },
    mosaic: { strength: 0.5, depth: 0.9, range: 0.6, cavity: 0.3, floor: 0.7, bevel: 0.5, scales: [1, 0.25, 0.1], invert: false, deep: 0.008, pool: 1 },
    starstone: { strength: 1, depth: 2, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 1, scales: [1, 0.5, 0.3], invert: false, deep: 0.035, pool: 0.5 },
    // 2026-12-23: the far realms' open land and the towns' roads (render/textureGroundFar.ts)
    flag: { strength: 0.9, depth: 2.4, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.045, pool: 1 },
    cyclops: { strength: 1, depth: 2.6, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 1.25, scales: [1, 0.4, 0.25], invert: false, deep: 0.09, pool: 1 },
    lattice: { strength: 0.8, depth: 2.2, range: 0.9, cavity: 0.35, floor: 0.6, bevel: 0.75, scales: [1, 0.3, 0.15], invert: false, deep: 0.03, pool: 1 },
    lava: { strength: 0.9, depth: 2.2, range: 0.9, cavity: 0.4, floor: 0.6, bevel: 1.5, scales: [1, 0.4, 0.25], invert: false, deep: 0.06, pool: 1 },
    fungus: { strength: 0.8, depth: 2, range: 0.8, cavity: 0.4, floor: 0.6, bevel: 1, scales: [1, 0.35, 0.2], invert: false, deep: 0.05, pool: 0.5 },
    sinew: { strength: 0.7, depth: 1.8, range: 0.7, cavity: 0.35, floor: 0.65, bevel: 1.25, scales: [1, 0.4, 0.25], invert: false, deep: 0.035, pool: 1 },
    mere: { strength: 0.25, depth: 0.8, range: 0.3, cavity: 0.1, floor: 0.9, bevel: 2, scales: [0.6, 0.5, 0.4], invert: false, deep: 0 }, // (water: its rings catch the light and nothing of it is sunk)
    crag: { strength: 1, depth: 2.6, range: 0.9, cavity: 0.45, floor: 0.6, bevel: 1.25, scales: [1, 0.5, 0.3], invert: false, deep: 0.09, pool: 1 },
    setts: { strength: 1, depth: 2.2, range: 0.9, cavity: 0.5, floor: 0.6, bevel: 1.25, scales: [1, 0.35, 0.2], invert: false, deep: 0.05, pool: 1 },
    // none for hide, water and cloth: a horse's coat, the water's own surface and a figure's cloth are not this work's (docs/SURFACE_MAPS.md)
    ...scanned,
  } as Partial<Record<TextureKind, ReliefTune>>,
};
