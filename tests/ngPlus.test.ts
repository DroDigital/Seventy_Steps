/**
 * Later journeys with finite resources: real health, healing, ammunition and deaths. Every weapon opens one, and every ordinary hostile can be
 * put down at the ceiling. (The horrors' own fights there are the bands': tests/bandAudit.ts, 2026-12-25. This bot had fought them too, and a
 * share of wins was asked of it that said no more than that it had not changed.)
 */
import { describe, expect, it } from 'vitest';
import { KEEPSAKES } from '../src/data/keepsakes';
import { GUN } from '../src/data/playTuning';
import { ENTITIES } from '../src/data/registry';
import { WEAPON_IDS } from '../src/data/weapons';
import { SEASONED } from './bossHelpers';
import { botFight, type BotStyle } from './botHelpers';

const FRAMES = 60 * 240;
const SHOTS = GUN.chamber + GUN.carry; // a full carry: the cylinder and the spare rounds (the bot starts with them all)

const style = (cycle: number, capped = false): BotStyle => ({
  cycle, resources: true, spares: capped ? GUN.carry + KEEPSAKES.sextonBelt.rounds + KEEPSAKES.alertPouch.rounds : GUN.carry, // (who has everything has both keepsakes that make room)
  levels: capped ? { vigour: 30, endurance: 30, might: 30 } : { ...SEASONED },
  reinforced: 5, reagentMax: 10, skill: 0.9, smart: true, mind: true, start: 10,
});

describe('finite journeys', () => {
  it('supports every weapon and a modest carry with finite resources in the opening NG+ encounter', () => {
    for (const weapon of WEAPON_IDS) {
      const r = botFight('dr_munoz', FRAMES, undefined, { ...style(1), weapon, reinforced: 3, reagentMax: 6, levels: { vigour: 12, endurance: 6, might: 10 } });
      expect(r.bad, weapon).toEqual([]);
      expect(r.fell, weapon).toBe(true);
      expect(r.shots, weapon).toBeLessThanOrEqual(SHOTS);
      expect(r.doses, weapon).toBeLessThanOrEqual(6);
    }
  }, 30_000);

  it('keeps every ordinary hostile defeatable at the ceiling with a legal capped build', () => {
    const foes = ENTITIES.filter((e) => !e.bossScript && e.tier !== 'ally');
    const lost: string[] = [];
    for (const e of foes) {
      const r = botFight(e.id, 60 * 90, undefined, { ...style(7, true), sanity: e.hidden?.maxSanity === undefined ? undefined : 0, mind: e.hidden?.maxSanity === undefined });
      expect(r.bad, e.id).toEqual([]);
      if (!r.fell) lost.push(`${e.id}: ${Math.round(r.frames / 60)}s, dealt ${r.dealt}, taken ${r.taken}, doses ${r.doses}, shots ${r.shots}, nearest ${r.nearest.toFixed(1)}`);
    }
    expect(lost).toEqual([]);
  }, 60_000);
});
