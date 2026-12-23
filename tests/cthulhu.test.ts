/**
 * Cthulhu (2026-12-23, Phase 17c; docs/creature_models/cthulhu.md, docs/CREATURE_REVIEWS.md §68): his direct blows warn for as long as a body of
 * forty metres takes, are brought to the limb that strikes and leave ground outside them in his court; the two star-spawn come out from under him
 * once he has risen off them; and the Alert's ram is a bursting of its own.
 */
import { describe, expect, it } from 'vitest';
import { attackRange } from '../src/data/attacks';
import { bodyOf } from '../src/data/bodies';
import { ENTITIES } from '../src/data/registry';
import { CTHULHU } from '../src/data/tuning';
import { toCombatant } from '../src/systems/creatures';
import { bossGame, calm, engage } from './bossHelpers';
import { steps } from './helpers';

const DEF = ENTITIES.find((d) => d.id === 'cthulhu')!;
const { moves: MOVES } = toCombatant(DEF);
const { height: H, radius: R } = bodyOf(DEF);
const RING = 48; // his court's (docs/CREATURE_REVIEWS.md §68)
const OPENS = ['cthulhu_feelers', 'cthulhu_claw', 'cthulhu_seize', 'cthulhu_fall', 'cthulhu_wings'] as const;
const EDGES = { cthulhu_feelers: 23.86, cthulhu_claw: 23.63, cthulhu_claw_2: 23.63, cthulhu_seize: 21.11, cthulhu_fall: 26.61, cthulhu_wings: 36.25 };

describe('Cthulhu\'s blows', () => {
  it('stands forty metres high', () => {
    expect([H, R]).toEqual([40, 12]);
  });

  it('warns of every direct blow for as long as a body of his size takes (docs/BOSS_WEIGHT.md)', () => {
    const least = Math.floor(0.36 * Math.sqrt(H / 1.8) * 60);
    for (const id of OPENS) expect(MOVES[id].hit!.window[0], id).toBeGreaterThanOrEqual(least);
  });

  it('brings each to the limb that strikes it, and leaves ground outside every one of them', () => {
    for (const [id, edge] of Object.entries(EDGES)) {
      const { reach, radius } = MOVES[id].hit!;
      expect(reach + radius, id).toBeCloseTo(edge, 1);
      expect(reach + radius, id).toBeLessThan(RING - 10);
    }
  });

  it('chooses none of them from further off than it reaches', () => {
    for (const id of OPENS) {
      const { reach, radius } = MOVES[id].hit!;
      expect(attackRange(id, H)[1], id).toBeLessThanOrEqual(reach + radius + 0.4);
    }
  });

  it('rakes with the second claw slowly enough to be a claw\'s: no point of it past 47 m/s', () => {
    const { reach, arc, window } = MOVES.cthulhu_claw_2.hit!;
    const metres = reach * Math.abs(arc[1] - arc[0]) * (Math.PI / 180);
    expect(metres / ((window[1] - window[0]) / 60)).toBeLessThan(47.5);
  });
});

describe('Cthulhu\'s two changes', () => {
  it('brings two star-spawn from under him once he has risen off them, and not before', () => {
    const b = bossGame(DEF.id);
    const { g, boss, fight } = b;
    engage(b);
    calm(b);
    const calls = DEF.bossScript!.phases[1].calls!;
    expect(calls).toBeGreaterThan(60);
    g.ecs.c.health.get(boss)!.hp = g.ecs.c.health.get(boss)!.max * 0.6;
    steps(g, 1);
    expect([fight.phase, fight.minions.length]).toEqual([1, 0]);
    const begun = fight.frames;
    while (fight.minions.length === 0 && fight.frames - begun < calls + 10) steps(g, 1);
    expect(fight.frames - begun).toBeGreaterThanOrEqual(calls - 1);
    expect(fight.minions.map((m) => g.ecs.c.model.get(m))).toEqual(['creature:star_spawn', 'creature:star_spawn']);
    steps(g, 5);
    expect(fight.minions).toHaveLength(2);
  });

  it('bursts when the Alert runs him down, for as long as he takes to draw together again', () => {
    const b = bossGame(DEF.id);
    engage(b);
    steps(b.g, 1);
    expect(b.g.ecs.c.actor.get(b.boss)!.moves.burst.frames).toBe(CTHULHU.burst);
  });
});
