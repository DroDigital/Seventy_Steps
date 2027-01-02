/**
 * Whoever is on neither road has the very same game as before there were any (2027-01-02; docs/OUTSIDENESS.md 8.8): every reader of systems/bothRoads.ts says what it would say if it were
 * not there, and the fights, by seed, go blow for blow as they go with all those readers taken out; in the world as in the arena, which has neither road.
 */
import { describe, expect, it, vi } from 'vitest';
import { createGame } from '../src/systems/game';
import { createOverworld } from '../src/systems/overworld';
import { letsHimBe, shies } from '../src/systems/beasts';
import * as roads from '../src/systems/bothRoads';
import { broughtHome } from '../src/systems/broughtHome';
import { caseHolds } from '../src/systems/coatDose';
import { setStage } from '../src/systems/outsideLever';
import { bosses, kitAt } from './bandRuns';
import { PERSONAS, personaFight, type Outcome, type Road } from './personas';

const OFF = vi.hoisted(() => ({ on: false }));
vi.mock('../src/systems/bothRoads', async (real) => {
  const own = await real<typeof import('../src/systems/bothRoads')>();
  const neutral: Partial<Record<keyof typeof own, unknown>> = { heardFarther: 1, seenFarther: 1, lampMends: 1, horrifies: 1, askedOf: 1, doseHelps: 1, weighs: 1, fromBehind: true, noteReach: 0, roadsInBody: undefined, silverBurns: undefined, foundByLight: undefined };
  const out: Record<string, unknown> = { ...own };
  for (const [name, says] of Object.entries(neutral)) out[name] = (...a: unknown[]) => (OFF.on ? says : (own[name as keyof typeof own] as (...a: unknown[]) => unknown)(...a));
  out.standsFirm = (g: never, target: never, blow: number) => (OFF.on ? blow : own.standsFirm(g, target, blow));
  return out;
});

const fight = (id: string, seed: number, road?: Road): Outcome => {
  const s = bosses().find((b) => b.id === id)!;
  return personaFight({ id, kit: kitAt(s, 'standing'), persona: PERSONAS.learner, seed, road });
};
const without = (id: string, seed: number, road?: Road): Outcome => {
  OFF.on = true;
  try {
    return fight(id, seed, road);
  } finally {
    OFF.on = false;
  }
};

describe('whoever is on neither road', () => {
  const g = createGame({ seed: 3 });
  g.overworld = createOverworld('arkham');
  const me = g.player.id;
  const foe = [...g.ecs.c.brain.keys()].find((e) => e !== me) ?? 99;
  it('is heard, seen, mended, struck and asked as ever', () => {
    expect([roads.heardFarther(g), roads.seenFarther(g, me), roads.lampMends(g, 1), roads.horrifies(g, 20), roads.askedOf(g), roads.doseHelps(g, 90, 100), roads.weighs(g, me, foe, {} as never), roads.weighs(g, foe, me, { fire: true } as never)]).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect([roads.fromBehind(g, me), roads.noteReach(g), caseHolds(g), shies(g), broughtHome(g, { x: 0, y: 0, z: 0 })]).toEqual([true, 0, g.player.reagentMax, false, false]);
    expect(letsHimBe(g, foe, { state: 'idle' } as never, {} as never, {} as never)).toBeNull();
    expect(roads.restMends(g)).toBe(100);
  });
  it.each([['the_outsider', 1], ['joseph_curwen', 2], ['yig', 3]] as const)('fights %s blow for blow as if there were none', (id, seed) => {
    expect(fight(id, seed)).toEqual(without(id, seed));
    const none = { way: 'none', step: 0 } as const; // (in the world, where there are roads to be on)
    expect(fight(id, seed, none)).toEqual(without(id, seed, none));
  });
  it('and one who is on a road does not: the measure would notice', () => {
    expect(fight('joseph_curwen', 2, { way: 'limbs', step: 5 })).not.toEqual(fight('joseph_curwen', 2, { way: 'none', step: 0 }));
    setStage(g, 5);
    expect(roads.weighs(g, me, foe, {} as never)).toBeGreaterThan(1);
  });
});
