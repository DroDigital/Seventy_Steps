/**
 * The crypt on Yaddith-Gho, Ghatanothoa's hall (2026-12-22, asked: "make the whole boss room look better as well"), as the tale has it:
 * "a massive stone crypt" of "Cyclopean masonry" on a burning mountain, "carvings so hideous" on its walls, and "in the centre of the
 * chamber ... a colossal trap-door of stone, pushed upward to permit the emergence of some object from below". Its walls are built as Nan
 * Madol's are, which the tale names: whole prisms of basalt laid crosswise, a course along the wall and a course through it. Its walls,
 * piers and pillars stand where the dungeon's own do, and its door and its fight are as they were: all of this is what is drawn
 * (render/yaddithGho/). Metres; heats 0..1.
 */

import type { Vec3 } from './tuning';

export const CRYPT = {
  boss: 'ghatanothoa', // whose hall it is
  seed: 1935, // of all that is left to chance in it: the year the tale was printed
  stone: {
    dark: [0.78, 0.74, 0.73] as Vec3, // the basalt's own tone over its texture, from the darkest prism...
    pale: [1.34, 1.28, 1.21] as Vec3, // ...to the palest
    ash: [1.75, 1.66, 1.52] as Vec3, // what lies on whatever faces up
    flesh: [1.62, 1.56, 1.46] as Vec3, // and those he has looked at: "a sort of dull neutral grey"
  },
  floor: {
    flag: 2.75, // a flag's breadth, about
    joint: [0.05, 0.1] as const, // the open joint between two
    bevel: 0.05,
    top: 0.032, // the highest a flag's face stands over the floor (the decals of the fight are laid higher)
    deep: 0.17, // how deep the joints are seen
    wallRow: 1.35, // the row of narrow flags at the walls' feet
  },
  door: {
    crust: 6.0, // the trap-door is burst: plates of black crust out to here...
    plate: 1.25, // ...each about this broad
    kerb: 8.55, // and its great kerb out to here, in so many stones
    stones: 18,
    collar: 11.1, // and a second ring of flags set round it
  },
  cracks: {
    count: 5, // the great cracks, between the standing stones: one of them runs to the door
    length: [8.5, 13] as const,
    wide: [0.36, 0.06] as const, // at the kerb, and where they close
    small: 4, // lesser ones, no longer than so much
    smallLength: [3, 5.5] as const,
    wander: 0.34, // radians
    gutter: { wide: 0.24, heat: 0.92, share: 0.6 }, // along the walls' feet, over this share of them: they light the carvings from below
    hearths: [ // and places where the joints about them burn: metres to the left of the hall's middle as one comes in, and beyond it; how far about; how hot
      { x: 8, z: 7.9, r: 1.8, heat: 0.86 }, // before the thrown trap-door
      { x: 5, z: 10.1, r: 1.6, heat: 0.7 },
      { x: -18.7, z: 18.2, r: 1.9, heat: 0.8 }, // at T'yog's feet
      { x: -14.6, z: 10.4, r: 1.7, heat: 0.66 },
      { x: 16.4, z: -9.6, r: 1.8, heat: 0.62 },
      { x: 11.2, z: 18.6, r: 1.6, heat: 0.6 },
    ],
  },
  /** What is carved on the walls, between their piers: `u` metres along a wall from its middle, as one faces it; sizes in texels, 32 to the metre. */
  panels: [
    { side: 'far', u: 0, picture: 'god', w: 176, h: 200 },
    { side: 'far', u: -12, picture: 'mountain', w: 144, h: 160 },
    { side: 'far', u: 12, picture: 'scroll', w: 144, h: 160 },
    { side: 'left', u: -12, picture: 'scroll', w: 144, h: 160 },
    { side: 'left', u: 0, picture: 'god', w: 144, h: 160 },
    { side: 'left', u: 12, picture: 'mountain', w: 144, h: 160 },
    { side: 'right', u: -12, picture: 'god', w: 144, h: 160 },
    { side: 'right', u: 0, picture: 'mountain', w: 144, h: 160 },
    { side: 'right', u: 12, picture: 'scroll', w: 144, h: 160 },
    { side: 'door', u: -12, picture: 'mountain', w: 144, h: 160 },
    { side: 'door', u: 12, picture: 'god', w: 144, h: 160 },
  ] as const,
  panel: {
    foot: 0.5, // how high off the floor they stand
    proud: 0.14, // how far out of the wall's face
    deep: 5, // how deep they are cut, in texels
    tone: [1.3, 1.24, 1.16] as Vec3,
  },
  slab: {
    texels: [166, 184], // the trap-door's own face
    thick: 0.95,
    lean: 0.52, // radians back from upright: five metres high as it leans (data/setKits.ts)
  },
  stele: { strip: [54, 208], taper: 0.9, bleach: [1.25, 1.21, 1.14] as Vec3, dark: [0.78, 0.74, 0.71] as Vec3 }, // the stones one hides behind: what his look has fallen on is bleached, what is behind it is not
  ember: {
    colour: [1, 0.4, 0.13] as Vec3, // what the fire below casts on the stones
    gain: 4,
    reach: 7.5, // metres a crack lights
    pit: { power: 36, reach: 46, out: 7.4, body: 0.3, near: 30 }, // the burst door, whose ring of fire lights the whole hall, and whoever stands by it, from below: its strength, how far, how far from its middle it burns, and how strongly and how near it lights a body
    lift: 0.12, // metres under the floor it is taken to burn at
  },
  /** What his fire leaves on the floor: whose it is; how much wider than what burns (its front is ragged); the last share of its life it goes black over; and how much of
   * burning oil's flames stand on it (it smokes not at all). */
  lava: { of: 'ghatanothoa', spread: 1.08, cools: 0.45, flames: 0.45 },
  /** How the fire answers him (0 at rest, 1 at its height; below nought it sinks): eased up and down at so much a second. */
  fury: {
    roused: 0.3, // his second phase
    blows: { ghatan_lava: 1, ghatan_vents: 1, ghatan_tremor: 0.75, ghatan_rise: 0.6, ghatan_roar: 0.5, ghatan_crush: 0.4 } as Readonly<Record<string, number>>, // from their wind-up on
    fallen: -0.5, // and when he is no more
    up: 1.6,
    down: 0.45,
  },
  /** What is in its air, at rest: so many a second over the whole hall. */
  air: { embers: 11, ember: [1, 0.55, 0.16] as Vec3, flakes: 9, ash: [0.62, 0.58, 0.54] as Vec3 },
} as const;
