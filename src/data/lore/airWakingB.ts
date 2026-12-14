/**
 * What hangs in the air of the rooms of the Starry Wisdom church, Akeley's farmhouse, the Elder Things' city, the Great Race's archives (2026-12-12; data/roomAir.ts has the type, world/roomAir.ts
 * places them, render/courtLife.ts lets them go): by 'dungeon' (every room of it that has none of its own) or 'dungeon/room'. Data only.
 */

import type { RoomAir } from '../roomAir';

/** Dust: motes hanging in a still room, settling as slowly as they rise. */
const dust = (rate: number, colour: readonly [number, number, number] = [0.72, 0.7, 0.64], o: Partial<RoomAir> = {}): RoomAir => ({
  y: [0.3, 4.5], rate, life: [6, 11], size: [0.03, 0.06], colour, alpha: 0.5, rise: -0.02, drift: 0.05, shape: 'spark', ...o,
});

export const AIR: Readonly<Record<string, readonly RoomAir[]>> = __DEMO__ ? {} : { // (none of these four is in the demo: its bundle keeps none of their names)
  // "The Haunter of the Dark": a church shut for half a century: dust everywhere, sifting from the rafters, a draught off the louvres.
  starry_wisdom: [
    dust(1.4, [0.62, 0.62, 0.6]),
    { y: [4.6, 5.6], rate: 0.5, life: [5, 8], size: [0.05, 0.1], colour: [0.55, 0.55, 0.52], alpha: 0.35, rise: -0.25, drift: 0.08, shape: 'disc', kinds: ['hall'] }, // grit sifting from the roof
  ],
  'starry_wisdom/steeple': [
    dust(1.1, [0.6, 0.6, 0.62]),
    { at: [0, 14.95], r: 0.25, y: [1.5, 1.6], rate: 0.35, life: [3, 5], size: [0.03, 0.05], colour: [0.85, 0.22, 0.14], end: [0.3, 0.04, 0.04], alpha: 0.7, rise: 0.12, drift: 0.04, shape: 'spark', glow: true, reach: 40 }, // a red glint off the stone, drifting up into the dark
    { at: [0, 3.45], r: 5, y: [5.2, 5.8], rate: 0.6, life: [6, 9], size: [0.06, 0.12], colour: [0.5, 0.5, 0.5], alpha: 0.3, rise: -0.2, drift: 0.05, shape: 'disc' }, // grit down out of the spire's well
    { at: [0, 21.5], r: 3, y: [2.6, 4.8], rate: 0.5, life: [5, 9], size: [1.2, 2], grow: 1.4, colour: [0.3, 0.33, 0.4], alpha: 0.08, drift: 0.12, flow: { x: 0, z: -0.1 }, shape: 'wisp' }, // the night's breath through the louvres behind the far image
  ],
  'starry_wisdom/vestry': [dust(2.4, [0.5, 0.56, 0.44], { y: [0.4, 3.6], size: [0.025, 0.05] })], // the mildew off the books
  'starry_wisdom/belfry': [dust(1.2), { y: [2.5, 5.5], rate: 0.25, life: [3, 5], size: [0.08, 0.14], colour: [0.2, 0.18, 0.18], alpha: 0.6, drift: 0.6, rise: 0.1, shape: 'feather' }], // a pigeon's down
  // "The Whisperer in Darkness": the farmhouse's dust; the barn's chaff; below, the spores of the Outer Ones' fungoid growth and the cold of their machines.
  akeley: [dust(1, [0.7, 0.66, 0.58], { kinds: ['hall', 'corridor'], not: ['tunnel', 'gallery', 'span', 'vault', 'outpost', 'cylinders', 'hangar'] })],
  'akeley/study': [
    dust(0.9, [0.66, 0.66, 0.68]),
    { at: [-11, 22], to: [11, 22], r: 0.2, y: [1, 4.8], rate: 0.25, life: [2, 4], size: [0.02, 0.035], colour: [0.72, 0.84, 0.95], alpha: 0.6, rise: 0.05, drift: 0.02, shape: 'spark', glow: true, reach: 40 }, // a spark at a live socket on the cylinders' wall
  ],
  'akeley/barn': [dust(2, [0.78, 0.68, 0.42], { y: [0.2, 4], size: [0.03, 0.07], drift: 0.12, shape: 'petal' })], // chaff off the hay
  'akeley/root_cellar': [dust(1.2, [0.56, 0.52, 0.46], { y: [0.2, 2.6] })],
  ...Object.fromEntries(['tunnel', 'gallery', 'span', 'vault', 'outpost', 'cylinders', 'hangar'].map((r) => [`akeley/${r}`, [
    { y: [0.2, 2.4], rate: 1.4, life: [7, 12], size: [0.03, 0.06], colour: [0.78, 0.6, 0.56], alpha: 0.45, rise: 0.06, drift: 0.05, shape: 'spark' }, // the pink spores of their growth
  ] satisfies RoomAir[]])),
  // "At the Mountains of Madness": the open city under the polar sky: ice crystals on the wind, a breath of the cold off the stone.
  elder_city: [
    { y: [0.5, 9], rate: 1.6, life: [5, 9], size: [0.03, 0.06], colour: [0.86, 0.9, 0.96], alpha: 0.6, rise: -0.25, drift: 0.4, flow: { x: 0.5, z: 0.2 }, shape: 'spark' }, // diamond dust
    { y: [0.1, 0.8], rate: 0.25, life: [6, 10], size: [1.2, 2.2], grow: 1.3, colour: [0.6, 0.66, 0.74], alpha: 0.06, drift: 0.2, flow: { x: 0.3, z: 0.1 }, shape: 'wisp', kinds: ['hall', 'pit'] }, // the cold lying on the floor
  ],
  'elder_city/abyss': [
    { y: [0.5, 9], rate: 1.2, life: [5, 9], size: [0.03, 0.06], colour: [0.86, 0.9, 0.96], alpha: 0.6, rise: -0.25, drift: 0.4, flow: { x: 0.5, z: 0.2 }, shape: 'spark' },
    { at: [13, 0], r: 2.2, y: [0.2, 3], rate: 0.6, life: [5, 9], size: [1.4, 2.4], grow: 1.5, colour: [0.22, 0.24, 0.27], alpha: 0.1, rise: 0.12, drift: 0.1, flow: { x: -0.35, z: 0 }, shape: 'wisp', reach: 50 }, // the reek out of the tunnel from the sunless sea
    { at: [8, 1.5], r: 3, y: [0.03, 0.1], rate: 0.4, life: [1.5, 3], size: [0.04, 0.09], colour: [0.08, 0.09, 0.1], alpha: 0.7, rise: 0.04, drift: 0.01, shape: 'bubble' }, // the slime's bubbles
  ],
  // "The Shadow Out of Time": the dry dust of the archives, and the wind up out of the sealed trap-doors.
  archives: [dust(1, [0.6, 0.58, 0.54])],
  'archives/trapdoor': [
    dust(0.8, [0.6, 0.58, 0.54]),
    { r: 2.3, y: [0.9, 1.4], rate: 3, life: [2, 3.5], size: [0.03, 0.05], colour: [0.62, 0.6, 0.56], alpha: 0.5, rise: 1.4, drift: 0.5, shape: 'streak', reach: 40 }, // dust driven up out of the shaft by the wind below
  ],
  'archives/vault': [
    dust(0.8, [0.6, 0.58, 0.54]),
    { at: [0, 13.8], r: 2.6, y: [0.1, 0.4], rate: 2.5, life: [2, 4], size: [0.03, 0.05], colour: [0.62, 0.6, 0.56], alpha: 0.45, rise: 0.9, drift: 0.6, shape: 'streak', reach: 50 }, // grit whirled up off the great trap-door's seams
    { at: [0, 13.8], r: 3, y: [0.2, 1.2], rate: 0.5, life: [4, 7], size: [1, 2], grow: 1.5, colour: [0.4, 0.42, 0.46], alpha: 0.07, rise: 0.4, drift: 0.3, shape: 'wisp' }, // the air it breathes
  ],
};
