// Rounds found and bought, and the gun upgraded (round 22); split from gun.test.ts in round 24.
import { describe, expect, it } from 'vitest';
import { NPCS } from '../src/data/npcs';
import { keepKey } from '../src/data/keepsakes';
import { DUNGEONS } from '../src/data/dungeons';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { COOP } from '../src/data/coopTuning';
import { GUN, LEVELS } from '../src/data/tuning';
import { SHOPS, WARES } from '../src/data/wares';
import type { GameEvents } from '../src/systems/components';
import { carryOf, parseCarry } from '../src/systems/cycles';
import { createGame, createWorldGame } from '../src/systems/game';
import { canUpgradeGun, gunCost, giveRounds, roundsMost, upgradeGun } from '../src/systems/gun';
import { spawnTome } from '../src/systems/insight';
import { parseSave, snapshot } from '../src/systems/save';
import { buy, canBuy, carried, grantOf, priceOf } from '../src/systems/trade';
import { roundCaches } from '../src/world/caches';
import { worldLayout } from '../src/world/placements';
import { place, steps } from './helpers';
import { range } from './gunHelpers';

describe('rounds are found and bought (round 22)', () => {
  const at = (g: ReturnType<typeof createGame>) => ({ ...g.ecs.c.transform.get(g.player.id)!.pos, yaw: 0 });

  it('a box lying about is taken on touch, and taken for good', () => {
    const g = createWorldGame();
    Object.assign(g.player, { ammo: 0, rounds: 2 });
    spawnTome(g, { ...at(g), name: 'Cartridges: test', insight: 0, rounds: GUN.find });
    steps(g, 1);
    expect(g.player.rounds).toBe(2 + GUN.find);
    expect(g.overworld!.read.has('Cartridges: test')).toBe(true);
    expect([...g.ecs.c.tome.values()].some((t) => t.name === 'Cartridges: test')).toBe(false);
  });

  it('gives what fits; the rest stays in the box, with a word now and then, also through a save', () => {
    const g = createWorldGame();
    Object.assign(g.player, { ammo: 4, rounds: 0 });
    const box = [...g.ecs.c.tome].find(([, t]) => t.name.startsWith('Cartridges: ') && t.rounds === GUN.find && !t.silver)!;
    const name = box[1].name;
    const at = g.ecs.c.transform.get(box[0])!.pos;
    const said: string[] = [];
    g.events.on('Notice', (e) => said.push(e.text));
    const left = (game: typeof g) => [...game.ecs.c.tome.values()].find((t) => t.name === name)?.rounds;
    place(g, g.player.id, at.x, at.z, 0);
    steps(g, 1);
    expect([g.player.ammo, g.player.rounds, left(g)]).toEqual([4, 2, 2]);
    steps(g, 200);
    expect(said.filter((s) => s === 'You carry all the rounds you can').length).toBeGreaterThan(0);
    expect(said.filter((s) => s === 'You carry all the rounds you can').length).toBeLessThan(3); // not every step
    expect(left(g)).toBe(2);
    expect(g.overworld!.read.has(name)).toBe(false);
    const back = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    expect(left(back)).toBe(2);
    Object.assign(back.player, { ammo: 0, rounds: 0 });
    place(back, back.player.id, at.x, at.z, 0);
    steps(back, 1);
    expect([back.player.rounds, left(back), back.overworld!.read.has(name)]).toEqual([2, undefined, true]);
  });

  it('a merchant sells as many of a box as there is room for, for their share of its price, and refuses when it is full or the purse empty', () => {
    const g = createWorldGame();
    g.player.echoes = WARES.rounds.price * 3;
    expect(canBuy(g, 'rounds')).toBe(false); // six are loaded
    Object.assign(g.player, { ammo: 0 });
    expect(buy(g, 'rounds')).toBe(true);
    expect(g.player.rounds).toBe(GUN.box);
    expect(g.player.echoes).toBe(WARES.rounds.price * 2);
    expect(carried(g, 'rounds')).toEqual({ have: 6, most: 6, unit: 'rounds' });
    expect(buy(g, 'rounds')).toBe(false);
    Object.assign(g.player, { ammo: 4, rounds: 0 });
    expect([grantOf(g, 'rounds'), priceOf(g, 'rounds')]).toEqual([2, WARES.rounds.price / 3]);
    expect(buy(g, 'rounds')).toBe(true);
    expect(g.player).toMatchObject({ ammo: 4, rounds: 2, echoes: WARES.rounds.price * 2 - WARES.rounds.price / 3 });
    Object.assign(g.player, { ammo: 0, rounds: 0, echoes: WARES.rounds.price - 1 });
    expect(buy(g, 'rounds')).toBe(false);
    expect(WARES.rounds.stock).toBeUndefined(); // the pocket is the limit, not the stock
  });

  it('six shots at first, twelve with one keepsake and eighteen with both (2026-12-31, asked)', () => {
    const g = createWorldGame();
    expect([g.player.ammo, g.player.rounds, roundsMost(g), COOP.rounds]).toEqual([6, 0, 6, 0]);
    for (const [id, most] of [['sextonBelt', 12], ['alertPouch', 18]] as const) {
      g.overworld!.told.add(keepKey(id));
      expect(giveRounds(g, 20)).toBe(6);
      expect([roundsMost(g), g.player.ammo + g.player.rounds]).toEqual([most, most]);
    }
  });

  it('three people trade in them, each a real person with a real shop', () => {
    const sellers = NPCS.filter((n) => n.shop && SHOPS[n.shop]?.includes('rounds')).map((n) => n.id);
    expect(sellers.sort()).toEqual(['curtis', 'dyer', 'morgan']);
    for (const n of NPCS) if (n.shop) expect(SHOPS, n.id).toHaveProperty(n.shop);
  });

  it('lie in every dungeon that keeps a cache, and about the open world of every region', () => {
    const w = worldLayout();
    const boxes = w.tomes.filter((t) => t.rounds);
    for (const d of DUNGEONS) expect(roundCaches(d).size, d.id).toBeGreaterThan(0);
    for (const d of DUNGEONS) {
      for (const room of roundCaches(d).keys()) expect(boxes.some((b) => b.name === `Cartridges: ${d.id}/${room}`), `${d.id}/${room}`).toBe(true);
    }
    for (const r of REGIONS.filter((x) => !LANDLESS.has(x.id))) expect(boxes.filter((b) => b.region === r.id && b.name.startsWith(`Cartridges: ${r.id} `)).length, r.id).toBeGreaterThan(0); // (round 123: no open world in the Stairs of Slumber's realm; their flights keep their own)
    for (const b of boxes) expect(b.rounds).toBeGreaterThanOrEqual(GUN.find);
    expect(new Set(boxes.map((b) => b.name)).size).toBe(boxes.length);
    const total = boxes.reduce((n, b) => n + b.rounds!, 0);
    expect(total).toBeGreaterThan(100); // enough to be found around the map...
    expect(total).toBeLessThan(400); // ...and few enough to be spent wisely (round 73: the Outer Dark's twelve notes each have a box beside them, 48 rounds; it was 350)
  });
});

describe('the gun is upgraded with star-stones at an Elder Sign (round 22)', () => {
  it('each level costs its stones, adds to the damage and puts the fall-off off, up to the most', () => {
    const g = createWorldGame();
    g.player.stones = 0;
    expect(canUpgradeGun(g)).toBe(false);
    expect(upgradeGun(g)).toBe(false);
    for (let l = 0; l < GUN.level.max; l++) {
      const cost = GUN.level.cost[l];
      expect(gunCost(g)).toBe(cost);
      g.player.stones = cost - 1;
      expect(upgradeGun(g)).toBe(false);
      g.player.stones = cost + 2;
      expect(upgradeGun(g)).toBe(true);
      expect(g.player.stones).toBe(2);
      expect(g.player.gun).toBe(l + 1);
    }
    g.player.stones = 99;
    expect(gunCost(g)).toBeUndefined();
    expect(upgradeGun(g)).toBe(false);
    expect(g.player.gun).toBe(GUN.level.max);
  });

  it('a levelled gun hits harder and more often from afar', () => {
    const [plain, tuned] = [range(9), range(9)];
    tuned.g.player.gun = GUN.level.max;
    plain.volley(300);
    tuned.volley(300);
    expect(tuned.hits.length).toBeGreaterThan(plain.hits.length);
    const mean = (hs: GameEvents['Hit'][]): number => hs.reduce((n, h) => n + h.damage, 0) / Math.max(1, hs.length);
    expect(mean(tuned.hits)).toBeGreaterThan(mean(plain.hits) * 2);
    expect(LEVELS.might.damage).toBeGreaterThan(0); // (Might still scales it: strike())
  });

  it('is kept in a save, and carried into a new journey with the rounds started again', () => {
    const g = createWorldGame();
    Object.assign(g.player, { ammo: 3, rounds: 2, gun: 2 });
    const back = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    expect(back.player).toMatchObject({ ammo: 3, rounds: 2, gun: 2 });
    const old = JSON.parse(JSON.stringify(snapshot(g))) as Record<string, unknown>;
    for (const k of ['ammo', 'rounds', 'gun']) delete old[k];
    const before = createWorldGame({ save: parseSave(JSON.stringify(old))! });
    expect(before.player).toMatchObject({ ammo: GUN.chamber, rounds: GUN.start, gun: 0 }); // a save from before the limits
    const next = createWorldGame({ carry: parseCarry(JSON.parse(JSON.stringify(carryOf(g))))! });
    expect(next.player).toMatchObject({ gun: 2, ammo: GUN.chamber, rounds: GUN.start });
    expect(parseSave(JSON.stringify({ ...snapshot(g), ammo: 'many' }))!.ammo).toBeUndefined(); // a torn count is not kept (2026-12-08: it no longer voids the run)
  });

  it('loads older twenty-four-round inventories at the new spare limit and keeps that limit when saved again', () => {
    const old = { ...snapshot(createWorldGame()), ammo: 6, rounds: 24 };
    const loaded = createWorldGame({ save: parseSave(JSON.stringify(old))! });
    expect(loaded.player).toMatchObject({ ammo: 6, rounds: GUN.carry });
    const back = createWorldGame({ save: parseSave(JSON.stringify(snapshot(loaded)))! });
    expect(back.player).toMatchObject({ ammo: 6, rounds: GUN.carry });
  });
});
