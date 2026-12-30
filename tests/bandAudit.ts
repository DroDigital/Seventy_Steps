/**
 * One band's horrors fought and held to theirs (docs/REBALANCE.md; bands.ts), in files of their own so that they run side by side, on as many of GitHub's
 * machines: at their standing and with everything bought by the masher and the learner (tests/bands<Band>.test.ts) and by the adept (bands<Band>Adept), on the
 * later journeys (bands<Band>Later), and come upon too early (bands<Band>Early, of the two bands that ask it). The middle band has the most horrors: its learner
 * and its seventh journey have files besides (bandsMiddleLearner, bandsMiddleSeventh). Parted 2026-12-30: that band alone took ten to twenty minutes, and every
 * other test waited for it. A file may ask for any of the players or the journeys; tests/shares.test.ts holds that together they ask for all of them.
 */

import { describe, expect, it } from 'vitest';
import { BOSS_BAND, type PunishBand } from '../src/data/bossPunish';
import { encounters, measure, tally, type Encounter, type Tally } from './bandRuns';
import { bandsFor, LATER, misses, outside, SHORT, WHOLE } from './bands';
import type { PersonaId } from './personas';

const FIGHTS = 12;
const TIMEOUT = 240_000; // ms: one horror's seventy-two fights, on a slow machine
const LATER_SETS = [['ng1', 'masher', LATER.ng1.masher], ['ng1', 'adept', LATER.ng1.adept], ['ng7cap', 'adept', LATER.ng7cap.adept]] as const;
const percent = (x: number): string => `${Math.round(x * 100)}%`;
const mean = (rows: readonly Tally[], of: (r: Tally) => number): number => rows.reduce((n, r) => n + of(r), 0) / rows.length;

const horrorsOf = (band: PunishBand): Encounter[] => encounters().filter((s) => BOSS_BAND[s.id] === band);

/** `band`'s horrors at their standing and at the cap, fought by `players`: each fight, and all of the band's together. */
export function auditBand(band: PunishBand, players: readonly PersonaId[]): void {
  describe(`the ${band} horrors, fought by the ${players.join(' and the ')}`, () => {
    const all: Tally[] = [];
    const list = horrorsOf(band);

    it.each(list.map((s) => [s.id, s] as const))('%s', (_id, s) => {
      const rows = (['standing', 'cap'] as const).flatMap((place) => players.map((who) => tally(s.id, who, place, measure(s, who, place, FIGHTS))));
      all.push(...rows);
      expect(rows.flatMap((r) => misses(r, bandsFor(r.id)))).toEqual([]);
    }, TIMEOUT);

    it('are lost at their standing by one who never dodges, and won by one who does; and what is bought past it counts', () => {
      const won = (who: PersonaId, place: string): number => mean(all.filter((r) => r.who === who && r.place === place), (r) => r.wins);
      const out: string[] = [];
      for (const place of ['standing', 'cap'] as const) {
        for (const who of players) {
          const [least, most] = WHOLE[band][place][who].won;
          const share = won(who, place);
          if (!(share >= least && share <= most)) out.push(`the ${who} at the ${place}: ${percent(share)} won, of ${percent(least)} to ${percent(most)}`);
        }
      }
      expect(out).toEqual([]);
      for (const who of players.filter((p) => p !== 'adept')) expect(won(who, 'cap'), who).toBeGreaterThan(won(who, 'standing')); // more manageable to one who has grown
    });
  });
}

/** The same horrors on `journeys`: the next one, and the seventh with everything bought. */
export function auditLater(band: PunishBand, journeys: readonly (keyof typeof LATER)[]): void {
  const sets = LATER_SETS.filter(([place]) => journeys.includes(place));
  describe(`the ${band} horrors, on the later journeys`, () => {
    const later: Tally[] = [];
    it.each(horrorsOf(band).map((s) => [s.id, s] as const))(`%s, at ${journeys.join(' and ')}`, (_id, s) => {
      const rows = sets.map(([place, who]) => tally(s.id, who, place, measure(s, who, place, FIGHTS)));
      later.push(...rows);
      const out = rows.filter((r, i) => outside(r.wins, sets[i]![2].each)).map((r) => `${r.id}, the ${r.who} at ${r.place}: ${Math.round(r.wins * 100)}% won`);
      expect(out).toEqual([]);
    }, TIMEOUT);

    it('are on a later journey what they were on the first: won by one who knows them, and by no one who never dodges', () => {
      for (const [place, who, asked] of sets) {
        const won = mean(later.filter((r) => r.who === who && r.place === place), (r) => r.wins);
        expect(won, `${who} at ${place}`).toBeGreaterThanOrEqual(asked.whole[0]);
        expect(won, `${who} at ${place}`).toBeLessThanOrEqual(asked.whole[1]);
      }
    });
  });
}

/** The same horrors met too early, with half of what they are met with (2026-12-27): the bands of the first hours, which bands.ts `SHORT` names. */
export function auditEarly(band: PunishBand): void {
  describe(`the ${band} horrors, come upon too early`, () => {
    const early = SHORT[band]!;
    const soon: Tally[] = [];
    const who = Object.keys(early) as PersonaId[];
    it.each(horrorsOf(band).map((s) => [s.id, s] as const))('%s, come upon with half of what it is met with', (_id, s) => {
      const rows = who.map((w) => tally(s.id, w, 'short', measure(s, w, 'short', FIGHTS)));
      soon.push(...rows);
      expect(rows.filter((r) => outside(r.wins, early[r.who]!.each)).map((r) => `${r.id}, the ${r.who} at half its standing: ${percent(r.wins)} won`)).toEqual([]);
    }, TIMEOUT);

    it('are hard and no wall to one who comes too early', () => {
      for (const w of who) {
        const won = mean(soon.filter((r) => r.who === w), (r) => r.wins);
        expect(won, `${w} at half the standing`).toBeGreaterThanOrEqual(early[w]!.whole[0]);
        expect(won, `${w} at half the standing`).toBeLessThanOrEqual(early[w]!.whole[1]);
      }
    });
  });
}
