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
import { heldLevels, heldTo, measureOf, MEASURE_LEVELS } from '../src/systems/measure';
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

  it('holds one far past a horror\'s standing to a few levels past it, its weapon to one past its reinforcement, and says so once', () => {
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
    expect(e).toBe(0);
    expect(edge(g, g.player.id)).toBeCloseTo(edgeAt(1)); // a +10 cane strikes as a +1 would: the road's own cane is short of its five, so no shard's level counts yet (2026-11-29, last)
    const h = g.ecs.c.health.get(g.player.id)!;
    expect(h.max).toBe(healthAt(held.vigour));
    expect(h.hp).toBe(h.max); // whole, as they came
    expect(g.ecs.c.stamina.get(g.player.id)!.max).toBe(staminaAt(held.endurance));
    expect(notices.filter((n) => n.includes('MEASURE'))).toHaveLength(1);
    steps(g, 10);
    expect(notices.filter((n) => n.includes('MEASURE'))).toHaveLength(1);
  });

  it("counts a shard's level only where the road's own weapon has its five star-stones, and always on a later journey (2026-11-29, last)", () => {
    const at = (id: string, cycle = 0) => {
      const b = strong(id);
      b.g.player.cycle = cycle;
      engage(b);
      steps(b.g, 2);
      expect(b.fight.engaged).toBe(true);
      return edge(b.g, b.g.player.id);
    };
    expect(BOSS_STANDING.the_hound![2]).toBe(4); // the road's cane at +4: the measure lets the star-stones' fifth level count...
    expect(at('the_hound')).toBeCloseTo(edgeAt(5)); // ...and not the shards set past it
    expect(BOSS_STANDING.black_man![2]).toBe(5); // the road's cane at +5, the tenth horror met
    expect(at('black_man')).toBeCloseTo(edgeAt(10)); // every shard's level counts
    expect(at('dr_munoz', 1)).toBeCloseTo(edgeAt(10)); // a later journey's horrors are made for a +5 weapon
  });

  it('says so when only the shards are held', () => {
    const b = bossGame('the_hound');
    const [v, m, , bought] = BOSS_STANDING.the_hound!;
    b.g.player.levels = { vigour: v, endurance: bought - v - m, might: m }; // as the road has them
    b.g.player.reinforced.cane = REINFORCE.max;
    applyLevels(b.g);
    const notices: string[] = [];
    b.g.events.on('Notice', (n) => void notices.push(n.text));
    engage(b);
    steps(b.g, 2);
    expect(heldLevels(b.g)).toEqual(b.g.player.levels);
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

  it('holds the levels in all, not each attribute: a build of more Might than the road\'s, within the measure, counts in full (2026-11-29)', () => {
    const b = bossGame('the_hound');
    const [v, m, , bought] = BOSS_STANDING.the_hound!;
    const levels = { vigour: v - 4, endurance: 0, might: m + 8 }; // as many levels as the road's and a few more, spent on Might
    expect(levels.vigour + levels.endurance + levels.might).toBeLessThanOrEqual(bought + MEASURE_LEVELS);
    b.g.player.levels = { ...levels };
    applyLevels(b.g);
    engage(b);
    steps(b.g, 2);
    expect(b.fight.engaged).toBe(true);
    expect(heldLevels(b.g)).toEqual(levels); // held each on its own, its Might would count only to the road's and three
    expect(might(b.g, b.g.player.id)).toBeCloseTo(mightAt(m + 8));
  });

  it('takes what is over the measure from the attribute furthest past the road\'s, never below it', () => {
    const road = { vigour: 7, endurance: 3, might: 7 }, most = 17 + MEASURE_LEVELS;
    expect(heldTo({ vigour: 5, endurance: 0, might: 30 }, road, most)).toEqual({ vigour: 5, endurance: 0, might: 21 }); // a glass cannon stays one
    expect(heldTo({ vigour: 30, endurance: 30, might: 30 }, road, most)).toEqual({ vigour: 10, endurance: 6, might: 10 }); // an even one, three past each
    expect(heldTo({ vigour: 2, endurance: 3, might: 12 }, road, most)).toEqual({ vigour: 2, endurance: 3, might: 12 }); // within it, untouched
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
