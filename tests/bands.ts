/** The bands every horror's fight is held to (docs/REBALANCE.md), and what misses them. Measured by tests/bandRuns.ts. */

import type { PunishBand } from '../src/data/bossPunish';
import type { Tally } from './bandRuns';
import type { PersonaId } from './personas';

export interface Band {
  won: readonly [number, number]; // the share of the fights won
  seconds?: readonly [number, number]; // how long the won ones last
}

type At = 'standing' | 'cap';
type Bands = Readonly<Record<At, Readonly<Record<PersonaId, Band>>>>;

/**
 * What the horrors of one band come to all together, as the plan writes it: the first hours the gentlest, the end the hardest (2026-12-25, played
 * and found "a little too hard", "especially early on"; before, one band held them all, and a learner won 10% to 60% of the fights at the standing).
 * Each is what they were measured at over 36 fights a figure, and what a dozen may stray from it.
 */
export const WHOLE: Readonly<Record<PunishBand, Bands>> = {
  first: {
    standing: { masher: { won: [0, 0.06] }, learner: { won: [0.7, 0.92] }, adept: { won: [0.9, 1] } },
    cap: { masher: { won: [0, 0.25] }, learner: { won: [0.85, 1] }, adept: { won: [0.95, 1] } },
  },
  middle: {
    standing: { masher: { won: [0, 0.06] }, learner: { won: [0.47, 0.72] }, adept: { won: [0.9, 1] } },
    cap: { masher: { won: [0, 0.25] }, learner: { won: [0.75, 1] }, adept: { won: [0.95, 1] } },
  },
  deep: {
    standing: { masher: { won: [0, 0.06] }, learner: { won: [0.45, 0.72] }, adept: { won: [0.9, 1] } },
    cap: { masher: { won: [0, 0.2] }, learner: { won: [0.75, 1] }, adept: { won: [0.95, 1] } },
  },
  last: {
    standing: { masher: { won: [0, 0.06] }, learner: { won: [0.3, 0.6] }, adept: { won: [0.9, 1] } },
    cap: { masher: { won: [0, 0.2] }, learner: { won: [0.7, 1] }, adept: { won: [0.95, 1] } },
  },
};

/**
 * What one horror may come to in twelve fights. A dozen is few: a horror that is won one time in three wins one of a dozen or eight of it, and a
 * change anywhere in the game deals the dozen anew. So each may stray this much from its band's, and no further; all of them together may not.
 */
export const EACH: Bands = {
  standing: { masher: { won: [0, 0.34] }, learner: { won: [0.08, 1] }, adept: { won: [0.65, 1], seconds: [60, 330] } },
  cap: { masher: { won: [0, 0.6] }, learner: { won: [0.25, 1] }, adept: { won: [0.8, 1], seconds: [40, 240] } },
};

/**
 * Three whose blows are so slow and so broad that dodging half of them is worth little: one who has bought everything and never dodges wins about
 * half of these (96 fights each), and one still learning no more at the standing. Nothing tried parts the two (docs/DECISIONS.md, 2026-12-25).
 */
const BROAD: Bands = { ...EACH, cap: { ...EACH.cap, masher: { won: [0, 0.75] } } };

/**
 * Those with bands of their own. Azathoth is to be "the most challenging boss fight of all" (asked, 2026-10-29): one still learning seldom wins it at
 * the standing, and one who knows it needs longer than for any other.
 */
export const OWN: Readonly<Record<string, Bands>> = {
  dunwich_horror: BROAD,
  father_dagon: BROAD,
  cthulhu: BROAD,
  azathoth: {
    standing: { ...EACH.standing, learner: { won: [0, 0.42] }, adept: { won: [0.65, 1], seconds: [200, 400] } },
    cap: { ...EACH.cap, adept: { won: [0.8, 1], seconds: [120, 380] } },
  },
};

/**
 * The later journeys: the same horrors, hardier and heavier, for one who has beaten them once. On the next journey they are to be won as the first
 * time by one who knows them, and on the seventh, which is meant to be steep, still to be won by one who has everything; by one who never dodges, on neither.
 */
export const LATER = {
  ng1: { masher: { whole: [0, 0.06], each: [0, 0.34] }, adept: { whole: [0.8, 1], each: [0.25, 1] } },
  ng7cap: { adept: { whole: [0.6, 1], each: [0.08, 1] } },
} as const satisfies Readonly<Record<string, Readonly<Partial<Record<PersonaId, { whole: readonly [number, number]; each: readonly [number, number] }>>>>>;

/** What the horror `id` alone is held to. */
export const bandsFor = (id: string): Bands => OWN[id] ?? EACH;

type Pack = 'alone' | 'three';

/**
 * What an ordinary enemy's fight may cost, in bars of health, where it is first met and where it is hardest: the bands as the plan writes them. Vermin
 * have none. (2026-12-25, eased after it was played: about three fifths of what the rebalance had made them cost.)
 */
export const COMMON: Readonly<Record<'lesser' | 'greater', Readonly<Partial<Record<Pack, Readonly<Record<PersonaId, readonly [number, number]>>>>>>> = {
  lesser: { alone: { masher: [0.05, 0.3], learner: [0, 0.2], adept: [0, 0.1] }, three: { masher: [0.4, Infinity], learner: [0, 0.75], adept: [0, 0.6] } },
  greater: { alone: { masher: [0.3, Infinity], learner: [0, 0.55], adept: [0, 0.4] } },
};

/** What one of them may come to, the kinds being as unlike as they are: all of a rank together are held to the plan's. */
export const COMMON_EACH: typeof COMMON = {
  lesser: { alone: { masher: [0, 0.4], learner: [0, 0.3], adept: [0, 0.25] }, three: { masher: [0.1, Infinity], learner: [0, 1.3], adept: [0, 1.1] } },
  greater: { alone: { masher: [0.1, Infinity], learner: [0, 1.1], adept: [0, 0.75] } },
};

/** What a whole fight costs in bars of health: those of one who falls stand for the share of it they lasted. */
export const barsOf = (r: Pick<Tally, 'bar' | 'foe' | 'wins'>): number => r.bar / Math.max(0.1, 1 - r.foe * (1 - r.wins));

export const outside = (x: number, [least, most]: readonly [number, number]): boolean => x < least - 1e-9 || x > most + 1e-9;
const percent = (x: number): string => `${Math.round(x * 100)}%`;

/** What of `r` is outside `bands`, in words; nothing where it holds. */
export function misses(r: Tally, bands: Bands): string[] {
  const band = bands[r.place as At][r.who];
  const out: string[] = [];
  if (outside(r.wins, band.won)) out.push(`${r.id}, the ${r.who} at the ${r.place}: ${percent(r.wins)} won, of ${band.won.map(percent).join(' to ')}`);
  if (band.seconds && r.wins > 0 && outside(r.seconds, band.seconds)) out.push(`${r.id}, the ${r.who} at the ${r.place}: ${r.seconds.toFixed(0)} seconds, of ${band.seconds.join(' to ')}`);
  return out;
}
