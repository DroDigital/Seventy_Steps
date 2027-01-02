/**
 * 2026-12-23, snow that gives way (docs/SURFACE_MAPS.md): the numbers of the field that holds what has been pressed into it (render/snowField.ts),
 * of what presses it (render/snowPrints.ts) and of how it is drawn (render/shaders/snow.ts). Lengths in metres, times in seconds. Data only.
 */

export const SNOW = {
  /** The field: height by height, about the investigator, in three layers of one texture: what is pressed, near and finely; the same, far and coarsely; the wind's drifts. */
  field: {
    size: 1024, // texels a side of each layer
    texel: 0.025, // metres a texel of the near layer: twenty-six metres across
    coarse: 4, // near texels to one of the far layer, each way: a hundred metres across, and a trail is still a line on the land long after its prints are too small to see
    tile: 64, // near texels a side of the pieces the field is kept in: they stay where they were pressed when the investigator goes, and are there when they come back
    kept: 2600, // pieces kept at the most (the oldest are let go): some two kilometres of trail
    down: 0.207, // the deepest a texel can say...
    up: 0.048, // ...and the highest: snow pushed up beside a print
    ages: 6, // pieces a frame looked over for what has filled in
    every: 2.5, // seconds of the snow's own clock between two looks at one piece
    sent: 28, // pieces a frame given to the GPU at the most
  },
  /** How it fills in again: a print is the shallower by this share each second, and by this much whatever its depth, on a calm night; and how many times as fast under each weather at its height. */
  fill: { tau: 520, rate: 0.00002, calm: 1, gale: 7, storm: 12, rain: 3 },
  /** Wind crust: how far a foot goes in from place to place (shares of its depth), over how many metres that changes. */
  crust: { least: 0.72, most: 1.18, span: 3.1 },
  /** The investigator and the people: how deep they stand, standing or walking and at a run; how fast they sink in and come out as they go on and off it; `trodden`, the share of all that on a road through it. */
  boots: { trodden: 0.5, stand: 0.085, run: 0.105, ease: 9, length: 0.33, width: 0.128, wall: 0.03, lip: 0.02, spill: 0.07, near: 24, drag: [0.7, 3.2] },
  /** What of a body comes down on the snow (a roll, a fall, a knee): how thick each part is about its joint. */
  body: { hips: 0.17, chest: 0.19, head: 0.13, knee: 0.075, hand: 0.055, wall: 0.07, lip: 0.02 },
  /**
   * 2027-01-02, the trodden ways (render/snowTrail.ts): a road through the snow of these realms is no even field of dents but what went along it, pressed into the same field as his own steps: the
   * expedition's sledges, their dogs, and men walking beside them, there and back; and most of it has been blown full again. Metres.
   */
  trails: {
    realms: ['mountains'] as readonly string[],
    reach: 48, // how far off a stretch of it is laid...
    again: 42, // ...and after how many seconds again, for it too fills in, and he may stay
    budget: 48, // marks a frame, at the most
    drift: { span: [5.2, 1.7], from: 0.34, to: 0.62 }, // what the wind has laid over it: two sizes of lumps, and from what of them to what a mark is left
    // the sledges: how far from the road's middle, how far to either side that strays and over how many metres, how deep, how much more than the others it is blown over; between its runners
    sledges: [
      { off: -0.28, strays: 0.34, over: 13, deep: 0.05, old: 0 },
      { off: 0.72, strays: 0.42, over: 17, deep: 0.034, old: 0.12 },
    ],
    runner: { gauge: 0.29, half: 0.042, wall: 0.03, step: 0.5 },
    dogs: { every: 0.11, wide: 0.4, size: [0.062, 0.05], deep: 0.036 }, // (the first sledge's team, whose prints it has mostly run over)
    // the men: as the sledges; `way`, which way each went
    men: [
      { off: -1.12, strays: 0.3, over: 11, deep: 0.05, old: 0, way: 1, stride: 0.74 },
      { off: 1.34, strays: 0.34, over: 9, deep: 0.042, old: 0.06, way: -1, stride: 0.69 },
      { off: 0.2, strays: 1.7, over: 23, deep: 0.036, old: 0.14, way: 1, stride: 0.78 },
    ],
    wall: 0.05, // how soft their sides have grown since (a new print's: `boots.wall`)
    firm: 0.45, // and how trodden they still look
  },
  /** The creatures: how deep by how broad they are, their prints' length and breadth (this, and this much for each metre of their radius), how far each side of the way they go. */
  creature: { depth: [0.045, 0.1], most: 0.19, along: [0.13, 0.24], across: [0.075, 0.15], off: [0.05, 0.3], wall: 0.045, lip: 0.024, spill: 0.1, belly: 0.55 },
  /** The mounts: how deep an iron tyre, a rubber one and a shoe cut. */
  mount: { iron: 0.065, rubber: 0.05, hoof: 0.075, wall: 0.018, lip: 0.022, spill: 0.07 },
  /** A blast throws it out of a hole: from this strength up, how wide and how deep, by strength. */
  blast: { from: 0.3, radius: [0.45, 1.7], depth: [0.06, 0.17], lip: 0.045 },
  /** What fire melts. */
  melt: { depth: 0.12, seconds: 5 },
  /**
   * The wind's drifts (render/snowDrifts.ts): the tile's texels and metres across; what it is made of, in metres of height (long swells, ridges carved
   * along the wind, ripples across it: how many to the tile, how far each wanders; `stands`, the height over what is about it that is a crest whole);
   * its slopes' fullest; the finer copy laid over it, its metres across and its share; which way the wind that made them blew (both realms of snow
   * lie under one, within three degrees: data/fogs.ts); `crust`, a third copy, seen only from close by; and how long a pixel's reach over the ground is (metres) as each is eased out, so that nothing crawls.
   */
  drift: {
    tile: 512, metres: 13.1, of: { swell: 0.05, carved: 0.085, ripple: 0.0055, ripples: 41, wander: 0.9, stands: 0.045 }, slope: 0.85, // (2026-12-31: the ridges twice as high: a field of them was one flat white)
    fine: 3.7, share: 0.3, wind: [0.965, 0.262], fades: [0.3, 1.3], finer: [0.05, 0.2],
    crust: { metres: 0.83, share: 0.24, fades: [0.012, 0.045] }, // 2027-01-01: and a third time, at one's feet
  },
  /** How it is drawn (render/shaders/snow.ts). */
  look: {
    prints: [9, 12.2], // metres from the window's middle the near layer gives way to the far one over
    far: [24, 46], // and the far one to nothing
    steps: 6, // of the light's ray through a print, for its shadow
    soft: 0.022, // metres of snow over the ray that keep all of a light from a point: snow lets some through, so a print's shadow has a soft edge
    lets: 0.3, // the share of a light that comes through the snow itself into the shade
    blue: [0.74, 0.88, 1.08], // what the light is turned to that has gone through snow: deep in a print, and in a drift's shade
    hollow: 0.55, // how much of the sky's light the bottom of the deepest print loses
    packed: [0.86, 0.91, 0.97], // pressed snow against powder
    way: { tint: [0.88, 0.92, 0.98], smooth: 0.35 }, // a road of `trails`: its own colour, and how much of the wind's work is gone from it
    trail: { tint: [0.74, 0.82, 0.93], step: 0.44, deep: 0.045, dark: 0.8, fades: [0.05, 0.17] }, // any other road through it: what many feet have made of it: its colour, how far apart their old prints lie, how deep, how blue, and where they are too small to see
    grain: { cell: 0.011, tone: 0.1, fades: [0.008, 0.03] }, // its grains at one's feet: how large, how unlike one another, and how long a pixel's reach is where they are lost
    byFlame: { tint: [1.09, 1.02, 0.88], gain: 1.5, most: 0.42 }, // what a flame's light turns to in it, by how much warmer than white it was, and at most
    glint: { cell: 0.007, share: 0.018, power: 90, strength: 1.1, fades: [4, 11] }, // the facets that catch a light: how large, how many, how sharp, how bright, and where they are lost to the eye
    blown: { long: 7, wide: 0.55, speed: 5.5, share: 0.34 }, // powder racing over it with the wind: the streaks' length and breadth, metres a second, how plainly at a gale's height
    // 2026-12-31: where the wind has scoured it to a crust, glazed and blue: from what of a slow noise to what, its colour, how much of the drifts is left on it, its polish
    glaze: { from: 0.55, to: 0.72, tint: [0.66, 0.82, 0.97], drifts: 0.45, polish: 0.42 },
    white: { from: 0.62, room: 0.36 }, // and the light past which it no longer grows whiter by as much, and what is left over that: the brightest reach of it keeps its ridges
    spare: 0.35, // the share of the land's own unevenness of tone snow keeps
  },
} as const;
