/**
 * What hangs in the air of the rooms of the University Library, the Witch House, Sentinel Hill, Y'ha-nthlei, Curwen's catacombs (2026-12-12; data/roomAir.ts has the type, world/roomAir.ts
 * places them, render/courtLife.ts lets them go): by 'dungeon' (every room of it that has none of its own) or 'dungeon/room'. Data only.
 */

import type { RoomAir } from '../roomAir';

/** Dust in a still room's air, sinking: `rate` a second for every 100 m² of floor. */
const dust = (colour: readonly [number, number, number], rate = 0.5, alpha = 0.22): RoomAir => ({ y: [0.6, 4.2], rate, life: [6, 10], size: [0.025, 0.05], colour, alpha, rise: -0.03, drift: 0.05, shape: 'disc', reach: 30 });

// The Witch House: the violet light at the garret's crushed angle, motes rising in it; the iridescent bubbles drifting before the slant;
// the dust of a house nobody cleans; the rats' eyes at the foot of the cellar's walls.
const WITCH: Readonly<Record<string, readonly RoomAir[]>> = {
  witch_house: [
    dust([0.62, 0.58, 0.5], 0.45),
    { kinds: ['corridor', 'hall', 'pit', 'well'], not: ['garret', 'landing', 'lodgers', 'dombrowski', 'closet', 'hallway', 'parlour', 'kitchen', 'pantry'], y: [0.08, 0.3], rate: 0.5, life: [1.4, 3.2], size: [0.03, 0.04], colour: [0.8, 0.32, 0.18], alpha: 0.75, shape: 'eye', glow: true, hold: 0.8, reach: 22 }, // eyes low in the cellar's dark
  ],
  'witch_house/garret': [
    dust([0.6, 0.56, 0.6], 0.35),
    { at: [-22, 19.0], to: [22, 19.0], y: [3.5, 4.3], rate: 6, life: [3, 5.5], size: [0.03, 0.07], colour: [0.66, 0.42, 0.95], end: [0.36, 0.2, 0.6], alpha: 0.7, rise: 0.12, drift: 0.12, flow: { x: 0, z: -0.12 }, shape: 'spark', glow: true, reach: 50 }, // the violet off the seam, drifting into the room
    { at: [-4, 14.5], r: 9, y: [3.6, 5.2], rate: 1.6, life: [4, 7], size: [0.08, 0.16], colour: [0.6, 0.5, 0.8], end: [0.4, 0.6, 0.6], alpha: 0.45, rise: 0.05, drift: 0.12, shape: 'bubble', glow: true, reach: 50 }, // the spheroid bubbles
    { at: [-20, 22.6], to: [20, 22.6], y: [0.05, 0.2], rate: 0.8, life: [1.6, 3], size: [0.03, 0.04], colour: [0.75, 0.3, 0.2], alpha: 0.7, shape: 'eye', glow: true, hold: 0.9, reach: 40 }, // Brown Jenkin's, at the slant's foot
  ],
  'witch_house/closet': [dust([0.6, 0.56, 0.5], 0.6), { y: [0.4, 2.6], rate: 0.6, life: [3, 5], size: [0.03, 0.05], colour: [0.6, 0.4, 0.9], alpha: 0.5, rise: 0.06, drift: 0.05, shape: 'spark', glow: true, reach: 20 }],
  'witch_house/burrow': [{ y: [0.05, 0.4], rate: 1.2, life: [1.4, 3], size: [0.03, 0.04], colour: [0.75, 0.3, 0.2], alpha: 0.75, shape: 'eye', glow: true, hold: 0.8, reach: 20 }, { y: [0.1, 1.2], rate: 0.5, life: [3, 5], size: [0.03, 0.05], colour: [0.6, 0.4, 0.9], alpha: 0.5, rise: 0.05, shape: 'spark', glow: true, reach: 20 }],
};

// The Library: the dust of paper turning in the lamplight; below, the damp of the sub-basement dripping.
const LIBRARY: Readonly<Record<string, readonly RoomAir[]>> = {
  library: [dust([0.78, 0.72, 0.58], 0.4, 0.2), { kinds: ['pit', 'well'], y: [5.2, 5.6], rate: 0.25, life: [1, 1.6], size: [0.02, 0.03], colour: [0.6, 0.62, 0.62], alpha: 0.5, gravity: 4, shape: 'streak', reach: 24 }],
  'library/reading': [dust([0.8, 0.74, 0.6], 0.5, 0.24), { at: [-4.4, 6.6], r: 1.2, y: [1.4, 4.4], rate: 1.2, life: [4, 7], size: [0.025, 0.05], colour: [0.7, 0.74, 0.82], alpha: 0.3, drift: 0.12, flow: { x: 0, z: -0.25 }, shape: 'disc', reach: 26 }], // the night through the broken window
  'library/restricted': [dust([0.74, 0.7, 0.58], 0.35, 0.2), { at: [-3, 2], r: 1.0, y: [1.2, 2.6], rate: 0.8, life: [3, 5], size: [0.02, 0.04], colour: [0.7, 0.66, 0.5], alpha: 0.35, rise: 0.04, shape: 'disc', glow: true, reach: 20 }], // motes over the Necronomicon under its lamp
};

// Sentinel Hill: the wind off the round hills carrying leaves and ash; on the summit the May-Eve fire's sparks and smoke going up into
// the storm, and the fires' ash blown over the crown.
const SENTINEL: Readonly<Record<string, readonly RoomAir[]>> = {
  sentinel_hill: [{ y: [0.3, 3], rate: 0.5, life: [4, 7], size: [0.05, 0.09], colour: [0.42, 0.34, 0.22], alpha: 0.5, drift: 0.6, flow: { x: 0.8, z: 0.3 }, gravity: 0.15, shape: 'petal', spin: 2, reach: 30 }],
  'sentinel_hill/summit': [
    { at: [-15.7, 13.6], r: 1.2, y: [1.5, 3.2], rate: 9, life: [2, 4], size: [0.04, 0.08], colour: [1, 0.66, 0.3], end: [0.8, 0.2, 0.06], alpha: 0.9, rise: 2.2, drift: 0.5, flow: { x: 0.5, z: 0.2 }, shape: 'spark', glow: true, reach: 70 }, // the pyre's sparks
    { at: [-15.7, 13.6], r: 1.4, y: [3, 5], rate: 2.4, life: [6, 10], size: [1.6, 3.2], grow: 2.2, colour: [0.22, 0.2, 0.2], alpha: 0.3, rise: 1.4, drift: 0.3, flow: { x: 0.6, z: 0.2 }, shape: 'wisp', reach: 90 }, // its smoke up into the storm
    { y: [0.2, 2.5], rate: 0.12, life: [5, 8], size: [0.04, 0.07], colour: [0.4, 0.38, 0.36], alpha: 0.4, drift: 0.8, flow: { x: 1.1, z: 0.4 }, gravity: 0.1, shape: 'disc', reach: 50 }, // the old fires' ash blown over the crown
  ],
};

// Y'ha-nthlei: under the water. Bubbles going up, the deep's motes glowing and drifting on the slow current; on the temple floor
// bubbles in columns from the coral, and the motes thick before the palace.
const YHANTHLEI: Readonly<Record<string, readonly RoomAir[]>> = {
  yhanthlei: [
    { y: [0.1, 1], rate: 0.6, life: [3, 5], size: [0.04, 0.09], colour: [0.6, 0.8, 0.8], alpha: 0.45, rise: 0.8, drift: 0.08, shape: 'bubble', reach: 26 },
    { y: [0.5, 4.5], rate: 0.8, life: [5, 9], size: [0.025, 0.05], colour: [0.32, 0.66, 0.62], alpha: 0.6, drift: 0.12, flow: { x: 0.1, z: 0.05 }, shape: 'disc', glow: true, reach: 26 },
  ],
  'yhanthlei/temple': [
    { y: [0.1, 1.5], rate: 0.25, life: [4, 7], size: [0.05, 0.12], colour: [0.62, 0.82, 0.82], alpha: 0.5, rise: 1.0, drift: 0.1, shape: 'bubble', reach: 60 },
    { y: [0.5, 9], rate: 0.5, life: [6, 11], size: [0.03, 0.06], colour: [0.34, 0.7, 0.66], alpha: 0.65, drift: 0.15, flow: { x: 0.15, z: -0.05 }, shape: 'disc', glow: true, reach: 60 },
    { at: [-20, 21], to: [20, 21], y: [1, 10], rate: 5, life: [5, 9], size: [0.03, 0.07], colour: [0.36, 0.72, 0.7], alpha: 0.7, rise: 0.15, drift: 0.2, shape: 'disc', glow: true, reach: 70 }, // before the palace's lit doors
  ],
};

// Curwen's catacombs: the nitre's dust and drips; in the laboratory the censers' smoke and a thin greenish breath off the kylix; over the
// pits the foul air coming up out of the wells.
const CURWEN: Readonly<Record<string, readonly RoomAir[]>> = {
  curwen_catacombs: [dust([0.78, 0.78, 0.74], 0.35, 0.18), { y: [5.3, 5.6], rate: 0.2, life: [1, 1.6], size: [0.02, 0.03], colour: [0.78, 0.8, 0.76], alpha: 0.45, gravity: 4, shape: 'streak', reach: 24 }],
  'curwen_catacombs/laboratory': [
    dust([0.76, 0.76, 0.72], 0.25, 0.16),
    { at: [20.2, 5.5], r: 0.25, y: [1.5, 1.7], rate: 1.6, life: [3, 5], size: [0.2, 0.4], grow: 1.6, colour: [0.46, 0.52, 0.36], alpha: 0.28, rise: 0.25, drift: 0.05, shape: 'wisp', glow: true, reach: 50 }, // off the kylix
    { at: [19.2, 5.5], r: 3, y: [3.6, 3.9], rate: 1.4, life: [5, 8], size: [0.4, 0.9], grow: 1.8, colour: [0.4, 0.38, 0.36], alpha: 0.2, rise: 0.25, drift: 0.1, shape: 'wisp', reach: 50 }, // the censers' smoke
    { at: [21.4, 2.6], r: 0.3, y: [1.7, 2], rate: 1.5, life: [1.2, 2.2], size: [0.03, 0.06], colour: [1, 0.66, 0.3], end: [0.7, 0.2, 0.05], alpha: 0.85, rise: 1.4, drift: 0.3, shape: 'spark', glow: true, reach: 50 }, // the braziers' sparks
    { at: [21.4, 8.4], r: 0.3, y: [1.7, 2], rate: 1.5, life: [1.2, 2.2], size: [0.03, 0.06], colour: [1, 0.66, 0.3], end: [0.7, 0.2, 0.05], alpha: 0.85, rise: 1.4, drift: 0.3, shape: 'spark', glow: true, reach: 50 }, // the braziers' sparks
  ],
  'curwen_catacombs/pits': [{ r: 3.5, y: [-1.5, 0.2], rate: 1.4, life: [5, 8], size: [0.8, 1.6], grow: 1.6, colour: [0.36, 0.38, 0.32], alpha: 0.22, rise: 0.35, drift: 0.12, shape: 'wisp', reach: 30 }],
};

// (the demo keeps the Library and the Witch House alone: the rest is left out of its bundle, docs/DEMO_BUILD.md)
export const AIR: Readonly<Record<string, readonly RoomAir[]>> = __DEMO__ ? { ...LIBRARY, ...WITCH } : { ...LIBRARY, ...WITCH, ...SENTINEL, ...YHANTHLEI, ...CURWEN };
