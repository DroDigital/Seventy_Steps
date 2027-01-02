/**
 * The rain's numbers, and those of the water it leaves (2026-12-31; docs/RAIN.md). Read by the shaders (render/shaders/puddle.ts), by what asks where water
 * stands outside them (world/puddles.ts) and by the rain itself (render/rainPass.ts).
 */

/**
 * Standing water. Its level at a place is a share of the ground's own form there (render/shaders/relief.ts): nothing at 0, the joints full by a
 * quarter, the crests just drowned at 1. Everything that draws it, flattens under it or sounds in it asks for that one level.
 */
export const PUDDLE = {
  noise: [[0.55, 0.19, 7], [0.3, 0.55, 1], [0.15, 1.7, 0]] as readonly (readonly [number, number, number])[], // the basins: each octave's weight, its cells a metre, its shift
  from: 0.78, // the noise's height at which water stands on the best of grounds as the last of it dries...
  wet: 0.17, // ...and how much lower that is where all is soaked: a fifth of level paving, then
  drinks: 0.15, // ...how much higher on ground that holds none of it (what a ground holds: `pool` in data/surfaceRelief.ts)
  rim: 0.055, // the noise from a puddle's edge to where the crests are just under: a foot of ground, about (at twice that, most of a puddle was wet joints and no water)
  full: 1.18, // the level at the deepest
  dry: 0.3, // under this much wet the puddles sink away altogether, where their edges alone would leave the deepest standing for ever
  steep: [0.985, 0.9975] as readonly [number, number], // the upright share of the ground's normal: none stands from ten degrees, all of it by four
  tilt: 0.16, // and how much higher the noise must be at the steepest
  hall: { scale: 0.31, shift: 3, from: 0.55, rim: 0.17, joints: 0.25 }, // a drowned hall's floor: its basins (they are broad), and how high its joints stand full between them
  rut: 0.95, // the level in a road's ruts, where it keeps them
  open: [0.5, 0.95] as readonly [number, number], // the level by which the water is one sheet: what moves on it (waves, rings, a boot's) is on that alone
  far: [0.3, 0.95] as readonly [number, number], // and the levels between which it closes over where the ground's form is too far off to be read
  grass: { under: 0.55, few: 0.2, stands: 0.45 }, // the level by which grass is quite under, the share of its blades that still stand out of it, and how far even those go down
  bed: { shallow: 0.62, deep: 0.17 }, // the light the ground under it gives back, at its edge and a stone's height down
  damp: 0.14, // how much darker the ground is that a puddle has just drawn back from
  joints: 0.2, // and a wet joint
  mirror: { least: 0.1, power: 2.6, sky: 1.6, far: 45 }, // how much of a mirror it is looked straight down on, how fast that grows aslant, how bright the haze is in it, and the metres of mist seen in it
  haze: { low: [1.5, 0.6], high: [0.5, 0.75] } as { low: readonly [number, number]; high: readonly [number, number] }, // what it mirrors of the sky, along the land and overhead: shares of the mist's colour and of the sky's light
  crest: { sky: 2.4, lantern: 0.3 }, // what a ring's flanks catch, by how far they lean: the low sky on the one turned from the eye, the lantern's light on the one turned to it (a dark pool's rings were not seen)
  still: 0.0007, // the least spread of its slopes: how small a flame is in it (WATER_LIGHT.still)
  blown: 0.013, // the slope of the wind's ripples on it, on a calm night
  flame: 0.02, // how wide a flame is, seen from a metre off, as a spread of slopes
  lamp: 0.95, // the lamps' and the lantern's images
  moon: 4.5, // the moon's
  most: [0.9, 1.05] as readonly [number, number], // no image of the moon, or of a lamp, is brighter than this
  boot: 0.55, // the slope of a boot's ring
  // What a boot (a hoof, a heavy body) does in it, by how deep it stands there (world/puddles.ts puddleUnder): the drops a stride throws more than off soaked ground, and how much higher; how much louder its
  // splash is, and how much lower it sounds.
  stride: { drops: 9, higher: 0.45, louder: 0.9, lower: 0.18 },
} as const;

/**
 * The rings of the drops: turned grids, a drop in a cell's turn and not in every turn, each time elsewhere in it, and never so near its edge that the ring
 * would be cut off there. `cell` metres, `turn` radians, `reach` the ring's widest as a share of the cell, `lasts` seconds, `wave` metres from crest to crest.
 */
export const RINGS = {
  layers: [
    { cell: 0.66, turn: 0.31, reach: 0.31, lasts: 1.05, wave: 0.052 },
    { cell: 0.43, turn: 1.13, reach: 0.32, lasts: 0.8, wave: 0.04 },
    { cell: 0.29, turn: 2.21, reach: 0.33, lasts: 0.62, wave: 0.031 },
    { cell: 0.19, turn: 2.87, reach: 0.34, lasts: 0.46, wave: 0.024 },
  ],
  share: 0.62, // of a cell's turns, those a drop falls in, in the heaviest rain
  slope: 0.62, // of a ring's face as it opens
  lost: [0.3, 0.85] as readonly [number, number], // a ring is lost to the eye as a pixel covers this share of its wave...
  rough: 0.0045, // ...and what is lost is this much spread of slopes instead
} as const;

/** The rain in the air, what it does where it lands, and what keeps it off (render/rainPass.ts, render/rainShelter.ts). Metres, seconds. */
export const RAIN = {
  // The drops, in three boxes about the lens: a few close by, many in the middle, a far curtain. `drops` at a rain's fullest; `wide` the drop; `alpha` of its streak.
  layers: [
    { box: 9, drops: 460, wide: 0.0075, alpha: 0.8 },
    { box: 21, drops: 1700, wide: 0.012, alpha: 0.72 },
    { box: 50, drops: 3000, wide: 0.026, alpha: 0.7 },
  ],
  storm: 1.7, // so many times as many in a thunderstorm
  ahead: 0.38, // how far before the lens a box's middle lies, a share of its side: few drops are spent behind it
  speeds: [0.86, 1, 1.13], // a drop falls faster the bigger it is: three kinds, a share of the rain's own fall
  shutter: 0.028, // seconds a streak shows of a drop's way (a film camera's shutter is open for a forty-eighth; 1920s street photographs show it longer)
  run: 14, // m/s of the lens's own going past which it is a leap, and leans no streak
  least: 1.1, // pixels a streak is wide at the least: a thinner one is as wide, and so much fainter
  faint: 0.7, // ...but no fainter than this
  most: 0.0056, // of the picture's height, what a streak is wide at the most: a drop close by is out of focus, not a bar across the picture
  near: [0.7, 2.1] as readonly [number, number], // metres from the lens within which a streak is let go
  curtain: { size: 0.085, drift: 5.5, least: 0.35 }, // the gusts' curtains: cells a metre, m/s, and what of the rain falls between them
  // What lights a drop: the share of each light it gives back whichever way it is seen, and how much more where the light is behind it (it bends light on far more than it throws it back).
  light: { sky: 1.6, haze: 1.3, moon: 0.4, lamp: 0.7, lantern: 0.5, all: 0.3, through: 2.6, tight: 5 },
  bright: [0.25, 0.62] as readonly [number, number], // a drop is lit in full up to the first, and is never brighter than the second: before a lamp in a dark hall the rain hid what stood behind it
  tint: [0.88, 0.95, 1.0] as readonly [number, number, number],
  cover: 0.45, // what of a drop hides what is behind it, where the rest only adds to it
  // Where it lands: the cells of the first two of the puddles' rings (RINGS), so many of them each way about a point `ahead` metres before the lens: a drop that opens a ring is one that is seen to land.
  land: { grids: [0, 1], across: 34, ahead: 5.5, lasts: 0.34, wide: 0.2, high: 0.17, each: 160 },
  // The eaves: how far apart what drips off them is looked for, how many each way, how far over the ground an edge is one, the seconds between two drips (in rain, and as the last runs off).
  drip: { cell: 0.55, across: 26, over: 1.7, every: [0.5, 3.2] as readonly [number, number], wide: 0.012, alpha: 0.6 },
  // The map of what stands under the sky: texels, metres each way, metres deep, how far the lens goes before it is laid again, frames at the most between two layings, and the height a thing must stand over a
  // point to keep the rain off it (grass and kerbs do not).
  shelter: { size: 512, range: 24, depth: 90, step: 2, every: 40, over: 0.7 },
  dryer: 0.35, // what of the wet's film there is under a roof
} as const;
