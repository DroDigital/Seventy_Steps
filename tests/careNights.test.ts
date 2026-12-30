/**
 * Zadok Allen's night, twenty times over (docs/IN_YOUR_CARE.md 5, numbers 8 and 9; one of the audits: vitest.config.ts; the players: nightBots.ts). At what one has with one at that
 * point of the journey, one who only strikes brings him through at least eight times in ten, one who has just learnt to fight nine times, one who can nearly always; one who
 * stands there and looks on never does, and is told so for a whole minute. With a second at the screen it is as fair. Nobody is ever lost but in his minute.
 */

import { describe, expect, it } from 'vitest';
import type { Manner } from './careBots';
import { playNight, type NightWent } from './nightBots';

const SEEDS = 20;
const LEAST: Readonly<Record<Exclude<Manner, 'stares'>, number>> = { strikes: 16, learns: 18, masters: 19 };

function nights(manner: Manner, mate: boolean): NightWent[] {
  return Array.from({ length: SEEDS }, (_, i) => playNight({ manner, seed: i + 1 + (mate ? 100 : 0), mate }));
}
const told = (all: readonly NightWent[]): string => all.map((n, i) => `${i + 1}: ${n.end} ${n.hour ?? ''} ${n.seconds.toFixed(0)} s, ${n.minutes} minutes`).join('\n');

describe('the night on the North Wharf', () => {
  for (const mate of [false, true]) for (const [manner, least] of Object.entries(LEAST)) {
    it(`${mate ? 'two of them, of whom the first' : 'one who'} ${manner}: he is brought through ${least} times in ${SEEDS} at least`, () => {
      const all = nights(manner as Manner, mate);
      expect(all.filter((n) => n.end === 'kept').length, told(all)).toBeGreaterThanOrEqual(least);
      expect(all.filter((n) => n.end === 'open'), told(all)).toEqual([]); // (it comes to an end, one way or the other)
      for (const n of all) if (n.end === 'lost') expect(n.minutes).toBeGreaterThan(0);
    }, 3_600_000);
  }

  it('one who stares: never', () => {
    const all = nights('stares', false);
    expect(all.map((n) => n.end), told(all)).toEqual(Array.from({ length: SEEDS }, () => 'lost'));
    for (const n of all) expect(n.minutes).toBe(1);
  }, 3_600_000);
});
