/** A horror's stance (docs/REBALANCE.md, rule 3): only heavy blows break it, a handful of them well placed, and what a break opens. */
import { describe, expect, it } from 'vitest';
import { BOSS_BAND, type PunishBand } from '../src/data/bossPunish';
import { STANCE, STANCE_POISE } from '../src/data/bossStance';
import { ENTITIES } from '../src/data/registry';
import { BOSS } from '../src/data/tuning';
import { WEAPONS } from '../src/data/weapons';
import { startMove } from '../src/systems/actions';
import { recovering, spentAt } from '../src/systems/bossStance';
import { strike, type Blow } from '../src/systems/combat';
import { bossGame, calm, engage, type BossGame } from './bossHelpers';
import { steps } from './helpers';

const CANE = WEAPONS.cane.moves;
const blowOf = (move: 'light1' | 'heavy1'): Blow => ({ damage: 10, poise: CANE[move].hit!.poise, guard: 0, hitstop: 0, parryable: false, interrupts: false });

function facing(id: string): BossGame {
  const b = bossGame(id);
  engage(b);
  calm(b);
  Object.assign(b.g.ecs.c.actor.get(b.boss)!, { move: null, frame: 0 });
  return b;
}

/** Strikes the horror with the cane's `move`, as the investigator swings it. */
function hit({ g, boss }: BossGame, move: 'light1' | 'heavy1'): string {
  startMove(g.ecs.c.actor.get(g.player.id)!, move);
  return strike(g, g.player.id, boss, blowOf(move));
}

describe('a horror\'s stance', () => {
  it('is its band\'s, for every horror that fights by a script', () => {
    for (const e of ENTITIES.filter((x) => x.bossScript)) expect(e.stats.poise, e.id).toBe(STANCE_POISE[BOSS_BAND[e.id]]);
  });

  it('breaks under four to six heavy blows of the cane in its recoveries, the later horrors\' the last', () => {
    const heavy = CANE.heavy1.hit!.poise;
    for (const band of Object.keys(STANCE_POISE) as PunishBand[]) {
      expect(Math.ceil(STANCE_POISE[band] / heavy), `${band}, anywhere`).toBeLessThanOrEqual(6);
      expect(Math.ceil(STANCE_POISE[band] / (heavy * STANCE.recovery)), `${band}, in its recoveries`).toBeGreaterThanOrEqual(3);
    }
    expect(STANCE_POISE.last).toBeGreaterThan(STANCE_POISE.first);
  });

  it('never breaks under light blows alone, however many', () => {
    const b = facing('the_hound');
    for (let i = 0; i < 60; i++) expect(hit(b, 'light1')).toBe('hit');
    expect(b.g.ecs.c.poise.get(b.boss)!.value).toBeGreaterThan(0);
    expect(hit(b, 'heavy1')).toBe('stagger'); // but they bring it near: one heavy blow, and it is broken
  });

  it('broken, holds the horror open for one critical blow', () => {
    const b = facing('dr_munoz');
    const c = b.g.ecs.c;
    c.poise.get(b.boss)!.value = 1;
    expect(hit(b, 'heavy1')).toBe('stagger');
    expect(c.actor.get(b.boss)!.move).toBe('parried');
    const was = c.health.get(b.boss)!.hp;
    expect(hit(b, 'heavy1')).toBe('riposte');
    expect(was - c.health.get(b.boss)!.hp).toBeCloseTo(10 * STANCE.critical);
    startMove(c.actor.get(b.boss)!, 'parried'); // a wind-up parried later is worth a riposte, as before
    const now = c.health.get(b.boss)!.hp;
    hit(b, 'heavy1');
    expect(now - c.health.get(b.boss)!.hp).toBeCloseTo(10 * BOSS.riposte);
  });

  it('mends when it is let be, and not before', () => {
    const b = facing('the_hound');
    const po = b.g.ecs.c.poise.get(b.boss)!;
    hit(b, 'heavy1');
    const worn = po.value;
    steps(b.g, STANCE.mend - 30);
    expect(po.value).toBe(worn);
    steps(b.g, 60);
    expect(po.value).toBe(po.max);
  });

  it('a blow weighs more once the horror\'s own is over, but not between two links of its chain', () => {
    const b = facing('the_hound');
    const a = b.g.ecs.c.actor.get(b.boss)!;
    const [plain] = Object.entries(a.moves).filter(([, d]) => d.hit && !d.then).map(([id]) => id);
    const [link] = Object.entries(a.moves).filter(([, d]) => d.hit && d.then).map(([id]) => id);
    startMove(a, plain);
    expect(recovering(a)).toBe(false);
    a.frame = spentAt(a.moves[plain]);
    expect(recovering(a)).toBe(true);
    startMove(a, link);
    a.frame = spentAt(a.moves[link]);
    expect(recovering(a)).toBe(false);
  });
});
