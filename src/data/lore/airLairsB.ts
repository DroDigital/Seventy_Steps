/**
 * What hangs in the air of the rooms of Red Hook's vaults, the old captain's house, the Whateley farmhouse, the Waite house, the sculptor's tower, the Rue d'Auseil (2026-12-12; data/roomAir.ts has the type, world/roomAir.ts
 * places them, render/courtLife.ts lets them go): by 'dungeon' (every room of it that has none of its own) or 'dungeon/room'. Data only.
 */

import type { RoomAir } from '../roomAir';

/** Dust turning slowly in the still air of a shut house, caught only where a light is. */
const dust = (c: readonly [number, number, number], rate = 0.5, o: Partial<RoomAir> = {}): RoomAir => ({ y: [0.4, 4.5], rate, life: [7, 12], size: [0.03, 0.06], colour: c, alpha: 0.32, drift: 0.05, rise: 0.01, shape: 'disc', ...o });
/** Water gathering under a vault and falling. */
const drips = (rate = 0.25, o: Partial<RoomAir> = {}): RoomAir => ({ y: [5.4, 5.8], rate, life: [1.1, 1.6], size: [0.025, 0.04], colour: [0.52, 0.6, 0.62], alpha: 0.55, rise: -3.6, shape: 'streak', ...o });

export const AIR: Readonly<Record<string, readonly RoomAir[]>> = {
  // Red Hook: the damp of the vaults dripping, a sour mist low over the floors, and in the shrine motes of the phosphorescence drifting
  // up from the golden pedestal, and the black canal's breath.
  red_hook_vaults: [
    drips(0.35, { not: ['dance_hall', 'bar'] }),
    { y: [0.1, 0.8], rate: 0.25, life: [6, 9], size: [1.2, 2.2], grow: 1.4, colour: [0.24, 0.26, 0.24], alpha: 0.12, drift: 0.12, shape: 'wisp', not: ['dance_hall', 'bar'] },
    dust([0.62, 0.52, 0.42], 0.45, { kinds: ['hall'] }),
  ],
  'red_hook_vaults/shrine': [
    { at: [0, 19.2], r: 1.0, y: [1.8, 2.2], rate: 2.4, life: [4, 7], size: [0.05, 0.11], colour: [0.72, 0.9, 0.84], end: [0.4, 0.5, 0.7], alpha: 0.7, rise: 0.5, drift: 0.12, shape: 'spark', glow: true },
    { at: [0, 22], to: [0, 14], r: 5, y: [0.1, 0.6], rate: 1.6, life: [6, 10], size: [1.6, 3], grow: 1.3, colour: [0.18, 0.22, 0.24], alpha: 0.14, drift: 0.15, along: [0, -0.1], shape: 'wisp' },
    drips(0.2),
    dust([0.7, 0.6, 0.4], 0.25),
  ],
  'red_hook_vaults/canal': [
    { y: [-2.2, -1.6], rate: 1.2, life: [5, 8], size: [1.4, 2.4], grow: 1.2, colour: [0.2, 0.24, 0.24], alpha: 0.16, drift: 0.2, along: [0.25, 0], shape: 'wisp' },
    drips(0.5),
  ],
  // The Old Man's house: the dust of a captain's long-shut rooms, salt in the air off the harbour.
  old_man_house: [dust([0.7, 0.66, 0.56], 0.55), dust([0.62, 0.7, 0.7], 0.15, { size: [0.02, 0.035], alpha: 0.4, rise: 0.04 })],
  'old_man_house/bottles': [
    dust([0.72, 0.68, 0.56], 0.4),
    { at: [0, 0], r: 6.6, y: [2.8, 4.6], rate: 0.9, life: [5, 8], size: [0.04, 0.07], colour: [0.6, 0.86, 0.64], alpha: 0.5, rise: -0.03, drift: 0.05, shape: 'disc', glow: true }, // the glints off the hanging glass
  ],
  'old_man_house/well_yard': [
    { y: [3.2, 5.4], rate: 0.6, life: [6, 10], size: [0.1, 0.16], colour: [0.36, 0.32, 0.22], end: [0.26, 0.22, 0.16], alpha: 0.6, rise: -0.25, drift: 0.3, spin: 1.2, shape: 'petal' }, // dead leaves off the gnarled trees
    dust([0.66, 0.64, 0.58], 0.3),
  ],
  // The Whateleys': chaff and dust in the barn's light, a foul low haze above, and from the burst gable the storm's cold breath.
  whateley_farm: [
    dust([0.7, 0.62, 0.42], 0.6, { size: [0.03, 0.07] }),
    { y: [0.1, 0.7], rate: 0.18, life: [6, 9], size: [1.2, 2.0], grow: 1.3, colour: [0.24, 0.26, 0.18], alpha: 0.1, drift: 0.1, shape: 'wisp', not: ['yard', 'shed'] },
  ],
  'whateley_farm/barn': [
    { y: [1, 5], rate: 1.2, life: [6, 11], size: [0.08, 0.14], colour: [0.7, 0.6, 0.34], alpha: 0.55, rise: -0.12, drift: 0.12, spin: 2, shape: 'feather' }, // chaff
    dust([0.72, 0.62, 0.4], 0.5),
  ],
  'whateley_farm/upstairs': [
    { at: [0, 21], r: 4, y: [1.5, 4.5], rate: 3, life: [4, 7], size: [0.6, 1.4], grow: 1.6, colour: [0.24, 0.26, 0.3], alpha: 0.12, along: [0, -0.8], drift: 0.3, shape: 'wisp' }, // the storm coming in at the hole
    { y: [0.1, 0.6], rate: 0.5, life: [6, 10], size: [1.6, 2.6], grow: 1.3, colour: [0.2, 0.24, 0.16], alpha: 0.13, drift: 0.12, shape: 'wisp' }, // the reek off the floor
    { y: [4.8, 5.4], rate: 0.25, life: [5, 9], size: [0.08, 0.12], colour: [0.34, 0.28, 0.2], alpha: 0.5, rise: -0.35, drift: 0.2, spin: 1.6, shape: 'feather' }, // a feather down off the beams
    dust([0.6, 0.56, 0.44], 0.35),
  ],
  // The Waite house: dust and the sea's damp, a fine salt glitter by the windows.
  waite_house: [dust([0.62, 0.68, 0.66], 0.5), { y: [0.1, 0.5], rate: 0.12, life: [6, 9], size: [1.4, 2.2], grow: 1.3, colour: [0.22, 0.28, 0.28], alpha: 0.1, drift: 0.1, shape: 'wisp', kinds: ['hall'] }],
  'waite_house/study': [
    dust([0.66, 0.72, 0.7], 0.35),
    { at: [-3, 21], to: [3, 21], r: 3, y: [1.2, 5], rate: 1.6, life: [6, 10], size: [0.03, 0.05], colour: [0.8, 0.84, 0.78], alpha: 0.5, drift: 0.06, along: [0, -0.05], shape: 'disc', glow: true }, // motes in the moonlight off the sea
  ],
  'waite_house/cellar': [drips(0.3), dust([0.5, 0.5, 0.46], 0.3), { at: [0, 8], r: 3, y: [0.1, 0.5], rate: 0.5, life: [6, 10], size: [1, 1.8], grow: 1.3, colour: [0.2, 0.24, 0.2], alpha: 0.14, drift: 0.08, shape: 'wisp' }],
  // The sculptor's tower: marble dust in the light; in the studio the shaft of red-gold from the Northern Crown, its motes falling on the head.
  sculptor_studio: [dust([0.86, 0.84, 0.8], 0.45, { size: [0.02, 0.05] })],
  'sculptor_studio/studio': [
    { at: [0, 21.5], to: [0, 18], r: 1.6, y: [2.4, 5.4], rate: 6, life: [3.5, 6], size: [0.035, 0.07], colour: [1, 0.7, 0.36], end: [0.8, 0.4, 0.2], alpha: 0.75, rise: -0.32, drift: 0.04, along: [0, -0.25], shape: 'disc', glow: true }, // the shaft of red-gold light
    { at: [0, 18], r: 6, y: [0.2, 1.6], rate: 0.8, life: [6, 9], size: [0.1, 0.16], colour: [0.6, 0.12, 0.12], alpha: 0.7, rise: -0.06, drift: 0.12, spin: 1, shape: 'petal' }, // poppy petals
    dust([0.86, 0.84, 0.8], 0.3),
  ],
  'sculptor_studio/gallery': [dust([0.9, 0.88, 0.84], 0.7, { size: [0.02, 0.05] })],
  'sculptor_studio/fountain': [{ at: [0, 0], r: 1.8, y: [0.2, 0.9], rate: 2, life: [2, 3], size: [0.04, 0.07], colour: [0.7, 0.8, 0.9], alpha: 0.5, rise: 0.4, drift: 0.2, shape: 'bubble', glow: true }],
  // The Rue d'Auseil: grit in the street's wind; in the garret the wind off the void, the music in it, his sheets blown about.
  rue_dauseil: [dust([0.6, 0.56, 0.52], 0.45, { drift: 0.2 })],
  'rue_dauseil/garret': [
    { at: [-2.5, 22.6], to: [2.5, 22.6], r: 1.5, y: [1.5, 4.6], rate: 1.4, life: [4, 7], size: [0.22, 0.34], colour: [0.86, 0.82, 0.7], end: [0.6, 0.56, 0.5], alpha: 0.85, drift: 0.6, along: [0, -2.2], spin: 3, shape: 'shard' }, // the sheets of music blown in off the sill
    { at: [0, 21], r: 3, y: [1.6, 4.8], rate: 2.2, life: [2.4, 4], size: [0.3, 0.5], colour: [0.62, 0.66, 0.96], alpha: 0.8, rise: 0.2, drift: 0.5, along: [0, -1.4], shape: 'note', glow: true }, // the music the void makes
    { at: [0, 22], r: 3, y: [1.4, 5], rate: 2.5, life: [3, 5], size: [0.8, 1.6], grow: 1.6, colour: [0.12, 0.1, 0.18], alpha: 0.18, along: [0, -1.6], drift: 0.4, shape: 'wisp' }, // the cold of it, coming in
    dust([0.56, 0.52, 0.5], 0.4, { drift: 0.4 }),
  ],
};
