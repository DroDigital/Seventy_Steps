/**
 * The stock every film is printed on (2026-12-25, asked for: "avoid flat, plastic-like, washed-out, overly bright, or crude aesthetics" and "everything
 * should look consistent and never out of place"). One set of numbers for all of them: a scene has its own lamps and its own grade, and is then
 * printed like every other. A shot may open the lens or ask for a little more or less light (data/film.ts); nothing else changes from one to the
 * next. What each number does: render/shaders/filmFinish.ts. Data only.
 */

export const FILM_STOCK = {
  lens: 0.016, // how far a point wholly out of focus is spread: a share of the picture's height
  deep: 0.16, // how far from the sharp distance still counts as sharp, a share of its own distance
  exposure: 1.36,
  contrast: 1.26, // below `pivot`: what is darker than it is printed darker; above it the curve straightens
  pivot: 0.26,
  white: 0.95, // no white is whiter than this
  colour: 0.94, // the share of the colour kept
  density: 0.22, // how much a strong colour darkens
  even: [1.14, -3.9, 0.6], // the light over the whole of the picture that is kept (1: all of it; over 1 what is dark goes darker, and the shape of a thing in it is still seen), the level that stays as it is, and how much of a change is an edge: both by powers of two
  modelling: 1.38, // the light and shade of each part of it, brought out
  halation: 0.05,
  glare: [0.05, 0.62], // the share of the light the glass scatters, and how much of that goes wide
  grain: 0.0165, // how far the silver in it takes a middle tone up or down, on the whole
  falloff: 0.58, // the light the corners lose
  fringe: 0.0024, // how far the colours part toward the corners
  cool: [0.93, 1.0, 1.07], // the shadows' tint...
  warm: [1.03, 1.0, 0.94], // ...and the lights'
  keen: 0.6, // how much finer than drawn what is sharp is printed
} as const;

/** The maps of a film's shadows (render/film/filmMaps.ts): finer than the world's and close to what casts them, for a room is a few metres and is looked at closely. */
export const FILM_SHADOWS = {
  lamps: { // three of them: points across a map, the degrees it takes in (less of a lamp that reaches past so many metres), how near it sees; how far a point is held from its own shadow, how far off its face, and how broad a lamp is, metres
    count: 3, size: 2048, fov: 150, great: { past: 13, fov: 128 }, near: 0.05, bias: 0.008, offset: 0.008, breadth: 0.07,
  },
  sun: { // what is looked at in a fine map, and the whole of the room in another: a sleeve's edge is a few millimetres, a ward's length twenty metres
    size: 2048, range: 2.8, depth: 60, bias: 0.006, offset: 0.004,
    far: { size: 2560, range: 13, depth: 60, bias: 0.016, offset: 0.012 },
    low: 0.14, // a sun lower than this (its height, of a way one long) throws no shadow
  },
  broad: 0.013, // how broad the sun is: what a shadow's edge spreads to for each metre it has fallen
  touch: [0.05, 0.03], // metres before a light's way is shut that are walked in the picture's own depth, and how thick what stands there is taken to be
} as const;

/** The shade under what stands on a floor (render/film/filmGround.ts): the breadth looked at, metres, and the points across it; how far over the floor it is looked from (over a rug), and how far up; the most it takes. */
export const FILM_GROUND = { across: 10, points: 1024, shade: 640, cut: 0.022, tall: 1.1, strength: 0.88 } as const;

/** How finely a film is drawn (render/film/filmPicture.ts): so many times the player's own scale, at most so many lines, and an edge asked for at so many points of a pixel. The game's pixels are coarse by choice, and a face that fills the screen is not to be made of them. */
export const FILM_DETAIL = { times: 2.5, lines: 1080, edges: 4 } as const;

/** A room's light on itself (render/shaders/filmShade.ts): metres each place looks about, how thick a thing is taken to be, metres from the lens it is gone by; how much of the light thrown on
 * it a place gives back, and how pale the darkest thing is taken to be. And a waxed floor's: how much of the room lies in it, metres it looks, how thick a thing is taken to be. */
export const FILM_LIGHTING = { shade: { room: [0.55, 0.16, 40], back: [1.1, 0.12] }, mirror: [0.8, 9, 0.5] } as const;
