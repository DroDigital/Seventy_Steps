/**
 * The book a tome is (2026-11-29; asked: "the tomes you can find in some boss rooms or secrets should get ... an animated 3d model"): over its
 * lectern an old book hangs open in the air, its boards breathing, its leaves turning by themselves, glyphs lifting off its pages into the dark.
 * Its colours, its size, how it moves, and how it shuts and goes when its page is put away. Pure data: no Three.js.
 */

/** A colour as red, green, blue in 0 to 1 (display sRGB, as render/palette.ts has them). */
export type Hue = readonly [number, number, number];

/** The model the game gives a tome (systems/insight.ts): drawn as the book over its lectern (render/tomeViews.ts), not as a figure. */
export const TOME_MODELS: ReadonlySet<string> = new Set(['tome']);

/** What a `Tome` entity holds, to tell a tome that is read from all else that lies in the world under that component. */
export interface Lying {
  vial?: boolean;
  echoes?: number;
  rounds?: number;
  weapon?: string;
  note?: boolean;
  oil?: number;
  keep?: string;
  errand?: string;
}

/** Whether a thing lying in the world is a tome: a book that is read (not a note, a vial, a cache, cartridges, oil, a weapon, a keepsake or a thing to be fetched). */
export const isTome = (t: Lying): boolean => !t.note && !t.vial && !t.echoes && !t.rounds && !t.weapon && t.oil === undefined && !t.keep && !t.errand;

export const TOME_LOOK = {
  leather: [0.3, 0.13, 0.11] as Hue, // oxblood hide
  spine: [0.2, 0.09, 0.08] as Hue,
  page: [0.86, 0.8, 0.66] as Hue, // old leaves, lit from within
  edge: [0.62, 0.55, 0.42] as Hue, // the block's edges
  gilt: [0.95, 0.74, 0.34] as Hue, // corners, the tooled Sign
  wood: [0.34, 0.24, 0.18] as Hue,
  iron: [0.2, 0.2, 0.22] as Hue,
  glow: [0.62, 0.36, 0.98] as Hue, // the haunt's violet: its halo and its glyphs
  rune: [0.72, 0.5, 1] as Hue,
  runeEnd: [0.17, 1, 0.63] as Hue, // and what a glyph fades to: the void's green
} as const;

export const TOME = {
  reach: 64, // metres a book is drawn from; one first seen nearer is built
  lifeReach: 24, // metres within which its glyphs lift off it
  gazeReach: 12, // metres within which it turns its pages toward the investigator
  hover: 1.5, // metres its spine floats above the ground (the lectern's desk is at 1.1)
  bob: 0.045,
  pitch: 0.82, // radians its pages lean toward whoever stands before it
  open: 0.3, // radians each board is lifted from flat while it hangs open...
  breathe: 0.07, // ...and how far that breathes
  board: [0.3, 0.42] as readonly [number, number], // a board's width (from the spine) and height
  leaves: 3, // the leaves that turn
  segments: 7, // how finely a turning leaf bends
  every: 2.3, // seconds between one leaf lifting and the next...
  turn: 1.5, // ...and how long one takes to cross
  riffle: 6, // how much faster they go while its page is read
  bend: 0.95, // radians a leaf's edge trails its root at the middle of a turn
  glint: 1.9, // how high the glimmer that tells a thing worth finding from afar stands over it (render/glints.ts)
  halo: 0.34, // the strength of the glow about it
  glyphs: [0.5, 1.1] as readonly [number, number], // seconds between glyphs lifting off its pages, drawn between these
  close: {
    hold: 0.35, // seconds after the page is put away that it hangs as it was
    shut: 0.5, // seconds its boards take to clap to
    lag: 0.75, // seconds from the first before the dither begins to take it...
    dither: 1.25, // ...and how long that takes
    total: 2.1, // seconds until nothing of it, or its lectern, is left
    rise: 0.55, // metres it lifts as it goes
    spin: 5.5, // radians it turns about itself by the end
    burst: 26, // the glyphs and sparks thrown as it claps shut
  },
} as const;
