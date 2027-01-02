/**
 * What the limbs on the investigator do of themselves, in numbers (docs/OUTSIDENESS.md 7.3; the rule: systems/limbs.ts; how it looks:
 * render/limbStirs.ts). The author, 2 January 2027: "These attacks should be non-controllable and infrequent (functioning more as an occasional easter
 * egg, occurring every few minutes), increasing in frequency as sanity declines and the path becomes more corrupted, while ceasing
 * entirely on a favorable path." So nobody asks for one and nobody can count on one; most of what they do is of no use to anybody, and
 * taken together it gives nothing (tests/limbs.test.ts). Data only.
 */

export type StirKind = 'strike' | 'snuff' | 'topple' | 'knock' | 'fetch' | 'warn' | 'feel' | 'point' | 'close' | 'hide' | 'fidget';

/** What a kind is to him: nothing at all, a small nuisance, a small help. (The blow is a help so small that it is counted as one only for being a blow.) */
export type Worth = 'none' | 'nuisance' | 'help';

export interface StirDef {
  worth: Worth;
  frames: number; // from the first thing that moves until it hangs as it hung
  does: number; // the frame on which it is done: it lands, takes, covers, knocks first
  often: number; // its weight among those that fit
  from: 3 | 4 | 5; // the stage from which one may see it
  still?: true; // only while he stands or strolls: it is at one place, and lets go when he leaves it
}

/** A tenth of a second in which nothing of it moves, before anything it does. */
export const STILL = 6;

export const STIR_DEFS: Readonly<Record<StirKind, StirDef>> = {
  strike: { worth: 'help', frames: 62, does: 24, often: 1, from: 3 }, // one blow at what has come too near on his left or behind him
  snuff: { worth: 'nuisance', frames: 128, does: 34, often: 1, from: 3 }, // its tip over the lantern, and there is no light; and there is again
  topple: { worth: 'nuisance', frames: 74, does: 26, often: 1.6, from: 3, still: true }, // a bottle or a jar he passes is on the floor
  knock: { worth: 'nuisance', frames: 124, does: 34, often: 0.8, from: 3, still: true }, // three raps on a wall, as if somebody were to open
  fetch: { worth: 'help', frames: 88, does: 24, often: 1.4, from: 3 }, // what lay there is his, a moment before his hand was
  warn: { worth: 'help', frames: 96, does: 20, often: 0.9, from: 4 }, // it has turned round, and points at something that has not seen him yet
  feel: { worth: 'none', frames: 190, does: 30, often: 1, from: 3, still: true }, // along a wall, a pane, a door: what sort of a place is this
  point: { worth: 'none', frames: 200, does: 52, often: 1, from: 3 }, // all its length toward the place between Hydra and Argo Navis
  close: { worth: 'none', frames: 150, does: 46, often: 1.6, from: 3, still: true }, // the eyes of somebody slain
  hide: { worth: 'none', frames: 210, does: 26, often: 1.4, from: 3 }, // somebody is near: it goes up the sleeve, and his coat is done up
  fidget: { worth: 'none', frames: 220, does: 24, often: 1, from: 5, still: true }, // two of them, with each other
};
export const STIR_KINDS = Object.keys(STIR_DEFS) as readonly StirKind[];

/** The raps: frames after the first. */
export const RAPS = [0, 17, 33] as const;
/** From when until when the light is covered. */
export const COVERS = [34, 86] as const;
/** From when until when they have the coat shut, and themselves in it. */
export const HIDES = [26, 172] as const;

export const STIRS = {
  /** Minutes from one to the next, in the mean: with a whole mind, and with none left. */
  mean: { 3: [7, 3], 4: [5, 2.2], 5: [3.5, 1.5] } as Readonly<Record<3 | 4 | 5, readonly [sound: number, lost: number]>>,
  /** ...and never two within this many seconds of each other. */
  least: 60,
  look: 20, // frames between two looks round, once one is due and nothing fits
  strike: {
    share: 0.22, // of a light blow of what he has in his hand, and nothing more: no poise, no opening, nothing given back
    near: 3, // metres to the body it strikes at
    from: 40, // degrees to the left of where he faces from which it is its side; behind him counts too
    reach: 3.4, // ...and how far it gets after one that steps away
    errs: 0.3, // the share of its blows that find nothing
  },
  fight: 18, // metres within which a foe that hunts him makes it a fight
  heard: 12, // metres a rap carries, or a jar on the floor: as far as a blow of his
  wall: 1.15, // metres to his left within which a wall is felt
  thing: [0.5, 1.7] as const, // ...and a jar or a bottle stands in its way
  broad: 0.5, // half its breadth at the most: Dunwich's great jars are as tall as he is, and no limb pushes those over
  loot: [1.1, 2.7] as const, // ...and a thing lies that it takes up
  slain: { near: 1.9, seconds: 42, tall: [1.3, 2.3] as const }, // somebody with eyes to close: as long as a body lies (data/dollTuning.ts `lie`), less what it takes
  people: 6.5,
  sign: 6, // metres about an Elder Sign within which they do nothing of themselves: "It does not hold" there (docs/OUTSIDENESS.md 6.2)
  unseen: [5, 17] as const, // metres to what has not seen him
  leaves: 1.1, // metres he may go before it lets go of what it is at
} as const;
