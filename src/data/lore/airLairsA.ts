/**
 * What hangs in the air of the rooms of Munoz's rooms, the castle's cellars, the Outsider's crypt, the old churchyard, the deserted house, the tomb in the swamp, the Shunned House (2026-12-12; data/roomAir.ts has the type, world/roomAir.ts
 * places them, render/courtLife.ts lets them go): by 'dungeon' (every room of it that has none of its own) or 'dungeon/room'. Data only.
 */

import type { RoomAir } from '../roomAir';

// what the vaults share: a drop let go from the roof now and then, dust turning slowly where a light is
const drip = (rate: number, colour: RoomAir['colour'] = [0.7, 0.74, 0.72]): RoomAir => ({ y: [5.6, 5.85], rate, life: [0.7, 0.9], size: [0.03, 0.05], colour, alpha: 0.55, gravity: 9, shape: 'streak', reach: 40 });
const dust = (rate: number, colour: RoomAir['colour'], o: Partial<RoomAir> = {}): RoomAir => ({ y: [0.4, 3.6], rate, life: [6, 10], size: [0.03, 0.06], colour, alpha: 0.4, rise: 0.02, drift: 0.07, shape: 'disc', reach: 45, ...o });
const lowMist = (rate: number, colour: RoomAir['colour'], end: RoomAir['colour'], o: Partial<RoomAir> = {}): RoomAir => ({ y: [0.05, 0.35], rate, life: [5, 8], size: [0.8, 1.5], grow: 1.6, colour, end, alpha: 0.26, rise: 0.03, drift: 0.22, shape: 'wisp', reach: 60, ...o });

export const AIR: Readonly<Record<string, readonly RoomAir[]>> = {
  // Munoz's rooms: the cold room's air pours out over its floor as fog, its engine breathes the ammonia's vapour, a glitter of rime
  // falls; the rest of the house is warm dust in lamplight, and sparks go up from the coal room's furnace
  munoz_rooms: [dust(0.5, [0.74, 0.66, 0.54])],
  'munoz_rooms/cold': [
    lowMist(1.4, [0.8, 0.87, 0.92], [0.6, 0.68, 0.74], { alpha: 0.3 }),
    { at: [-15, 16], r: 2.4, y: [1.2, 3.6], rate: 4, life: [2.6, 4], size: [0.3, 0.6], grow: 1.8, colour: [0.86, 0.92, 0.96], end: [0.7, 0.76, 0.8], alpha: 0.32, rise: 0.25, drift: 0.12, shape: 'wisp', reach: 70 },
    { y: [3.5, 5.6], rate: 0.9, life: [5, 8], size: [0.04, 0.07], colour: [0.88, 0.94, 1], alpha: 0.7, rise: -0.12, drift: 0.05, shape: 'spark', glow: true, reach: 50 },
  ],
  'munoz_rooms/coal_room': [
    { at: [0, 4.9], r: 0.5, y: [1.2, 2.1], rate: 3, life: [1.2, 2.2], size: [0.04, 0.08], colour: [1, 0.62, 0.26], end: [0.6, 0.24, 0.08], alpha: 0.9, rise: 0.9, drift: 0.25, shape: 'spark', glow: true, reach: 30 },
    dust(1.2, [0.3, 0.28, 0.26], { alpha: 0.5 }),
  ],
  // the castle's cellars: nitre sifting from the vaults, drops; in the laboratory the athanor's sparks and the fume of the still
  alchemist_cellars: [drip(0.5), dust(0.6, [0.84, 0.84, 0.78], { rise: -0.03 })],
  'alchemist_cellars/laboratory': [
    { at: [-9.5, 15.2], r: 0.6, y: [0.6, 1.3], rate: 7, life: [1.4, 2.6], size: [0.04, 0.08], colour: [1, 0.66, 0.28], end: [0.7, 0.26, 0.08], alpha: 0.95, rise: 1.3, drift: 0.35, shape: 'spark', glow: true, reach: 70 },
    { at: [-10, 16], r: 0.4, y: [4.6, 5.4], rate: 2, life: [3, 5], size: [0.4, 0.8], grow: 1.8, colour: [0.56, 0.5, 0.42], end: [0.3, 0.28, 0.26], alpha: 0.3, rise: 0.3, drift: 0.2, shape: 'wisp', reach: 70 },
    dust(1.2, [0.92, 0.78, 0.44], { glow: true, alpha: 0.45 }),
  ],
  // the Outsider's crypt: the dust of ages and the drip of the vaults; in the hall of the mirror, gold motes in the candlelight
  outsider_crypt: [drip(0.4), dust(0.7, [0.66, 0.64, 0.6])],
  'outsider_crypt/mirror': [dust(1.6, [0.94, 0.82, 0.54], { glow: true, alpha: 0.5, y: [0.6, 4.6] })],
  'outsider_crypt/shaft': [{ at: [0, 0], r: 2, y: [4.5, 5.8], rate: 1.2, life: [5, 8], size: [0.03, 0.06], colour: [0.78, 0.82, 0.9], alpha: 0.5, rise: -0.15, drift: 0.05, shape: 'disc', glow: true, reach: 40 }],
  // the old churchyard: mist along the ground, the earth's smell made visible; the museum's daemon breathes its fume
  hound_churchyard: [lowMist(0.9, [0.62, 0.64, 0.6], [0.4, 0.42, 0.4]), dust(0.4, [0.6, 0.58, 0.52])],
  'hound_churchyard/coffin': [lowMist(1.6, [0.64, 0.66, 0.64], [0.4, 0.42, 0.42], { alpha: 0.3 }), dust(0.5, [0.7, 0.72, 0.76])],
  'hound_churchyard/charnel': [
    { at: [0, 5.0], r: 0.25, y: [2.4, 2.8], rate: 3, life: [3, 5], size: [0.25, 0.5], grow: 2, colour: [0.92, 0.6, 0.3], end: [0.36, 0.3, 0.3], alpha: 0.35, rise: 0.35, drift: 0.12, shape: 'wisp', glow: true, reach: 30 },
    dust(0.8, [0.64, 0.52, 0.4]),
  ],
  // the deserted house: dust everywhere it is stirred; in the attic, motes in the moonlight off the gable window
  deserted_house: [dust(1.1, [0.74, 0.7, 0.62])],
  'deserted_house/attic': [
    { at: [19, 0], r: 4, y: [0.6, 4.2], rate: 5, life: [7, 11], size: [0.03, 0.06], colour: [0.82, 0.86, 0.92], alpha: 0.55, rise: 0.015, drift: 0.06, shape: 'disc', glow: true, reach: 60 },
    dust(1.4, [0.7, 0.66, 0.58]),
  ],
  // the tomb in the swamp: drops through the old stone, the swamp's breath low on the floor, and up out of the breach
  swamp_tomb: [drip(0.9, [0.6, 0.66, 0.6]), lowMist(0.8, [0.52, 0.56, 0.5], [0.32, 0.34, 0.3])],
  'swamp_tomb/vault': [
    drip(1.2, [0.6, 0.66, 0.6]),
    lowMist(1, [0.52, 0.56, 0.5], [0.32, 0.34, 0.3]),
    { at: [-18.6, 0], r: 1.8, y: [0, 0.4], rate: 5, life: [4, 6.5], size: [0.6, 1.2], grow: 1.8, colour: [0.5, 0.54, 0.5], end: [0.22, 0.24, 0.22], alpha: 0.42, rise: 0.35, drift: 0.12, shape: 'wisp', reach: 70 },
  ],
  // the Shunned House: the cellar's earth gives off its spores; from the form in nitre a thin yellowish vapour goes up, as the tale saw it
  shunned_cellar: [dust(0.9, [0.82, 0.84, 0.76], { glow: true, alpha: 0.35, rise: 0.03 })],
  'shunned_cellar/cellar': [
    { at: [-9.5, 13.5], r: 0.9, y: [0.05, 0.3], rate: 3, life: [4, 6], size: [0.3, 0.7], grow: 2, colour: [0.84, 0.8, 0.52], end: [0.56, 0.58, 0.48], alpha: 0.4, rise: 0.32, drift: 0.1, shape: 'wisp', glow: true, reach: 60 },
    dust(1.2, [0.82, 0.84, 0.76], { glow: true, alpha: 0.35, rise: 0.03 }),
  ],
};
