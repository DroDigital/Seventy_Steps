/**
 * Every creature of the roster, every move of it, with the render side of its attacks running beside the simulation and its own model posed
 * (round 51): nothing may throw or be left not a number, and no blow of an enemy goes by with nothing drawn. The everyday set
 * (bossFx.test.ts) has one horror of each element; this is all of them.
 */
import { describe, expect, it } from 'vitest';
import { ENTITIES, getEntity } from '../src/data/registry';
import { toCombatant } from '../src/systems/creatures';
import { fxAudit } from './bossFxHelpers';

const IDS = Object.values(ENTITIES).filter((e) => e.bossScript || e.sprite || e.assembly).map((e) => e.id);

describe('every creature\'s attacks are drawn (round 51)', () => {
  it('has creatures to draw', () => expect(IDS.length).toBeGreaterThanOrEqual(90));

  it.each(IDS)('%s', (id) => {
    const r = fxAudit(id);
    expect(r.bad).toEqual([]);
    const def = getEntity(id)!;
    if (def.tier === 'ally') return; // (a friend's blow draws nothing: render/foeFx.ts `enemy`)
    const moves = toCombatant(def).moves;
    expect(r.moves.filter((m) => moves[m]?.hit && !r.drew[`${id}/${m}`])).toEqual([]);
  }, 60_000);
});
