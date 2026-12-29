/**
 * The five afflictions (2026-12-29, asked: "distinct status effects triggered by specific attacks, including bleeding, sanity degradation,
 * poisoning, burning, and freezing"; docs/AFFLICTIONS.md §2). One set of rules for both sides: a blow that carries one loads it, 0 to 100, and
 * at 100 it takes hold. What each does to the investigator, and what to a foe, stands here; which blow carries which is
 * data/blowAfflictions.ts, who withstands it data/affinities.ts, and the working of it systems/afflictions.ts. Data only.
 */

export const AFFLICTION_IDS = ['bleed', 'poison', 'burn', 'frost', 'delirium'] as const;
export type AfflictionId = (typeof AFFLICTION_IDS)[number];

/** What a blow, a bolt, a pool or a cloud carries: which affliction, and how much of it one touch loads. */
export interface Carried {
  kind: AfflictionId;
  load: number;
}

/** How they load and wear off, on either side. */
export const AILING = {
  full: 100, // it takes hold here
  second: 60, // frames in a second (SIM.hz)
  calm: 240, // frames without another touch of it before the load begins to run off...
  fade: 12, // ...at this much a second
  beat: 30, // frames between one hurt of an affliction that wears on and the next
  harden: 1.4, // a horror's load weighs this much less each time one has held it
  answers: { burn: 'frost', frost: 'burn' } as Readonly<Partial<Record<AfflictionId, AfflictionId>>>, // one taking hold puts the other out
} as const;

/** What an affliction is to one frail against it, hardy against it, or neither: how its load counts, and what it then does. */
export const TEMPER = {
  frail: { load: 1.5, effect: 1.25 },
  plain: { load: 1, effect: 1 },
  hardy: { load: 0.625, effect: 0.75 },
} as const;
export type Temper = keyof typeof TEMPER;

/** What it does to the investigator (shares are of their whole health; the difficulty weighs them as it does a foe's blow). */
export const ON_HIM = {
  bleed: { frames: 600, atOnce: 0.05, second: 0.009, hurried: 2 }, // `hurried`: while they run or roll
  poison: { frames: 1320, atOnce: 0, second: 0.008, dose: 0.5 }, // `dose`: the share a dose of Reagent mends that burns it out
  burn: { frames: 300, atOnce: 0, second: 0.026, roll: 0.5, out: 60, rain: 2 }, // a roll leaves this share of what is left, and one that leaves fewer frames than `out` puts it out; rain wears it off this much faster
  frost: { frames: 600, atOnce: 0.04, second: 0, breath: 0.6, pace: 0.88 }, // the breath regained, and the pace
  delirium: { frames: 480, atOnce: 0, second: 0, mind: 12, mindSecond: 1.1 }, // sanity at once, and a second
} as const;

/** By what a foe is: one of the ordinary run, a greater one, a horror. */
export type Stature = 'lesser' | 'greater' | 'horror';

/** What it does to a foe (shares of its whole health). */
export const ON_FOES = {
  bleed: { frames: 45, atOnce: { lesser: 0.12, greater: 0.09, horror: 0.03 }, over: null }, // a burst; the frames are only the picture's
  poison: { frames: 720, atOnce: null, over: { lesser: 0.2, greater: 0.15, horror: 0.04 } },
  burn: { frames: 300, atOnce: null, over: { lesser: 0.14, greater: 0.1, horror: 0.03 } },
  frost: { frames: 540, atOnce: { lesser: 0.05, greater: 0.05, horror: 0.015 }, over: null, pace: 0.7, taken: { lesser: 1.15, greater: 1.15, horror: 1.08 } },
  delirium: { frames: 96, atOnce: null, over: null, stance: 1 / 3 }, // it reels (its `parried`); a horror's stance loses this share
} as const;

/** The colour each is told by, wherever it is drawn (the HUD's signs, the bars, an oil's sheen, drops and motes). */
export const AIL_COLOUR: Readonly<Record<AfflictionId, string>> = {
  bleed: '#c8382e',
  poison: '#8fae3a',
  burn: '#f08a35',
  frost: '#9cd4ea',
  delirium: '#b489d8',
};
