/**
 * What the furniture of a dungeon's rooms sounds of (2026-12-29; docs/PLACE_SOUND.md, "What stands along the walls"). The places' tables
 * (data/places/) say what is heard of the pieces a room was given by hand; most rooms have none, but their walls are lined with casks,
 * coffins, cases and chains (data/dungeonLooks.ts `items`), and every one has a roof. Seldom, and softly, one of those near the
 * investigator settles, ticks or stirs, where it is drawn (render/standing.ts). Data only.
 */

import type { RoofDress, WallItem } from './dungeonLooks';
import type { PlaceSoundId } from './placeSets';
import type { Matter, Range } from './placeSound';

export interface Stir {
  readonly id: PlaceSoundId;
  readonly gain?: number;
  readonly pitch?: Range;
}

const SETTLES: Range = [0.86, 1.08];

/** By what stands there. */
export const ITEM_STIRS: Readonly<Record<WallItem, Stir>> = {
  shelves: { id: 'shared/wood_creak', gain: 0.8, pitch: [1, 1.2] },
  crate: { id: 'shared/wood_creak', gain: 0.7, pitch: [0.8, 0.95] },
  barrel: { id: 'shared/cask_creak', pitch: SETTLES },
  coffin: { id: 'shared/coffin_tick', pitch: SETTLES },
  statue: { id: 'shared/stone_settle', gain: 0.7, pitch: [1, 1.15] },
  stele: { id: 'shared/stone_settle', gain: 0.8, pitch: SETTLES },
  pew: { id: 'shared/wood_creak', pitch: [0.85, 1] },
  growth: { id: 'shared/fungus', pitch: SETTLES },
  coral: { id: 'shared/weed_slap', gain: 0.6, pitch: SETTLES },
  rubble: { id: 'shared/grit', gain: 0.8, pitch: SETTLES },
  bones: { id: 'shared/bones_shift', pitch: SETTLES },
  lectern: { id: 'shared/paper_flutter', gain: 0.7, pitch: SETTLES },
  ossuary: { id: 'shared/bones_shift', gain: 0.8, pitch: [0.8, 0.95] },
  apparatus: { id: 'shared/bottle_clink', gain: 0.6, pitch: SETTLES },
  cases: { id: 'shared/pipe_knock', gain: 0.6, pitch: [1.15, 1.35] }, // (the archives' cases of rustless metal)
  idol: { id: 'shared/stone_settle', gain: 0.8, pitch: [0.8, 0.92] },
  nets: { id: 'shared/rope_creak', gain: 0.8, pitch: SETTLES },
  pipes: { id: 'shared/pipe_knock', pitch: SETTLES },
  specimens: { id: 'shared/bottle_clink', gain: 0.7, pitch: [0.85, 1] },
  slab: { id: 'shared/stone_settle', gain: 0.9, pitch: [0.78, 0.9] },
  cylinders: { id: 'shared/pipe_knock', gain: 0.5, pitch: [1.3, 1.5] },
  chains: { id: 'shared/chain_clink', gain: 0.8, pitch: SETTLES },
  roots: { id: 'shared/branch_creak', gain: 0.8, pitch: [0.8, 0.95] },
  bust: { id: 'shared/stone_settle', gain: 0.5, pitch: [1.1, 1.25] },
};

/** By what hangs under the roof, whatever the room is built of. */
export const ROOF_STIRS: Readonly<Partial<Record<RoofDress, Stir>>> = {
  rafters: { id: 'shared/wood_creak', pitch: [0.75, 0.95] },
  roots: { id: 'shared/branch_creak', gain: 0.8, pitch: [0.75, 0.9] },
  pipes: { id: 'shared/pipe_knock', pitch: [0.85, 1.05] },
};

/** Else by what the place is built of; what has no weight to settle has none. */
export const MATTER_STIRS: Readonly<Partial<Record<Matter, Stir>>> = {
  stone: { id: 'shared/stone_settle', pitch: SETTLES },
  bone: { id: 'shared/stone_settle', pitch: SETTLES },
  crystal: { id: 'shared/stone_settle', pitch: [0.95, 1.15] },
  grit: { id: 'shared/grit', pitch: SETTLES },
  earth: { id: 'shared/grit', gain: 0.9, pitch: [0.75, 0.9] },
  sand: { id: 'shared/grit', pitch: [0.8, 0.95] },
  water: { id: 'shared/stone_settle', gain: 0.8, pitch: [0.75, 0.88] },
  timber: { id: 'shared/wood_creak', pitch: [0.75, 0.95] },
  paper: { id: 'shared/wood_creak', gain: 0.8, pitch: [0.8, 1] },
  glass: { id: 'shared/wood_creak', gain: 0.8, pitch: [0.8, 1] }, // (the rooms full of bottles and jars are timbered houses)
  iron: { id: 'shared/pipe_knock', gain: 0.8, pitch: [0.8, 0.95] },
  ice: { id: 'shared/ice_tick', pitch: SETTLES },
  snow: { id: 'shared/ice_tick', gain: 0.8, pitch: SETTLES },
};

/** How it is played (render/audio/atm/places.ts). */
export const FURNISHING = {
  every: [13, 38] as Range, // seconds between one stir and the next, whichever thing it is
  range: 17, // metres a thing carries
  near: 2.2, // it is not the one at the investigator's elbow: a knock there would pass for a foe's
  roof: 0.35, // how often it is the roof, where something stands along the walls too
  ahead: 5, // metres from the investigator, at most, the roof is heard over
  gain: 0.62,
} as const;
