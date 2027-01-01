/** What one lacks of a horror's standing is made up in part in its fight, and what one has past it counts less and less (docs/REBALANCE.md, rule 5). */
import { describe, expect, it } from 'vitest';
import { BOSS_BAND } from '../src/data/bossPunish';
import { BOSS_STANDING } from '../src/data/bossStanding';
import { GUN, LEVELS, MEASURE, REAGENT, REINFORCE } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import { edgeAt, STONE_LEVELS } from '../src/systems/arms';
import { strike } from '../src/systems/combat';
import { gunEdge } from '../src/systems/gun';
import { applyLevels } from '../src/systems/levels';
import { healthAt, mightAt, staminaAt, staminaRegen } from '../src/systems/levelWorth';
import { breathShare, counted, doseShare, givenShare, spentShare, takenShare } from '../src/systems/measure';
import { bossGame, calm, engage, type BossGame } from './bossHelpers';
import { place, steps } from './helpers';

function meet(id: string, levels: { vigour: number; might: number; endurance?: number }, reinforced: number): BossGame {
  const b = bossGame(id);
  Object.assign(b.g.player.levels, levels);
  applyLevels(b.g);
  b.g.player.reinforced[b.g.player.weapon] = reinforced;
  engage(b);
  calm(b);
  return b;
}
const { first: FIRST, last: LAST } = MEASURE.past; // (what is past the standing of Dr. Muñoz comes to, and of Azathoth)
const CAP = { vigour: LEVELS.vigour.max, might: LEVELS.might.max, endurance: LEVELS.endurance.max };

describe('the measure of a horror', () => {
  it('makes up a share of what is short of the standing, never all of it', () => {
    expect(counted(0.6, 0.2)).toBeCloseTo(0.6 + 0.4 * MEASURE.lift);
    let last = 0;
    for (let x = 0; x <= 1; x += 0.05) {
      expect(counted(x, 0.2)).toBeGreaterThan(last); // (what is bought on the way to it is always worth having)
      expect(counted(x, 0.2)).toBeLessThanOrEqual(1);
      last = counted(x, 0.2);
    }
    expect(counted(1, 0.2)).toBe(1);
  });

  it('counts what is past the standing at a falling rate that never stops', () => {
    let [last, step] = [1, Infinity];
    for (let x = 1.1; x < 4; x += 0.1) {
      const now = counted(x, 0.2);
      expect(now).toBeGreaterThan(last);
      expect(now - last).toBeLessThan(step);
      [last, step] = [now, now - last];
    }
    expect(last).toBeLessThan(1.2);
    expect(counted(1.05, 0.2)).toBeGreaterThan(1.04); // the first of it nearly in full
  });

  it('leaves one who meets a horror at its standing as they are', () => {
    for (const id of ['dr_munoz', 'hastur']) {
      const [vigour, might, edge, total, , gun] = BOSS_STANDING[id];
      const { g, boss } = meet(id, { vigour, might, endurance: total - vigour - might }, edge);
      expect(givenShare(g, boss, edgeAt(edge)), id).toBeCloseTo(1); // (a cut of the cane...
      expect(givenShare(g, boss, gunEdge(gun), true), id).toBeCloseTo(1); // ...a shot...
      expect(givenShare(g, boss), id).toBeCloseTo(1); // ...and a flask)
      expect(takenShare(g), id).toBeCloseTo(1);
      expect(breathShare(g), id).toBeCloseTo(1);
      expect(spentShare(g), id).toBeCloseTo(1);
    }
  });

  it('helps one who comes with nothing bought: their blows weigh more there and its blows less, and neither as at the standing', () => {
    const { g, boss } = meet('keziah_mason', { vigour: 0, might: 0 }, 0);
    const [vigour, might, edge] = BOSS_STANDING.keziah_mason;
    const bare = 1 / (mightAt(might) * edgeAt(edge)); // what a cut of theirs weighs of one struck at the standing, by itself
    const [force, health] = [bare * givenShare(g, boss, edgeAt(0)), healthAt(0) / healthAt(vigour) / takenShare(g)];
    expect(givenShare(g, boss, edgeAt(0))).toBeGreaterThan(1.3);
    expect(takenShare(g)).toBeLessThan(0.85);
    expect(force).toBeCloseTo(bare + (1 - bare) * MEASURE.lift);
    expect(force).toBeLessThan(0.85);
    expect(health).toBeLessThan(0.9);
  });

  it('holds one with everything bought to a tenth or so more health and breath, and less than a third more force, than its standing before the first horror', () => {
    const { g, boss } = meet('dr_munoz', CAP, REINFORCE.max);
    const given = givenShare(g, boss, edgeAt(REINFORCE.max)) * 4.71; // (what the blows of the cap weigh against those of his standing)
    expect(given).toBeGreaterThan(1.05);
    expect(given).toBeLessThan(1 + FIRST.force + 0.02);
    const [vigour, might, , total] = BOSS_STANDING.dr_munoz;
    const health = healthAt(CAP.vigour) / healthAt(vigour) / takenShare(g);
    const breath = ((staminaRegen(CAP.endurance) / staminaRegen(total - vigour - might)) * breathShare(g)) / spentShare(g); // (what comes back, in the acts it pays for)
    const bar = staminaAt(CAP.endurance) / staminaAt(total - vigour - might) / spentShare(g);
    expect(health).toBeGreaterThan(1.05);
    expect(health).toBeLessThanOrEqual(1 + FIRST.health);
    expect(breath).toBeGreaterThan(1.05);
    expect(breath).toBeLessThanOrEqual(1 + FIRST.breath);
    expect(bar).toBeGreaterThan(1.05);
    expect(bar).toBeLessThanOrEqual(1 + FIRST.breath);
  });

  it('gives what is bought past it the most weight in the first hours, and less in every ring after', () => {
    const rings = [MEASURE.past.first, MEASURE.past.middle, MEASURE.past.deep, MEASURE.past.last];
    for (const what of ['health', 'force', 'breath'] as const) {
      for (let i = 1; i < rings.length; i++) expect(rings[i]![what], what).toBeLessThanOrEqual(rings[i - 1]![what]);
      expect(rings.at(-1)![what], what).toBeGreaterThanOrEqual(0.06); // (no ring gives less than every one did before 2026-12-27)
    }
    expect(MEASURE.past.last.force).toBeLessThan(MEASURE.past.first.force);
    const force = (id: string): number => {
      const { g, boss } = meet(id, CAP, REINFORCE.max);
      const [, might, edge] = BOSS_STANDING[id];
      return ((mightAt(CAP.might) * edgeAt(REINFORCE.max)) / (mightAt(might) * edgeAt(edge))) * givenShare(g, boss, edgeAt(REINFORCE.max));
    };
    expect(force('dr_munoz')).toBeGreaterThan(force('hastur'));
    expect(force('hastur')).toBeGreaterThan(force('azathoth'));
    expect(force('azathoth')).toBeGreaterThan(1.05);
    for (const id of Object.keys(BOSS_STANDING)) expect(BOSS_BAND[id], `${id} is of no ring, and would be measured as one of the middle`).toBeDefined();
  });

  it('is the same on every journey for one at the standing or short of it', () => {
    for (const id of ['dr_munoz', 'hastur']) {
      const [vigour, might, edge, total] = BOSS_STANDING[id];
      for (const part of [0, 0.5, 1]) {
        const reinforced = Math.floor(edge * part);
        const { g, boss } = meet(id, { vigour: Math.floor(vigour * part), might: Math.floor(might * part), endurance: Math.floor((total - vigour - might) * part) }, reinforced);
        const shares = (): number[] => [givenShare(g, boss, edgeAt(reinforced)), takenShare(g), spentShare(g), breathShare(g)];
        const first = shares();
        for (const cycle of [1, 7]) {
          g.player.cycle = cycle;
          expect(shares(), `${id}, ${part} of its standing, journey ${cycle + 1}`).toEqual(first);
        }
      }
    }
  });

  it('gives less for what is past the standing on a later journey, where everyone comes past the first of them: the same on each, and never less than at the standing', () => {
    for (const id of ['dr_munoz', 'hastur', 'azathoth']) {
      const { g, boss } = meet(id, CAP, REINFORCE.max);
      const [vigour, might, edge, total] = BOSS_STANDING[id];
      const others = total - vigour - might;
      /** What one with everything bought has there, against what the standing has. */
      const worth = (): Record<string, number> => ({
        force: ((mightAt(CAP.might) * edgeAt(REINFORCE.max)) / (mightAt(might) * edgeAt(edge))) * givenShare(g, boss, edgeAt(REINFORCE.max)),
        health: healthAt(CAP.vigour) / healthAt(vigour) / takenShare(g),
        bar: staminaAt(CAP.endurance) / staminaAt(others) / spentShare(g),
        breath: ((staminaRegen(CAP.endurance) / staminaRegen(others)) * breathShare(g)) / spentShare(g),
      });
      const first = worth();
      g.player.cycle = 1;
      const second = worth();
      for (const [what, now] of Object.entries(second)) {
        expect(now, `${id}: ${what}`).toBeLessThan(first[what]!);
        expect(now, `${id}: ${what}`).toBeGreaterThan(1);
      }
      g.player.cycle = 7;
      expect(worth(), id).toEqual(second);
    }
  });

  it('is the horror\'s fight\'s alone: outside it everything counts in full', () => {
    const b = bossGame('dr_munoz');
    Object.assign(b.g.player.levels, CAP);
    expect(takenShare(b.g)).toBe(1);
    expect(breathShare(b.g)).toBe(1);
    expect(spentShare(b.g)).toBe(1);
    expect(givenShare(b.g, b.g.player.id)).toBe(1);
  });

  it('weighs a blow by what went into it: the cane\'s reinforcement is no weight of a shot\'s, a flask\'s or a pool\'s', () => {
    const [vigour, might] = BOSS_STANDING.dr_munoz;
    /** What a blow of 10000 takes off the horror, thrown (or, with the cane's edge in it, struck) by one of `strength` Might whose cane is reinforced `level` times. */
    const takes = (level: number, struck: boolean, strength = might): number => {
      const { g, boss } = meet('dr_munoz', { vigour, might: strength }, level);
      const h = g.ecs.c.health.get(boss)!;
      Object.assign(h, { hp: 1e9, max: 1e9, ward: undefined });
      const edge = edgeAt(level);
      strike(g, g.player.id, boss, { damage: struck ? 1e4 * edge : 1e4, ...(struck && { edge }), poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false, ranged: !struck }, g.ecs.c.transform.get(g.player.id)!.pos);
      return 1e9 - h.hp;
    };
    const shot = takes(0, false);
    expect(shot).toBeGreaterThan(0);
    for (const level of [1, STONE_LEVELS, REINFORCE.max]) expect(takes(level, false), `a shot, the cane at +${level}`).toBe(shot);
    expect(takes(0, false, CAP.might)).toBeGreaterThan(shot); // (their Might is in it...
    expect(takes(0, false, CAP.might)).toBeLessThanOrEqual(Math.ceil(shot * (1 + FIRST.force))); // ...and is measured as in any blow)
    expect(takes(1, true)).toBeGreaterThan(takes(0, true));
    for (const level of [STONE_LEVELS, REINFORCE.max]) expect(takes(level, true), `a cut at +${level}`).toBeGreaterThanOrEqual(takes(level - 1, true)); // (never less, though the last of it is less than a point)
    expect(takes(REINFORCE.max, true)).toBeLessThanOrEqual(Math.ceil(takes(BOSS_STANDING.dr_munoz[2], true) * (1 + FIRST.force)));
  });

  describe('the revolver\'s own levels', () => {
    /** What a shot takes off the horror `id` from the revolver at `level`, fired in the game by one at its standing. */
    const shotAt = (id: string, level: number): number => {
      const [vigour, might, edge, total] = BOSS_STANDING[id];
      const { g, boss } = meet(id, { vigour, might, endurance: total - vigour - might }, edge);
      Object.assign(g.ecs.c.health.get(boss)!, { hp: 1e9, max: 1e9, ward: undefined });
      const [a, at] = [g.ecs.c.actor.get(g.player.id)!, g.ecs.c.transform.get(boss)!.pos];
      const def = a.moves.shoot!;
      a.moves = { ...a.moves, shoot: { ...def, shot: { ...def.shot!, damage: 1e6 } } }; // (so heavy that no rounding hides a share)
      Object.assign(g.player, { gun: level, ammo: 6 });
      place(g, g.player.id, at.x, at.z + 2.5, Math.PI);
      let taken = 0;
      g.events.on('Hit', (e) => void (e.target === boss && (taken += e.damage)));
      startMove(a, 'shoot');
      steps(g, def.shot!.frame + 2);
      expect(taken, `${id}, the gun at +${level}`).toBeGreaterThan(0);
      return taken;
    };

    it('count less and less past the horror\'s standing, as the cane\'s do', () => {
      expect(BOSS_STANDING.dr_munoz[5]).toBe(0);
      const shots = Array.from({ length: GUN.level.max + 1 }, (_, level) => shotAt('dr_munoz', level));
      for (let level = 1; level < shots.length; level++) expect(shots[level], `+${level}`).toBeGreaterThan(shots[level - 1]);
      expect(shots[GUN.level.max] / shots[0]).toBeLessThanOrEqual(1 + FIRST.force); // before: the whole of its +75%
    });

    it('count up to it, where the star-stones a person has by then have filled the cane, and one without them has a share of it made up', () => {
      expect(BOSS_STANDING.azathoth[5]).toBe(GUN.level.max);
      expect(shotAt('azathoth', GUN.level.max) / shotAt('azathoth', 0)).toBeCloseTo(1 / counted(1 / gunEdge(GUN.level.max), LAST.force), 2);
    });
  });

  it('leaves the cut of the cane carrying its edge, as it is struck in the game', () => {
    const b = meet('dr_munoz', { vigour: 60, might: 60 }, REINFORCE.max);
    const seen: (number | undefined)[] = [];
    const [hp, at] = [b.g.ecs.c.health.get(b.boss)!, b.g.ecs.c.transform.get(b.boss)!.pos];
    Object.assign(hp, { hp: 1e6, max: 1e6 });
    place(b.g, b.g.player.id, at.x, at.z + 1.6, Math.PI);
    b.g.events.on('Hit', (e) => e.target === b.boss && seen.push(e.damage));
    const base = b.g.ecs.c.actor.get(b.g.player.id)!.moves.light1!.hit!.damage;
    startMove(b.g.ecs.c.actor.get(b.g.player.id)!, 'light1');
    steps(b.g, 40);
    expect(seen.length).toBeGreaterThan(0);
    const whole = base * mightAt(60) * edgeAt(REINFORCE.max); // (what it would weigh outside the fight)
    expect(seen[0]! / whole).toBeCloseTo(givenShare(b.g, b.boss, edgeAt(REINFORCE.max)), 1);
    expect(seen[0]! / whole).toBeLessThan(0.6);
  });

  it('a dose past the standing\'s own heals less than half of the last, and a new fight begins the count again', () => {
    const b = meet('dr_munoz', CAP, 0);
    const own = BOSS_STANDING.dr_munoz[4];
    expect(own).toBe(REAGENT.doses);
    const shares = Array.from({ length: own + 3 }, () => doseShare(b.g));
    expect(shares.slice(0, own)).toEqual(Array(own).fill(1));
    expect(shares.slice(own)).toEqual([MEASURE.dose, MEASURE.dose ** 2, MEASURE.dose ** 3]);
    b.fight.drunk = undefined; // (bossFight.ts resetFight)
    expect(doseShare(b.g)).toBe(1);
  });

  it('says so as the first weaker dose is taken', () => {
    const b = meet('dr_munoz', CAP, 0);
    const said: string[] = [];
    b.g.events.on('Notice', (e) => void said.push(e.text));
    b.fight.drunk = { [b.g.player.id]: BOSS_STANDING.dr_munoz[4] };
    const h = b.g.ecs.c.health.get(b.g.player.id)!;
    h.hp = 1;
    startMove(b.g.ecs.c.actor.get(b.g.player.id)!, 'inject');
    steps(b.g, 40);
    expect(h.hp).toBeCloseTo(1 + Math.round(h.max * REAGENT.heal * MEASURE.dose), 0);
    expect(said.join()).toMatch(/used to the Reagent/);
  });
});
