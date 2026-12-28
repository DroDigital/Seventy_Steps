/** What a kill pays (src/systems/bounty.ts): an ordinary creature more than its data say it carries, a horror never less than a level at its standing. */
import { describe, expect, it } from 'vitest';
import { BOSS_STANDING } from '../src/data/bossStanding';
import { ENTITIES, getEntity } from '../src/data/registry';
import { ECHOES } from '../src/data/tuning';
import { paidFor } from '../src/systems/bounty';
import { strike } from '../src/systems/combat';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { levelCost } from '../src/systems/levels';

const horrors = ENTITIES.filter((e) => e.bossScript && e.drops.echoes > 0);
const foes = ENTITIES.filter((e) => !e.bossScript && e.drops.echoes > 0);
/** The next level of one who meets this horror at its standing, by the dearer of Vigour and Might. */
const level = (id: string): number => levelCost(Math.max(BOSS_STANDING[id][0], BOSS_STANDING[id][1]));

describe('what a kill pays', () => {
  it('an ordinary creature pays its data times ECHOES.foe, in round figures', () => {
    expect(foes.length).toBeGreaterThan(20);
    for (const def of foes) {
      const paid = paidFor(def);
      expect(paid % ECHOES.step, def.id).toBe(0);
      expect(Math.abs(paid - def.drops.echoes * ECHOES.foe), def.id).toBeLessThanOrEqual(ECHOES.step / 2);
      expect(paid, def.id).toBeGreaterThanOrEqual(def.drops.echoes);
      if (def.drops.echoes >= 20) expect(paid / def.drops.echoes, def.id).toBeGreaterThan(1.3); // (a penguin's five stay five)
    }
  });

  it('a horror pays what it carries, and at least a level at its standing', () => {
    for (const def of horrors) expect(paidFor(def), def.id).toBeGreaterThanOrEqual(def.drops.echoes - ECHOES.step / 2);
    const met = horrors.filter((e) => BOSS_STANDING[e.id]);
    expect(met.length).toBeGreaterThan(20);
    for (const def of met) expect(paidFor(def) / level(def.id), def.id).toBeGreaterThanOrEqual(ECHOES.worth - 0.01);
    expect(paidFor(getEntity('terrible_old_man')!)).toBeGreaterThan(getEntity('terrible_old_man')!.drops.echoes * 2); // (one of those the floor was made for)
  });

  it('an ally pays nothing', () => {
    for (const def of ENTITIES.filter((e) => e.tier === 'ally')) expect(paidFor(def), def.id).toBe(0);
  });

  it('is what the investigator is given when it falls', () => {
    const g = createGame();
    const ghoul = spawnCreature(g, 'ghoul', { x: 3, z: 3, yaw: 0 })!;
    const before = g.player.echoes;
    strike(g, g.player.id, ghoul, { damage: 1e6, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false });
    expect(g.player.echoes - before).toBe(paidFor(getEntity('ghoul')!));
  });
});
