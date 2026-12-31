// Silver rounds (2026-12-27, asked: "silver ammunition for enhanced damage against specific enemies"): what they do, how they are loaded, where they come from.
import { describe, expect, it } from 'vitest';
import { keepKey } from '../src/data/keepsakes';
import { DUNGEONS } from '../src/data/dungeons';
import { ENTITIES, getEntity } from '../src/data/registry';
import { BOSS, GUN } from '../src/data/tuning';
import { SHOPS, WARES } from '../src/data/wares';
import type { Entity } from '../src/core/ecs';
import type { Game, GameEvents } from '../src/systems/components';
import { createGame, createWorldGame } from '../src/systems/game';
import { changes, giveRounds, gunAction, loadRounds, pocketHolds, roundsRoom, silverHeld } from '../src/systems/gun';
import { spawnTome } from '../src/systems/insight';
import { setLock } from '../src/systems/lockOn';
import { parseSave, snapshot } from '../src/systems/save';
import { buy, canBuy, carried } from '../src/systems/trade';
import { silverRoom } from '../src/world/caches';
import { worldLayout } from '../src/world/placements';
import { bossGame } from './bossHelpers';
import { SHOT } from './gunHelpers';
import { place, press, steps } from './helpers';
import { PLAYER_MOVES } from '../src/data/moves';

/** One shot at `at`, which stands still, of lead or of silver: what it did. */
function shoot(g: Game, at: Entity, silvered: boolean): GameEvents['Hit'] {
  g.ecs.c.brain.delete(at);
  Object.assign(g.player, { ammo: GUN.chamber, silvered });
  setLock(g, at);
  const hits: GameEvents['Hit'][] = [];
  g.events.on('Hit', (e) => e.attacker === g.player.id && e.target === at && hits.push(e));
  steps(g, 1, press('shoot'));
  steps(g, SHOT.frame + 2);
  expect(hits).toHaveLength(1);
  return hits[0];
}

/** `id` in the arena, three metres before the investigator. */
function met(id: string): [Game, Entity] {
  const g = createGame({ creature: id });
  const foe = [...g.ecs.c.brain.keys()][0];
  const p = g.ecs.c.transform.get(foe)!.pos;
  place(g, g.player.id, p.x, p.z + 3 + g.ecs.c.body.get(foe)!.radius, Math.PI);
  return [g, foe];
}

describe('silver weighs on what has been a man and is one no longer', () => {
  it('strikes a ghoul harder than lead does, and a Deep One the same', () => {
    const [ghoul, deep] = [(silver: boolean) => shoot(...met('ghoul'), silver), (silver: boolean) => shoot(...met('deep_one'), silver)];
    expect(ghoul(true).damage).toBe(Math.round(SHOT.damage * GUN.silver.weight));
    expect(ghoul(false).damage).toBe(SHOT.damage);
    expect([ghoul(true).silver, ghoul(false).silver, deep(true).silver]).toEqual([true, undefined, undefined]); // (what the picture is told of: it bites only where it hurts)
    expect(deep(true).damage).toBe(deep(false).damage);
  });

  it('and a horror too, by half of what it adds: its fight is not one of shooting', () => {
    const at = (silver: boolean): number => {
      const { g, boss } = bossGame('dr_munoz', undefined, 3);
      return shoot(g, boss, silver).damage;
    };
    expect(at(true) / at(false)).toBeCloseTo(1 + (GUN.silver.weight - 1) * GUN.silver.horror, 1);
    expect(at(true)).toBeGreaterThan(at(false));
    expect(BOSS.shot).toBeLessThan(1); // (a horror still takes its share of a shot)
  });

  it('is named in the bestiary for the risen and the undying, and for nothing the sea or the stars sent', () => {
    const hurt = ENTITIES.filter((e) => e.weak?.includes('silver')).map((e) => e.id);
    expect(hurt).toEqual(expect.arrayContaining(['ghoul', 'reanimated_corpse', 'dr_munoz', 'charles_le_sorcier', 'the_outsider', 'keziah_mason', 'joseph_curwen', 'the_hound']));
    for (const id of ['deep_one', 'cthulhu_cultist', 'colour_out_of_space', 'cthulhu', 'azathoth', 'the_unnamable', 'black_man', 'terrible_old_man', 'father_dagon']) {
      expect(getEntity(id), id).toBeDefined();
      expect(hurt, id).not.toContain(id);
    }
    expect(getEntity('ghoul')!.weak).toContain('silver');
  });
});

describe('the cylinder holds lead or silver', () => {
  const set = (o: Partial<Game['player']>): Game => Object.assign(createGame(), {}) && ((g) => (Object.assign(g.player, o), g))(createGame());

  it('a reload with a full cylinder changes lead for silver, and silver for lead, losing none', () => {
    const g = set({ ammo: 6, rounds: 10, silver: 9, silvered: false });
    steps(g, 1, press('reload'));
    steps(g, PLAYER_MOVES.reload.frames + 1);
    expect(g.player).toMatchObject({ ammo: 6, rounds: 16, silver: 3, silvered: true });
    steps(g, 1, press('reload'));
    steps(g, PLAYER_MOVES.reload.frames + 1);
    expect(g.player).toMatchObject({ ammo: 6, rounds: 10, silver: 9, silvered: false });
  });

  it('a reload with room in it tops it up with its own kind first, and changes only when there is no more of that', () => {
    const g = set({ ammo: 2, rounds: 10, silver: 9, silvered: true });
    expect(changes(g.player)).toBe(false);
    steps(g, 1, press('reload'));
    steps(g, PLAYER_MOVES.reload.frames + 1);
    expect(g.player).toMatchObject({ ammo: 6, rounds: 10, silver: 5, silvered: true });
    Object.assign(g.player, { ammo: 2, silver: 0 });
    steps(g, 1, press('reload'));
    steps(g, PLAYER_MOVES.reload.frames + 1);
    expect(g.player).toMatchObject({ ammo: 6, rounds: 4, silver: 2, silvered: false });
  });

  it('a full cylinder with none of the other kind is left alone; an empty one takes whichever there is, and one with neither clicks', () => {
    expect(gunAction(set({ ammo: 6, rounds: 9, silver: 0 }), 'reload')).toBeNull();
    expect(gunAction(set({ ammo: 6, rounds: 0, silver: 3 }), 'reload')).toBe('reload');
    expect(gunAction(set({ ammo: 0, rounds: 0, silver: 3 }), 'shoot')).toBe('reload');
    expect(gunAction(set({ ammo: 0, rounds: 0, silver: 0, silvered: true }), 'shoot')).toBeNull();
    const g = set({ ammo: 0, rounds: 0, silver: 3 });
    expect(loadRounds(g)).toBe(3); // (a rest does the same)
    expect(g.player).toMatchObject({ ammo: 3, silver: 0, silvered: true });
  });

  it('a rest fills it with its own kind and never changes it', () => {
    const g = set({ ammo: 4, rounds: 0, silver: 9, silvered: false });
    expect(loadRounds(g)).toBe(0);
    expect(g.player).toMatchObject({ ammo: 4, silvered: false, silver: 9 });
  });
});

describe('silver is bought, found and kept', () => {
  it('is sold wherever a merchant would keep it, without end, up to what a pocket holds', () => {
    for (const shop of ['morgan', 'curtis', 'wayside']) expect(SHOPS[shop], shop).toContain('silver');
    expect(WARES.silver.stock).toBeUndefined();
    expect(WARES.silver.price).toBeGreaterThan(WARES.rounds.price);
    const g = createWorldGame();
    g.player.echoes = WARES.silver.price * 3;
    for (const id of ['sextonBelt', 'alertPouch']) g.overworld!.told.add(keepKey(id)); // (no keepsake makes room for silver)
    expect([buy(g, 'silver'), buy(g, 'silver')]).toEqual([true, false]);
    expect(carried(g, 'silver')).toEqual({ have: 6, most: 6, unit: 'silver rounds' });
    expect(canBuy(g, 'silver')).toBe(false);
    expect(g.player.rounds).toBe(GUN.start); // the lead is counted apart
  });

  it('what is in the cylinder counts: no box more for having loaded some, and the shop says what is carried', () => {
    const g = createWorldGame();
    Object.assign(g.player, { ammo: 6, rounds: GUN.carry, silver: 6, silvered: false, echoes: WARES.silver.price * 3 });
    steps(g, 1, press('reload'));
    steps(g, PLAYER_MOVES.reload.frames + 1);
    expect(g.player).toMatchObject({ ammo: 6, rounds: GUN.carry + 6, silver: 0, silvered: true });
    expect([silverHeld(g.player), buy(g, 'silver'), canBuy(g, 'silver')]).toEqual([6, false, false]);
    expect(carried(g, 'silver')).toEqual({ have: 6, most: GUN.silver.carry, unit: 'silver rounds' });
    expect(carried(g, 'rounds')).toEqual({ have: 6, most: 6, unit: 'rounds' }); // (the cylinder of lead that was put back is still six)
  });

  it('a box of it is taken up apart from the lead, or left where the pocket is full', () => {
    const g = createWorldGame();
    const at = { ...g.ecs.c.transform.get(g.player.id)!.pos, yaw: 0 };
    spawnTome(g, { ...at, name: 'Cartridges: silver', insight: 0, rounds: 4, silver: true });
    steps(g, 1);
    expect(g.player).toMatchObject({ silver: 4, rounds: GUN.start });
    g.player.silver = GUN.silver.carry - 1;
    const said: string[] = [];
    g.events.on('Notice', (e) => said.push(e.text));
    spawnTome(g, { ...at, name: 'Cartridges: more silver', insight: 0, rounds: 4, silver: true });
    steps(g, 1);
    expect(g.player.silver).toBe(GUN.silver.carry); // one of the four; three stay in the box
    expect([...g.ecs.c.tome.values()].find((t) => t.name === 'Cartridges: more silver')!.rounds).toBe(3);
    steps(g, 200);
    expect(said).toContain('You carry all the silver you can');
    expect([roundsRoom(g, true), giveRounds(g, 2, true)]).toEqual([0, 0]);
  });

  it('one of the boxes of each dungeon whose horror it hurts is of silver, and of no other', () => {
    const boxes = worldLayout().tomes.filter((t) => t.rounds);
    let some = 0;
    for (const d of DUNGEONS) {
      const mine = boxes.filter((b) => b.name.startsWith(`Cartridges: ${d.id}/`));
      const hurt = d.rooms.some((r) => r.boss?.some((id) => getEntity(id)?.weak?.includes('silver')));
      expect(mine.filter((b) => b.silver).length, d.id).toBe(hurt ? 1 : 0);
      if (!hurt) continue;
      some++;
      expect(mine.find((b) => b.silver)!.name).toBe(`Cartridges: ${d.id}/${silverRoom(d)}`);
      const lair = d.rooms.filter((r) => r.boss?.some((id) => getEntity(id)?.weak?.includes('silver'))).at(-1)!.id;
      for (let at = silverRoom(d); at; at = d.rooms.find((r) => r.id === at)!.from) expect(at, `${d.id}: the silver lies behind its master`).not.toBe(lair);
    }
    expect(some).toBeGreaterThan(5);
  });

  it('is kept in a save with what is loaded, and a cylinder of the other kind put back in the pocket is not lost to the clamp', () => {
    const g = createWorldGame();
    Object.assign(g.player, { ammo: 3, rounds: GUN.carry + 6, silver: 3, silvered: true });
    const back = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    expect(back.player).toMatchObject({ ammo: 3, rounds: GUN.carry + 6, silver: 3, silvered: true });
    expect(pocketHolds(back)).toBe(GUN.carry + GUN.chamber);
    const torn = parseSave(JSON.stringify({ ...snapshot(g), silver: 'many', silvered: 'yes' }))!;
    expect([torn.silver, torn.silvered]).toEqual([undefined, undefined]);
    const old = JSON.parse(JSON.stringify(snapshot(createWorldGame()))) as Record<string, unknown>;
    expect(old).not.toHaveProperty('silver'); // (a save without any says nothing of it)
    expect(createWorldGame({ save: parseSave(JSON.stringify(old))! }).player).toMatchObject({ silver: 0, silvered: false });
  });
});
