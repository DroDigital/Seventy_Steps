/**
 * What the floor of each open horror's fight is laid with (2026-12-25, asked for: "make them look significantly better in every way"). They were a
 * tiled picture of paving over the land, the same every four metres and with no middle: now each is laid a stone at a time to a plan of its own that
 * goes out from the fight's centre, each stone with its own tone, height and lean, thinning to the ground at its edge. `form` is the plan
 * (render/floors/plans.ts); a place whose ground is ground (the heath's dust, the ravine, the sands, the grove) has none, and Azathoth's floor is
 * its fight's own (render/azathothFloor.ts). Nothing here is walked into: the stones stand a finger's breadth out of the land. Data only.
 */

import type { Vec3 } from './tuning';

/** How a floor is laid: courses in rings; a spiral into the middle; flags of every shape; setts in fans; hexagons; a serpent's scales; courses of blocks; bricks in a herringbone; graves' ledgers in turf; discs of every size; rhombs that never repeat; a pane struck at its middle. */
export type FloorForm = 'rings' | 'spiral' | 'flags' | 'setts' | 'hexes' | 'scales' | 'courses' | 'herringbone' | 'ledgers' | 'discs' | 'rhombs' | 'shards';

export interface CourtFloor {
  form: FloorForm;
  size: number; // metres: a stone, about
  reach: number; // metres past the fight's ring that it goes out to
  tones: readonly [dark: Vec3, pale: Vec3]; // a stone is between them
  accent?: Vec3; // the other stone, where the plan has two
  stone?: 'hewn' | 'rock' | 'obsidian'; // what each is of (hewn)
  joint?: number; // metres (0.05)
  lift?: number; // metres: how unevenly they lie (0.012)
  lean?: number; // how far one is out of level, metres to the metre (0.008)
  lost?: number; // the share that is gone
  bed?: number; // × its dark tone: what the stones are laid in, seen between them and where one is gone (BED; 0: the land's own turf)
}

/** 2026-12-28: a bed is well darker than the stones in it. The land under the floors kept the pale paving it was painted with before there were stones, and shone through their joints like snow and out of each gap like a sheet of paper. */
export const BED = 0.42;

const EARTH: Readonly<Record<string, CourtFloor>> = {
  simon_orne: { form: 'ledgers', size: 2.1, reach: 5, tones: [[0.4, 0.42, 0.46], [0.66, 0.68, 0.7]], lift: 0.02, lean: 0.03, lost: 0.24, bed: 0 }, // the old dead lie under the green: their slabs flush in the turf
  edward_hutchinson: { form: 'setts', size: 0.7, reach: 7, tones: [[0.34, 0.36, 0.42], [0.62, 0.62, 0.64]], accent: [0.8, 0.8, 0.78], joint: 0.045, lost: 0.03 }, // the castle's bailey
  medusa_gorgon: { form: 'herringbone', size: 0.86, reach: 6, tones: [[0.52, 0.38, 0.32], [0.94, 0.66, 0.52]], joint: 0.03, lift: 0.01, lost: 0.1 }, // Riverside's drive of burnt brick
  colossus_pyramids: { form: 'courses', size: 2.6, reach: 9, tones: [[0.33, 0.28, 0.22], [0.55, 0.48, 0.37]], joint: 0.06, lean: 0.012, lost: 0.08 },
  yig: { form: 'scales', size: 1.5, reach: 7, tones: [[0.4, 0.34, 0.26], [0.74, 0.62, 0.44]], accent: [0.3, 0.42, 0.32], lean: 0.035, lost: 0.04 },
  nug: { form: 'hexes', size: 1.15, reach: 8, tones: [[0.36, 0.37, 0.44], [0.7, 0.7, 0.76]], stone: 'rock', joint: 0.07, lift: 0.028, lean: 0.02, lost: 0.03 }, // the heads of basalt columns
  bokrug: { form: 'rings', size: 1.7, reach: 5, tones: [[0.5, 0.58, 0.54], [0.86, 0.9, 0.84]], accent: [0.34, 0.5, 0.42], joint: 0.07, lean: 0.02, lost: 0.2 }, // Sarnath's marble, and Ib's green stone under it
  cthulhu: { form: 'flags', size: 5.8, reach: 16, tones: [[0.32, 0.4, 0.37], [0.7, 0.8, 0.72]], stone: 'rock', joint: 0.16, lift: 0.03, lean: 0.022 },
};

const BEYOND: Readonly<Record<string, CourtFloor>> = {
  other_gods: { form: 'flags', size: 2.8, reach: 8, tones: [[0.17, 0.19, 0.25], [0.34, 0.36, 0.42]], stone: 'rock', joint: 0.1, lift: 0.028, lean: 0.03, lost: 0.05 },
  hastur: { form: 'rings', size: 1.9, reach: 9, tones: [[0.62, 0.58, 0.5], [0.96, 0.9, 0.76]], accent: [0.2, 0.18, 0.22], joint: 0.04, lost: 0.05 }, // an orchestra's marble, pale and black
  zkauba: { form: 'rhombs', size: 1.9, reach: 8, tones: [[0.5, 0.52, 0.58], [0.86, 0.88, 0.94]], accent: [0.86, 0.68, 0.46], joint: 0.05, lean: 0.012, lost: 0.03 },
  daemon_pipers: { form: 'shards', size: 2.4, reach: 8, tones: [[0.36, 0.37, 0.33], [0.74, 0.74, 0.62]], stone: 'obsidian', joint: 0.06, lift: 0.024, lean: 0.03 },
  ancient_ones: { form: 'hexes', size: 2.3, reach: 8, tones: [[0.5, 0.5, 0.56], [0.92, 0.9, 0.92]], accent: [0.56, 0.48, 0.36], joint: 0.07, lift: 0.014, lost: 0.03 },
  yog_sothoth: { form: 'discs', size: 3.4, reach: 10, tones: [[0.3, 0.34, 0.38], [0.7, 0.74, 0.76]], accent: [0.6, 0.52, 0.36], stone: 'obsidian', joint: 0.05, lift: 0.02 }, // a congeries of circles
  nyarlathotep: { form: 'spiral', size: 1.9, reach: 9, tones: [[0.36, 0.33, 0.36], [0.66, 0.6, 0.6]], accent: [0.84, 0.66, 0.36], joint: 0.05, lost: 0.02 }, // onyx, and gold that turns in to his feet
};

/** By the arena's first horror. */
export const COURT_FLOORS: Readonly<Record<string, CourtFloor>> = __DEMO__ ? {} : { ...EARTH, ...BEYOND };
