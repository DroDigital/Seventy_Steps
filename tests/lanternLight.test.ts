/**
 * What the lantern's light does to those in it (2026-12-28; docs/LANTERN.md): who stands in it, and what each of the six oils does there: wounds that
 * close, foes that burn a little, the mind held, eyes that miss, the unseen laid bare, blows that come slower. Outside the light nothing.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { STANCE } from '../src/data/bossStance';
import { LANTERN_OILS, LANTERN_WORK, type LanternOilDef, type LanternOilId } from '../src/data/lanternOils';
import { FLAME_WEAK } from '../src/data/salts';
import { PLAYER_MOVES } from '../src/data/moves';
import { COMBAT, REALITY, SIM } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import type { Game } from '../src/systems/components';
import { holds } from '../src/systems/afflictions';
import { joinCompanion } from '../src/systems/coop';
import { defOf, spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { strike } from '../src/systems/combat';
import { breathOf, burning, inLight, isBared, mindTakes, reachOf, seenShare, stupefied, sureShare } from '../src/systems/lanternLight';
import { fillLantern } from '../src/systems/lanternOil';
import { sight } from '../src/systems/perception';
import { lampsOf } from '../src/systems/reality';
import { loseSanity } from '../src/systems/sanity';
import { hookFight } from './bossHelpers';
import { place, steps } from './helpers';
import { record } from './worldHelpers';

/** The oils' numbers, each effect read where an oil has it (undefined where it has not: the sum that uses it then fails). */
const OILS = LANTERN_OILS as Readonly<Record<LanternOilId, Required<LanternOilDef> & { mind: { loses: number; gains: number } }>>;

/** An arena with nobody in it but the investigator, `oil` in the lantern. */
function bench(oil: LanternOilId | null): Game {
  const g = createGame();
  for (const id of [...g.ecs.c.combatant.keys()]) if (id !== g.player.id) g.ecs.despawn(id);
  place(g, g.player.id, 0, 0, 0);
  if (oil) fillLantern(g, oil);
  return g;
}
/** A foe that only stands there. */
function stand(g: Game, id: string, x: number, z: number): Entity {
  const e = spawnCreature(g, id, { x, z, yaw: Math.PI })!;
  g.ecs.c.brain.delete(e);
  return e;
}
const hp = (g: Game, e: Entity): number => g.ecs.c.health.get(e)!.hp;
const lost = (oil: LanternOilId | null, id: string, z: number, seconds: number): number => {
  const g = bench(oil);
  const e = stand(g, id, 0, z);
  const was = hp(g, e);
  steps(g, Math.round(seconds * 60));
  return was - hp(g, e);
};

describe('who stands in the light', () => {
  it('whoever is within its reach by any of their body, and has nothing between them and the flame; plain oil has no such light', () => {
    const g = bench('sanctuary');
    const reach = OILS.sanctuary.reach;
    expect(reachOf(g)).toBe(reach);
    const near = stand(g, 'ghoul', 0, reach - 0.5);
    const far = stand(g, 'ghoul', 0, reach + 3);
    expect([inLight(g, g.player.id), inLight(g, near), inLight(g, far)]).toEqual([true, true, false]);
    g.world.colliders.push({ kind: 'box', min: { x: -3, y: 0, z: 2 }, max: { x: 3, y: 4, z: 2.4 } });
    expect(inLight(g, near), 'a wall keeps it off').toBe(false);
    const plain = bench(null);
    const beside = stand(plain, 'ghoul', 0, 1.5);
    expect([burning(plain), reachOf(plain), inLight(plain, beside), inLight(plain, plain.player.id)]).toEqual([null, 0, false, false]);
  });

  it('a floor above or below is out of it', () => {
    const g = bench('petrol');
    const e = stand(g, 'ghoul', 1, 1);
    g.ecs.c.transform.get(e)!.pos.y = 6;
    expect(inLight(g, e)).toBe(false);
  });
});

describe('oil of olibanum: wounds close', () => {
  it('the investigator’s and a companion’s, slowly, and not a foe’s; none beyond the light', () => {
    const g = bench('olibanum');
    joinCompanion(g);
    const mate = g.coop!.seat.id;
    const foe = stand(g, 'ghoul', 2, 2);
    for (const e of [g.player.id, mate, foe]) g.ecs.c.health.get(e)!.hp = 40;
    place(g, mate, 1.5, 0, 0);
    steps(g, 300);
    const h = g.ecs.c.health.get(g.player.id)!;
    expect(h.hp).toBeCloseTo(40 + h.max * OILS.olibanum.mend * 5, 0);
    expect(hp(g, mate)).toBeGreaterThan(40);
    expect(hp(g, foe)).toBe(40);
    const was = hp(g, mate);
    place(g, mate, 0, 30, 0);
    g.ecs.c.transform.get(mate)!.pos.z = 30;
    expect(inLight(g, mate)).toBe(false);
    expect(hp(g, mate)).toBe(was);
  });

  it('never past what is whole, nor does it raise the dead; a full flask gives back about a third of the health', () => {
    const g = bench('olibanum');
    const h = g.ecs.c.health.get(g.player.id)!;
    h.hp = h.max - 1;
    steps(g, 300);
    expect(h.hp).toBe(h.max);
    const all = OILS.olibanum.mend * OILS.olibanum.seconds;
    expect(all).toBeGreaterThan(0.25);
    expect(all).toBeLessThan(0.45);
  });
});

describe('petrol: foes in the light burn a little', () => {
  it('those within it and none beyond; one that fire hurts more loses more; the investigator nothing', () => {
    const near = lost('petrol', 'ghoul', 3, 10);
    const { every, damage } = OILS.petrol.sear;
    expect(near / (damage * (600 / every))).toBeGreaterThan(0.6);
    expect(near / (damage * (600 / every))).toBeLessThan(1.4);
    expect(lost('petrol', 'ghoul', 9, 10)).toBe(0);
    expect(lost(null, 'ghoul', 3, 10)).toBe(0);
    const wet = bench(null);
    expect(defOf(wet, stand(wet, 'deep_one', 0, 3))!.weak).toContain('fire');
    expect(lost('petrol', 'deep_one', 3, 10) / near).toBeGreaterThan(FLAME_WEAK.fire * 0.85);
    const g = bench('petrol');
    const was = hp(g, g.player.id);
    steps(g, 300);
    expect(hp(g, g.player.id)).toBe(was);
  });

  it('a horror burns half as often, and it staggers nobody', () => {
    const burns = (id: string): number => {
      const g = bench('petrol');
      const e = stand(g, id, 0, 3);
      const hits = record(g, 'Hit');
      steps(g, 240);
      expect(hits.every((h) => h.target === e && h.lingering), id).toBe(true);
      expect(hits.every((h) => h.light), 'it is known for the light\'s: the skin smoulders, and the body does not blink (render/searFx.ts)').toBe(true);
      expect(g.ecs.c.actor.get(e)!.move, id).toBeNull();
      return hits.length;
    };
    expect(burns('ghoul')).toBe(8);
    expect(burns('keziah_mason')).toBe(8 / LANTERN_WORK.horror);
  });

  it('holds back no horror’s stance, nor a foe’s balance: both are whole again as soon as without it', () => {
    for (const [id, off] of [['keziah_mason', STANCE.mend], ['ghoul', COMBAT.poiseReset]] as const) {
      const whole = [null, 'petrol' as const].map((oil) => {
        const g = bench(oil);
        const e = stand(g, id, 0, 3);
        const poise = g.ecs.c.poise.get(e)!;
        [poise.value, poise.calm] = [poise.max / 2, 0];
        let n = 0;
        while (poise.value < poise.max && n < 1000) (steps(g, 1), n++);
        return n;
      });
      expect(whole, id).toEqual([off, off]);
    }
  });

  it('fills their gauge of burning, and they take fire by it: a ghoul in some nine seconds, what fire hurts sooner, a horror once in a flask, and none of whoever holds the lantern', () => {
    const takesFire = (id: string): number => {
      const g = bench('petrol');
      const e = stand(g, id, 0, 3);
      g.ecs.c.health.get(e)!.immortal = true;
      let n = 0;
      while (!holds(g, e, 'burn') && n < OILS.petrol.seconds * 60) (steps(g, 1), n++);
      expect(g.ecs.c.ail.get(g.player.id)).toBeUndefined();
      return n / 60;
    };
    const plain = takesFire('ghoul');
    expect(plain).toBeGreaterThan(6);
    expect(plain).toBeLessThan(11);
    expect(takesFire('deep_one')).toBeLessThan(plain * 0.8);
    const horror = takesFire('keziah_mason');
    expect(horror).toBeGreaterThan(plain);
    expect(horror).toBeLessThan(OILS.petrol.seconds * 0.8);
  });

  it('one that had not noticed the investigator has now', () => {
    const g = bench('petrol');
    const e = spawnCreature(g, 'ghoul', { x: 0, z: 5, yaw: 0 })!; // its back to them
    const br = g.ecs.c.brain.get(e)!;
    br.state = 'idle';
    steps(g, OILS.petrol.sear.every + 2);
    expect(br.state).toBe('engage');
  });
});

describe('sanctuary oil and the oil of Dothur: the mind', () => {
  it('sanctuary oil halves what the mind loses; Dothur’s gives it back', () => {
    const drop = (oil: LanternOilId | null): number => {
      const g = bench(oil);
      const was = g.mind.sanity;
      loseSanity(g, 20);
      return was - g.mind.sanity;
    };
    expect(drop('sanctuary') / drop(null)).toBeCloseTo(OILS.sanctuary.mind.loses, 1);
    expect(mindTakes(bench('petrol'))).toBe(1);
    const g = bench('dothur');
    g.mind.sanity = 50;
    steps(g, 300);
    expect(g.mind.sanity).toBeGreaterThan(50 + OILS.dothur.mind.gains * 5 * 0.8);
  });
});

describe('river oil: eyes that miss', () => {
  it('a foe sees less far whom it stands on, and grows sure of them more slowly; the hood hides its bearer too, less', () => {
    const at = (oil: LanternOilId | null, z: number, hooded = false): number => {
      const g = bench(oil);
      g.player.lantern.hooded = hooded;
      const e = spawnCreature(g, 'ghoul', { x: 0, z, yaw: Math.PI })!;
      return sight(g, e, g.player.id, g.ecs.c.brain.get(e)!.def.params);
    };
    const farthest = (oil: LanternOilId | null, hooded = false): number => [...Array(80)].map((_, i) => 40 - i / 2).find((z) => at(oil, z, hooded) > 0)!;
    const [far, dim, dark] = [farthest(null), farthest('river'), farthest(null, true)];
    expect(dim / far).toBeCloseTo(OILS.river.hush.sight, 1);
    expect(dark / far).toBeCloseTo(LANTERN_WORK.hooded, 1);
    expect(dim).toBeLessThan(dark);
    const g = bench('river');
    expect(seenShare(g, g.player.id)).toBe(OILS.river.hush.sight);
    expect(sureShare(g, g.player.id)).toBe(OILS.river.hush.sure);
    expect(sureShare(bench(null), g.player.id)).toBe(1);
  });

  it('hides nobody but him and his: an ally sees the foe that stands in it as far as ever', () => {
    const g = bench('river');
    const ally = spawnCreature(g, 'pickman', { x: 1.5, z: 0, yaw: 0 })!;
    const foe = stand(g, 'ghoul', 0, 3);
    expect([inLight(g, ally), inLight(g, foe)]).toEqual([true, true]);
    expect([seenShare(g, ally), sureShare(g, ally)]).toEqual([OILS.river.hush.sight, OILS.river.hush.sure]);
    expect([seenShare(g, foe), sureShare(g, foe)]).toEqual([1, 1]);
  });
});

describe('the lantern of a dead man', () => {
  it('burns nobody, wins him nothing, and keeps its oil', () => {
    const g = bench('petrol');
    const e = stand(g, 'ghoul', 0, 3);
    g.ecs.c.health.get(e)!.hp = 1;
    g.ecs.c.health.get(g.player.id)!.hp = 0;
    startMove(g.ecs.c.actor.get(g.player.id)!, 'death');
    const { left } = g.player.lantern, { echoes } = g.player;
    const frames = PLAYER_MOVES.death.frames - 2;
    expect(frames).toBeGreaterThan(OILS.petrol.sear.every * 2);
    steps(g, frames);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('death');
    expect([hp(g, e), g.player.echoes, g.player.lantern.oil, g.player.lantern.left]).toEqual([1, echoes, 'petrol', left]);
  });
});

describe('oil of Ibn Ghazi: the unseen laid bare', () => {
  let g: Game;
  beforeEach(() => { g = bench('ghazi'); });

  it('one that lies in wait is turned out of hiding with its surprise gone', () => {
    const e = spawnCreature(g, 'ghoul', { x: 0, z: 4, yaw: Math.PI })!;
    const br = g.ecs.c.brain.get(e)!;
    br.state = 'hidden';
    const bared = record(g, 'Bared');
    steps(g, LANTERN_WORK.look + 1);
    expect(br.state).not.toBe('hidden');
    expect(br.cooldown).toBeGreaterThan(30);
    expect(bared).toEqual([{ entity: e, flushed: true }]);
    expect(isBared(g, e)).toBe(true);
  });

  it('a blow on one that is bared weighs more, and a moment after the light has gone from it no more', () => {
    const took = (oil: LanternOilId | null): number => {
      const g = bench(oil);
      const e = stand(g, 'ghoul', 0, 3);
      steps(g, LANTERN_WORK.look + 1);
      const was = hp(g, e);
      strike(g, g.player.id, e, { damage: 60, poise: 0, guard: 0, hitstop: 2, parryable: false, interrupts: false });
      return was - hp(g, e);
    };
    expect(took('ghazi') / took(null)).toBeCloseTo(OILS.ghazi.bare.blow, 1);
    const e = stand(g, 'ghoul', 0, 3);
    steps(g, LANTERN_WORK.look + 1);
    expect(isBared(g, e)).toBe(true);
    g.player.lantern.hooded = true;
    steps(g, OILS.ghazi.bare.linger + LANTERN_WORK.look + 2);
    expect(isBared(g, e)).toBe(false);
  });
});

describe('the oil of Dothur: foes that stare', () => {
  it('stand longer between two blows, and the breath of those in the light comes back sooner', () => {
    const g = bench('dothur');
    const e = stand(g, 'ghoul', 0, 3);
    const far = stand(g, 'ghoul', 0, 12);
    let [held, off] = [0, 0];
    for (let i = 0; i < 60; i++) {
      g.frame++;
      if (stupefied(g, e)) held++;
      if (stupefied(g, far)) off++;
    }
    expect([held, off]).toEqual([60 / OILS.dothur.dull.foe, 0]);
    expect(breathOf(g, g.player.id)).toBe(OILS.dothur.breath);
    expect(breathOf(bench(null), g.player.id)).toBe(1);
  });
});

describe('sanctuary oil before a horror that the light binds, as it does the Haunter of the Dark', () => {
  const ward = OILS.sanctuary.ward.lamp;
  /** It `z` metres from him, every lamp of its court dark, and the oil in his lantern. */
  function bound(oil: LanternOilId | null, z: number) {
    const b = hookFight(['light_dependency'], 'lamps');
    const lamps = lampsOf(b.g, b.fight);
    for (const l of lamps) b.g.ecs.c.prop.get(l)!.lit = false;
    place(b.g, b.g.player.id, 0, 0, 0);
    place(b.g, b.boss, 0, z, Math.PI);
    if (oil) fillLantern(b.g, oil);
    return { ...b, lamps, health: b.g.ecs.c.health.get(b.boss)! };
  }

  it('is a lesser lamp to it, close by: it shrinks from it once and is struck harder there than in the dark, but does not burn', () => {
    const near = bound('sanctuary', ward - 0.5), acts = record(near.g, 'BodyAct');
    const was = near.health.hp;
    steps(near.g, 5);
    expect(near.health.ward).toBeCloseTo(REALITY.inLight * LANTERN_WORK.lamp, 6);
    expect(near.health.ward).toBeGreaterThan(REALITY.inDark);
    expect(near.health.ward).toBeLessThan(REALITY.inLight);
    expect(near.health.hp).toBe(was);
    expect(acts.filter((a) => a.entity === near.boss && a.act === 'flinch')).toHaveLength(1);
    for (const [oil, z] of [['sanctuary', ward + 4], [null, ward - 0.5], ['petrol', ward - 0.5]] as const) {
      const b = bound(oil, z);
      steps(b.g, 5);
      expect(b.health.ward, `${oil ?? 'plain'} at ${z} m`).toBe(REALITY.inDark);
    }
  });

  it('gives its oil up to the darkness in a lamp\'s stead when it is the light nearest to it, and no lamp goes out', () => {
    const b = bound('sanctuary', ward - 0.5), changes = record(b.g, 'LampChanged');
    const lamp = b.g.ecs.c.prop.get(b.lamps[0]!)!, at = b.g.ecs.c.transform.get(b.lamps[0]!)!.pos;
    lamp.lit = true;
    const { left } = b.g.player.lantern;
    b.g.events.emit('Darkened', { by: b.boss });
    expect(left - b.g.player.lantern.left).toBe(LANTERN_WORK.darkened * SIM.hz);
    expect([changes.length, lamp.lit]).toEqual([0, true]);
    for (let i = 0; i < 9 && burning(b.g); i++) b.g.events.emit('Darkened', { by: b.boss });
    expect(burning(b.g), 'and burns plain oil once that is drunk').toBeNull();
    fillLantern(b.g, 'sanctuary');
    const full = b.g.player.lantern.left;
    place(b.g, b.boss, at.x * 0.97, at.z * 0.97, 0); // (beside the lamp: that is nearer)
    b.g.events.emit('Darkened', { by: b.boss });
    expect([lamp.lit, b.g.player.lantern.left]).toEqual([false, full]);
  });
});
