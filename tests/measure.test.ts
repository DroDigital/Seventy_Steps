/** The horror's measure (2026-11-29, systems/measure.ts): the horrors do not grow; in a horror's fight the investigator is held to the measure of its place. */
import { describe, expect, it } from 'vitest';
import { BOSS_STANDING } from '../src/data/bossStanding';
import { JOURNEY_REFERENCE } from '../src/data/ngPlusTuning';
import { MEASURE, REINFORCE } from '../src/data/tuning';
import { edge, edgeAt } from '../src/systems/arms';
import { applyLevels, might, savedHealth } from '../src/systems/levels';
import { createWorldGame } from '../src/systems/game';
import { snapshot } from '../src/systems/save';
import { healthAt, mightAt, staminaAt } from '../src/systems/levelWorth';
import { heldLevels, measureOf } from '../src/systems/measure';
import { bossGame, engage } from './bossHelpers';
import { steps } from './helpers';

const strong = (id: string) => {
  const b = bossGame(id);
  const p = b.g.player;
  p.levels = { vigour: 30, endurance: 30, might: 30 };
  p.reinforced.cane = REINFORCE.max;
  applyLevels(b.g);
  return b;
};

describe("the horror's measure (2026-11-29)", () => {
  it('counts every level in full outside a horror\'s fight', () => {
    const { g } = strong('dr_munoz');
    expect(measureOf(g)).toBeNull();
    expect(heldLevels(g)).toEqual({ vigour: 30, endurance: 30, might: 30 });
    expect(g.ecs.c.health.get(g.player.id)!.max).toBe(healthAt(30));
    expect(edge(g, g.player.id)).toBeCloseTo(edgeAt(REINFORCE.max));
  });

  it('holds one far past a horror\'s standing to a few levels past it, and its weapon to one past its reinforcement, and says so once', () => {
    const b = strong('dr_munoz');
    const { g } = b;
    const notices: string[] = [];
    g.events.on('Notice', (n) => void notices.push(n.text));
    const [v, m, e, bought] = BOSS_STANDING.dr_munoz!;
    engage(b);
    steps(g, 2);
    expect(b.fight.engaged).toBe(true);
    const held = { vigour: v + MEASURE.levels, endurance: bought - v - m + MEASURE.levels, might: m + MEASURE.levels };
    expect(heldLevels(g)).toEqual(held);
    expect(might(g, g.player.id)).toBeCloseTo(mightAt(held.might));
    expect(edge(g, g.player.id)).toBeCloseTo(edgeAt(e + MEASURE.edge));
    const h = g.ecs.c.health.get(g.player.id)!;
    expect(h.max).toBe(healthAt(held.vigour));
    expect(h.hp).toBe(h.max); // whole, as they came
    expect(g.ecs.c.stamina.get(g.player.id)!.max).toBe(staminaAt(held.endurance));
    expect(notices.filter((n) => n.includes('MEASURE'))).toHaveLength(1);
    steps(g, 10);
    expect(notices.filter((n) => n.includes('MEASURE'))).toHaveLength(1);
  });

  it('lets go when the fight does, a wound kept as a share', () => {
    const b = strong('dr_munoz');
    const { g } = b;
    engage(b);
    steps(g, 2);
    const h = g.ecs.c.health.get(g.player.id)!;
    h.hp = h.max / 2;
    g.ecs.c.health.get(b.boss)!.hp = 0; // the horror falls
    steps(g, 1);
    expect(measureOf(g)).toBeNull();
    expect(h.max).toBe(healthAt(30));
    expect(h.hp / h.max).toBeCloseTo(0.5, 2);
  });

  it('takes nothing from one who comes as the road would have them, or weaker', () => {
    const b = bossGame('the_hound');
    const [v, m] = BOSS_STANDING.the_hound!;
    b.g.player.levels = { vigour: v, endurance: 0, might: m };
    applyLevels(b.g);
    engage(b);
    steps(b.g, 2);
    expect(heldLevels(b.g)).toEqual(b.g.player.levels);
    expect(b.g.ecs.c.health.get(b.g.player.id)!.max).toBe(healthAt(v));
  });

  it('on a later journey holds to the journey\'s own reference', () => {
    const b = strong('dr_munoz');
    b.g.player.cycle = 1;
    engage(b);
    steps(b.g, 2);
    expect(heldLevels(b.g)).toEqual({ vigour: JOURNEY_REFERENCE.vigour + MEASURE.levels, endurance: JOURNEY_REFERENCE.endurance + MEASURE.levels, might: JOURNEY_REFERENCE.might + MEASURE.levels });
  });

  it('saves health as a share of the whole, though the measure holds them as it is saved (a review of PR 326)', () => {
    const b = strong('dr_munoz');
    const { g } = b;
    engage(b);
    steps(g, 2);
    const h = g.ecs.c.health.get(g.player.id)!;
    expect(h.max).toBeLessThan(healthAt(30));
    h.hp = h.max; // whole, as the measure has it
    expect(savedHealth(g)).toBeCloseTo(healthAt(30), 5); // whole, as their own levels have it
    h.hp = h.max / 2;
    expect(savedHealth(g)).toBeCloseTo(healthAt(30) / 2, 5); // a wound kept as its share
    const w = createWorldGame(); // and in the open world, outside any horror's fight, as it was
    const wh = w.ecs.c.health.get(w.player.id)!;
    wh.hp = 77;
    expect(snapshot(w).hp).toBe(77);
  });
});
