/**
 * The tall man's numbers (2027-01-02; docs/OUTSIDENESS.md 5.4, docs/THE_TALL_MAN.md): where he stands, when he comes and how he goes, and what his small
 * kindnesses come to. His words are data/tallMan.ts's. Data only.
 */

/** His place on the hill, in the frame of the scene that is built there (world/scenes/arkham.ts `meadowHill`): metres toward the way in, and across. */
export const HIS_HILL = {
  poi: 'arkham_meadow_hill',
  stone: [-2.7, 0], // the white block, with the book on it
  stands: [-1.9, -1.75], // beside it, the fire across from him
} as const;

/** His body, as one goes round it. */
export const HIS_BODY = { radius: 0.35, height: 1.95, aim: 1.62 } as const;

export const HIS_COMING = {
  after: 150, // frames since a horror fell before he can be there, and half as many since the scene of it
  looks: 6, // frames between two looks at who is where
  near: 62, // metres within which a place of his has him in it
  gone: 74, // ...and beyond which it has not
  apart: 3.4, // metres he is set down from the investigator at the least
  body: 2.6, // ...and from what fell
  edge: 0.16, // radians past the edge of the picture from which a place is out of it
} as const;

export const HIS_GOING = {
  waits: 5, // seconds he still stands there when all has been said and one goes on looking at him: then he walks off himself
  struck: 1.6, // ...and when he has been struck
  most: 14, // metres he looks for something to go behind within
  pace: 1.12, // metres a second
  eases: 1.3, // metres a second more, each second
} as const;

/** The step or two that he comes nearer by, to say the name at somebody's ear: how far from them he stands then, and his pace. */
export const HIS_EAR = { stands: 0.86, pace: 0.5, eases: 0.7 } as const;

/** How he is come to, and what is heard of him. */
export const HIS_MANNERS = {
  turns: 6.5, // metres at which he turns to one...
  leaves: 8.5, // ...and from which he turns back
  hush: 12, // metres within which the frogs and the crickets leave off
  fades: 2.2, // seconds they take to
  back: 5, // ...and to begin again
  before: 2.6, // seconds he has stood there before he says the first thing he ever says
  slow: 1.5, // radians a second he turns as he walks off
} as const;

/** Of the corner: metres from the angle at which one has stepped in, and from which one has gone. */
export const HIS_CORNER = { into: 1.75, pace: 1.5, near: 3.2, patience: 1.2, far: 6.5, leaves: 16 } as const; // (`pace`: as near as he is behind one; `near`: as far as he will be at first, and `far` after `patience` seconds)

/** What he offers, by what is wanting: under so much of one's life the wounds; and where nothing at all is wanting, Echoes, so many for each of a land's rings. */
export const HIS_KINDNESS = { hurt: 0.7, echoes: 12 } as const;

/** Turned down he leaves what the horror paid a tenth heavier. */
export const REFUSAL_PAYS = 0.1;
