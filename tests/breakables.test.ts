/**
 * What breaks (2026-12-28, docs/IMPACT.md §5): which of the world's things may, that half of all of them hold something and never what is
 * rare, what each takes, what reaches it and that a foe never goes short of a blow for it, that its solids go with it, and that broken stays
 * broken in the save until a new journey.
 */
import { describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { BREAK_FORMS, BREAKS, FORM_OF, type BreakForm } from '../src/data/breakables';
import { isSupply, isTreasure } from '../src/data/foeLoot';
import { LOOT } from '../src/data/foeLoot';
import { PUSH } from '../src/data/impact';
import { REGIONS } from '../src/data/regions';
import { ROSTER, ROSTER_IDS } from '../src/data/roster';
import { startMove } from '../src/systems/actions';
import { bladeMeets, breaksThings } from '../src/systems/breakBlows';
import { breaksKept, isBroken, parseBreaks, solidsOf, strikeThing, type Strike } from '../src/systems/breakables';
import { holdsLoot, insideOf } from '../src/systems/breakLoot';
import { rest } from '../src/systems/checkpoints';
import { strike } from '../src/systems/combat';
import { spawnPool } from '../src/systems/hazards';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createGame, createWorldGame, stepGame } from '../src/systems/game';
import { applySave, parseSave, snapshot } from '../src/systems/save';
import { applyCarry, carryOf } from '../src/systems/cycles';
import { breakableOf, breakablesOf, breakDef, formOf, stockOf, type Breakable } from '../src/world/breakables';
import { raycast, resolveCapsule } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { chunkOf } from '../src/world/worldMap';
import { goTo, record, run, sendAway } from './worldHelpers';

/** Every thing in the world that can be broken, as it is laid out. */
const ALL: readonly Breakable[] = (() => {
  const out: Breakable[] = [];
  const w = worldLayout();
  for (const a of w.arenas) out.push(...breakablesOf(a.decor, a.region));
  for (const d of w.dungeons) out.push(...breakablesOf(d.decor, d.layout.region), ...breakablesOf(d.outside, d.layout.region), ...stockOf(d.layout.def.id, d.layout.region));
  for (const r of REGIONS) for (const props of regionPlan(r).props.values()) out.push(...breakablesOf(props, r.id));
  return out;
})();
const some = (form: BreakForm, ok: (b: Breakable) => boolean = () => true): Breakable => ALL.find((b) => b.form === form && ok(b))!;
const blow = (b: Breakable, hurt: number): Strike => ({ hurt, at: { x: b.x, y: b.y + b.h / 2, z: b.z + b.hz }, dir: { x: 0, y: 0, z: -1 }, push: 14 });
/** A spot `off` metres from a thing's edge with nothing between, and the way from it to the thing. */
function before(g: Game, b: Breakable, off: number): { x: number; z: number; yaw: number } {
  const own = new Set(solidsOf(b));
  for (let k = 0; k < 32; k++) {
    const a = b.yaw + (k * Math.PI) / 16;
    const [sa, ca] = [Math.abs(Math.sin(a - b.yaw)), Math.abs(Math.cos(a - b.yaw))];
    const edge = b.round ? b.hx : Math.min(b.hx / Math.max(1e-3, sa), b.hz / Math.max(1e-3, ca));
    const at = { x: b.x + Math.sin(a) * (edge + off), z: b.z + Math.cos(a) * (edge + off) };
    const y = b.y + Math.min(1, b.h * 0.5);
    if (Math.abs(g.world.ground(at.x, at.z) - b.y) > 0.3 || raycast(g.world, { x: b.x, y, z: b.z }, { x: at.x + Math.sin(a) * 0.4, y, z: at.z + Math.cos(a) * 0.4 }, (c) => !own.has(c)) < 1) continue;
    return { ...at, yaw: a + Math.PI };
  }
  throw new Error(`${b.key}: no room before it`);
}
/** The investigator before a thing, nobody else about. */
function facing(b: Breakable, off = 0.8): Game {
  const g = createWorldGame({ seed: 7 });
  const at = before(g, b, off);
  goTo(g, at.x, at.z, at.yaw);
  sendAway(g);
  return g;
}
/** His blow, to its end. */
function swing(g: Game, move: string): void {
  startMove(g.ecs.c.actor.get(g.player.id)!, move);
  for (let i = 0; i < 90; i++) {
    stepGame(g, emptyInput());
    sendAway(g);
  }
}

describe('what in the world can be broken', () => {
  it('is a great deal of it, in towns, dungeons and the open country, each under a key of its own', () => {
    expect(new Set(ALL.map((b) => b.key)).size).toBe(ALL.length);
    expect(ALL.length).toBeGreaterThan(1000);
    const forms = new Set(ALL.map((b) => b.form));
    for (const f of Object.keys(BREAK_FORMS)) expect(forms, f).toContain(f);
    expect(new Set(ALL.map((b) => b.region)).size).toBeGreaterThan(10);
    for (const b of ALL.filter((_, i) => i % 7 === 0)) expect(breakableOf(b.key)?.key, b.key).toBe(b.key); // (a key finds its thing again)
  });

  it('never what burns or shines, plays a part or is what its place is about', () => {
    const set = (id: string, more: object = {}): Prop => ({ kind: 'set', x: 0, y: 0, z: 0, w: 1, d: 1, h: 1, yaw: 0, seed: 1, set: { id, ...more } }) as unknown as Prop;
    expect(formOf(set('barrel'))).toBe('cask');
    for (const more of [{ lit: true }, { glow: 1 }, { wax: true }, { standsFor: 'x' }, { plays: 'x' }, { whole: true }]) expect(formOf(set('barrel', more)), JSON.stringify(more)).toBeNull();
    for (const id of ['chest', 'lectern', 'gy_cross_stone', 'cart', 'mg_jar', 'shn_carboys']) expect(FORM_OF[id], id).toBeUndefined();
  });

  it('nothing that breaks bears what does not: whatever stands on it can be broken too, and comes down with it', () => {
    const upper = ALL.filter((b) => b.on?.length);
    expect(upper.length).toBeGreaterThan(5);
    const keys = new Set(ALL.map((b) => b.key));
    for (const b of upper) for (const under of b.on!) expect(keys.has(under.key), `${b.key} on ${under.key}`).toBe(true);
    const g = createWorldGame({ seed: 7 });
    const top = upper.find((b) => breakableOf(b.key)?.on?.length)!;
    const under = breakableOf(top.key)!.on![0];
    goTo(g, under.x, under.z);
    const broke = record(g, 'Broke');
    strikeThing(g, under, blow(under, 99));
    expect(broke.map((e) => e.prop)).toEqual(expect.arrayContaining([under.key, top.key]));
  });
});

it('nothing stands on what is kept in another lot of the land: what bears it is looked for in its own (systems/breakables.ts breakThing)', () => {
  const w = worldLayout();
  const whole = [
    ...ALL,
    ...REGIONS.flatMap((r) => breakablesOf([...regionPlan(r).props.values()].flat(), r.id)), // (each region's as one: across the lines between its lots)
    ...[...w.arenas, ...w.dungeons].flatMap((a) => ('decor' in a ? breakablesOf(a.decor, 'here') : [])),
  ];
  expect(whole.filter((b) => b.on?.length).length).toBeGreaterThan(20);
  for (const b of whole) for (const o of b.on ?? []) expect([chunkOf(b.x), chunkOf(b.z)], `${b.key} on ${o.key}`).toEqual([chunkOf(o.x), chunkOf(o.z)]);
});

describe('what is in them', () => {
  it('half of all there are hold something, in every journey', () => {
    for (const cycle of [0, 1, 2, 3, 4]) {
      const share = ALL.filter((b) => holdsLoot(b.key, cycle)).length / ALL.length;
      expect(share, `journey ${cycle}`).toBeGreaterThan(0.5 - 0.03); // (some thirteen hundred throws: two standard deviations are 0.028)
      expect(share, `journey ${cycle}`).toBeLessThan(0.5 + 0.03);
      expect(ALL.filter((b) => insideOf(b, cycle)).length).toBe(ALL.filter((b) => holdsLoot(b.key, cycle)).length);
    }
    expect(BREAKS.loot).toBe(0.5);
    let held = 0;
    for (let k = 0; k < 40000; k++) if (holdsLoot(`barrel@${k / 10},${k % 97},0`, 0)) held++;
    expect(held / 40000).toBeCloseTo(0.5, 2); // (and the dice themselves are fair)
  });

  it('it is of the foes\' common things: never a star-stone, never a shard, and of a worth to match', () => {
    for (const def of Object.values(BREAK_FORMS)) for (const id of Object.keys(def.purse)) expect(['star_stone', 'shard']).not.toContain(id);
    for (const cycle of [0, 1, 2]) for (const b of ALL) {
      const d = insideOf(b, cycle);
      if (!d) continue;
      expect(['star_stone', 'shard']).not.toContain(d.id);
      expect(isSupply(d.id) || isTreasure(d.id) || d.id === 'leaf').toBe(true);
      expect(d.worth === 0).toBe(!isTreasure(d.id));
      expect(d.n).toBeLessThanOrEqual(2);
    }
  });

  it('it is settled by where the thing stands: the same however and whenever it is struck, and other in the next journey', () => {
    const many = ALL.slice(0, 300);
    expect(many.map((b) => insideOf(b, 0))).toEqual(many.map((b) => insideOf(b, 0)));
    expect(many.map((b) => holdsLoot(b.key, 0))).not.toEqual(many.map((b) => holdsLoot(b.key, 1)));
  });

  it('it is thrown clear, lies as any drop does, and is his when he comes to it', () => {
    const b = some('crate', (x) => !!x.prop && insideOf(x, 0)?.id === 'rounds');
    const g = facing(b);
    Object.assign(g.player, { ammo: 0, rounds: 0 }); // (room for them: what is loaded counts)
    strikeThing(g, b, blow(b, 99));
    const [l] = [...g.ecs.c.loot.values()];
    expect(l.id).toBe('rounds');
    const lies = g.ecs.c.transform.get([...g.ecs.c.loot.keys()][0])!.pos;
    expect(Math.hypot(lies.x - b.x, lies.z - b.z)).toBeLessThan(2.5);
    goTo(g, lies.x + 6, lies.z); // (he stands off until it has landed)
    run(g, l.land - g.frame + LOOT.settle + 1);
    expect(g.ecs.c.loot.size).toBe(1);
    goTo(g, lies.x, lies.z);
    run(g, 60);
    expect(g.ecs.c.loot.size).toBe(0);
    expect(g.player.rounds).toBe(l.n);
  });

  it('and nothing else in the run is thrown differently for it', () => {
    const throws = (breaks: boolean): number[] => {
      const g = createWorldGame({ seed: 7 });
      const b = some('cask');
      goTo(g, b.x, b.z);
      if (breaks) for (const x of ALL.slice(0, 60)) strikeThing(g, x, blow(x, 99));
      return Array.from({ length: 5 }, () => g.rng());
    };
    expect(throws(true)).toEqual(throws(false));
  });
});

describe('what they take', () => {
  it('a jar and a bottle one light blow of the cane, a crate or a cask three light or one heavy, a fence and a cross two', () => {
    const blows = (form: BreakForm, hurt: number): number => Math.ceil(BREAK_FORMS[form].takes / hurt);
    const [light, heavy] = BREAKS.hurt.cane;
    expect([blows('jar', light), blows('bottle', light)]).toEqual([1, 1]);
    for (const f of ['cask', 'crate', 'trunk', 'coffin'] as const) expect([blows(f, light), blows(f, heavy)], f).toEqual([3, 1]);
    for (const f of ['fence', 'cross', 'table'] as const) expect([blows(f, light), blows(f, heavy)], f).toEqual([2, 1]);
    expect(blows('crate', BREAKS.hurt.axe[0])).toBe(2); // (the axe is made for it)
    for (const w of Object.keys(PUSH) as (keyof typeof PUSH)[]) expect(BREAKS.hurt[w], w).toBeDefined();
  });

  it('his own swings start it and then break it, and each is heard of once', () => {
    for (const form of ['crate', 'cask', 'fence'] as const) {
      const b = some(form, (x) => !!x.prop && !x.on);
      const g = facing(b);
      const [cracked, broke] = [record(g, 'Cracked'), record(g, 'Broke')];
      const mine = (l: { prop: string }[]): number => l.filter((e) => e.prop === b.key).length;
      const takes = breakDef(b).takes;
      for (let k = 1; k < takes; k++) {
        swing(g, 'light1');
        expect([mine(cracked), mine(broke)], `${b.key} blow ${k}`).toEqual([k, 0]);
      }
      expect(g.overworld!.breaks.started.get(b.key)!.hurt).toBe(takes - 1);
      swing(g, 'light1');
      expect([mine(cracked), mine(broke)], b.key).toEqual([takes - 1, 1]);
      const e = broke.find((x) => x.prop === b.key)!;
      expect(e.form).toBe(b.form);
      expect(e.matter).toBe('wood');
      expect(e.force).toBeCloseTo(PUSH.cane[0] / BREAKS.most, 5);
      expect(Math.hypot(e.dir.x, e.dir.y, e.dir.z)).toBeCloseTo(1, 5);
      expect(Math.hypot(e.at.x - b.x, e.at.z - b.z)).toBeLessThan(Math.hypot(b.hx, b.hz) + 0.05);
    }
  });

  it('a heavy blow goes through a crate at once; an empty swing beside it does nothing', () => {
    const b = some('crate', (x) => !!x.prop && !x.on);
    const g = facing(b);
    swing(g, 'heavy1');
    expect(isBroken(g, b.key)).toBe(true);
    const h = facing(b, 0.8);
    const t = h.ecs.c.transform.get(h.player.id)!;
    t.yaw = t.prevYaw = t.yaw + Math.PI;
    swing(h, 'light1');
    expect(h.overworld!.breaks.started.has(b.key) || isBroken(h, b.key)).toBe(false);
  });

  it('a wall between is a wall: a blow does not reach through it', () => {
    const b = some('crate', (x) => !!x.prop && !x.on);
    const g = facing(b);
    const t = g.ecs.c.transform.get(g.player.id)!.pos;
    const [mx, mz] = [t.x + (b.x - t.x) * 0.25, t.z + (b.z - t.z) * 0.25];
    g.world.colliders.push({ kind: 'obox', x: mx, z: mz, hx: 2, hz: 0.05, yaw: Math.atan2(b.x - t.x, b.z - t.z), y0: t.y - 1, y1: t.y + 4 });
    swing(g, 'light1');
    expect(g.overworld!.breaks.started.has(b.key)).toBe(false);
  });

  it('a round of the revolver and a blast reach them', () => {
    const b = some('crate', (x) => !!x.prop && !x.on);
    const g = facing(b, 2);
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const y = b.y + b.h / 2;
    const d = Math.hypot(b.x - me.x, b.z - me.z);
    const edge = { x: b.x - ((b.x - me.x) / d) * 0.1, y, z: b.z - ((b.z - me.z) / d) * 0.1 };
    g.events.emit('Shot', { from: { ...me, y }, to: edge, hit: null } as never);
    stepGame(g, emptyInput());
    expect(g.overworld!.breaks.started.get(b.key)?.hurt).toBe(BREAKS.hurt.revolver[0]);
    g.events.emit('Erupted', { at: { x: b.x, y: b.y, z: b.z }, radius: 1.5 } as never);
    stepGame(g, emptyInput());
    expect(isBroken(g, b.key)).toBe(true);
  });

  it('what is not there breaks nothing: the marks and the fires of a phantom go over them', () => {
    const b = some('crate', (x) => !!x.prop && !x.on);
    const g = facing(b, 4);
    const ghost = spawnCreature(g, 'ghoul', { x: b.x, z: b.z + 30, yaw: 0 })!;
    g.ecs.c.phantom.set(ghost, { life: 9999, decoy: true });
    g.events.emit('Erupted', { at: { x: b.x, y: b.y, z: b.z }, radius: 1.5, by: ghost });
    spawnPool(g, ghost, 'enemy', b, { radius: 1.2, damage: 1, tick: 30, life: 1200, fire: true });
    g.events.emit('Shot', { shooter: ghost, from: { x: b.x, y: b.y + b.h / 2, z: b.z + 2 }, to: { x: b.x, y: b.y + b.h / 2, z: b.z }, target: null });
    for (let i = 0; i < 120; i++) stepGame(g, emptyInput());
    expect(isBroken(g, b.key)).toBe(false);
    expect(g.overworld!.breaks.started.has(b.key)).toBe(false);
  });

  it('a flask whose salt goes up all at once breaks what stands about it, on a body as on the ground; another flask does not', () => { // (2026-12-30: the violet one struck every foe about and left a jar beside it whole)
    for (const [salt, broken] of [['potash', true], [undefined, false]] as const) {
      const b = some('jar', (x) => !!x.prop && !x.on);
      const g = facing(b, 1.2);
      const at = { ...g.ecs.c.transform.get(g.player.id)!.pos, y: b.y + 0.2 };
      const bolt = 987654;
      g.ecs.c.bolt.set(bolt, { salt } as never);
      g.events.emit('BoltLanded', { bolt, owner: g.player.id, faction: 'player', at, vel: { x: 0, y: -1, z: 0 }, on: 'body', radius: 0.2, lob: true, fire: true, conjured: false });
      g.ecs.c.bolt.delete(bolt);
      stepGame(g, emptyInput());
      expect(isBroken(g, b.key), salt).toBe(broken);
    }
  });

  it('a blow broken off as it lands does not make the next one pass through what it struck', () => {
    const b = some('crate', (x) => !!x.prop && !x.on);
    const g = facing(b);
    const a = g.ecs.c.actor.get(g.player.id)!;
    startMove(a, 'light1');
    for (let i = 0; i < 90 && !g.overworld!.breaks.started.has(b.key); i++) stepGame(g, emptyInput());
    const once = g.overworld!.breaks.started.get(b.key)!.hurt;
    startMove(a, 'stagger');
    stepGame(g, emptyInput());
    swing(g, 'light1');
    expect(isBroken(g, b.key) || g.overworld!.breaks.started.get(b.key)!.hurt > once).toBe(true);
  });

  it('burning oil eats through wood in some seconds, and leaves a jar', () => {
    for (const form of ['crate', 'jar'] as const) {
      const b = some(form, (x) => !!x.prop && !x.on);
      const g = facing(b, 4);
      spawnPool(g, g.player.id, 'player', b, { radius: 1.2, damage: 1, tick: 30, life: 1200, fire: true });
      let through = 0;
      for (let i = 1; i <= 900 && !through; i++) {
        stepGame(g, emptyInput());
        if (isBroken(g, b.key)) through = i;
      }
      if (form === 'jar') expect(through).toBe(0);
      else {
        expect(through).toBeGreaterThan(60);
        expect(through).toBeLessThan(600);
      }
    }
  });

  it('a rolling man goes through a jar and is stopped by a crate', () => {
    const jar = some('jar', (x) => !!x.prop && !x.on && Math.max(x.hx, x.hz) < 0.6);
    const g = facing(jar, 0.6);
    const t = g.ecs.c.transform.get(g.player.id)!;
    const roll = (h: Game, yaw: number): void => {
      const a = h.ecs.c.actor.get(h.player.id)!;
      startMove(a, 'roll');
      a.dir = { ...a.dir, x: Math.sin(yaw), z: Math.cos(yaw) };
      for (let i = 0; i < 45; i++) stepGame(h, emptyInput());
    };
    roll(g, t.yaw);
    expect(isBroken(g, jar.key)).toBe(true);
    const crate = some('crate', (x) => !!x.prop && !x.on);
    const h = facing(crate, 0.6);
    roll(h, h.ecs.c.transform.get(h.player.id)!.yaw);
    expect(isBroken(h, crate.key)).toBe(false);
  });
});

describe('a fight is as it was', () => {
  it('a foe behind or beside a thing takes the blow all the same, and the same of it', () => {
    const b = some('crate', (x) => !!x.prop && !x.on && Math.max(x.hx, x.hz) < 0.6);
    const hurtOf = (withThing: boolean): { hp: number; hitstop: number } => {
      const g = facing(b, 0.45);
      if (!withThing) g.overworld!.breaks.broken.add(b.key);
      const t = g.ecs.c.transform.get(g.player.id)!;
      const side = { x: t.pos.x + Math.sin(t.yaw + 0.5) * 1.3, z: t.pos.z + Math.cos(t.yaw + 0.5) * 1.3 };
      const e = spawnCreature(g, 'ghoul', { ...side, yaw: t.yaw + Math.PI })!;
      g.ecs.c.brain.delete(e);
      const hits = record(g, 'Hit');
      const met = record(g, 'Cracked');
      startMove(g.ecs.c.actor.get(g.player.id)!, 'light1');
      let most = 0;
      for (let i = 0; i < 60; i++) {
        stepGame(g, emptyInput());
        most = Math.max(most, g.ecs.c.actor.get(g.player.id)!.hitstop);
      }
      expect(hits.filter((h) => h.target === e).length).toBe(1);
      expect(met.filter((c) => c.prop === b.key).length, 'the blow met the crate as well').toBe(withThing ? 1 : 0);
      return { hp: g.ecs.c.health.get(e)!.hp, hitstop: most };
    };
    expect(hurtOf(true)).toEqual(hurtOf(false));
  });

  it('a light blow of a foe\'s passes a crate by, a heavy one breaks it', () => {
    const b = some('crate', (x) => !!x.prop && !x.on);
    const g = facing(b, 1.2);
    const at = before(g, b, 0.7);
    const e = spawnCreature(g, 'ghoul', at)!;
    g.ecs.c.brain.delete(e);
    const a = g.ecs.c.actor.get(e)!;
    const blows = Object.entries(a.moves).filter(([, m]) => m.hit);
    const strikes = (heavy: boolean): string | undefined => blows.find(([, m]) => breaksThings(m.hit!, g.ecs.c.body.get(e)!, true) === heavy)?.[0];
    for (const heavy of [false, true]) {
      const move = strikes(heavy);
      if (!move) throw new Error(`the ghoul has no ${heavy ? 'heavy' : 'light'} blow`);
      const t = g.ecs.c.transform.get(e)!;
      Object.assign(t.pos, { x: at.x, z: at.z });
      t.yaw = t.prevYaw = at.yaw;
      startMove(a, move);
      for (let i = 0; i < 150; i++) stepGame(g, emptyInput());
      expect(isBroken(g, b.key), `${move} (${heavy ? 'heavy' : 'light'})`).toBe(heavy);
    }
  });

  it('has heavy blows and quick ones to tell apart in the whole roster: whoever stands waist-high and strikes has one that breaks, the vermin have none', () => {
    const g = createGame({ seed: 3 });
    const [none, only]: string[][] = [[], []];
    for (const id of ROSTER_IDS) {
      const e = spawnCreature(g, id, { x: 0, z: 0, yaw: 0 })!;
      const body = g.ecs.c.body.get(e)!;
      const hits = Object.values(g.ecs.c.actor.get(e)!.moves).flatMap((m) => (m.hit ? [m.hit] : []));
      const heavy = hits.filter((h) => breaksThings(h, body, ROSTER.lesser.includes(id))).length;
      if (hits.length && !heavy) none.push(id);
      if (ROSTER.lesser.includes(id) && heavy && heavy === hits.length) only.push(id);
      g.ecs.despawn(e);
    }
    expect(none.sort(), 'too small, or (the wraith of the bog) with no blow but its touch').toEqual(['brown_jenkin', 'cat_from_saturn', 'cats_of_ulthar', 'child_of_yig', 'moon_bog_wraith', 'rat_swarm', 'wamp', 'zoog']);
    expect(only.sort(), 'strong enough that every blow of theirs breaks a crate').toEqual(['beast_in_the_cave', 'kn_yan_dweller', 'moon_beast', 'nameless_city_reptile', 'serpent_man', 'venusian_man_lizard']);
  });

  it('a great body in a charge of its own goes through a crate; a man\'s goes round it', () => {
    const b = some('crate', (x) => !!x.prop && !x.on);
    const g = facing(b, 6);
    const run_ = (radius: number): boolean => {
      g.overworld!.breaks.broken.delete(b.key);
      const at = before(g, b, 0.3 + radius);
      const e = spawnCreature(g, 'ghoul', at)!;
      g.ecs.c.brain.delete(e);
      g.ecs.c.body.get(e)!.radius = radius;
      const a = g.ecs.c.actor.get(e)!;
      a.moves = { ...a.moves, rush: { frames: 60, motion: { dir: 'facing', window: [1, 40], distance: 6 } } };
      startMove(a, 'rush');
      for (let i = 0; i < 40; i++) stepGame(g, emptyInput());
      g.ecs.despawn(e);
      return isBroken(g, b.key);
    };
    expect(run_(0.9)).toBe(true);
    expect(run_(0.35)).toBe(false);
  });

  it('in the arena, which has no open world, nothing is felt for and nothing breaks', () => {
    const g = createGame({ seed: 3 });
    run(g, 30);
    expect(g.overworld).toBeUndefined();
    expect(strikeThing(g, ALL[0], blow(ALL[0], 99))).toBe(false);
  });
});

describe('what is broken is out of the way', () => {
  it('its solids leave the world: a man walks where it stood; and a cross\'s stones stay as solid as they are drawn', () => {
    const stuck = (g: Game, b: Breakable): number => { // metres a man who stands in the middle of it is pushed out
      const p = { x: b.x + 0.01, y: b.y, z: b.z };
      resolveCapsule(g.world, p, 0.35, 1.7);
      return Math.hypot(p.x - b.x, p.z - b.z);
    };
    for (const form of ['cask', 'crate', 'jar', 'bench'] as const) {
      const b = some(form, (x) => !!x.prop && !x.on);
      const g = facing(b);
      const mine = solidsOf(b);
      expect(mine.length, `${b.key}: found among the world's own`).toBeGreaterThan(0);
      expect(stuck(g, b), b.key).toBeGreaterThan(0.3);
      strikeThing(g, b, blow(b, 99));
      for (const c of mine) expect(g.world.off.has(c), b.key).toBe(true);
      expect(stuck(g, b), b.key).toBeLessThan(0.05);
    }
    const cross = some('cross', (x) => !!x.prop);
    const g = facing(cross);
    const n = g.world.colliders.length;
    strikeThing(g, cross, blow(cross, 99));
    const mound = g.world.colliders.slice(n);
    expect(mound.length).toBe(1);
    expect(mound[0].kind).toBe('cylinder');
    const top = (mound[0] as { y1: number }).y1 - cross.y;
    expect(top).toBeGreaterThan(0.5);
    expect(top).toBeLessThan(1.2);
  });

  it('a place left and come back to, its chunks forgotten and made anew, is still without them', () => {
    const b = some('crate', (x) => !!x.prop && !x.on);
    const g = facing(b);
    strikeThing(g, b, blow(b, 99));
    goTo(g, 0, 0);
    run(g, 5);
    goTo(g, b.x + 1.5, b.z);
    run(g, 2);
    for (const c of solidsOf(b)) expect(g.world.off.has(c)).toBe(true);
  });
});

describe('broken stays broken', () => {
  const b = some('crate', (x) => !!x.prop && !x.on);
  const f = some('fence', (x) => !!x.prop);
  const wrecked = (): Game => {
    const g = facing(b);
    strikeThing(g, b, blow(b, 99));
    strikeThing(g, f, blow(f, 1));
    return g;
  };
  it('through a save and a load, with what was only started', () => {
    const g = wrecked();
    const kept = parseSave(JSON.stringify(snapshot(g)))!;
    const h = createWorldGame({ seed: 7 });
    applySave(h, kept);
    expect(isBroken(h, b.key)).toBe(true);
    expect(h.overworld!.breaks.started.get(f.key)!.hurt).toBe(1);
    goTo(h, b.x + 1.5, b.z);
    run(h, 2);
    for (const c of solidsOf(b)) expect(h.world.off.has(c)).toBe(true);
    const broke = record(h, 'Broke');
    strikeThing(h, f, blow(f, 1));
    expect(broke.length).toBe(1); // (the second of its two blows)
    strikeThing(h, b, blow(b, 99));
    expect(broke.length).toBe(1); // (and what is broken holds nothing more)
  });

  it('through a rest, a death and a journey back', () => {
    const g = wrecked();
    const c = g.ecs.c;
    const sign = worldLayout().signs[0].id;
    g.overworld!.discovered.add(sign);
    expect(rest(g, sign)).toBe(true);
    run(g, 5);
    expect(isBroken(g, b.key)).toBe(true);
    for (let i = 0; i < 6 && c.health.get(g.player.id)!.hp > 0; i++) strike(g, g.player.id, g.player.id, { damage: 9999, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false });
    run(g, 400);
    expect(isBroken(g, b.key)).toBe(true);
  });

  it('but a new journey sets it all up again, and what is in it is thrown for anew', () => {
    const g = wrecked();
    const next = createWorldGame({ seed: 8 });
    applyCarry(next, carryOf(g));
    expect(next.player.cycle).toBe(1);
    expect(next.overworld!.breaks.broken.size + next.overworld!.breaks.started.size).toBe(0);
  });

  it('a save from before there was any of it loads, all of it whole; a spoilt one loses only what is spoilt', () => {
    const g = createWorldGame({ seed: 7 });
    const old = JSON.parse(JSON.stringify(snapshot(g))) as Record<string, unknown>;
    expect(old.breaks).toBeUndefined(); // (and one with nothing broken says nothing of it)
    const h = createWorldGame({ seed: 7 });
    applySave(h, parseSave(JSON.stringify(old))!);
    expect(h.overworld!.breaks.broken.size).toBe(0);
    expect(parseBreaks({ broken: [b.key, 3, null], started: [[f.key, 1, 0, 0.5], [f.key, 'x', 0, 0], 7] })).toEqual({ broken: [b.key], started: [[f.key, 1, 0, 0.5]] });
    expect(parseBreaks('nonsense')).toEqual({ broken: [], started: [] });
    expect(breaksKept(wrecked().overworld!.breaks).broken).toEqual([b.key]);
  });
});

describe('a blade and what stands low', () => {
  it('meets a crate at his knee and a cask at his chest, and not what lies a storey under him', () => {
    const b = some('crate', (x) => !!x.prop && !x.on);
    const feet = { x: b.x, y: b.y, z: b.z + b.hz + 0.9 };
    const at = { x: b.x, y: b.y + 1.1, z: b.z + b.hz - 0.1 };
    expect(bladeMeets({ ...b, yaw: 0 }, feet, { radius: 0.5 }, at, at)).not.toBeNull();
    expect(bladeMeets({ ...b, yaw: 0 }, { ...feet, y: b.y + 5 }, { radius: 0.5 }, at, at)).toBeNull();
  });
});
