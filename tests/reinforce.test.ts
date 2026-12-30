import { describe, expect, it } from 'vitest';
import { ENTITIES, variantOf } from '../src/data/registry';
import { LEVELS, REINFORCE, STAR_STONES } from '../src/data/tuning';
import { WEAPONS } from '../src/data/weapons';
import { affordableMoves, canReinforce, edge, edgeAt, giveStones, movable, moveCost, moveLevels, reinforce, reinforceCost, STONE_LEVELS, stonesOf, stonesOfSlain } from '../src/systems/arms';
import { mightAt } from '../src/systems/levelWorth';
import { createWorldGame } from '../src/systems/game';
import { snapshot } from '../src/systems/save';
import { spawnCreature } from '../src/systems/creatures';
import { place, press, scriptedGame, steps } from './helpers';

describe('reinforcing arms with star-stones (round 12)', () => {
  it('each level costs its stones to the fifth and a shard of the Trapezohedron each to the tenth, adds its share, and stops at the most (2026-11-29)', () => {
    expect([STONE_LEVELS, REINFORCE.max]).toEqual([5, 10]);
    const { g } = scriptedGame();
    g.player.stones = REINFORCE.cost.reduce((a, b) => a + b, 0);
    for (let n = 0; n < STONE_LEVELS; n++) {
      expect(reinforceCost(g, 'cane')).toEqual({ stones: REINFORCE.cost[n], shards: 0 });
      expect(reinforce(g, 'cane')).toBe(true);
    }
    expect(g.player.stones).toBe(0);
    expect(reinforceCost(g, 'cane')).toEqual({ stones: 0, shards: 1 });
    g.player.stones = 99;
    expect(reinforce(g, 'cane')).toBe(false); // no star-stone sets a level past the fifth
    g.player.shards = REINFORCE.max - STONE_LEVELS;
    for (let n = STONE_LEVELS; n < REINFORCE.max; n++) expect(reinforce(g, 'cane')).toBe(true);
    expect([g.player.reinforced.cane, g.player.shards, g.player.stones]).toEqual([REINFORCE.max, 0, 99]);
    expect(reinforceCost(g, 'cane')).toBeUndefined();
    g.player.shards = 9;
    expect(reinforce(g, 'cane')).toBe(false); // at the most
    expect(canReinforce(g, 'axe')).toBe(false); // not theirs
    expect(edge(g, g.player.id)).toBeCloseTo(edgeAt(REINFORCE.max));
    expect(edgeAt(STONE_LEVELS)).toBeCloseTo(2); // the fifth doubles a blow...
    expect(edgeAt(REINFORCE.max)).toBeCloseTo(2.5); // ...and each shard adds less than a stone's level did
    for (let n = 1; n <= REINFORCE.max; n++) expect(edgeAt(n)).toBeGreaterThan(edgeAt(n - 1));
  });

  it('refuses when short of stones', () => {
    const { g } = scriptedGame();
    expect(reinforce(g, 'cane')).toBe(false);
    expect(g.player.reinforced.cane).toBe(0);
  });

  it("a reinforced weapon's blows land harder; no one else's do", () => {
    const hitFor = (level: number): number => {
      const s = scriptedGame();
      s.g.player.reinforced.cane = level;
      place(s.g, s.player, 0, 1.2, Math.PI);
      place(s.g, s.dummy, 0, 0, 0);
      const h = s.g.ecs.c.health.get(s.dummy)!;
      const before = h.hp;
      steps(s.g, 1, press('light'));
      steps(s.g, 30);
      expect(edge(s.g, s.dummy)).toBe(1);
      return before - h.hp;
    };
    const base = WEAPONS.cane.moves.light1!.hit!.damage;
    expect(hitFor(0)).toBe(base);
    expect(hitFor(3)).toBe(Math.round(base * edgeAt(3)));
  });

  it('a boss slain for good leaves star-stones by its tier, once', () => {
    const g = createWorldGame();
    const boss = spawnCreature(g, 'keziah_mason', { x: 0, z: 0, yaw: 0 })!;
    g.events.emit('Vanquished', { entity: boss, name: 'Keziah Mason' });
    expect(g.player.stones).toBe(STAR_STONES.named);
    expect(stonesOf('cthulhu')).toBe(STAR_STONES.great_old_one);
    expect(stonesOf('azathoth')).toBe(STAR_STONES.outer_god);
    expect(stonesOf('deep_one')).toBe(0);
  });

  it('a single star-stone says "Set it" and several say "Set them"', () => {
    const { g } = scriptedGame();
    const notices: string[] = [];
    g.events.on('Notice', ({ text }) => void notices.push(text));
    giveStones(g, 1);
    giveStones(g, 3);
    expect(notices[0]).toContain('A star-stone · Set it');
    expect(notices[1]).toContain('3 star-stones · Set them');
  });

  it("an older save is paid the stones its slain bosses would have left", () => {
    const g = createWorldGame();
    const old = { ...snapshot(g), slain: ['boss:keziah_mason', 'boss:cthulhu', 'cave:1'] } as Record<string, unknown>;
    delete old.stones;
    delete old.reinforced;
    const loaded = createWorldGame({ save: old as never });
    expect(loaded.player.stones).toBe(stonesOfSlain(['boss:keziah_mason', 'boss:cthulhu']));
    expect(loaded.player.stones).toBe(STAR_STONES.named! + STAR_STONES.great_old_one!);
    expect(loaded.player.reinforced.cane).toBe(0);
  });

  it('other bosses stay within reach of the investigator\'s blows; Azathoth has its own health', () => {
    const cane = WEAPONS.cane.moves.light1!.hit!.damage;
    const most = cane * mightAt(LEVELS.might.max) * edgeAt(REINFORCE.max);
    const bosses = ENTITIES.flatMap((d) => [d, variantOf(d, 'boss')]).filter((d) => d?.bossScript);
    expect(bosses.length).toBeGreaterThan(40);
    for (const d of bosses) if (d!.id !== 'azathoth') expect(d!.stats.hp / most, d!.id).toBeLessThanOrEqual(100); // (2026-12-25, the rebalance: 90 before it) Azathoth's health is deliberately not held to this bound
    const keziah = ENTITIES.find((d) => d.id === 'keziah_mason')!;
    expect(keziah.stats.hp / cane).toBeLessThanOrEqual(75); // the first boss on the main line, with nothing bought (round 68: 35, before the bosses were made the fight a soulslike's are; round 97, asked back to its pre-history 1600: 73 blows)
  });
});

describe('moving reinforcement from one weapon to another (an Elder Sign)', () => {
  const armed = () => {
    const { g } = scriptedGame();
    g.player.arms.push('rapier', 'axe');
    g.player.reinforced.cane = 4;
    g.player.echoes = 100000; // (a move is paid for in Echoes, round 61: the tests below that are not about the price have plenty)
    return g;
  };

  it('moves levels whole, none lost and none made', () => {
    const g = armed();
    const total = () => Object.values(g.player.reinforced).reduce((a, b) => a + b, 0);
    const before = total();
    expect(moveLevels(g, 'cane', 'rapier')).toBe(1);
    expect([g.player.reinforced.cane, g.player.reinforced.rapier]).toEqual([3, 1]);
    expect(moveLevels(g, 'cane', 'rapier', 99)).toBe(3); // all that is left, and it fits
    expect([g.player.reinforced.cane, g.player.reinforced.rapier]).toEqual([0, 4]);
    expect(total()).toBe(before);
    expect(moveLevels(g, 'rapier', 'cane', 4)).toBe(4); // and back again, for a price
    expect(g.player.reinforced.cane).toBe(4);
  });

  it('stops where the other weapon is full', () => {
    const g = armed();
    g.player.reinforced.rapier = REINFORCE.max - 1;
    g.player.shards = 1; // (the tenth level is a shard's: 2026-11-29)
    expect(movable(g, 'cane', 'rapier')).toBe(1);
    expect(moveLevels(g, 'cane', 'rapier', 3)).toBe(1);
    expect(g.player.reinforced.rapier).toBe(REINFORCE.max);
    expect(g.player.reinforced.cane).toBe(3);
    expect(moveLevels(g, 'cane', 'rapier')).toBe(0);
  });

  it('refuses a weapon that is not theirs, the same weapon, and a source with nothing set in', () => {
    const g = armed();
    expect(moveLevels(g, 'cane', 'cutlass')).toBe(0); // not found yet
    expect(moveLevels(g, 'cutlass', 'cane')).toBe(0);
    expect(moveLevels(g, 'cane', 'cane')).toBe(0);
    expect(moveLevels(g, 'axe', 'cane')).toBe(0); // nothing in it
    expect(moveLevels(g, 'cane', 'axe', -3)).toBe(0);
    expect(moveLevels(g, 'cane', 'axe', 0.9)).toBe(0);
    expect(g.player.reinforced.cane).toBe(4);
  });

  it('the weapon in hand strikes with the level it was moved to', () => {
    const g = armed();
    g.player.weapon = 'rapier';
    moveLevels(g, 'cane', 'rapier', 4);
    expect(edge(g, g.player.id)).toBeCloseTo(edgeAt(4));
  });
});

describe('moving reinforcement is paid for in Echoes (round 61)', () => {
  const armed = (echoes: number) => {
    const { g } = scriptedGame();
    g.player.arms.push('rapier', 'axe');
    g.player.reinforced.cane = 5;
    g.player.echoes = echoes;
    return g;
  };

  it('prices each level at the star-stones it would cost to set in afresh, in Echoes: more the further the other weapon is reinforced', () => {
    const g = armed(0);
    expect(REINFORCE.moveEchoes).toBeGreaterThanOrEqual(400); // substantial, set against a level's cost of about 200 to 3000
    expect(moveCost(g, 'rapier', 1)).toBe(REINFORCE.cost[0] * REINFORCE.moveEchoes);
    expect(moveCost(g, 'rapier', STONE_LEVELS)).toBe(REINFORCE.cost.reduce((a, b) => a + b, 0) * REINFORCE.moveEchoes); // all five into a bare weapon: nine stones' worth
    expect(moveCost(g, 'rapier', REINFORCE.max)).toBe((REINFORCE.cost.reduce((a, b) => a + b, 0) + (REINFORCE.max - STONE_LEVELS) * REINFORCE.moveShard) * REINFORCE.moveEchoes); // and the shards' five with their shards
    g.player.reinforced.rapier = 3;
    expect(moveCost(g, 'rapier', 2)).toBe((REINFORCE.cost[3] + REINFORCE.cost[4]) * REINFORCE.moveEchoes);
    expect(moveCost(g, 'rapier', 0)).toBe(0);
  });

  it('takes the Echoes and says so, and moves only as many levels as can be paid for', () => {
    const g = armed(REINFORCE.moveEchoes * 2 + 50); // two levels' worth (1 + 1 stone), a third (2 stones) is out of reach
    const spent = g.events;
    const log: { amount: number; change: string }[] = [];
    spent.on('Echoes', (e) => void log.push({ amount: e.amount, change: e.change }));
    expect(affordableMoves(g, 'cane', 'rapier', 5)).toBe(2);
    expect(moveLevels(g, 'cane', 'rapier', 5)).toBe(2);
    expect([g.player.reinforced.cane, g.player.reinforced.rapier]).toEqual([3, 2]);
    expect(g.player.echoes).toBe(50);
    expect(log).toEqual([{ amount: REINFORCE.moveEchoes * 2, change: 'spent' }]);
  });

  it('moves nothing, and takes nothing, with Echoes for none; and moving a level back costs again', () => {
    const g = armed(REINFORCE.moveEchoes - 1);
    expect(moveLevels(g, 'cane', 'rapier')).toBe(0);
    expect([g.player.echoes, g.player.reinforced.cane, g.player.reinforced.rapier]).toEqual([REINFORCE.moveEchoes - 1, 5, 0]);
    g.player.echoes = REINFORCE.moveEchoes * 10;
    moveLevels(g, 'cane', 'rapier');
    const after = g.player.echoes;
    moveLevels(g, 'rapier', 'cane'); // the cane is at four, the level it goes back to is the fifth: 3 stones' worth
    expect(after - g.player.echoes).toBe(REINFORCE.cost[4] * REINFORCE.moveEchoes);
  });

  it('is dearer than setting the same stones into the weapon itself, which costs no Echoes', () => {
    const g = armed(1e6);
    g.player.stones = 99;
    expect(reinforce(g, 'rapier')).toBe(true);
    expect(g.player.echoes).toBe(1e6); // stones cost stones, not Echoes
    expect(moveCost(g, 'axe', 1)).toBeGreaterThan(0);
  });
});

