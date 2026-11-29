/**
 * The shards of the Shining Trapezohedron (2026-11-29, asked: "make it possible to upgrade weapons to +10, but after +5 you need a special item
 * for every level up to +10 which you can find on '?' locations"): one lies in the chest of fifteen of the land's secrets, each sets one level
 * of a weapon past its fifth (systems/arms.ts), and they are kept by the save and carried into a new journey as the star-stones are.
 */
import { describe, expect, it } from 'vitest';
import { hoardName, POIS } from '../src/data/pois';
import { REINFORCE } from '../src/data/tuning';
import { affordableMoves, moveLevels, moveShards, STONE_LEVELS } from '../src/systems/arms';
import { applyCarry, carryOf, parseCarry } from '../src/systems/cycles';
import { createGame, createWorldGame, stepGame } from '../src/systems/game';
import { spawnTome } from '../src/systems/insight';
import { snapshot } from '../src/systems/save';
import { allPoiSites } from '../src/world/poiSites';
import { emptyInput } from '../src/core/input';
import { place } from './helpers';

const SHARDS = POIS.filter((p) => p.shard);

describe('the shards of the Shining Trapezohedron (2026-11-29)', () => {
  it('lie in fifteen of the land\'s secrets, enough for three weapons to their tenth level, from Arkham to the Court', () => {
    expect(SHARDS.length).toBe(15);
    expect(SHARDS.length).toBeGreaterThanOrEqual((REINFORCE.max - STONE_LEVELS) * 3);
    const realms = new Set(SHARDS.map((p) => p.region));
    expect(realms.size).toBe(SHARDS.length); // one to a realm: the hunt for them goes everywhere
    expect(realms.has('arkham')).toBe(true); // the first within reach of the first hours
    for (const p of SHARDS) expect(p.hoard, `${p.id} has a chest to lie in`).toBeGreaterThan(0);
  });

  it('each lies in a chest the world sets down', () => {
    const sites = allPoiSites();
    for (const p of SHARDS) expect(sites.find((s) => s.def.id === p.id)?.chest, p.id).toBeTruthy();
  });

  it('is taken with the chest\'s Echoes, and says so; a chest without one gives none', () => {
    const g = createGame();
    const notices: string[] = [];
    g.events.on('Notice', (n) => void notices.push(n.text));
    const at = { ...g.ecs.c.transform.get(g.player.id)!.pos };
    const e = spawnTome(g, { x: at.x + 3, z: at.z, yaw: 0, name: 'Hoard: test', insight: 0, echoes: 100, shard: true });
    expect(g.ecs.c.model.get(e)).toBe('shardCache');
    const plain = spawnTome(g, { x: at.x - 3, z: at.z, yaw: 0, name: 'Hoard: plain', insight: 0, echoes: 50 });
    expect(g.ecs.c.model.get(plain)).toBe('cache');
    const echoes = g.player.echoes;
    place(g, g.player.id, at.x + 3, at.z, 0);
    stepGame(g, emptyInput());
    expect(g.player.shards).toBe(1);
    expect(g.player.echoes).toBe(echoes + 100);
    expect(notices.some((n) => n.includes('TRAPEZOHEDRON'))).toBe(true);
    place(g, g.player.id, at.x - 3, at.z, 0);
    stepGame(g, emptyInput());
    expect(g.player.shards).toBe(1);
  });

  it('are kept by a save, an older one owed those of the chests it opened, and carried into the next journey', () => {
    const g = createWorldGame();
    g.player.shards = 3;
    g.player.reinforced.cane = 8;
    const saved = snapshot(g);
    expect(createWorldGame({ save: saved }).player.shards).toBe(3);
    expect(createWorldGame({ save: saved }).player.reinforced.cane).toBe(8);
    const old = { ...saved } as Record<string, unknown>;
    delete old.shards;
    expect(createWorldGame({ save: old as never }).player.shards).toBe(0);
    // (Codex on PR 331) one older than the shards that opened chests which hold one now is owed them: those chests are never set down again
    const plain = POIS.find((p) => p.hoard && !p.shard)!;
    old.read = [...saved.read, hoardName(SHARDS[0].id), hoardName(SHARDS[1].id), hoardName(plain.id)];
    expect(createWorldGame({ save: old as never }).player.shards).toBe(2);
    expect(createWorldGame({ save: { ...saved, read: old.read as string[] } }).player.shards).toBe(3); // a save that keeps its shards is read as it is
    const carry = parseCarry(JSON.parse(JSON.stringify(carryOf(g))))!;
    const next = createWorldGame();
    applyCarry(next, carry);
    expect([next.player.shards, next.player.reinforced.cane]).toEqual([3, 8]);
  });

  it('are not made by moving levels: a level a move leaves past a fifth asks its shard, and one it takes back below returns it (a review of PR 326)', () => {
    const g = createGame();
    g.player.arms.push('rapier');
    g.player.echoes = 1e7;
    g.player.reinforced.cane = STONE_LEVELS;
    g.player.reinforced.rapier = STONE_LEVELS;
    expect(moveShards(g, 'cane', 'rapier', STONE_LEVELS)).toBe(STONE_LEVELS); // two at +5 made one at +10: five shards' worth of levels
    expect(affordableMoves(g, 'cane', 'rapier', STONE_LEVELS)).toBe(0); // and none carried
    expect(moveLevels(g, 'cane', 'rapier', STONE_LEVELS)).toBe(0);
    g.player.shards = 2;
    expect(moveLevels(g, 'cane', 'rapier', STONE_LEVELS)).toBe(2); // as many as the shards carried pay for
    expect([g.player.reinforced.cane, g.player.reinforced.rapier, g.player.shards]).toEqual([STONE_LEVELS - 2, STONE_LEVELS + 2, 0]);
    g.player.reinforced.cane = REINFORCE.max; // a +10 cane's levels into a bare rapier
    g.player.reinforced.rapier = 0;
    expect(moveShards(g, 'cane', 'rapier', REINFORCE.max)).toBe(0); // whole: its shards go with it
    expect(moveShards(g, 'cane', 'rapier', STONE_LEVELS)).toBe(-STONE_LEVELS); // half: both at +5, and its five shards come back
    expect(moveLevels(g, 'cane', 'rapier', STONE_LEVELS)).toBe(STONE_LEVELS);
    expect([g.player.reinforced.cane, g.player.reinforced.rapier, g.player.shards]).toEqual([STONE_LEVELS, STONE_LEVELS, STONE_LEVELS]);
  });
});
