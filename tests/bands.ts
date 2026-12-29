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
 * What a player has against a horror comes in three measures: half of what it is met with (come too early), its standing, and everything there is to
 * buy. What is bought past the standing counts (2026-12-28, asked: "reducing the damage penalty applied when a player is over-leveled for a boss
 * fight"), the more the earlier the horror (data/playTuning.ts `MEASURE.past`). So one who never dodges loses at the standing as ever, but wins two
 * in three of the first hours' horrors once they have outgrown them, half of the next ring's, and one in four of the last's.
 */

/**
 * What the horrors of one band come to all together, as the plan writes it: the first hours the gentlest, the end the hardest (2026-12-25, played
 * and found "a little too hard", "especially early on"; before, one band held them all, and a learner won 10% to 60% of the fights at the standing).
 * Each is what they were measured at over 36 fights a figure (the masher's at the cap over twelve), and what a dozen may stray from it.
 */
export const WHOLE: Readonly<Record<PunishBand, Bands>> = {
  first: {
    standing: { masher: { won: [0, 0.06] }, learner: { won: [0.7, 0.92] }, adept: { won: [0.9, 1] } },
    cap: { masher: { won: [0.5, 0.85] }, learner: { won: [0.9, 1] }, adept: { won: [0.95, 1] } },
  },
  middle: {
    standing: { masher: { won: [0, 0.06] }, learner: { won: [0.47, 0.72] }, adept: { won: [0.9, 1] } },
    cap: { masher: { won: [0.33, 0.65] }, learner: { won: [0.85, 1] }, adept: { won: [0.95, 1] } },
  },
  deep: {
    standing: { masher: { won: [0, 0.06] }, learner: { won: [0.45, 0.72] }, adept: { won: [0.9, 1] } },
    cap: { masher: { won: [0.22, 0.56] }, learner: { won: [0.85, 1] }, adept: { won: [0.95, 1] } },
  },
  last: {
    standing: { masher: { won: [0, 0.06] }, learner: { won: [0.3, 0.6] }, adept: { won: [0.9, 1] } },
    cap: { masher: { won: [0.1, 0.42] }, learner: { won: [0.8, 1] }, adept: { won: [0.95, 1] } },
  },
};

/**
 * What one horror may come to in twelve fights. A dozen is few: a horror that is won one time in three wins one of a dozen or eight of it, and a
 * change anywhere in the game deals the dozen anew. So each may stray this much from its band's, and no further; all of them together may not.
 * With everything bought one who never dodges may win any of them or none (a slow, broad horror is won each time, a Whateley one time in two): there
 * only a ring's horrors together say anything.
 */
export const EACH: Bands = {
  standing: { masher: { won: [0, 0.34] }, learner: { won: [0.08, 1] }, adept: { won: [0.65, 1], seconds: [60, 330] } },
  cap: { masher: { won: [0, 1] }, learner: { won: [0.5, 1] }, adept: { won: [0.8, 1], seconds: [30, 240] } },
};

/**
 * Those with bands of their own. Azathoth is to be "the most challenging boss fight of all" (asked, 2026-10-29): one still learning seldom wins it at
 * the standing, and one who knows it needs longer than for any other; and with all there is to buy it is still lost more often than won by one who
 * never dodges.
 */
export const OWN: Readonly<Record<string, Bands>> = {
  azathoth: {
    standing: { ...EACH.standing, learner: { won: [0, 0.42] }, adept: { won: [0.65, 1], seconds: [200, 400] } },
    cap: { ...EACH.cap, masher: { won: [0, 0.67] }, adept: { won: [0.8, 1], seconds: [110, 380] } },
  },
};

/**
 * Come too early, with half of the levels, the edge and the doses a horror is met with (2026-12-28, asked: "boss encounters are disproportionately
 * difficult at lower levels, necessitating excessive farming"): in the two rings where a person goes wherever the road leads, that is a hard fight
 * and no wall. One who knows the horror wins it; one still learning wins it now and then in the first hours, seldom past them. (Before what is
 * short was lifted, `MEASURE.lift`, one still learning won almost none.)
 */
export const SHORT: Readonly<Partial<Record<PunishBand, Readonly<Partial<Record<PersonaId, { whole: readonly [number, number]; each: readonly [number, number] }>>>>>> = {
  first: { learner: { whole: [0.25, 0.6], each: [0, 1] }, adept: { whole: [0.8, 1], each: [0.16, 1] } },
  middle: { learner: { whole: [0, 0.2], each: [0, 0.6] }, adept: { whole: [0.75, 1], each: [0.25, 1] } },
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
 * have none. (2026-12-25, eased after it was played: about three fifths of what the rebalance had made them cost. 2026-12-29, the land's rebalance,
 * asked: "the damage output of most standard enemies is disproportionately low relative to their established lore": about twice what they cost since then,
 * and each band has a floor now, that they may not sink back.)
 */
export const COMMON: Readonly<Record<'lesser' | 'greater', Readonly<Partial<Record<Pack, Readonly<Record<PersonaId, readonly [number, number]>>>>>>> = {
  lesser: { alone: { masher: [0.13, 0.4], learner: [0.08, 0.25], adept: [0, 0.15] }, three: { masher: [0.6, Infinity], learner: [0.4, 0.85], adept: [0, 0.65] } },
  greater: { alone: { masher: [0.4, Infinity], learner: [0.25, 0.65], adept: [0, 0.4] } },
};

/** What one of them may come to, the kinds being as unlike as they are: all of a rank together are held to the plan's. */
export const COMMON_EACH: typeof COMMON = {
  lesser: { alone: { masher: [0, 0.45], learner: [0, 0.35], adept: [0, 0.25] }, three: { masher: [0.2, Infinity], learner: [0, 1.4], adept: [0, 1.1] } },
  greater: { alone: { masher: [0.12, Infinity], learner: [0, 1.2], adept: [0, 0.75] } },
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
