/**
 * How the dungeons' traps look and move (2026-12-31): the numbers of render/traps/. What they do is data/levelTuning.ts `TRAP`; what each is made of,
 * data/dungeonTraps.ts `form`. Metres and seconds, unless said. Data only.
 */

/** A plate in its floor (render/traps/plates.ts): next to nothing to see, and always something. */
export const PLATE_LOOK = {
  /** How much of the floor's own tone a bed keeps: a shade off, by what is seen over it. */
  tone: { slab: 0.93, parquet: 0.94, mud: 0.9, cobble: 0.92, wood: 0.9, wrack: 0.9, rug: 0.88, other: 0.92 } as Readonly<Record<string, number>>,
  /** A stone of the floor: the open joint about it, how low it lies in it, how deep its sides are seen, and the hole under it. */
  cut: { joint: 0.011, low: 0.005, lip: 0.07, deep: 0.17 },
  /** A floor that gives: how far past the bed it bends, the share of the bed that goes down flat, the cells it is cut in to bend, how hollow it lies, and how much darker it is where it has worked loose about the edge. */
  soft: { rim: 0.32, flat: 0.72, cell: 0.1, worn: { mud: 0.22, cobble: 0.3, wood: 0.2, wrack: 0.22, rug: 0.4, other: 0.2 } as Readonly<Record<string, number>>, low: { mud: 0.02, cobble: 0.016, wood: 0.012, wrack: 0.018, rug: 0.022, other: 0.015 } as Readonly<Record<string, number>> },
  /** Pressed: how deep, how long it takes, how far it leans to the foot; and the way it comes back, a little lower than it lay. */
  press: { deep: 0.055, spiked: 0.022, down: 0.07, up: 1.1, stays: 0.012, lean: 0.03 },
} as const;

/** What a floor or a wall comes off as, by what it is made of: display sRGB, as lit by white light. */
export const DUST: Readonly<Record<string, readonly [number, number, number]>> = {
  slab: [0.5, 0.48, 0.44], stone: [0.5, 0.48, 0.44], hewn: [0.5, 0.48, 0.44], parquet: [0.46, 0.38, 0.29], wood: [0.44, 0.36, 0.27], boards: [0.44, 0.36, 0.27], panel: [0.44, 0.36, 0.27], mud: [0.34, 0.27, 0.2], rock: [0.42, 0.4, 0.37], rubble: [0.46, 0.43, 0.39],
  cobble: [0.4, 0.37, 0.33], brick: [0.5, 0.35, 0.28], wrack: [0.32, 0.38, 0.33], drowned: [0.34, 0.4, 0.37], keyed: [0.44, 0.45, 0.48], frieze: [0.44, 0.45, 0.48], marble: [0.66, 0.65, 0.62], mosaic: [0.62, 0.6, 0.56], onyx: [0.4, 0.39, 0.44], octa: [0.36, 0.37, 0.38],
  basalt: [0.33, 0.34, 0.36], rosette: [0.5, 0.53, 0.55], elder: [0.5, 0.53, 0.55], cyclops: [0.33, 0.39, 0.36], fungus: [0.5, 0.42, 0.47], mycel: [0.5, 0.42, 0.47], obsidian: [0.3, 0.28, 0.34], encaustic: [0.5, 0.42, 0.36], tomette: [0.52, 0.38, 0.31], plaster: [0.62, 0.59, 0.54], other: [0.46, 0.43, 0.39],
};

/** What stands under a floor (render/traps/spikes.ts): how many a side and what share is missing, how tall and thick, the hole each comes through, how late the last is (frames), how long they take to rise (frames), and the light of their own. */
export const SPIKE_LOOK = {
  /** What is shaken up out of the holes as it warns: grains and puffs a second, how large a grain is, how much of them shows where there is no light. */
  shaken: { grains: 60, puffs: 14, size: 0.042, caught: 0.95 },
  nails: { across: 7, missing: 0.16, tall: [0.24, 0.66], thick: 0.026, hole: 0.03, late: 3, rise: 3, glow: 0.32 },
  coral: { across: 5, missing: 0.14, tall: [0.34, 0.74], thick: 0.048, hole: 0.042, late: 4, rise: 5, glow: 0.14 },
  crystals: { across: 5, missing: 0.24, tall: [0.4, 0.86], thick: 0.072, hole: 0.045, late: 2, rise: 3, glow: 0.16 },
  stakes: { across: 5, missing: 0.2, tall: [0.42, 0.84], thick: 0.042, hole: 0.04, late: 4, rise: 4, glow: 0.2 },
} as const;

/** What looses bolts from a wall (render/traps/darts.ts): how soon in its warning the mouth is open (a share of it), how far its volley strays (metres; what it strikes does not), how long what struck the wall trembles (seconds), how broad the air it parts (metres) and how much of that shows with no light on it; and when in its warning a point of steel in there catches the light (shares of it), and how large (metres). */
export const DART_LOOK = { open: 0.45, stray: 0.07, tremble: 0.5, recoil: 0.09, wake: 0.08, caught: 1, glints: [0.45, 0.8], glint: 0.3 } as const;
