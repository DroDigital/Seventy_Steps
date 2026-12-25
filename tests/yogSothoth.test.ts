/**
 * Yog-Sothoth (2026-12-24, Phase 20d; docs/creature_models/yog_sothoth.md, docs/CREATURE_REVIEWS.md §80): globes that swell, fall and are somewhere
 * else, and blows that begin at his rim; and how far off Nyarlathotep uses what it has borrowed of another's.
 */
import { describe, expect, it } from 'vitest';
import { attackRange } from '../src/data/attacks';
import { bodyOf } from '../src/data/bodies';
import { OWN_SPECS } from '../src/data/bossMoves';
import { ENTITIES } from '../src/data/registry';
import { PLAYER } from '../src/data/tuning';
import { reachOf, toCombatant } from '../src/systems/creatures';
import { borrowedRange } from '../src/systems/signatures/nyarlathotep';

const DEF = ENTITIES.find((d) => d.id === 'yog_sothoth')!;
const { moves: MOVES } = toCombatant(DEF);
const { radius: R } = bodyOf(DEF);

describe('the blows of Yog-Sothoth', () => {
  it('are his globes, every one', () => {
    for (const { id } of DEF.bossScript!.phases.flatMap((p) => p.attacks)) expect(OWN_SPECS[id].by, id).toMatch(/^(globes|globe_0|small)$/);
  });

  it('reach whoever stands at his rim, or are for whoever does not', () => {
    const touch = R + PLAYER.radius; // as near as a body may stand
    for (const id of ['yog_keeper', 'yog_spheres', 'yog_quarters', 'yog_storm', 'yog_globes', 'yog_iris_sweep'] as const) expect(attackRange(id, reachOf(DEF))[0], id).toBeLessThanOrEqual(touch);
    expect(attackRange('yog_ray', reachOf(DEF))[0]).toBeLessThan(R + 6);
  });

  it('leave room to be beyond his bursts', () => {
    for (const id of ['yog_iris', 'yog_spheres'] as const) {
      const { reach, radius } = MOVES[id].hit!;
      expect(reach + radius, id).toBeGreaterThan(R + 4);
      expect(reach + radius, id).toBeLessThan(R + 10);
    }
  });

  it('wait while the gate is opened, and while he stops being one place', () => {
    expect(DEF.bossScript!.phases.slice(1)).toMatchObject([{ settles: 180, breaksOff: true }, { settles: 132, breaksOff: true }]);
  });
});

describe('a blow Nyarlathotep has borrowed', () => {
  it('is used from its own feet to what it can touch', () => {
    const blow = { hit: { reach: 3, radius: 1.2 } } as Parameters<typeof borrowedRange>[0];
    expect(borrowedRange(blow, [2, 3])).toEqual([0, 4.2]);
  });

  it('and one that finds its own way, at its own distance or at fourteen metres at the least', () => {
    const go = (m: object): readonly [number, number] => borrowedRange(m as Parameters<typeof borrowedRange>[0], [1.4, 4]);
    expect(go({ shot: { range: 22 } })).toEqual([0, 22]);
    expect(go({ sweep: { length: 9 } })).toEqual([0, 9]);
    expect(go({ marks: {} })).toEqual([0, 14]);
    expect(borrowedRange({} as Parameters<typeof borrowedRange>[0], [0, 30])).toEqual([0, 30]);
  });
});
