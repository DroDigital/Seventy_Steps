/**
 * The other road in numbers (2027-01-02; docs/OUTSIDENESS.md 8): how many names stand on the page *Those I stood by*, and what each of its five steps gives and takes. It is the
 * counterpart of data/outside.ts, number for number, for the author's word of that day: "both paths should present balanced advantages and disadvantages, maintaining parity between the two
 * options". Nobody asks for a signature here. It is counted in people, a step comes at a rest, and nobody has both roads whole. What holds at any moment is worked out in
 * systems/standing.ts; where one of the two comes out ahead (docs/OUTSIDENESS.md 8.8) its gift is made smaller here or there, and the other's is never raised to meet it. Data only.
 */

import type { Stage } from './asks/types';

/** A step of it, none to the last. */
export type Standing = 0 | 1 | 2 | 3 | 4 | 5;

export const STANDING = {
  names: [0, 0, 3, 5, 8, 11], // how many names a step asks for (the first asks for none, but that one of them has been told the truth of that night)
  lands: [0, 0, 0, 1, 2, 4], // and in how many lands a horror must have fallen by then, as on the other road
  most: [5, 5, 3, 1, 0, 0], // how far it goes at each stage of the Tall Man's path: with the limbs in the shadow to the third step, with the Oath to the first, and from the Secret Name on there is none
} as const;

/** Its steps by name, as the foot of the page and the Elder Sign's say them (data/lang/outside/). */
export const STANDING_IDS = ['none', 'simply', 'unmarked', 'guard', 'known', 'midst'] as const;

/** What a step gives and what it takes. A step has all that the ones before it have. Beside each, what stands in its place on the other road (data/outside.ts `StageRow`). */
export interface StandingRow {
  rest: number; // the share of the mind an Elder Sign mends (the other: 0.9)
  knack: boolean; // whether what lies hidden still gives its low note (the other: it does)
  kitten: 0 | 1 | 2 | 3 | 4; // the small black one: none, as long as a hand, on legs, a cat, and with others behind it (the other: what is in his shadow, and grows out of him)
  seen: number; // how much farther what hunts by eye sees him in the dark while his lantern is lit, as a factor (the other: how much farther he is heard)
  lamp: number; // how fast lamplight mends the mind, as a factor (the other: half as fast)
  edge: number; // seconds a lesser foe stops at the edge of his light, the first time in a fight (the other: the first blow does not stagger him)
  dread: number; // how much more of the mind what horrifies takes, as a factor (the other: nothing)
  prices: number; // what traders ask, as a factor (the other: a fifth more)
  putBy: boolean; // once in every land something has been put by for him at a sign (the other: wounds close to half by themselves)
  waited: boolean; // and once in a land at the most somebody waits for him on a road by night (the other: a dose does half above half his health)
  home: boolean; // once between two rests he is brought home from a fall out of doors (the other: an eighth more in his blows, and eyes that need no lamp)
  coat: boolean; // one of his doses is not in his case but turns up in his coat when the last is gone (the other: he takes three twentieths more)
  throat: boolean; // he clears his throat: a blow from behind has no weight of its own (the other: fire, and silver in the hand)
}

const NONE: StandingRow = { rest: 1, knack: true, kitten: 0, seen: 1, lamp: 1, edge: 0, dread: 1, prices: 1, putBy: false, waited: false, home: false, coat: false, throat: false };
const SIMPLY: StandingRow = { ...NONE, knack: false };
const UNMARKED: StandingRow = { ...SIMPLY, kitten: 1, seen: 1.25 };
const GUARD: StandingRow = { ...UNMARKED, kitten: 2, lamp: 1.5, edge: 0.5, dread: 1.1 };
const KNOWN: StandingRow = { ...GUARD, kitten: 3, prices: 0.8, putBy: true, waited: true };
const MIDST: StandingRow = { ...KNOWN, kitten: 4, home: true, coat: true, throat: true };

/** One row a step, from none to the last. */
export const STANDING_ROWS: Readonly<Record<Standing, StandingRow>> = { 0: NONE, 1: SIMPLY, 2: UNMARKED, 3: GUARD, 4: KNOWN, 5: MIDST };

/** How far this road goes for whoever is at a stage of the other. */
export const mostAt = (stage: Stage): Standing => STANDING.most[stage];
