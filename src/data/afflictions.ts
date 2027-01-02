/**
 * The five afflictions (2026-12-29, asked: "distinct status effects triggered by specific attacks, including bleeding, sanity degradation,
 * poisoning, burning, and freezing"; docs/AFFLICTIONS.md §2). One set of rules for both sides, a gauge as Elden Ring has it (2027-01-02, asked:
 * "research on how the status effect gauge works in Elden ring and apply it"; docs/AFFLICTIONS.md §2): a blow that carries one fills its gauge by so much, it runs off
 * slowly as soon as the blows stop, and full, it takes hold and is empty again. How much a gauge holds is the body's own: the investigator's grows with
 * their levels (`GRIT`), a foe's with every time the same thing has held it (`HARDENS`). What each does to the investigator, and what to a foe, stands
 * here; which blow carries which is data/blowAfflictions.ts, what a weapon's edge opens data/weapons.ts, who withstands it data/affinities.ts, and the
 * working of it systems/afflictions.ts. Data only.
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
  full: 100, // what a gauge holds: the investigator's with no levels, an ordinary foe's the first time
  second: 60, // frames in a second (SIM.hz)
  calm: 45, // frames without another touch of it before the load begins to run off...
  fade: 5, // ...at this much a second: from half full, ten seconds
  beat: 30, // frames between one hurt of an affliction that wears on and the next
  again: ['bleed'] as readonly AfflictionId[], // what fills again while it holds: a wound can be opened beside a wound. The others wait until they have run their course
  answers: { burn: 'frost', frost: 'burn' } as Readonly<Partial<Record<AfflictionId, AfflictionId>>>, // one taking hold puts the other out
} as const;

/** What a level adds to what the investigator's gauge of each holds: one of the attribute that withstands it, and one of any (insight's Resolve, for the mind's). */
export const GRIT = {
  of: { bleed: 'endurance', poison: 'vigour', burn: 'vigour', frost: 'endurance', delirium: 'resolve' },
  own: { endurance: 1, vigour: 1, resolve: 8 },
  any: 0.25,
} as const satisfies { of: Record<AfflictionId, 'endurance' | 'vigour' | 'resolve'>; own: Record<'endurance' | 'vigour' | 'resolve', number>; any: number };

/** What a foe's gauge of an affliction holds after that one has held it once, twice and so on, times the first (the last stands for every time after). */
export const HARDENS = {
  lesser: [1, 1.21, 1.49, 1.91, 2.89],
  greater: [1, 1.28, 1.7, 2.68, 4],
  horror: [1, 1.31, 2.23, 3.67],
} as const satisfies Record<'lesser' | 'greater' | 'horror', readonly number[]>;

/** What an affliction is to one frail against it, hardy against it, or neither: how its load counts, and what it then does. */
export const TEMPER = {
  frail: { load: 1.5, effect: 1.25 },
  plain: { load: 1, effect: 1 },
  hardy: { load: 0.625, effect: 0.75 },
} as const;
export type Temper = keyof typeof TEMPER;

/**
 * What the investigator takes to be rid of each, its gauge emptied with it (2027-01-02, asked: "all status effects, with the exception of the sanity effect, may be resolved through reagent consumption; the
 * sanity status may be restored by consuming laudanum in the standard manner"). The dose does all else it does, and mends as much as ever.
 */
export const REMEDY: Readonly<Record<AfflictionId, 'reagent' | 'laudanum'>> = { bleed: 'reagent', poison: 'reagent', burn: 'reagent', frost: 'reagent', delirium: 'laudanum' };

/**
 * How each wanes while it holds (2027-01-02, asked: what is seen and what it does go together, and every roll takes some of a fire): what it does, and what is seen of it, is the share of it that is left, to
 * this power: whole as it takes hold, nothing as it ends. What is written of it below is the mean over its whole course, so that a course run to its end takes what it says.
 */
export const WANES: Readonly<Record<AfflictionId, number>> = { bleed: 0.5, poison: 0.35, burn: 0.7, frost: 0.4, delirium: 0.5 };

/**
 * What the place and the body have to say in them, on either side (2027-01-02, asked: "burning conditions should be inapplicable during rain", "the freeze condition should dissipate when standing near a fire", and "additional
 * context-specific mechanics should follow similar logical principles"). `held`: the seconds a whole course of it lasts there; `load`: what its gauge loses a second. The cold of a place is data/placeAfflictions.ts's.
 */
export const EASES = {
  rain: { held: 1.5, load: 60 }, // a fire under the rain, where none is kindled (systems/wet.ts)...
  water: { held: 0.2, load: 400 }, // ...and in water
  fire: { held: 2, load: 45 }, // the cold by a fire, or under a lamp, as near as one can stand
  light: 4, // how much faster a gauge of delirium runs off in the light of one
  still: 1.5, // how much faster a wound closes on one who stands still
  every: 6, // frames between two looks at how warm and how light it is about a body
} as const;

/** What it does to the investigator (shares are of their whole health; the difficulty weighs them as it does a foe's blow). */
export const ON_HIM = {
  bleed: { frames: 360, atOnce: 0.1, second: 0.006, hurried: 2 }, // the blood it costs at once, and the wound's own running after; `hurried`: while they run or roll
  poison: { frames: 1320, atOnce: 0, second: 0.008 },
  burn: { frames: 300, atOnce: 0, second: 0.026, roll: 0.3, smothers: 0.45, out: 0.12 }, // a roll takes this share of its whole course off it, or of its gauge, and where the ground smothers it (snow, mud, sand, shallows) so much; one that leaves less than `out` puts it out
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
