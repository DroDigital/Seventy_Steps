// Critical strikes (2026-12-27, asked: "critical strike probabilities for weapons"): systems/keen.ts.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { GUN, KEEN } from '../src/data/tuning';
import { WEAPON_IDS, WEAPONS } from '../src/data/weapons';
import type { GameEvents } from '../src/systems/components';
import { createGame, createWorldGame } from '../src/systems/game';
import { keenBlow, keenRoll, keenWeight } from '../src/systems/keen';
import { parseSave, snapshot } from '../src/systems/save';
import { bossGame } from './bossHelpers';
import { range, SHOT } from './gunHelpers';
import { place, press, scriptedGame, steps } from './helpers';

const always = (): number => 0;
const never = (): number => 0.999;

describe('a weapon\'s critical strikes', () => {
  it('every weapon has its own: seldom and hard for the axe, often for the razor', () => {
    for (const id of WEAPON_IDS) {
      const { chance, weight } = WEAPONS[id].keen;
      expect(chance, id).toBeGreaterThan(0.03);
      expect(chance, id).toBeLessThan(0.25);
      expect(weight, id).toBeGreaterThan(1.3);
      expect(weight, id).toBeLessThanOrEqual(2);
      expect(chance * (weight - 1), `${id}: what they add in all`).toBeLessThan(0.12); // a spice, not a build
    }
    expect(WEAPONS.razor.keen.chance).toBeGreaterThan(WEAPONS.axe.keen.chance * 2);
    expect(WEAPONS.axe.keen.weight).toBeGreaterThan(WEAPONS.razor.keen.weight);
  });

  it('fall as often as the weapon says, on a stream of chance of their own', () => {
    const { g, deepOne } = scriptedGame();
    g.luck = createRng(7);
    const before = g.rng();
    const h = scriptedGame().g;
    h.rng();
    let struck = 0;
    for (let i = 0; i < 4000; i++) if (keenBlow(g, g.player.id, deepOne) > 1) struck++;
    expect(Math.abs(struck / 4000 - WEAPONS.cane.keen.chance)).toBeLessThan(0.015); // (the spread of so many draws is some 0.004)
    expect(g.rng()).toBe(h.rng()); // nothing else in the game has moved for them
    expect(before).toBeGreaterThanOrEqual(0);
  });

  it('are dealt in the open world and the running game\'s arena, and never in a test\'s own', () => {
    expect(createWorldGame().luck).toBeDefined();
    expect(createGame({ bare: true }).luck).toBeDefined();
    expect(createGame().luck).toBeUndefined();
    const { g, deepOne } = scriptedGame();
    expect(keenBlow(g, g.player.id, deepOne)).toBe(1);
    g.luck = always;
    expect(keenBlow(g, g.player.id, deepOne)).toBe(WEAPONS.cane.keen.weight);
    expect(keenBlow(g, deepOne, g.player.id)).toBe(1); // a foe's blows have none
    g.luck = never;
    expect(keenBlow(g, g.player.id, deepOne)).toBe(1);
  });

  it('come soon enough to a new dream to be seen, and not the same ones after every load', () => {
    const struck = (g: ReturnType<typeof createWorldGame>): number[] => Array.from({ length: 80 }, (_, i) => i + 1).filter(() => g.luck!() < WEAPONS.cane.keen.chance);
    const fresh = createWorldGame();
    const first = struck(createWorldGame());
    expect(first[0]).toBeLessThanOrEqual(10);
    fresh.overworld!.tally.frames = 5000;
    expect(struck(createWorldGame({ save: parseSave(JSON.stringify(snapshot(fresh)))! }))).not.toEqual(first);
  });

  it('count for half as much on a horror', () => {
    const { g, boss } = bossGame('dr_munoz', undefined, 3);
    g.luck = always;
    expect(keenWeight(g, boss, { chance: 1, weight: 2 })).toBeCloseTo(1 + KEEN.horror, 9);
    expect(keenRoll(g, g.player.id, boss, WEAPONS.axe.keen)).toBeCloseTo(1 + (WEAPONS.axe.keen.weight - 1) * KEEN.horror, 9);
  });

  it('a blow that is one lands for more, and says so; one on nothing says nothing', () => {
    const cut = (luck: () => number): GameEvents['Hit'] => {
      const { g, player, deepOne } = scriptedGame();
      g.luck = luck;
      place(g, player, 0, 1.6, Math.PI);
      place(g, deepOne, 0, 0, 0);
      const hits: GameEvents['Hit'][] = [];
      g.events.on('Hit', (e) => e.attacker === player && hits.push(e));
      steps(g, 1, press('light'));
      steps(g, 40);
      expect(hits).toHaveLength(1);
      return hits[0];
    };
    const [plain, keen] = [cut(never), cut(always)];
    expect(keen.damage).toBe(Math.round(plain.damage * WEAPONS.cane.keen.weight));
    expect([plain.keen, keen.keen]).toEqual([undefined, true]);
  });

  it('a shot may be one too, by the revolver\'s own chance', () => {
    const r = range(3);
    r.g.luck = always;
    r.fire(1);
    expect(r.hits[0]).toMatchObject({ damage: Math.round(SHOT.damage * GUN.keen.weight), keen: true });
  });
});
