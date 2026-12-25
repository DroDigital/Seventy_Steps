/** The bands every horror's fight is held to (docs/REBALANCE.md), and what misses them. Measured by tests/bandRuns.ts. */

import type { Tally } from './bandRuns';
import type { PersonaId } from './personas';

export interface Band {
  won: readonly [number, number]; // the share of the fights won
  seconds?: readonly [number, number]; // how long the won ones last
}

type At = 'standing' | 'cap';

/** What the horrors come to all together: the bands as the plan writes them. */
export const WHOLE: Readonly<Record<At, Readonly<Record<PersonaId, Band>>>> = {
  standing: { masher: { won: [0, 0.1] }, learner: { won: [0.1, 0.6] }, adept: { won: [0.8, 1], seconds: [90, 300] } },
  cap: { masher: { won: [0, 0.1] }, learner: { won: [0.5, 1] }, adept: { won: [0.9, 1], seconds: [45, 200] } },
};

/**
 * What one horror may come to in twelve fights. A dozen is few: a horror that is won one time in ten wins none of a dozen or three of it, and a
 * change anywhere in the game deals the dozen anew. So each may stray this much from the plan's, and no further; all of them together may not.
 */
export const EACH: typeof WHOLE = {
  standing: { masher: { won: [0, 0.25] }, learner: { won: [0, 0.85] }, adept: { won: [0.58, 1], seconds: [75, 330] } },
  cap: { masher: { won: [0, 0.34] }, learner: { won: [0.25, 1] }, adept: { won: [0.8, 1], seconds: [40, 240] } },
};

/**
 * Those with bands of their own. Azathoth is to be "the most challenging boss fight of all" (asked, 2026-10-29): one who has grown strong but still
 * learns the fight may lose more of them than they win, and one who knows it needs longer than for any other.
 */
export const OWN: Readonly<Record<string, typeof WHOLE>> = {
  azathoth: {
    standing: { ...EACH.standing, adept: { won: [0.65, 1], seconds: [200, 400] } },
    cap: { ...EACH.cap, learner: { won: [0.08, 1] }, adept: { won: [0.8, 1], seconds: [120, 380] } },
  },
};
/**
 * The later journeys: the same horrors, hardier and heavier, for one who has beaten them once. On the next journey they are to be won as the first
 * time by one who knows them, and on the seventh, which is meant to be steep, still to be won by one who has everything; by one who never dodges, on neither.
 */
export const LATER = {
  ng1: { masher: { whole: [0, 0.06], each: [0, 0.25] }, adept: { whole: [0.8, 1], each: [0.25, 1] } },
  ng7cap: { adept: { whole: [0.6, 1], each: [0.08, 1] } },
} as const satisfies Readonly<Record<string, Readonly<Partial<Record<PersonaId, { whole: readonly [number, number]; each: readonly [number, number] }>>>>>;

/** What the horror `id` alone is held to. */
export const bandsFor = (id: string): typeof WHOLE => OWN[id] ?? EACH;

type Pack = 'alone' | 'three';

/** What an ordinary enemy's fight may cost, in bars of health, where it is first met and where it is hardest: the bands as the plan writes them. Vermin have none. */
export const COMMON: Readonly<Record<'lesser' | 'greater', Readonly<Partial<Record<Pack, Readonly<Record<PersonaId, readonly [number, number]>>>>>>> = {
  lesser: { alone: { masher: [0.1, 0.5], learner: [0, 0.35], adept: [0, 0.15] }, three: { masher: [0.7, Infinity], learner: [0, 1.2], adept: [0, 0.8] } },
  greater: { alone: { masher: [0.6, Infinity], learner: [0, 0.8], adept: [0, 0.4] } },
};

/** What one of them may come to, the kinds being as unlike as they are: all of a rank together are held to the plan's. */
export const COMMON_EACH: typeof COMMON = {
  lesser: { alone: { masher: [0, 0.6], learner: [0, 0.45], adept: [0, 0.25] }, three: { masher: [0.2, Infinity], learner: [0, 1.5], adept: [0, 1.1] } },
  greater: { alone: { masher: [0.25, Infinity], learner: [0, 1.15], adept: [0, 0.75] } },
};

/** What a whole fight costs in bars of health: those of one who falls stand for the share of it they lasted. */
export const barsOf = (r: Pick<Tally, 'bar' | 'foe' | 'wins'>): number => r.bar / Math.max(0.1, 1 - r.foe * (1 - r.wins));

export const outside = (x: number, [least, most]: readonly [number, number]): boolean => x < least - 1e-9 || x > most + 1e-9;
const percent = (x: number): string => `${Math.round(x * 100)}%`;

/** What of `r` is outside `bands`, in words; nothing where it holds. */
export function misses(r: Tally, bands: typeof WHOLE): string[] {
  const band = bands[r.place as At][r.who];
  const out: string[] = [];
  if (outside(r.wins, band.won)) out.push(`${r.id}, the ${r.who} at the ${r.place}: ${percent(r.wins)} won, of ${band.won.map(percent).join(' to ')}`);
  if (band.seconds && r.wins > 0 && outside(r.seconds, band.seconds)) out.push(`${r.id}, the ${r.who} at the ${r.place}: ${r.seconds.toFixed(0)} seconds, of ${band.seconds.join(' to ')}`);
  return out;
}
