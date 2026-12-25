/**
 * No horror's blow kills from full health (round 68, "make sure that bosses never one-hit kill"): `BOSS.blowMost` of the investigator's greatest
 * health is the most any one blow of a foe takes, whatever stacks on it (Nightmare, a mind Unmoored, a relic that costs, the scaling of levels
 * and a second journey). A horror's heaviest blow is at most 40% where it is met (tests/bossBlows.test.ts; 30% before 2026-12-05), so to a sound mind on the journey as it
 * is made the cap is only a backstop; it is a mind Unmoored, Nightmare and the journeys after the first that reach it. Since the rebalance (2026-12-25) it is under half:
 * two mistakes running are always survived.
 */
import { describe, expect, it } from 'vitest';
import { BOSS } from '../src/data/bossTuning';
import { ENTITIES } from '../src/data/registry';
import { DIFFICULTIES, NEW_GAME_PLUS } from '../src/data/tuning';
import { strike, type Blow } from '../src/systems/combat';
import { toCombatant } from '../src/systems/creatures';
import { standingBossDamage } from '../src/systems/bossScaling';
import { standings } from './balanceModel';
import { scriptedGame } from './helpers';

const blow = (damage: number): Blow => ({ damage, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false });

describe('no blow of a foe kills from full health (round 68)', () => {
  it('takes at most BOSS.blowMost of the greatest health, however heavy it is made', () => {
    const { g, player, deepOne } = scriptedGame();
    const h = g.ecs.c.health.get(player)!;
    g.player.difficulty = 'nightmare';
    g.player.cycle = NEW_GAME_PLUS.most;
    g.mind.band = 'unmoored';
    let seen = 0;
    g.events.on('Hit', (e) => void (seen = e.damage));
    strike(g, deepOne, player, blow(h.max * 4));
    expect(seen).toBe(Math.floor(h.max * BOSS.blowMost));
    expect(h.hp).toBeGreaterThan(0);
    expect(h.hp).toBeCloseTo(h.max - Math.floor(h.max * BOSS.blowMost), 5);
    expect(h.max - 2 * Math.floor(h.max * BOSS.blowMost), 'two running are survived').toBeGreaterThan(0);
  });

  it('leaves a blow that is lighter than the cap as it was, and holds nothing against the investigator\'s own', () => {
    const { g, player, deepOne } = scriptedGame();
    const h = g.ecs.c.health.get(player)!;
    let seen = 0;
    g.events.on('Hit', (e) => void (seen = e.damage));
    strike(g, deepOne, player, blow(h.max * 0.2));
    expect(seen).toBe(Math.round(h.max * 0.2));
    const foe = g.ecs.c.health.get(deepOne)!;
    strike(g, player, deepOne, blow(foe.max * 3));
    expect(foe.hp).toBe(0); // the cap is for what falls on them, not what they deal
  });

  it('is only a backstop in the journey as it is made: Deep Slumber, the first journey, a sound mind, at the level each horror is met, the heaviest blow of every horror is under it', () => {
    for (const s of standings()) {
      const e = ENTITIES.find((x) => x.id === s.id)!;
      const heaviest = Math.max(...Object.values(toCombatant(e).moves).map((m) => m.hit?.damage ?? m.volley?.damage ?? m.marks?.damage ?? m.wave?.damage ?? m.sweep?.damage ?? m.barrage?.damage ?? m.shot?.damage ?? m.pool?.damage ?? 0));
      const scaled = heaviest * standingBossDamage(s.id) * DIFFICULTIES.deep.foe;
      expect(scaled / s.hp, `${s.id}: ${scaled.toFixed(0)} of ${s.hp}`).toBeLessThanOrEqual(BOSS.blowMost);
    }
  });
});
