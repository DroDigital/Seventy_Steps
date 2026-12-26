/**
 * What the films' rooms are made of (2026-12-25; 2026-12-26, most of them real surfaces, photographed: tools/film/scans.py; the rest made by tools/film/materials.py; in public/film, worn by
 * render/film/fine.ts): each fine picture's breadth in metres and how it takes the light. The slope of a surface is written in its picture as a share of FINE_SLOPE.
 */

export const FINE_SLOPE = 0.7;

/** What each stuff is from a hand's breadth (tools/film/grain.py): the breadth of its picture in metres. The slope in it is a share of GRAIN_SLOPE. */
export const GRAIN_SLOPE = 0.8;
export const GRAIN = {
  timber: { metres: 0.12 },
  thread: { metres: 0.05 },
  twill: { metres: 0.055 },
  tweed: { metres: 0.064 },
  felted: { metres: 0.07 },
  pebble: { metres: 0.09 },
  grit: { metres: 0.16 },
  rubbed: { metres: 0.12 },
  fibre: { metres: 0.06 },
  skin: { metres: 0.045 },
} as const;
export type GrainName = keyof typeof GRAIN;
/** How much of its slope, and of its light and dark, lies on the people of the films. */
export const FIGURE_GRAIN = { skin: [0.32, 0.42], cloth: [0.85, 0.8] } as const;

export interface FineLook {
  metres: number; // the tile's breadth (materials.py)
  gloss: readonly [strength: number, tight: number, own: number]; // its highlight, and the share of its own colour that keeps (a metal's)
  polish?: number; // how much of a mirror it is where it lies level
  metal?: number; // 1: metal, which has no colour but that of what it throws back
  grain?: boolean; // its picture runs along a piece's length: sawn wood
  near?: readonly [grain: GrainName, slope: number, tone: number]; // what it is from a hand's breadth, and how much of that is laid on it
}

export const FINE = {
  joinery: { metres: 1.8, gloss: [0.34, 30, 0.15], polish: 0.35, grain: true, near: ['timber', 0.5, 0.3] },
  planks: { metres: 2, gloss: [0.2, 14, 0.1], polish: 0.3, grain: true, near: ['timber', 0.6, 0.35] },
  herringbone: { metres: 3, gloss: [0.3, 26, 0.15], polish: 0.8 },
  quarry: { metres: 1.32, gloss: [0.26, 22, 0], polish: 0.7, near: ['grit', 0.2, 0.2] },
  glazed: { metres: 2.4, gloss: [0.5, 70, 0], near: ['rubbed', 0.4, 0.3] },
  distemper: { metres: 2, gloss: [0.1, 7, 0], near: ['grit', 0.45, 0.3] },
  blanket: { metres: 0.27, gloss: [0.05, 4, 0.3], near: ['felted', 0.5, 0.4] },
  strands: { metres: 0.16, gloss: [0.2, 12, 0.5] },
  sheeting: { metres: 0.27, gloss: [0.06, 5, 0] },
  baize: { metres: 0.27, gloss: [0.05, 4, 0.5] },
  plush: { metres: 0.28, gloss: [0.14, 5, 0.6] },
  hide: { metres: 0.4, gloss: [0.34, 20, 0.1] },
  marble: { metres: 1.5, gloss: [0.5, 60, 0], polish: 1, near: ['rubbed', 0.4, 0.3] },
  slate: { metres: 1.6, gloss: [0.12, 8, 0], near: ['grit', 0.35, 0.4] },
  laid: { metres: 0.4, gloss: [0.05, 5, 0], near: ['fibre', 0.9, 1] },
  brass: { metres: 0.5, gloss: [1.1, 34, 0.85], metal: 1, near: ['rubbed', 0.8, 1] },
  ashlar: { metres: 2, gloss: [0.12, 9, 0], near: ['grit', 0.5, 0.4] },
  flags: { metres: 1.8, gloss: [0.16, 12, 0], polish: 0.2, near: ['grit', 0.5, 0.4] },
  bricks: { metres: 1, gloss: [0.1, 9, 0], near: ['grit', 0.5, 0.5] },
  tiles: { metres: 1.5, gloss: [0.24, 18, 0], near: ['grit', 0.5, 0.5] },
  crag: { metres: 1.8, gloss: [0.12, 10, 0], near: ['grit', 0.6, 0.5] },
  basalt: { metres: 2, gloss: [0.4, 26, 0], near: ['grit', 0.5, 0.4] },
  spines: { metres: 1, gloss: [0.42, 26, 0.6] },
  carpet: { metres: 2.4, gloss: [0.05, 4, 0.5] },
} as const satisfies Record<string, FineLook>;
export type FineName = keyof typeof FINE;
