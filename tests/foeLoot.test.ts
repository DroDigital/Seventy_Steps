/**
 * What the ordinary foes leave (2026-12-28, docs/LOOT.md): both rolls against their tables, who leaves nothing, the full pockets, the dice
 * that are nobody else's, where things come to rest, how they are taken, and what the save keeps of them.
 */
import { describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { createRng } from '../src/core/rng';
import { BLADE_OIL_CARRY, BLADE_OIL_IDS } from '../src/data/bladeOils';
import { isRare, isSupply, leaves, LOOT, LOOT_IDS, LOOT_OF, PURSES, SUPPLIES, TRINKET, type LootId } from '../src/data/foeLoot';
import { flightOf, LOOT_HUES, MATTER_OF, TOSS } from '../src/data/foeLootTuning';
import { isLanternOil, LANTERN_OIL_CARRY, LANTERN_OIL_IDS } from '../src/data/lanternOils';
import { ENTITIES } from '../src/data/registry';
import { SALT_CARRY } from '../src/data/salts';
import { joinCompanion } from '../src/systems/coop';
import type { Game, GameEvents, Loot } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { chanceOf, draw, heldOf, leaveLoot, rollLoot } from '../src/systems/foeLoot';
import { footingSafe } from '../src/systems/falls';
import { createGame, createWorldGame, stepGame } from '../src/systems/game';
import { roundsMost } from '../src/systems/gun';
import { oilCarry, roundsCarry } from '../src/systems/keepsakes';
import { laudanumMax } from '../src/systems/levels';
import { grant } from '../src/systems/relics';
import { parseSave, snapshot } from '../src/systems/save';
import { hasLineOfSight, resolveCapsule } from '../src/world/colliders';
import { strike } from '../src/systems/combat';
import { place } from './helpers';
import { creatureOf, deathblow, goTo, record, run } from './worldHelpers';

const ORDINARY = ENTITIES.filter((d) => d.tier === 'lesser' || d.tier === 'greater').map((d) => d.id);
const N = 40000;
const loot = (g: Game): Loot[] => [...g.ecs.c.loot.values()];
const drop = (id: LootId, n = 1, worth = 0) => ({ id, n, worth });
const pos = (g: Game, e = g.player.id) => g.ecs.c.transform.get(e)!.pos;
/** Steps until all that lies about has landed and may be taken. */
const settle = (g: Game): void => run(g, Math.max(0, ...loot(g).map((l) => l.land + LOOT.settle - g.frame)) + 1);
/** A foe killed by the investigator's own hand, `at` in the arena. */
function slay(g: Game, id: string, at: { x: number; z: number }, variant?: 'eldritch' | 'boss'): void {
  const e = spawnCreature(g, id, { ...at, yaw: 0 }, variant)!;
  strike(g, g.player.id, e, deathblow);
}

describe('the tables of what the foes leave', () => {
  it('every ordinary foe has a purse and a rank, and nothing else has', () => {
    expect(Object.keys(LOOT_OF).sort()).toEqual([...ORDINARY].sort());
    for (const id of ORDINARY) expect(LOOT_OF[id][1] === 'greater', id).toBe(ENTITIES.find((d) => d.id === id)!.tier === 'greater');
  });

  it('each purse is a hundred hundredths, holds the rare two, and its trinket', () => {
    for (const [purse, row] of Object.entries(PURSES)) {
      expect(Object.values(row).reduce((a, b) => a + b, 0), purse).toBeCloseTo(100, 6);
      expect(row.star_stone! + row.shard!, purse).toBeLessThanOrEqual(3);
      expect(row.shard, purse).toBeGreaterThan(0);
      expect(row[TRINKET[purse as keyof typeof TRINKET]], purse).toBeGreaterThan(0);
      for (const s of SUPPLIES) if ((s !== 'rounds' || purse !== 'learned') && !isLanternOil(s)) expect(row[s], `${purse}: ${s}`).toBeGreaterThan(0); // all that was asked for, from every kind of foe (the Mi-Go and the like have no use for cartridges)
    }
  });

  it('every oil for the lantern lies in some purse, and in every purse one of them at least: who would have had it, by its tale (docs/LANTERN.md)', () => {
    for (const [purse, row] of Object.entries(PURSES)) expect(LANTERN_OIL_IDS.filter((id) => (row[id] ?? 0) > 0).length, purse).toBeGreaterThan(0);
    for (const id of LANTERN_OIL_IDS) expect(Object.values(PURSES).filter((row) => (row[id] ?? 0) > 0).length, id).toBeGreaterThan(0);
    expect(PURSES.sea.river).toBeGreaterThan(PURSES.grave.river!); // the river under Kingsport is the sea people's before it is the tomb-herds'
    expect(PURSES.galley.dothur).toBeGreaterThan(0); // the red oil comes by the black galleys, and out of dreams
    expect(PURSES.hands.dothur).toBeUndefined();
  });

  it('every thing has its matter, its flight and its light', () => {
    for (const id of LOOT_IDS) {
      expect(TOSS[MATTER_OF[id]].flight, id).toBeGreaterThan(20);
      expect(Math.max(...LOOT_HUES[id]), id).toBeGreaterThan(0.85);
    }
  });

  it('the Bestiary says what is likeliest, the salts as one, and the weapon oils by the likeliest', () => {
    expect(leaves('cthulhu_cultist')).toEqual(['rounds', 'aconite', 'laudanum', 'oil']);
    expect(leaves('man_of_leng')[0]).toBe('ruby');
    expect(leaves('mi_go')[0]).toBe('copper');
    expect(leaves('cthulhu')).toEqual([]);
  });
});

describe('the two rolls', () => {
  it('the first keeps to its threshold: so many of a rank leave anything, and no more', () => {
    const rng = createRng(1);
    for (const [foe, rank] of [['rat_swarm', 'vermin'], ['ghoul', 'lesser'], ['shoggoth', 'greater']] as const) {
      let some = 0;
      for (let i = 0; i < N; i++) if (rollLoot(rng, foe, { bounty: 100 }).length) some++;
      expect(some / N, rank).toBeCloseTo(LOOT.chance[rank], 1.9);
      expect(Math.abs(some / N - LOOT.chance[rank]), rank).toBeLessThan(0.01);
    }
  });

  it('a dry run is shortened a little, never lengthened, and an eldritch body is likelier', () => {
    expect(chanceOf('lesser')).toBe(LOOT.chance.lesser);
    expect(chanceOf('lesser', 2)).toBeCloseTo(LOOT.chance.lesser + 2 * LOOT.mercy.step);
    expect(chanceOf('lesser', 500)).toBeCloseTo(LOOT.chance.lesser + LOOT.mercy.most);
    expect(chanceOf('lesser', 0, true)).toBeCloseTo(LOOT.chance.lesser * LOOT.eldritch);
    expect(chanceOf('greater', 500, true)).toBeLessThan(1);
  });

  it('the second keeps to the weights of the purse', () => {
    const rng = createRng(2);
    for (const [purse, row] of Object.entries(PURSES)) {
      const got = new Map<LootId, number>();
      for (let i = 0; i < N; i++) {
        const id = draw(rng, row)!;
        got.set(id, (got.get(id) ?? 0) + 1);
      }
      for (const id of LOOT_IDS) expect(Math.abs(((got.get(id) ?? 0) / N) * 100 - (row[id] ?? 0)), `${purse}: ${id}`).toBeLessThan(1);
    }
  });

  it('a second thing comes as often as its rank says, and is never the first again', () => {
    const rng = createRng(3);
    let [drops, pairs] = [0, 0];
    for (let i = 0; i < N; i++) {
      const got = rollLoot(rng, 'mi_go', { bounty: 450 });
      if (!got.length) continue;
      drops++;
      if (got.length === 2) {
        pairs++;
        expect(got[0].id).not.toBe(got[1].id);
      }
      expect(got.length).toBeLessThanOrEqual(2);
    }
    expect(Math.abs(pairs / drops - LOOT.second.greater)).toBeLessThan(0.02);
    for (let i = 0; i < 5000; i++) expect(rollLoot(rng, 'rat_swarm', { bounty: 30 }).length).toBeLessThan(2);
  });

  it('cartridges come by the rank\'s number, and gold and rubies are worth about as much as the foe', () => {
    const rng = createRng(4);
    for (let i = 0; i < N; i++) for (const d of rollLoot(rng, 'gug', { bounty: 900 })) {
      if (d.id === 'rounds') expect(d.n >= LOOT.rounds.greater[0] && d.n <= LOOT.rounds.greater[1]).toBe(true);
      else expect(d.n).toBe(1);
      if (d.id === 'ruby') expect(d.worth >= 900 * 0.8 - 5 && d.worth <= 900 * 1.3 + 5 && d.worth % 10 === 0).toBe(true);
      else expect(d.worth).toBe(0);
    }
    for (let i = 0; i < 5000; i++) for (const d of rollLoot(rng, 'albino_penguin', { bounty: 5 })) if (d.worth) expect(d.worth).toBe(LOOT.treasure.least);
  });

  it('a full pocket never costs a drop, and never makes the rare things commoner', () => {
    const count = (room: (id: LootId) => boolean): { some: number; rare: number; bad: number; trinket: number } => {
      const rng = createRng(5);
      const out = { some: 0, rare: 0, bad: 0, trinket: 0 };
      for (let i = 0; i < N; i++) {
        const [d] = rollLoot(rng, 'yithian', { bounty: 600, room });
        if (!d) continue;
        out.some++;
        if (isRare(d.id)) out.rare++;
        if (isSupply(d.id) && !room(d.id)) out.bad++;
        if (d.id === TRINKET.learned) out.trinket++;
      }
      return out;
    };
    const [open, oilOnly, shut] = [count(() => true), count((id) => id === 'oil'), count(() => false)];
    for (const c of [oilOnly, shut]) {
      expect(Math.abs(c.some - open.some) / N).toBeLessThan(0.015);
      expect(Math.abs(c.rare - open.rare) / N).toBeLessThan(0.006);
      expect(c.bad).toBe(0);
    }
    expect(shut.trinket).toBeGreaterThan(open.trinket * 4);
    const rng = createRng(6);
    const worths = Array.from({ length: N }, () => rollLoot(rng, 'yithian', { bounty: 600, room: () => false })).flat().map((d) => d.worth).filter(Boolean);
    expect(worths.reduce((a, b) => a + b, 0) / N).toBeLessThan(600 * 0.4); // what the full pockets of a careful player are paid: never a second foe for each
  });
});

describe('who leaves anything', () => {
  /** How many of `n` kills left something. */
  const kills = (n: number, one: (g: Game, i: number) => void): number => {
    const g = createGame();
    let some = 0;
    for (let i = 0; i < n; i++) {
      one(g, i);
      if (loot(g).length) some++;
      for (const e of [...g.ecs.c.loot.keys()]) g.ecs.despawn(e);
    }
    return some;
  };

  it('a foe that falls to the investigator does, near the threshold of its rank', () => {
    const n = kills(300, (g) => slay(g, 'ghoul', { x: 3, z: 3 }));
    expect(n / 300).toBeGreaterThan(LOOT.chance.lesser - 0.06);
    expect(n / 300).toBeLessThan(LOOT.chance.lesser + LOOT.mercy.most);
  });

  it('a horror, a boss\'s form of a foe, a summons, a phantom, a friend and a showcase creature never do; nor does one that died of something else', () => {
    expect(kills(40, (g) => slay(g, 'brown_jenkin', { x: 3, z: 3 }))).toBe(0);
    expect(kills(40, (g) => slay(g, 'pickman', { x: 3, z: 3 }))).toBe(0);
    const with_ = (mark: (g: Game, e: number) => void) => (g: Game): void => {
      const e = spawnCreature(g, 'shoggoth', { x: 3, z: 3, yaw: 0 })!;
      mark(g, e);
      strike(g, g.player.id, e, deathblow);
    };
    expect(kills(40, with_((g, e) => void g.ecs.c.minion.set(e, g.player.id)))).toBe(0);
    expect(kills(40, with_((g, e) => void g.ecs.c.phantom.set(e, { life: 100 })))).toBe(0);
    expect(kills(40, with_((g, e) => void (g.ecs.c.combatant.get(e)!.showcase = true)))).toBe(0);
    expect(kills(40, with_((g, e) => void (g.ecs.c.combatant.get(e)!.bounty = 0)))).toBe(0);
    expect(kills(40, (g) => {
      const [e, by] = [spawnCreature(g, 'shoggoth', { x: 3, z: 3, yaw: 0 })!, spawnCreature(g, 'ghoul', { x: 5, z: 3, yaw: 0 })!];
      g.events.emit('Died', { entity: e, killer: by, at: { x: 3, y: 0, z: 3 } });
      g.events.emit('Died', { entity: e, killer: null, at: { x: 3, y: 0, z: 3 } });
    })).toBe(0);
  });

  it('gold is worth what the kill paid, a relic that earns more Echoes counted in', () => {
    const g = createWorldGame();
    grant(g, 'blackCoin');
    const shares: number[] = [];
    let paid = 0;
    g.events.on('Echoes', ({ change, amount }) => change === 'earned' && (paid = amount));
    for (let i = 0; i < 80; i++) {
      slay(g, 'shoggoth', { x: pos(g).x + 3, z: pos(g).z });
      for (const [e, l] of [...g.ecs.c.loot]) {
        if (l.id === 'gold') shares.push(l.worth / paid);
        g.ecs.despawn(e);
      }
    }
    expect(shares.length).toBeGreaterThan(4);
    const [least, most] = LOOT.treasure.times;
    expect(Math.min(...shares)).toBeGreaterThan(least - 0.02);
    expect(Math.max(...shares)).toBeLessThan(most + 0.02);
  });

  it('throws dice of its own: the fight\'s are as they were', () => {
    const [a, b] = [createGame(), createGame()];
    b.events.emit('Died', { entity: spawnCreature(b, 'ghoul', { x: 3, z: 3, yaw: 0 })!, killer: b.player.id, at: { x: 3, y: 0, z: 3 } });
    spawnCreature(a, 'ghoul', { x: 3, z: 3, yaw: 0 });
    expect(a.rng()).toBe(b.rng());
  });

  it('the same game throws the same, and a run taken up later does not repeat itself', () => {
    const play = (kills: number): string => {
      const g = createWorldGame();
      g.overworld!.tally.kills = kills;
      const at = pos(g);
      for (let i = 0; i < 40; i++) {
        const e = spawnCreature(g, 'mi_go', { x: at.x + 2, z: at.z + 2, yaw: 0 })!;
        g.events.emit('Died', { entity: e, killer: g.player.id, at: { ...pos(g, e) } });
        g.ecs.despawn(e);
      }
      return loot(g).map((l) => l.id).join();
    };
    expect(play(0)).toBe(play(0));
    expect(play(0)).not.toBe(play(91));
  });
});

describe('on the ground', () => {
  it('comes to rest clear of the body, on ground that holds, in sight of it, and apart from the rest', () => {
    const g = createWorldGame();
    const w = g.world;
    const at = { ...pos(g) };
    for (let i = 0; i < 8; i++) leaveLoot(g, drop(LOOT_IDS[i]), { x: at.x + 2.5, y: w.ground(at.x + 2.5, at.z), z: at.z }, { radius: 0.5 });
    const all = [...g.ecs.c.loot.keys()].map((e) => pos(g, e));
    expect(all).toHaveLength(8);
    for (const [i, p] of all.entries()) {
      expect(p.y).toBeCloseTo(w.ground(p.x, p.z), 6);
      expect(footingSafe(g, p, 0.24, 0.5)).toBe(true);
      expect(hasLineOfSight(w, { x: at.x + 2.5, y: at.y + 0.9, z: at.z }, { ...p, y: p.y + 0.4 })).toBe(true);
      const q = { ...p };
      resolveCapsule(w, q, 0.24, 0.5);
      expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThan(0.05);
      for (const o of all.slice(i + 1)) expect(Math.hypot(o.x - p.x, o.z - p.z)).toBeGreaterThanOrEqual(LOOT.apart - 1e-6);
    }
  });

  it('comes to whoever struck when there is no ground about the body', () => {
    const g = createWorldGame();
    const at = pos(g);
    leaveLoot(g, drop('oil'), { x: at.x + 4, y: at.y - 60, z: at.z }); // over a pit
    const [e] = g.ecs.c.loot.keys();
    expect(Math.hypot(pos(g, e).x - at.x, pos(g, e).z - at.z)).toBeLessThan(1.6);
  });

  it('is taken by touch once it has landed, and not in the air', () => {
    const g = createGame();
    const [taken, model] = [record(g, 'Looted'), record(g, 'Taken')];
    place(g, g.player.id, 0, 0, 0);
    g.player.oil = 0;
    leaveLoot(g, drop('oil'), { x: 0.6, y: 0, z: 0 });
    run(g, flightOf('oil'));
    expect(g.player.oil).toBe(0);
    settle(g);
    const [e] = g.ecs.c.loot.keys();
    if (e !== undefined) {
      place(g, g.player.id, pos(g, e).x, pos(g, e).z, 0);
      run(g, 1);
    }
    expect(g.player.oil).toBe(1);
    expect(taken).toMatchObject([{ item: 'oil', n: 1 }]);
    expect(model).toMatchObject([{ model: 'loot:oil' }]);
    expect(g.ecs.c.loot.size).toBe(0);
  });

  /** Everything of `id` that `n` of them give when walked over. */
  function take(g: Game, id: LootId, n = 1, worth = 0): GameEvents['LootRefused'][] {
    const refused = record(g, 'LootRefused');
    place(g, g.player.id, -6, -6, 0);
    const e = leaveLoot(g, drop(id, n, worth), { x: 6, y: 0, z: 6 });
    settle(g);
    place(g, g.player.id, pos(g, e).x, pos(g, e).z, 0);
    run(g, 2);
    return refused;
  }

  it('each goes where it should', () => {
    const g = createGame();
    for (const e of [...g.ecs.c.brain.keys()]) g.ecs.despawn(e); // (the arena's Deep One would fell him over so long a gathering)
    const p = g.player;
    Object.assign(p, { reagent: 1, laudanum: 0, oil: 0, ammo: 0, rounds: 0, echoes: 0 });
    const insight = g.mind.insight;
    const notices = record(g, 'Notice');
    for (const id of LOOT_IDS) take(g, id, id === 'rounds' ? 3 : 1, id === 'gold' || id === 'ruby' ? 120 : 0);
    expect([p.reagent, p.laudanum, p.oil, p.rounds, p.salts.copper, p.salts.verdigris, p.salts.potash]).toEqual([2, 1, 1, 3, 1, 1, 1]);
    expect(p.bladeOils).toEqual({ leech: 1, aconite: 1, phosphorus: 1, rime: 1, moontree: 1 });
    expect([p.echoes, g.mind.insight - insight, p.stones, p.shards]).toEqual([240, LOOT.leaf, 1, 1]);
    expect(notices.map((n) => n.text).filter((x) => /star-stone|Trapezohedron/.test(x))).toHaveLength(2); // the rare two say what they are for
    expect(heldOf(g, 'rounds')).toEqual([3, roundsMost(g)]);
    expect(heldOf(g, 'gold')).toBeNull();
  });

  it('what there is no room for lies where it is and says so; of the cartridges, as many as fit are taken', () => {
    const g = createGame();
    const p = g.player;
    Object.assign(p, { reagent: p.reagentMax, laudanum: laudanumMax(g), oil: oilCarry(g), ammo: 0, rounds: roundsMost(g) - 1 });
    p.salts.potash = SALT_CARRY;
    for (const id of ['reagent', 'laudanum', 'oil', 'potash'] as const) {
      expect(take(g, id), id).toHaveLength(1);
      expect(loot(g).map((l) => l.id)).toEqual([id]);
      for (const e of [...g.ecs.c.loot.keys()]) g.ecs.despawn(e);
    }
    take(g, 'rounds', 3);
    expect(p.rounds).toBe(roundsMost(g));
    expect(loot(g)).toMatchObject([{ id: 'rounds', n: 2 }]);
  });

  it('a kill draws nothing for a pocket that what lies about will fill', () => {
    const g = createGame();
    Object.assign(g.player, { oil: oilCarry(g) - 1, reagent: g.player.reagentMax, laudanum: laudanumMax(g), rounds: roundsCarry(g) });
    for (const s of ['copper', 'verdigris', 'potash'] as const) g.player.salts[s] = SALT_CARRY;
    for (const s of BLADE_OIL_IDS) g.player.bladeOils[s] = BLADE_OIL_CARRY;
    for (const o of LANTERN_OIL_IDS) g.player.lantern.flasks[o] = LANTERN_OIL_CARRY;
    for (let i = 0; i < 120; i++) slay(g, 'mi_go', { x: 3 + (i % 5), z: -4 });
    expect(loot(g).filter((l) => l.id === 'oil')).toHaveLength(1);
    expect(loot(g).filter((l) => isSupply(l.id) && l.id !== 'oil')).toHaveLength(0);
  });

  it('a rest, a rising and distance clear what is common and leave a star-stone and a shard', () => {
    for (const how of ['Rested', 'Respawned', 'far'] as const) {
      const g = createWorldGame();
      const at = { ...pos(g) };
      for (const id of ['oil', 'gold', 'star_stone', 'shard'] as const) leaveLoot(g, drop(id), { x: at.x + 5, y: at.y, z: at.z + 5 });
      if (how === 'Rested') g.events.emit('Rested', { sign: 'x', name: 'x' });
      else if (how === 'Respawned') g.events.emit('Respawned', { entity: g.player.id });
      else {
        goTo(g, at.x + LOOT.forget + 20, at.z);
        stepGame(g, emptyInput());
      }
      expect(loot(g).map((l) => l.id).sort(), how).toEqual(['shard', 'star_stone']);
    }
  });

  it('a companion takes things up for both, and keeps the doses it has room for', () => {
    const g = createGame();
    joinCompanion(g);
    const { host, seat } = g.coop!;
    Object.assign(host, { reagent: 1, oil: 0 });
    seat.reagent = seat.reagentMax - 1;
    place(g, host.id, -8, -8, 0);
    const touch = (id: LootId): void => {
      const e = leaveLoot(g, drop(id), { x: 6, y: 0, z: 6 });
      place(g, seat.id, 0, -8, 0);
      settle(g);
      place(g, seat.id, pos(g, e).x, pos(g, e).z, 0);
      place(g, host.id, -8, -8, 0);
      run(g, 1);
    };
    touch('oil');
    touch('reagent');
    expect([host.oil, seat.oil, host.reagent, seat.reagent]).toEqual([1, 0, 1, seat.reagentMax]);
    touch('reagent');
    expect([host.reagent, seat.reagent]).toEqual([2, seat.reagentMax]); // theirs full: it is the investigator's
  });

  it('with both of them over a thing, it goes to the one who has room, and is refused only when neither has', () => {
    const g = createGame();
    joinCompanion(g);
    const { host, seat } = g.coop!;
    const refused: string[] = [];
    g.events.on('LootRefused', ({ item }) => refused.push(item));
    const over = (id: LootId, n = 1): void => {
      const e = leaveLoot(g, { ...drop(id), n }, { x: 6, y: 0, z: 6 });
      place(g, host.id, -8, -8, 0);
      place(g, seat.id, 0, -8, 0);
      settle(g);
      const at = pos(g, e);
      place(g, host.id, at.x - 0.4, at.z, 0);
      place(g, seat.id, at.x + 0.4, at.z, 0);
      run(g, 3);
    };
    host.reagent = host.reagentMax;
    seat.reagent = seat.reagentMax - 1;
    over('reagent');
    expect([host.reagent, seat.reagent, loot(g).length, refused.length]).toEqual([host.reagentMax, seat.reagentMax, 0, 0]);
    [host.ammo, host.rounds] = [0, roundsMost(g) - 1];
    [seat.ammo, seat.rounds] = [0, 0];
    over('rounds', 4); // one for the investigator's last place, the rest for theirs
    expect([host.rounds, seat.rounds, loot(g).length, refused.length]).toEqual([roundsMost(g), 3, 0, 0]);
    seat.reagent = seat.reagentMax;
    over('reagent');
    expect([loot(g).length, refused]).toEqual([1, ['reagent']]);
  });

  it('a dose falls for the companion too: their pockets are counted as the investigator\'s are', () => {
    const doses = (theirs: 'full' | 'empty'): number => {
      const g = createGame();
      joinCompanion(g);
      const { host, seat } = g.coop!;
      Object.assign(host, { reagent: host.reagentMax, rounds: roundsCarry(g) });
      Object.assign(seat, theirs === 'full' ? { reagent: seat.reagentMax, rounds: roundsCarry(g) } : { reagent: 0, ammo: 0, rounds: 0 });
      let n = 0;
      for (let i = 0; i < 150; i++) {
        slay(g, 'ghoul', { x: 3, z: 3 });
        for (const [e, l] of [...g.ecs.c.loot]) {
          if (l.id === 'reagent' || l.id === 'rounds') n++;
          g.ecs.despawn(e);
        }
      }
      return n;
    };
    expect(doses('full')).toBe(0);
    expect(doses('empty')).toBeGreaterThan(5);
  });
});

describe('the save', () => {
  it('keeps a star-stone and a shard not yet taken, and nothing common', () => {
    const g = createWorldGame();
    const at = { ...pos(g) };
    for (const id of ['oil', 'star_stone', 'shard'] as const) leaveLoot(g, drop(id), { x: at.x + 5, y: at.y, z: at.z + 5 });
    const save = parseSave(JSON.stringify(snapshot(g)))!;
    expect(save.loot!.map((l) => l.id).sort()).toEqual(['shard', 'star_stone']);
    const back = createWorldGame({ save });
    expect(loot(back).map((l) => l.id).sort()).toEqual(['shard', 'star_stone']);
    const [e] = back.ecs.c.loot.keys();
    goTo(back, pos(back, e).x, pos(back, e).z);
    run(back, 1);
    expect(back.player.stones + back.player.shards).toBeGreaterThan(0); // and it may be taken at once
  });

  it('an older save has none, and a torn list costs only its torn entries', () => {
    const json = JSON.parse(JSON.stringify(snapshot(createWorldGame()))) as Record<string, unknown>;
    expect('loot' in json).toBe(false);
    expect(loot(createWorldGame({ save: parseSave(JSON.stringify(json))! }))).toHaveLength(0);
    const at = json.at as { x: number; z: number };
    json.loot = [{ id: 'shard', x: at.x + 3, y: 0, z: at.z }, { id: 'oil', x: at.x, y: 0, z: at.z }, { id: 'a_crown', x: 1, y: 0, z: 1 }, { id: 'shard' }, 7];
    expect(loot(createWorldGame({ save: parseSave(JSON.stringify(json))! })).map((l) => l.id)).toEqual(['shard']);
    json.loot = 'gone';
    expect(parseSave(JSON.stringify(json))!.loot).toBeUndefined();
  });
});

describe('in the world', () => {
  it('a foe of the land killed where it stands leaves its thing where it can be walked to', () => {
    const g = createWorldGame();
    const ow = g.overworld!;
    const [id] = [...ow.alive.keys()].filter((k) => !k.startsWith('boss:') && !k.startsWith('ally:'));
    const e = creatureOf(g, id)!;
    const at = { ...pos(g, e) };
    goTo(g, at.x + 1.5, at.z);
    for (let i = 0; i < 30 && !g.ecs.c.loot.size; i++) g.events.emit('Died', { entity: e, killer: g.player.id, at });
    expect(g.ecs.c.loot.size).toBeGreaterThan(0);
    for (const x of g.ecs.c.loot.keys()) expect(Math.hypot(pos(g, x).x - at.x, pos(g, x).z - at.z)).toBeLessThan(4);
  });
});
