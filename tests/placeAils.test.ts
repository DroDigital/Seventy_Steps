/** What a place has to say in the afflictions (docs/AFFLICTIONS.md §2 "One logic"): the rain and the water for a fire, the snow, a cold room and a hearth for the frost, a lamp for the mind, and the traps. */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { PLAYER_MOVES } from '../src/data/moves';
import { COLD, GAS, TRAP_AFFLICTIONS, TRAP_MATTERS } from '../src/data/placeAfflictions';
import { fullOf, holds, load } from '../src/systems/afflictions';
import { coldOn, warmthAt } from '../src/systems/cold';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { spawnPool } from '../src/systems/hazards';
import { createWorldGame } from '../src/systems/game';
import { inRain } from '../src/systems/wet';
import type { WeatherKind } from '../src/systems/weather';
import { groundAt } from '../src/world/groundKind';
import { worldLayout } from '../src/world/placements';
import { roofedAt } from '../src/world/terrain';
import { findGround } from './footHelpers';
import { goTo, record, run, sendAway } from './worldHelpers';

/** The investigator at (x, z), with nobody about, under `kind` of weather, which stays. */
function at(g: Game, x: number, z: number, kind: WeatherKind = 'clear'): Entity {
  goTo(g, x, z);
  run(g, 2);
  sendAway(g);
  Object.assign(g.overworld!.weather, { kind, want: kind, amount: kind === 'clear' ? 0 : 1, until: Infinity });
  return g.player.id;
}
const gauge = (g: Game, id: Entity, kind: 'frost' | 'burn' | 'delirium'): number => g.ecs.c.ail.get(id)?.load[kind] ?? 0;
const open = (g: Game, region: string, kind: Parameters<typeof findGround>[2]): { x: number; z: number } => findGround(g, region, kind, 6)!;

describe('fire in the wet', () => {
  it('does not catch in the rain, on either side, and says so; and what burned is soon out there', () => {
    const g = createWorldGame();
    const p = open(g, 'arkham', 'dirt') ?? open(g, 'arkham', 'grass');
    const me = at(g, p.x, p.z, 'rain');
    expect(inRain(g, me)).toBe(true);
    const ghoul = spawnCreature(g, 'ghoul', { x: p.x + 5, z: p.z, yaw: 0 })!;
    g.ecs.c.brain.delete(ghoul);
    const hissed = record(g, 'Doused');
    for (const id of [me, ghoul]) {
      expect(load(g, id, me, { kind: 'burn', load: 1000 })).toBe(false);
      expect(gauge(g, id, 'burn')).toBe(0);
    }
    expect(hissed.map((e) => e.entity)).toEqual([me, ghoul]);
    g.overworld!.weather.amount = 0;
    for (const id of [me, ghoul]) {
      load(g, id, me, { kind: 'burn', load: 1000 });
      expect(holds(g, id, 'burn')).toBe(true);
    }
    g.overworld!.weather.amount = 1;
    run(g, 45);
    expect([me, ghoul].map((id) => holds(g, id, 'burn')), 'not at once').toEqual([true, true]);
    run(g, 50);
    expect([me, ghoul].map((id) => holds(g, id, 'burn'))).toEqual([false, false]);
  });

  it('driven snow is no rain', () => {
    const g = createWorldGame();
    const p = open(g, 'mountains', 'snow');
    const me = at(g, p.x, p.z, 'storm');
    expect(inRain(g, me)).toBe(false);
    load(g, me, me, { kind: 'burn', load: 20 });
    expect(gauge(g, me, 'burn')).toBe(20);
  });
});

describe('the cold of a place', () => {
  it('fills the gauge in the snow without a pause, faster in driven snow, slower for one who runs, and nobody else\'s', () => {
    const g = createWorldGame();
    const p = open(g, 'mountains', 'snow');
    const me = at(g, p.x, p.z);
    expect(groundAt(g, p.x, g.ecs.c.transform.get(me)!.pos.y, p.z)).toBe('snow');
    const wolf = spawnCreature(g, 'ghoul', { x: p.x + 9, z: p.z, yaw: 0 })!;
    g.ecs.c.brain.delete(wolf);
    const seen: number[] = [];
    for (let i = 0; i < 6; i++) {
      run(g, 60);
      seen.push(gauge(g, me, 'frost'));
    }
    for (let i = 1; i < seen.length; i++) expect(seen[i]! - seen[i - 1]!, `second ${i + 1}`).toBeCloseTo(COLD.realms.mountains!, 1);
    expect(gauge(g, wolf, 'frost')).toBe(0);
    const still = coldOn(g, me);
    g.overworld!.weather = { kind: 'storm', want: 'storm', amount: 1, until: Infinity };
    expect(coldOn(g, me)).toBeCloseTo(still * COLD.driven.storm!);
    g.player.sprinting = true;
    expect(coldOn(g, me)).toBeCloseTo(still * COLD.driven.storm! * COLD.runs);
    expect(fullOf(g, me, 'frost') / still / 60, 'minutes to fill it, at a walk').toBeGreaterThan(2);
  });

  it('says once what it is, and takes hold when the gauge is full', () => {
    const g = createWorldGame();
    const p = open(g, 'mountains', 'snow');
    const me = at(g, p.x, p.z);
    const told = record(g, 'Chilled');
    load(g, me, me, { kind: 'frost', load: fullOf(g, me, 'frost') * COLD.felt - 0.5 });
    run(g, 120);
    expect(told).toEqual([{ entity: me }]);
    load(g, me, me, { kind: 'frost', load: fullOf(g, me, 'frost') * (1 - COLD.felt) - 2 });
    run(g, 120);
    expect(holds(g, me, 'frost')).toBe(true);
  });

  it('petrol in the lantern keeps most of it off, and a fire all of it, and empties what there is', () => {
    const g = createWorldGame();
    const p = open(g, 'mountains', 'snow');
    const me = at(g, p.x, p.z);
    const bare = coldOn(g, me);
    Object.assign(g.player.lantern, { oil: 'petrol', left: 2000, hooded: false });
    expect(coldOn(g, me)).toBeCloseTo(bare * COLD.petrol);
    Object.assign(g.player.lantern, { oil: null, left: 0 });
    load(g, me, me, { kind: 'frost', load: 60 });
    g.lit = () => 0.9;
    expect(warmthAt(g, me)).toBe(1);
    run(g, 45);
    expect(gauge(g, me, 'frost')).toBeLessThan(40);
    run(g, 60);
    expect(gauge(g, me, 'frost')).toBe(0);
  });

  it('burning oil on the ground thaws one who stands beside it, out of its reach, and the sooner the nearer', () => {
    const g = createWorldGame();
    const p = open(g, 'mountains', 'snow');
    const me = at(g, p.x, p.z);
    const pool = PLAYER_MOVES.throw.volley.pool;
    const left = [Infinity, 2.2, 0.8].map((off) => {
      for (const e of [...g.ecs.c.hazard.keys()]) g.ecs.despawn(e);
      g.ecs.c.ail.delete(me);
      load(g, me, me, { kind: 'frost', load: 1000 });
      const at0 = g.ecs.c.transform.get(me)!.pos;
      if (off < 9) spawnPool(g, me, 'player', { x: at0.x + pool.radius + off, z: at0.z }, { ...pool, life: 600 });
      run(g, 90);
      expect(holds(g, me, 'burn'), `${off} m from its edge`).toBe(false);
      return g.ecs.c.ail.get(me)!.held.frost?.left ?? 0;
    });
    expect(left[1]).toBeLessThan(left[0]! - 60);
    expect(left[2]).toBeLessThan(left[1]! - 60);
  });

  it('a fire lower down a slope is felt by how far it is, and one on the floor below is not', () => {
    const g = createWorldGame();
    const p = open(g, 'mountains', 'snow');
    const me = at(g, p.x, p.z);
    const pool = PLAYER_MOVES.throw.volley.pool;
    const at0 = g.ecs.c.transform.get(me)!.pos;
    const e = spawnPool(g, me, 'player', { x: at0.x + pool.radius + 0.5, z: at0.z }, { ...pool, life: 600 });
    const fire = g.ecs.c.transform.get(e)!.pos;
    const felt = [0, -2.4, -5].map((dy) => {
      fire.y = at0.y + dy;
      return warmthAt(g, me);
    });
    expect(felt[0]).toBeGreaterThan(0.7);
    expect(felt[1]).toBeGreaterThan(0.3);
    expect(felt[1]).toBeLessThan(felt[0]);
    expect(felt[2]).toBe(0);
  });

  it('is nowhere else, but in the room Dr. Muñoz keeps so, and only while he lives', () => {
    const g = createWorldGame();
    const warm = open(g, 'arkham', 'dirt') ?? open(g, 'arkham', 'grass');
    expect(coldOn(g, at(g, warm.x, warm.z))).toBe(0);
    const rooms = worldLayout().dungeons.find(({ layout }) => layout.def.id === 'munoz_rooms')!.layout.rooms;
    const cold = rooms.find((r) => r.def.boss)!;
    for (const key of Object.keys(COLD.rooms)) expect(rooms.map((r) => `munoz_rooms/${r.def.id}`), key).toContain(key);
    const me = g.player.id;
    goTo(g, cold.x, cold.z);
    expect(coldOn(g, me)).toBe(COLD.rooms['munoz_rooms/cold']);
    g.overworld!.slain.add('boss:dr_munoz');
    expect(coldOn(g, me)).toBe(0);
    const hall = rooms.find((r) => !r.def.boss && roofedAt(r.x, r.z))!;
    goTo(g, hall.x, hall.z);
    expect(coldOn(g, me)).toBe(0);
  });
});

describe('a lamp and the mind', () => {
  it('a gauge of delirium runs off several times as fast in the light', () => {
    const left = (lit: number): number => {
      const g = createWorldGame();
      const p = open(g, 'arkham', 'dirt') ?? open(g, 'arkham', 'grass');
      const me = at(g, p.x, p.z);
      g.lit = () => lit;
      load(g, me, me, { kind: 'delirium', load: 80 });
      run(g, 180);
      return gauge(g, me, 'delirium');
    };
    const [dark, lit] = [80 - left(0), 80 - left(1)];
    expect(dark).toBeGreaterThan(5);
    expect(lit / dark).toBeGreaterThan(3);
  });
});

describe('a trap', () => {
  it('fills nearly a whole gauge at one stroke or two, of blood and of poison', () => {
    for (const kind of ['spikes', 'blades'] as const) expect(TRAP_AFFLICTIONS[kind], kind).toMatchObject({ kind: 'bleed' });
    for (const [kind, most] of [['spikes', 2], ['blades', 2], ['darts', 2], ['flames', 2]] as const) expect(Math.ceil(100 / TRAP_AFFLICTIONS[kind]!.load), kind).toBeLessThanOrEqual(most);
    expect(100 / GAS.stamina!.load, 'seconds in the gas').toBeLessThan(2);
  });

  it('carries what it throws, where that is no dart and no water: the harpoons of Red Hook bleed, and the music of the Rue d\'Auseil is on the mind', () => {
    expect(TRAP_MATTERS.darts!.brine).toMatchObject({ kind: 'bleed' });
    expect(Math.ceil(100 / TRAP_MATTERS.darts!.brine!.load)).toBeLessThanOrEqual(2);
    expect(TRAP_MATTERS.tide!.sign).toMatchObject({ kind: 'delirium' });
  });
});
