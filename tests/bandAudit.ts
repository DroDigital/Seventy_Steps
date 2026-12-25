/** One band's horrors fought and held to theirs (docs/REBALANCE.md; bands.ts): the body of tests/bands<Band>.test.ts, a file each so that they run side by side. */

import { describe, expect, it } from 'vitest';
import { BOSS_BAND, type PunishBand } from '../src/data/bossPunish';
import { encounters, measure, tally, type Tally } from './bandRuns';
import { bandsFor, misses } from './bands';
import type { PersonaId } from './personas';

const FIGHTS = 12;
const TIMEOUT = 240_000; // ms: one horror's seventy-two fights, on a slow machine
const WHO: readonly PersonaId[] = ['masher', 'learner', 'adept'];
const mean = (rows: readonly Tally[], of: (r: Tally) => number): number => rows.reduce((n, r) => n + of(r), 0) / rows.length;

export function auditBand(band: PunishBand): void {
  describe(`the ${band} horrors, fought by three players`, () => {
    const all: Tally[] = [];
    const list = encounters().filter((s) => BOSS_BAND[s.id] === band);

    it.each(list.map((s) => [s.id, s] as const))('%s', (_id, s) => {
      const rows = (['standing', 'cap'] as const).flatMap((place) => WHO.map((who) => tally(s.id, who, place, measure(s, who, place, FIGHTS))));
      all.push(...rows);
      expect(rows.flatMap((r) => misses(r, bandsFor(r.id)))).toEqual([]);
    }, TIMEOUT);

    it('are lost by one who never dodges, however much they have, and won by one who does', () => {
      const won = (who: PersonaId, place: string): number => mean(all.filter((r) => r.who === who && r.place === place), (r) => r.wins);
      expect(won('masher', 'standing')).toBeLessThanOrEqual(0.06);
      expect(won('masher', 'cap')).toBeLessThanOrEqual(0.12);
      expect(won('learner', 'standing')).toBeGreaterThanOrEqual(0.1);
      expect(won('learner', 'standing')).toBeLessThanOrEqual(0.6);
      expect(won('learner', 'cap')).toBeGreaterThan(won('learner', 'standing') + 0.15); // more manageable to one who has grown
      expect(won('adept', 'standing')).toBeGreaterThanOrEqual(0.85);
      expect(won('adept', 'cap')).toBeGreaterThanOrEqual(0.95);
    });
  });
}
