/**
 * Three pages that say what the game keeps (docs/OUTSIDENESS.md 4.6, 7.2, 8.2): *What Is Sung*, whose ten lines stand there only when they were heard; what he wrote at the first rest
 * after that night, and the lead he goes about with from then to the Court; and what has come of it on an Elder Sign's page, both roads in one form, every figure out of the two tables.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { setLocale, t } from '../src/core/i18n';
import { RHYME } from '../src/data/claimSong';
import { DROWNED_BY } from '../src/data/claimPage';
import { STAGE_ROWS } from '../src/data/outside';
import { CLAIM, CLAIM_PAGE, CONFIDED, drownedKey, standingKey, sungAtKey, sungKey } from '../src/data/outsideKeys';
import { STANDING_ROWS } from '../src/data/standing';
import { COURT_SIGN } from '../src/systems/endings';
import type { Game } from '../src/systems/components';
import { createWorldGame } from '../src/systems/game';
import { currentLead } from '../src/systems/lead';
import { leavesOf } from '../src/systems/notebook';
import { remeasure } from '../src/systems/outsideness';
import { parseSave, snapshot } from '../src/systems/save';
import { signRoad } from '../src/systems/signRoad';
import { sungPage, wonders } from '../src/systems/sungPage';

const write = (g: Game, ...keys: string[]): Game => {
  for (const k of keys) g.overworld!.told.add(k);
  remeasure(g);
  return g;
};
const loaded = (g: Game): Game => createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
const rest = (g: Game): void => g.events.emit('Rested', { sign: 'hub_gate', name: '' });
const heard = (g: Game): boolean[][] => sungPage(g)!.map((c) => c.lines.map((l) => l.heard));

afterEach(() => setLocale(0));

describe('what is sung', () => {
  it('is no page before the first of it was heard, and lies in the notebook from then on', () => {
    const g = write(createWorldGame(), CLAIM);
    expect(sungPage(g)).toBeNull();
    expect(leavesOf(g)).not.toContain('sung');
    write(g, sungKey(1), sungAtKey(1, 'innsmouth'));
    expect(leavesOf(g)).toContain('sung');
    expect(heard(g)).toEqual([[true, true], ...Array(4).fill([false, false])]);
    expect(sungPage(g)![0]!.note).toContain('Innsmouth');
    expect(sungPage(loaded(g))).toEqual(sungPage(g));
  });

  it('keeps the line blank that somebody made a noise through, and says beside it what the noise was', () => {
    for (const by of [...DROWNED_BY, 'nobody_known']) {
      const g = write(createWorldGame(), CLAIM, drownedKey(2, by), sungAtKey(2, 'arkham'));
      expect(heard(g)[1]).toEqual([true, false]);
      expect(sungPage(g)![1]!.note).toContain(by === 'nobody_known' ? t('sung.by.some') : t(`sung.by.${by as (typeof DROWNED_BY)[number]}`));
    }
  });

  it('has it in the tale’s own words in every language, and a verse of that language’s own under it', () => {
    const g = write(createWorldGame(), ...RHYME.map((_, i) => sungKey(i + 1)));
    expect(sungPage(g)!.every((c) => c.lines.every((l) => l.heard && l.own === ''))).toBe(true);
    for (const locale of [1, 2, 3]) {
      setLocale(locale);
      const lines = sungPage(g)!.flatMap((c) => c.lines);
      expect(lines.map((l) => l.text)).toEqual(RHYME.flat());
      expect(lines.every((l) => l.own && l.own !== l.text)).toBe(true);
    }
  });
});

describe('the page after that night', () => {
  it('is written once, at the first rest after it, and never without it', () => {
    const g = createWorldGame();
    let times = 0;
    g.events.on('WroteOfIt', () => times++);
    rest(g);
    expect([times, wonders(g)]).toEqual([0, false]);
    write(g, CLAIM);
    rest(g);
    rest(g);
    expect(times).toBe(1);
    expect(g.overworld!.told.has(CLAIM_PAGE) && wonders(g)).toBe(true);
    expect(wonders(loaded(g))).toBe(true);
  });

  it('gives a lead that closes at the Court, and takes no other lead’s place', () => {
    const g = write(createWorldGame(), CLAIM);
    const before = currentLead(g)?.text;
    write(g, CLAIM_PAGE);
    expect(currentLead(g)?.text).toBe(before);
    g.overworld!.discovered.add(COURT_SIGN);
    expect(wonders(g)).toBe(false);
    g.player.cycle = 1; // (a later journey finds that Elder Sign lit, and has not been there yet)
    expect(wonders(g)).toBe(true);
    g.overworld!.slain.add('boss:azathoth');
    expect(wonders(g)).toBe(false);
  });
});

describe('what has come of it', () => {
  const figures = (text: string): number[] => (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  const off = (f: number): number => Math.round(Math.abs(f - 1) * 1000) / 10;

  it('says nothing to whoever is on neither road', () => expect(signRoad(createWorldGame())).toEqual([]));

  it('says of every stage what its row says, and of no later one', () => {
    const g = write(createWorldGame(), CLAIM);
    const [claim] = signRoad(g);
    expect(signRoad(g)).toHaveLength(1);
    expect([figures(claim!.gives), figures(claim!.takes)]).toEqual([[STAGE_ROWS[1].knack], [STAGE_ROWS[1].rest * 100, 100]]);
    write(g, CONFIDED); // (the truth is told: he rests again, and the note is still there)
    expect([signRoad(g)[0]!.gives !== '', signRoad(g)[0]!.takes]).toEqual([true, '']);
  });

  it('says of every step of the other what its row says, in the same form', () => {
    const g = write(createWorldGame(), CLAIM, CONFIDED, standingKey(1));
    const steps = signRoad(g);
    expect(steps.map((s) => s.name)).toEqual([t('stood.step1')]); // (and nothing is left of the Claim)
    expect(figures(steps[0]!.gives)).toEqual([STANDING_ROWS[1].rest * 100, 100]);
    expect(steps.every((s) => s.said && s.gives && s.takes)).toBe(true);
  });

  it('has the figures of both tables in its words, in every language', () => {
    for (const locale of [0, 1, 2, 3]) {
      setLocale(locale);
      const has = (text: string, n: number): boolean => text.replace(/,/g, '.').includes(String(n));
      const of = (n: string, m = ''): { n: string; m: string } => ({ n, m });
      expect(has(t('road.name.takes', of(String(off(STAGE_ROWS[4].prices)), String(off(STAGE_ROWS[4].dose)))), 20)).toBe(true);
      expect(has(t('road.guard.gives', of(String(off(STANDING_ROWS[3].lamp)), String(STANDING_ROWS[3].edge))), 0.5)).toBe(true);
    }
  });
});
