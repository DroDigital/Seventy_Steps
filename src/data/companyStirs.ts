/**
 * What comes to the investigator of itself on the road of those he stood by, in numbers (2027-01-02; docs/OUTSIDENESS.md 8.5; the rule: systems/company.ts; how it looks: render/company/).
 * It is the limbs' list turned round (data/limbStirs.ts), on the same clock (systems/stirClock.ts): the more people he stood by and the sounder his mind, the oftener. Half of it is of
 * no use to anybody, a third a small help, the rest a small nuisance, weight for weight as theirs is, and taken together it gives nothing (tests/company.test.ts). Nobody asks for it. Data only.
 */

import type { Worth } from './limbStirs';

export type CompanyKind = 'walk' | 'stare' | 'wash' | 'leap' | 'rat' | 'threshold' | 'moths' | 'lamp' | 'dog' | 'strap';

/** Who or what it is that comes. */
export type Comer = 'kitten' | 'moths' | 'house' | 'dog' | 'strap';

export interface CompanyDef {
  worth: Worth;
  who: Comer;
  often: number; // its weight among those that fit
  from: 2 | 3 | 4 | 5; // the step from which one may see it
  stays: readonly [least: number, most: number]; // seconds it is about him, from where it comes out to where it is gone
  does: number; // seconds after it has come near that it does what it came for
  lasts: number; // ...and how long it is at that
}

export const COMPANY_DEFS: Readonly<Record<CompanyKind, CompanyDef>> = {
  walk: { worth: 'none', who: 'kitten', often: 1.8, from: 2, stays: [70, 115], does: 0, lasts: 0 }, // it walks along with him for a while, on the wall where there is one
  stare: { worth: 'help', who: 'kitten', often: 0.9, from: 2, stays: [26, 40], does: 2, lasts: 9 }, // it stops, with its back up, and looks at something that has not seen him
  wash: { worth: 'help', who: 'kitten', often: 1.4, from: 2, stays: [34, 50], does: 3, lasts: 15 }, // it sits down before something, and washes
  leap: { worth: 'help', who: 'kitten', often: 1, from: 3, stays: [4, 4], does: 0.9, lasts: 0 }, // once, at somebody's face, and over the wall again
  rat: { worth: 'none', who: 'kitten', often: 1.4, from: 3, stays: [26, 40], does: 0, lasts: 7 }, // it has brought him something, and lays it before his feet
  threshold: { worth: 'nuisance', who: 'kitten', often: 0.8, from: 2, stays: [40, 60], does: 0, lasts: 26 }, // it lies down in the doorway he wants to go through
  moths: { worth: 'nuisance', who: 'moths', often: 1, from: 3, stays: [26, 40], does: 6, lasts: 16 }, // more and more of them at his lantern, and the light is unquiet
  lamp: { worth: 'none', who: 'house', often: 1.6, from: 3, stays: [7, 7], does: 1.2, lasts: 4.4 }, // somebody lifts a lamp in a window as he goes by, and sets it down again
  dog: { worth: 'nuisance', who: 'dog', often: 1.6, from: 4, stays: [14, 20], does: 0.5, lasts: 12 }, // along the fence, beside itself with joy
  strap: { worth: 'none', who: 'strap', often: 1.2, from: 2, stays: [5, 5], does: 1, lasts: 3 }, // what he carries of somebody's: the bell, the whistle, the watch
};
export const COMPANY_KINDS = Object.keys(COMPANY_DEFS) as readonly CompanyKind[];

export const COMPANY = {
  /** Minutes from one to the next, in the mean: with a whole mind, and with none left. */
  mean: { 2: [7, 11], 3: [5, 8], 4: [4, 6.5], 5: [3.5, 5.5] } as Readonly<Record<2 | 3 | 4 | 5, readonly [sound: number, lost: number]>>,
  look: 20, // frames between two looks round, once one is due and nothing fits
  unseen: [5, 17] as const, // metres to what has not seen him: as far as a limb points
  hidden: 14, // metres within which it knows of something hidden
  doorway: [2.4, 7] as const, // metres before him a narrow way is that it lies down in
  window: [4, 15] as const, // ...and a window with somebody behind it
  yard: 20, // ...and a house with a dog
  bare: 5, // ...and a road or a street, or...
  wall: 9, // ...a wall, without one of which it is not seen, and does not come for a walk
  people: 3, // ...and how near nobody else may be, or it does not come out
  heard: 12, // metres a dog carries: as far as a jar on the floor
  apart: 9, // metres behind his back, or behind something, at which it comes out and goes
} as const;

/** What a land has: cats as everywhere; more of them than anywhere; whippoorwills that fall silent in its place; a bird that is going the same way; no cat at all, and one notices; or nothing alive. */
export type Keeps = 'cats' | 'many' | 'whippoorwills' | 'penguin' | 'missing' | 'nothing';

/** By region (data/regions.ts); one that is not named has nothing alive that would come. "I wondered at the complete absense of cats and dogs from Innsmouth." */
export const LAND_KEEPS: Readonly<Record<string, Keeps>> = __DEMO__ ? { hub: 'cats', arkham: 'cats' } : { // (the demo names no land it has not: tests/demoLeak.test.ts)
  hub: 'cats', arkham: 'cats', providence: 'cats', dunwich: 'whippoorwills', vermont: 'whippoorwills', innsmouth: 'missing', mountains: 'penguin', dreamlands: 'many', slumber_stairs: 'many',
};
export const keepsAt = (region: string | undefined): Keeps => LAND_KEEPS[region ?? ''] ?? 'nothing';

/** What is written down of one the first time in a life (data/lang/outside/): under a key of its own in what has been told. */
export type CompanyLine = 'same' | 'rat' | 'button' | 'sewn' | 'strap' | 'missing' | 'penguin';
export const companyKey = (line: CompanyLine): string => `company:${line}`;
