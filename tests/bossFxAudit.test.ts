/**
 * Every creature of the roster, every move of it, with the render side of its attacks running beside the simulation and its own model posed
 * (round 51): nothing may throw or be left not a number, and no blow of an enemy goes by with nothing drawn. The everyday set
 * (bossFx.test.ts) has one horror of each element; this is all of them. But for the blows that take hold of the investigator (2027-01-02, the author
 * on a grab with green lines over it: "eliminate all low-quality artifacts"): hands cut nothing, so they leave no track and no mark. What is seen of
 * those is the hands themselves closing on a body that is held, and that every one of them has a clip that does it is grapple.test.ts's.
 */
import { describe, expect, it } from 'vitest';
import { GRIPS } from '../src/data/grips';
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
    expect(r.moves.filter((m) => moves[m]?.hit && !Object.hasOwn(GRIPS, m) && !r.drew[`${id}/${m}`])).toEqual([]);
  }, 60_000);
});
