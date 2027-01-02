/**
 * The Tall Man's path in numbers (2026-12-28; docs/OUTSIDENESS.md 3 and 7.2): how much of what does not belong here is in the investigator.
 * Dr. Armitage's word for it is *outsideness* ("The Dunwich Horror"); the author's, for the work, is corruption. It grows by deeds alone
 * (data/deeds.ts), and never by killing, dying, a failing mind or a drug; nor by anybody's death but one: of whoever the investigator had taken into his
 * care, and lost while he was there (the author, 2026-12-29; docs/IN_YOUR_CARE.md). What it is at any moment is worked out in systems/outsideness.ts.
 * Data only.
 */

import type { Stage } from './asks/types';

export const OUTSIDE = {
  shadow: 6, // the weight from which the shadow has the limbs (stage II): no step is asked for it
  asks: [12, 30, 55], // the weight from which each of the three steps is asked: the Oath, the Secret Name, the Throne
  weighs: [6, 10, 15], // what each of them weighs itself
  lands: [1, 2, 4], // and in how many lands a horror must have fallen by then
  page: 60, // so much a page holds of deeds, the steps not counted: what comes on top of it the oldest lines give up, whose ink has gone pale by itself (2027-01-02)
  chalks: 3, // so many signs wiped from doors count, and no more (data/deeds.ts `chalk_<who>`)
  herald: 70, // the threshold of the herald's ending: the last step taken, and this much in all
} as const;

/** The weights of the deeds (data/deeds.ts). */
export const WEIGHT = { silence: 3, courtesy: 3, wrong: 5, chalk: 5, stone: 6, betrayal: 8 } as const;

/**
 * What a good decision takes off again (the author, 2026-12-29: "making good decisions should also lower the state of corruption accordingly"): the
 * one beside each of the weights above takes off exactly what it would have weighed to do the other thing (2027-01-02, for the author's other word:
 * "both paths should present balanced advantages and disadvantages, maintaining parity between the two options"; until then it was a little less).
 * Where nothing evil could have been said it is the smallest.
 */
export const GOOD = {
  silence: WEIGHT.silence, // and what ends somebody's waiting where nothing evil could have been said
  wrong: WEIGHT.wrong,
  betrayal: WEIGHT.betrayal,
  kept: WEIGHT.wrong, // somebody brought through who was in his care, whoever it was (docs/IN_YOUR_CARE.md)
  declined: WEIGHT.courtesy, // the tall man's courtesy turned down
} as const;

/** The ways back that are done with one's own hands and feet (docs/OUTSIDENESS.md 3.3). */
export const BY_HAND = {
  stood: 20, // seconds he has stood still, so that he has been turned
  within: 12, // ...and so many seconds after that he has to be walking against it
  north: 30, // seconds of walking north in which it lets go
  off: 0.7, // radians to either side that are still north
  pause: 2, // seconds he may stop on the way
  hurt: 0.9, // of his whole health, once he has said his name at a sign, until a horror falls
} as const;

/** How the two things in the table below go that have a course in time (`mends`, `steady`), and where a dose begins to do less (`dose`). */
export const WOUNDS = {
  rate: 0.008, // of his whole health, a second: what has taken half of it is a minute in closing
  fight: 8, // seconds nothing has hunted him before the next blow is the first of a fight again
  half: 0.5, // of his whole health: a dose taken above it was not needed
} as const;

/** How an answer is taken (docs/OUTSIDENESS.md 5.1 and 6.3): every one is held alike until the Secret Name; from then on the one that is his comes easily, and the others do not. And the light moves to his by itself. */
export const LEAN = {
  hold: 0.5, // seconds any answer is held
  name: { his: 0.4, other: 1.2 }, // from stage IV on, where one of the answers is a deed of his path
  last: { his: 0.4, other: 3 }, // at stage V: the hardest reply in the game
  throne: 1.5, // the yes to the third step, whatever the stage
  names: 3, // the names read aloud at the foot of the throne, once (docs/OUTSIDENESS.md 9.4)
  from: 2, // the stage from which the light leans to his
  after: 3, // ...once no hand has been on the list for so many seconds
  starts: 3, // and the stage from which it starts there
} as const;

/** The stages by name, as the book's foot and the Elder Sign's page say them (data/lang/outside/). */
export const STAGE_IDS = ['none', 'claim', 'shadow', 'mark', 'name', 'transfiguration'] as const;

/** What a stage gives and what it takes: one thing one can do or see, and its price, the same thing from behind. A stage has all that the ones before it have, unless it says otherwise. */
export interface StageRow {
  knack: number; // metres within which what lies hidden gives one low note, once (0: none)
  rest: number; // the share of the mind an Elder Sign mends, until the truth is told to somebody
  sights: boolean; // hidden places show in the dark, and what lies in wait
  heard: number; // how much farther what hunts hears him, as a factor
  steady: boolean; // the first blow of a fight does not stagger him
  lamp: number; // how fast lamplight mends the mind, as a factor
  mends: number; // wounds close by themselves up to this share of the whole, out of a fight (0: they do not)
  beasts: boolean; // creatures that are beasts do not begin a fight
  prices: number; // what traders ask, as a factor
  dose: number; // what a dose of the Reagent does that is taken above half his health, as a factor (2027-01-02: taken below it, it does all it ever did. With every dose halved for what it gives above the half, a person won 19 fights in 100 for 70)
  unlit: boolean; // he sees what is near without a lamp
  force: number; // the weight of his blows, as a factor
  hurt: number; // what he takes, as a factor
  fire: number; // ...of fire, on top of that
  silver: boolean; // silver burns the hand that loads it
  limbs: number; // how many there are on him
  sky: number; // degrees across that the thing in the sky is, in the last part of the night (0: not there)
}

const NONE: StageRow = { knack: 0, rest: 1, sights: false, heard: 1, steady: false, lamp: 1, mends: 0, beasts: false, prices: 1, dose: 1, unlit: false, force: 1, hurt: 1, fire: 1, silver: false, limbs: 0, sky: 0 };
const CLAIM: StageRow = { ...NONE, knack: 12, rest: 0.9, sky: 2 };
const SHADOW: StageRow = { ...CLAIM, sights: true, heard: 1.25, sky: 4 };
const MARK: StageRow = { ...SHADOW, steady: true, lamp: 0.5, limbs: 1, sky: 7 };
const NAME: StageRow = { ...MARK, mends: 0.5, beasts: true, prices: 1.2, dose: 0.5, limbs: 2, sky: 12 };
const TRANSFIGURATION: StageRow = { ...NAME, unlit: true, force: 1.125, hurt: 1.15, fire: 1.25, silver: true, limbs: 6, sky: 0 };

/** One row a stage, from none to the last. */
export const STAGE_ROWS: Readonly<Record<Stage, StageRow>> = { 0: NONE, 1: CLAIM, 2: SHADOW, 3: MARK, 4: NAME, 5: TRANSFIGURATION };

/** The weights at which the third and the fourth limb come, within stage IV. */
export const MORE_LIMBS = [40, 47] as const;
