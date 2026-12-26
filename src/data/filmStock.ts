/**
 * The stock every film is printed on (2026-12-25, asked for: "avoid flat, plastic-like, washed-out, overly bright, or crude aesthetics" and "everything
 * should look consistent and never out of place"). One set of numbers for all of them: a scene has its own lamps and its own grade, and is then
 * printed like every other. A shot may open the lens or ask for a little more or less light (data/film.ts); nothing else changes from one to the
 * next. What each number does: render/shaders/filmFinish.ts. Data only.
 */

export const FILM_STOCK = {
  lens: 0.013, // how far a point wholly out of focus is spread: a share of the picture's height
  deep: 0.2, // how far from the sharp distance still counts as sharp, a share of its own distance
  exposure: 1.42,
  contrast: 1.17, // below `pivot`: what is darker than it is printed darker; above it the curve straightens
  pivot: 0.24,
  white: 0.82, // no white is whiter than this
  colour: 0.92, // the share of the colour kept
  density: 0.26, // how much a strong colour darkens
  modelling: 0.5, // the light and shade of a form, brought up
  halation: 0.3,
  grain: 0.05,
  falloff: 0.5, // the light the corners lose
  fringe: 0.012, // how far the colours part toward the corners
  cool: [0.92, 1.0, 1.08], // the shadows' tint...
  warm: [1.035, 1.0, 0.93], // ...and the lights'
  keen: 0.55, // how much finer than drawn what is sharp is printed
  crease: { strength: 0.95, radius: 0.16, reach: 14 }, // what lies close under another thing loses its light (render/shaders/filmShade.ts): the most it loses, metres it looks about, metres from the lens it is gone by
} as const;

/** The maps of a film's shadows: finer than the world's and close to what casts them, for a room is a few metres and is looked at closely. */
export const FILM_SHADOWS = {
  lamps: { count: 3, size: 2048, fov: 150, great: 128, near: 0.05, reach: 1, strength: 1, bias: 0.008, offset: 0.008, fade: 0.001, every: 1, breadth: 0.07 },
  sun: { // what is looked at in a fine map, and the whole of the room in another: a sleeve's edge is a few millimetres, a ward's length twenty metres
    size: 2048, range: 2.8, depth: 60, strength: 1, bias: 0.012, offset: 0.007, soft: 3,
    far: { size: 2560, range: 13, depth: 60, every: 1, bias: 0.02, offset: 0.02, soft: 1.8 },
  },
} as const;

/** The shade under what stands on a floor (render/film/filmGround.ts): the breadth looked at, metres, and the points across it; how far over the floor it is looked from (over a rug), and how far up; the most it takes. */
export const FILM_GROUND = { across: 10, points: 1024, shade: 640, cut: 0.022, tall: 1.1, strength: 0.88 } as const;

/** How finely a film is drawn (render/pipeline.ts `Finer`): the game's pixels are coarse by choice, and a face that fills the screen is not to be made of them. */
export const FILM_DETAIL = { times: 2.5, lines: 1080 } as const;

/** The post pass's own shade and returned light, for a room (LIGHTING in data/fxTuning.ts has the world's). */
export const FILM_LIGHTING = { ao: [0.75, 0.55, 40], gi: [1.35, 1.2], mirror: [0.75, 9, 0.6, 0] } as const;
