/**
 * The water's numbers (2026-12-23; docs/WATER.md): the small waves every water wears, how it takes the light, its foam, how thin the mist
 * lies over it, and the rings a wading body leaves. The sea's great waves are world/seaSurface.ts, which the simulation reads too. Data only.
 */

/** The tile of small waves (render/waterWaves.ts), and the four ways it is laid on the water, each its own size, heading and pace, so no repeat shows. */
export const WAVES_MAP = {
  size: 256, // texels a side
  waves: 56, // how many go into it
  span: 3.4, // the steepest slope it holds, in its own mean slopes
  lace: [9, 21] as const, // the foam's bubbles across the tile, great and small
} as const;

export interface WaveLayer {
  size: number; // metres the tile covers
  turn: number; // radians the tile is turned by
  slide: readonly [number, number]; // m/s it travels, in its own frame
  slope: number; // the mean slope it gives the water in a light air
}
export const WAVE_LAYERS: readonly WaveLayer[] = [
  { size: 34, turn: 0.35, slide: [0.95, 0.12], slope: 0.072 },
  { size: 13, turn: -0.5, slide: [0.62, -0.2], slope: 0.086 },
  { size: 9.7, turn: 1.25, slide: [0.5, 0.16], slope: 0.07 },
  { size: 3.9, turn: 0.1, slide: [0.36, 0.1], slope: 0.064 },
];

/** How water takes the light. */
export const WATER_LIGHT = {
  still: 0.0011, // the least spread of slopes a light is thrown back by: how small its image is on flat water
  gone: [0.018, 0.13] as const, // a layer's waves are lost to the eye as a pixel covers this share of its tile; what is lost widens the glitter instead
  moon: 6.5, // the moon's glitter
  flash: [0.25, 1.7] as const, // lightning: the ambient light past which the water takes no more of it in full, and how firmly it is held (it went white)
  lamp: 1.6, // the lamps' and the lantern's
  pale: 0.85, // the share of its colour the moon's glitter loses: a realm's tinted moonlight, thrown back bright over blue water, landed on an anomaly's mint and pink (tests/waterGlint.test.ts); the realm's grade tints it again
  most: [1.05, 2.3] as const, // no glitter is brighter than this: the moon's just past white, so it keeps its colour, a lamp's well past it (it blooms)
  smear: 0.42, // how far a rough surface draws what it mirrors out toward the eye
  sheen: [0.84, 0.92, 0.95] as const, // what the water takes from what it mirrors
} as const;

/**
 * The air over the open sea (2026-12-31; docs/HORIZON.md). It was the land's, which hides everything by 132 m: there was no sea to be seen past that, and no
 * horizon to it. Over water it is thinner, and beyond the world's reach the far air's (data/farLooks.ts), so the sea runs out to its own edge.
 */
export const SEA_AIR = {
  edge: 0.42, // the share of the water the haze takes at the world's edge (RENDER.far's), in a sound mind
  weather: 0.4, // and more under a closed sky
  beyond: 2.2, // × the far air's thickness, past there (it lies low, where that is thickest)
  swell: 0.012, // the spread of slopes the great waves give the far water, which are not drawn there
} as const;

/** The mist over water (render/waterMap.ts, shaders/fog.ts): it lay at its full depth in every basin and hid the water in it. */
export const WATER_MIST = {
  cells: 96, // a side of the map of where water lies
  cell: 2.5, // metres
  step: 7.5, // metres the investigator goes before it is laid again
  low: 0.05, // the share of the low mist that lies over open water
  bank: 0.16, // and of the rolling banks'
  deck: 0.22, // and of the ceiling of cloud (2026-12-31, asked: "Dramatically Improve the visuals of the things seen at the horizon"): it closed like a lid over the sea, and what stands out there was behind it
  shore: [0.02, 0.8] as const, // metres of water from which it thins, and by which it is as thin as it gets
  cliff: [1.5, 4] as const, // metres under the land beside it from which the rock at the water is as the water is, and by which it is wholly so
  beside: 3, // cells of the map: how near that land is
  foot: 5, // cells: and how near the water
} as const;

/** Inland water: pools, rivers, what stands in a room, a flood. */
export const SHEET = {
  stir: 0.45, // its small waves against the open sea's
  phase: 0.3, // how often a second the current's picture begins again (two of them, crossfaded)
  murk: 2.6, // how quickly it hides its bed, by the metre
  drift: [0.12, 0.4] as readonly [number, number], // how fast the light in it goes along, in its own patches (4.3 m) a second: in still water, and more by the m/s of its current
  mirror: 24, // metres from its edge the eye may be for the world to be mirrored in it
  rush: 1.1, // the foam a current draws out along it, by the m/s
} as const;

/** The breaking wave of a tidal surge (shaders/surge.ts). */
export const SURGE = {
  deep: [0.16, 0.3, 0.34] as const, // its colour at its foot
  thin: [0.42, 0.72, 0.74] as const, // and at its lip, where light comes through it
  glow: 0.34, // the light it gives of itself: it is dodged by sight
  climb: 2.4, // m/s the water is drawn up its face
} as const;

/** The rings a body leaves in the water it wades (render/wading.ts). */
export const WADING = {
  every: 0.62, // metres between two rings
  apart: 0.3, // and seconds, at the least
  still: 2.4, // seconds between two while it stands
  bodies: 5, // the nearest that ring it
  reach: 30, // metres from the investigator
  strength: 0.34,
  deepest: 1.5, // metres its feet may be under the surface
} as const;
