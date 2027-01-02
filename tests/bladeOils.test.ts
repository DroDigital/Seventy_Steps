// 2026-12-29: "Players should also be able to apply these effects (excluding grabs) to enemies via various weapon oils, which should be integrated into the existing enemy loot table."
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { AFFLICTION_IDS, AILING } from '../src/data/afflictions';
import { temperLine } from '../src/data/bestiaryFacts';
import { BLADE_OIL_CARRY, BLADE_OIL_IDS, BLADE_OILS, COATING, type BladeOilId } from '../src/data/bladeOils';
import { leaves, LOOT_OF, PURSES } from '../src/data/foeLoot';
import { hintGiven } from '../src/data/fieldGuide';
import { PLAYER_MOVES } from '../src/data/moves';
import { SHOPS, WARES } from '../src/data/wares';
import { startMove } from '../src/systems/actions';
import { coatOn, noBladeOils, oilOn, readyOil } from '../src/systems/bladeOils';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { spawnCreature } from '../src/systems/creatures';
import { createGame, createWorldGame } from '../src/systems/game';
import { heldOf } from '../src/systems/foeLoot';
import { parseSave, snapshot } from '../src/systems/save';
import { buy, carried } from '../src/systems/trade';
import { coatChosen, coatTurns } from '../src/ui/coatWords';
import { createHints } from '../src/ui/hints';
import { place, press, steps } from './helpers';
import { record } from './worldHelpers';

const COAT = PLAYER_MOVES.coat;

/** An arena with the investigator alone in it, and `n` of each oil. */
function bench(n = 2): Game {
  const g = createGame();
  for (const id of [...g.ecs.c.combatant.keys()]) if (id !== g.player.id) g.ecs.despawn(id);
  place(g, g.player.id, 0, 0, 0);
  for (const id of BLADE_OIL_IDS) g.player.bladeOils[id] = n;
  return g;
}

/** Lays `oil` on the weapon in hand, and waits the move out. */
function lay(g: Game, oil: BladeOilId): void {
  g.player.bladeOil = oil;
  steps(g, 1, press('coat'));
  steps(g, COAT.frames + 2);
}

/** A foe that only stands there. */
function stand(g: Game, id: string, z: number): Entity {
  const e = spawnCreature(g, id, { x: 0, z, yaw: Math.PI })!;
  g.ecs.c.brain.delete(e);
  return e;
}

describe('the weapon oils', () => {
  it('are five, one to an affliction', () => {
    expect(BLADE_OIL_IDS.map((id) => BLADE_OILS[id]).sort()).toEqual([...AFFLICTION_IDS].sort());
  });

  it('are chosen in turn, passing over what is not carried, and the press is refused with none', () => {
    const g = bench(0);
    const refused = record(g, 'Refused');
    steps(g, 1, press('nextCoat'));
    steps(g, 1, press('coat'));
    expect(refused.map((e) => e.want)).toEqual(['bladeOil', 'bladeOil']);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBeNull();
    g.player.bladeOils.aconite = 1;
    g.player.bladeOils.rime = 2;
    const seen: (string | null)[] = [];
    for (let i = 0; i < 3; i++) {
      steps(g, 1, press('nextCoat'));
      seen.push(readyOil(g));
      steps(g, 1);
    }
    expect(seen).toEqual(['aconite', 'rime', 'aconite']);
  });

  it('another chosen while the cloth runs is the next, and not the one that is laid', () => {
    const g = bench();
    g.player.bladeOil = 'leech';
    steps(g, 1, press('coat'));
    steps(g, 10);
    steps(g, 1, press('nextCoat'));
    expect(readyOil(g)).toBe('aconite');
    steps(g, COAT.frames);
    expect(coatOn(g)?.oil).toBe('leech');
    expect(g.player.bladeOils).toEqual({ ...noBladeOils(), leech: 1, aconite: 2, phosphorus: 2, rime: 2, moontree: 2 });
    expect(readyOil(g)).toBe('aconite');
  });

  it('go on as the cloth has run the blade, and are kept when a blow cuts it short', () => {
    const g = bench();
    g.player.bladeOil = 'leech';
    steps(g, 1, press('coat'));
    steps(g, COAT.item! - 4);
    expect(g.player.bladeOils.leech).toBe(2);
    startMove(g.ecs.c.actor.get(g.player.id)!, 'stagger');
    steps(g, 80);
    expect([g.player.bladeOils.leech, coatOn(g)]).toEqual([2, undefined]);
    lay(g, 'leech');
    expect(g.player.bladeOils.leech).toBe(1);
    expect(coatOn(g)).toMatchObject({ oil: 'leech' });
  });

  it('stay on the weapon they were laid on, a second wiping off the first, and wear off', () => {
    const g = bench();
    const spent = record(g, 'OilSpent');
    lay(g, 'leech');
    const first = g.player.weapon;
    lay(g, 'phosphorus');
    expect(coatOn(g)!.oil).toBe('phosphorus');
    g.player.weapon = 'axe';
    expect(coatOn(g)).toBeUndefined();
    lay(g, 'rime');
    expect([coatOn(g, first)!.oil, coatOn(g, 'axe')!.oil]).toEqual(['phosphorus', 'rime']);
    steps(g, COATING.frames);
    expect(g.player.coats).toEqual({});
    expect(spent).toHaveLength(1); // (what wears off a weapon that is put away is no news)
  });

  it('load what they bring with every blow that lands, a slow heavy one more than a quick one, a critical strike deeper', () => {
    const g = bench();
    lay(g, 'aconite');
    const { light1, heavy1: heavy } = PLAYER_MOVES;
    expect(oilOn(g, heavy)!.load).toBeGreaterThan(oilOn(g, light1)!.load);
    expect(oilOn(g, light1, true)!.load).toBeCloseTo(oilOn(g, light1)!.load * COATING.keen);
    const foe = stand(g, 'deep_one', 1.6);
    steps(g, 1, press('light'));
    steps(g, 40);
    const got = g.ecs.c.ail.get(foe)?.load.poison ?? 0;
    expect(got).toBeGreaterThan(8);
    expect(got).toBeLessThan(AILING.full);
  });

  it('do nothing to one that the affliction never takes', () => {
    const g = bench();
    lay(g, 'leech');
    const foe = stand(g, 'hybrid_mummy', 1.6); // dry as the sand: nothing in it to bleed
    const was = g.ecs.c.health.get(foe)!.hp;
    steps(g, 1, press('light'));
    steps(g, 40);
    expect(g.ecs.c.health.get(foe)!.hp).toBeLessThan(was);
    expect(g.ecs.c.ail.get(foe)?.load.bleed ?? 0).toBe(0);
  });

  it('are sold, lie in every purse, and are told of in the Bestiary by the likeliest', () => {
    const g = createWorldGame();
    g.player.echoes = 5000;
    expect(buy(g, 'moontree')).toBe(true);
    expect(carried(g, 'moontree')).toMatchObject({ have: 1, most: BLADE_OIL_CARRY });
    for (const id of BLADE_OIL_IDS) {
      expect(WARES[id].price, id).toBeGreaterThan(0);
      expect(Object.values(SHOPS).some((s) => (s as readonly string[]).includes(id)), id).toBe(true);
      expect(heldOf(g, id)![1]).toBe(BLADE_OIL_CARRY);
    }
    for (const [name, purse] of Object.entries(PURSES)) for (const id of BLADE_OIL_IDS) expect(purse[id], `${name}: ${id}`).toBeGreaterThan(0);
    for (const id of Object.keys(LOOT_OF)) expect(leaves(id, 99).filter((x) => (BLADE_OIL_IDS as readonly string[]).includes(x)).length, id).toBeLessThanOrEqual(1);
    expect(leaves('zoog')).toContain('moontree');
  });

  it('are kept in a save, and an older save has none', () => {
    const g = createWorldGame();
    g.player.bladeOils.rime = 3;
    g.player.bladeOil = 'rime';
    const text = JSON.stringify(snapshot(g));
    const load = (saved: string): Pick<Game['player'], 'bladeOils' | 'bladeOil'> => {
      const { bladeOils, bladeOil } = createWorldGame({ save: parseSave(saved)! }).player;
      return { bladeOils, bladeOil };
    };
    expect(load(text)).toEqual({ bladeOils: { ...noBladeOils(), rime: 3 }, bladeOil: 'rime' });
    const old = JSON.parse(text) as Record<string, unknown>;
    delete old.bladeOils;
    delete old.bladeOil;
    expect(load(JSON.stringify(old))).toEqual({ bladeOils: noBladeOils(), bladeOil: null });
    old.bladeOils = { rime: 1e9, leech: -4, wine: 3 };
    old.bladeOil = 'wine';
    expect(load(JSON.stringify(old))).toEqual({ bladeOils: { ...noBladeOils(), rime: BLADE_OIL_CARRY }, bladeOil: null });
  });

  it("are the investigator's alone: a companion's presses are not answered, and not refused", () => {
    const g = bench();
    joinCompanion(g);
    const refused = record(g, 'Refused');
    g.coop!.input = press('coat');
    steps(g, 3);
    expect(refused).toEqual([]);
    expect(g.ecs.c.actor.get(g.coop!.seat.id)!.move).toBeNull();
  });

  it('are explained once one is carried, and the afflictions with the first', () => {
    const g = createWorldGame();
    const hints = createHints(g);
    g.player.echoes = 5000;
    buy(g, 'leech');
    hints.update();
    expect(hintGiven(g.overworld!.told, 'bladeOils')).toBe(true);
    g.events.emit('Afflicted', { entity: g.player.id, by: g.player.id, kind: 'poison' });
    for (let i = 0; i < 5; i++) hints.update();
    expect(hintGiven(g.overworld!.told, 'ails')).toBe(true);
  });
});

describe('what is said of the weapon oils (ui/coatWords.ts)', () => {
  it('names the one that goes on next and how many there are; that the last of one turns the hand to another; and that there is none', () => {
    const g = bench(0);
    expect(coatChosen(g)).toEqual({ text: 'No weapon oil is carried' });
    g.player.bladeOils.rime = 1;
    g.player.bladeOils.leech = 2;
    g.player.bladeOil = 'rime';
    expect(coatChosen(g).text).toBe('Rime Oil ×1');
    expect(coatTurns(g, 'rime'), 'there is another of it').toBeNull();
    g.player.bladeOils.rime = 0;
    expect(coatTurns(g, 'rime')!.text).toContain('Leech Oil');
    const inks = BLADE_OIL_IDS.map((id) => {
      g.player.bladeOils[id] = 1;
      g.player.bladeOil = id;
      return coatChosen(g).colour;
    });
    expect(new Set(inks).size, 'each in its own colour').toBe(5);
  });
});

describe('what the Bestiary says of the afflictions', () => {
  it('names what takes a creature soon, slowly and never', () => {
    expect(temperLine({ frail: ['burn'], hardy: ['bleed', 'poison'], immune: ['delirium'] })).toBe('Soon taken by burning. Slow to take bleeding and poison. Untouched by delirium.');
    expect(temperLine({})).toBe('');
  });
});
