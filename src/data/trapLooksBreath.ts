/**
 * How the traps that breathe, burn and roll in look and move (2026-12-31): the numbers of render/traps/jets.ts, vents.ts and tides.ts. What they do is
 * data/levelTuning.ts `TRAP`; what each is made of, data/dungeonTraps.ts `form`. Metres and seconds, unless said; colours display sRGB. Data only.
 */

type Rgb3 = readonly [number, number, number];

/** A vent's cloud (render/traps/vapour.ts), by its form. */
export interface VapourLook {
  high: number; // metres it stands, but for what rises out of it
  tall: number; // and the most that anything of it does
  thick: number; // how much a metre of its heart hides
  size: number; // metres across one of its billows
  ragged: number; // how far they break its edge
  crisp: number; // how sharp that edge is
  opens: number; // seconds until it lies as wide as it is felt
  goes: number; // seconds it takes to be gone after
  edge: Rgb3; // its colour where it is thin...
  heart: Rgb3; // ...and thick
  glow: Rgb3; // the light it gives of itself
}
export const VAPOUR: Readonly<Record<'fissure' | 'jar' | 'fungi' | 'bog' | 'nitre', VapourLook>> = {
  fissure: { high: 0.95, tall: 1.7, thick: 3.4, size: 0.62, ragged: 0.6, crisp: 2.2, opens: 0.5, goes: 1.1, edge: [0.46, 0.38, 0.56], heart: [0.07, 0.05, 0.1], glow: [0.05, 0.02, 0.09] },
  jar: { high: 0.8, tall: 2.1, thick: 2, size: 0.5, ragged: 0.6, crisp: 1.5, opens: 0.45, goes: 1.2, edge: [0.62, 0.68, 0.76], heart: [0.4, 0.46, 0.56], glow: [0, 0, 0] },
  fungi: { high: 1.05, tall: 1.9, thick: 1.7, size: 0.55, ragged: 0.62, crisp: 2.6, opens: 0.4, goes: 1.2, edge: [0.72, 0.66, 0.4], heart: [0.42, 0.34, 0.2], glow: [0.03, 0.035, 0.01] },
  bog: { high: 0.72, tall: 1.3, thick: 2.1, size: 0.8, ragged: 0.55, crisp: 1.6, opens: 0.55, goes: 1.4, edge: [0.56, 0.6, 0.34], heart: [0.27, 0.31, 0.15], glow: [0.012, 0.03, 0.02] },
  nitre: { high: 0.6, tall: 2.7, thick: 1.7, size: 0.58, ragged: 0.55, crisp: 1.5, opens: 0.5, goes: 1.3, edge: [0.74, 0.72, 0.54], heart: [0.5, 0.48, 0.34], glow: [0.05, 0.05, 0.025] },
};

/** What each comes out of (render/traps/ventModels.ts). */
export const VENT_LOOK = {
  /** The crack: how long and wide, how high its lips stand and how far they run down; how far they part, rise and tip as it breathes (radians), and how quickly it does at rest; its ring stones, how many and how tall. */
  fissure: { long: 2.1, wide: 0.15, lip: 0.11, run: 0.36, parts: 0.075, rise: 0.05, lean: 0.12, pace: 1.7, stones: 9, stone: [0.24, 0.52], earth: [0.5, 0.42, 0.34] },
  /** The jars that stand: x, z, and whether it is one of the tall ones; and how much its dust glitters. */
  jar: { stand: [[-0.62, -0.5, 1], [-0.36, -0.72, 0], [-0.02, -0.78, 1], [0.3, -0.66, 1], [-0.8, -0.14, 0], [0.58, -0.44, 0]], glitter: 2.5 },
  /** The puff-balls: x, z, how big, and how many rays it has if it is an earth-star; how much they swell, and how the light comes through their skins. */
  fungi: { balls: [[0, 0, 0.27, 7], [0.42, 0.2, 0.17, 6], [-0.38, 0.28, 0.19, 0], [-0.3, -0.36, 0.15, 6], [0.24, -0.42, 0.2, 0], [0.62, -0.18, 0.1, 0], [-0.62, -0.06, 0.11, 0], [0.06, 0.52, 0.12, 0]], swell: 0.42, shine: 0.34 },
  /** The pool: how far across from its middle, how tall its reeds stand, how many bubbles it has at once; and the light that wanders in its breath. */
  bog: { pool: 0.95, reed: [0.35, 1.05], bubbles: 13, wisp: [0.62, 0.78, 0.5], power: 0.34, lights: 0.4, caught: 0.9 },
  /** The figure: how large it lies against a man's own size, how thick, and its own light at rest and as it draws breath. */
  nitre: { big: 1.18, high: 0.075, shine: [0.07, 0.3] },
} as const;

/** What throws fire out of a wall (render/traps/jets.ts): how far before the place it begins to hurt its mouth stands, how soon in its warning it is open, how bright its throat, what it throws off a second, how long what is left at its lip burns, where along it the floor is blackened. */
export const JET_LOOK = { stands: 0.3, opens: 0.5, throat: 1.7, billows: 3, sparks: 26, smoke: 5, after: 0.45, scorch: [0.25, 0.6, 0.95], felt: { by: 0.03, reach: 7 }, key: 7_310_000 } as const;

/** What rolls down a room (render/traps/tides.ts): how high its crest stands, how far ahead of the crest its foot is and how far behind its back, seconds it takes to sink when it has come to the end; and its three colours, deep, of its face and of its foam (`across` and `cuts`: into how many it is divided). */
export const TIDE_LOOK = {
  high: 1.35, foot: 0.75, back: 2.6, sinks: 0.7, begins: 1.1, across: 80, cuts: 42,
  undertow: { deep: [0.12, 0.27, 0.27], face: [0.26, 0.55, 0.52], crest: [0.95, 1.05, 1] },
  snow: { near: [0.86, 0.9, 0.96], far: [0.52, 0.6, 0.72], puffs: 1150, flakes: 620, warned: 90 }, // a second
  music: { strings: 5, low: 0.28, gap: 0.24, bow: 0.13, thick: 0.017, hop: 0.2, gut: [0.96, 0.86, 0.6], sheets: 9 },
  felt: { by: 0.035, reach: 7 },
} as const;
