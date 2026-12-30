/** What a blow throws out of a body, where it comes down, and what that leaves (docs/IMPACT.md §3). */

import { afterEach, describe, expect, it } from 'vitest';
import { BLOOD, BURST, BURSTS, GORE, GORE_FX, goreOf } from '../src/data/gore';
import { WORLD } from '../src/data/tuning';
import { bleedsNow, createBlood, GORE_SETTING } from '../src/render/blood';
import { FALLS, landing, wallAhead } from '../src/render/bloodFlight';
import type { BloodMark, BloodPools } from '../src/render/bloodPools';
import type { ParticleSpec, Particles } from '../src/render/particles';
import { woundBurst, type Flung, type WoundBurst } from '../src/render/woundBurst';
import type { Entity } from '../src/core/ecs';
import type { Game } from '../src/systems/components';
import { createGame } from '../src/systems/game';
import type { CollisionWorld } from '../src/world/colliders';
import { place, scriptedGame } from './helpers';

/** The same draws every time. */
const draws = (seed = 7): (() => number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
const wound = (o: Partial<WoundBurst> = {}): WoundBurst => ({ at: { x: 0, y: 1.2, z: 0 }, way: { x: 0, y: 0, z: 1 }, out: { x: 0, y: 0, z: -1 }, how: 'cut', weight: 0.6, ...o });
const many = (b: WoundBurst, dry = false): Flung[] => Array.from({ length: 30 }, (_, i) => woundBurst(b, dry, draws(i + 1))).flat();
const mean = (all: Flung[], of: (f: Flung) => number): number => all.reduce((s, f) => s + of(f), 0) / all.length;
const blood = (all: Flung[]): Flung[] => all.filter((f) => f.sort === 'rope' || f.sort === 'drop');

describe('what a blow throws (render/woundBurst.ts)', () => {
  it('a blade across him flings it on along its path; a point draws it back after itself; a round spits back a little and drives the rest out at the far side', () => {
    const side = { way: { x: 1, y: 0, z: 0 } }; // from his left to his right, on the front of him
    expect(mean(blood(many(wound(side))), (f) => f.v.x)).toBeGreaterThan(1.5);
    expect(mean(blood(many(wound({ how: 'stab' }))), (f) => f.v.z)).toBeLessThan(-0.8); // out of the front of him, where it went in
    const [entry, exit] = [blood(many(wound({ how: 'shot' }))), blood(many(wound({ how: 'exit', out: { x: 0, y: 0, z: 1 } })))];
    expect(mean(entry, (f) => f.v.z)).toBeLessThan(-0.8);
    expect(mean(exit, (f) => f.v.z)).toBeGreaterThan(3);
    expect(exit.length).toBeGreaterThan(2.5 * entry.length);
  });

  it('a crushing blow bursts it out all about, wider than a blade’s sheet', () => {
    const wide = (how: 'cut' | 'crush'): number => {
      const all = blood(many(wound({ how, way: { x: 1, y: 0, z: 0 } })));
      return mean(all, (f) => Math.abs(f.v.y) / Math.hypot(f.v.x, f.v.z)) + mean(all, (f) => Math.abs(Math.atan2(f.v.x, -f.v.z)));
    };
    expect(wide('crush')).not.toBeCloseTo(wide('cut'), 1);
    const spread = (how: 'cut' | 'crush'): number => {
      const all = blood(many(wound({ how, way: { x: 1, y: 0, z: 0 } }))).map((f) => {
        const l = Math.hypot(f.v.x, f.v.y, f.v.z);
        return { x: f.v.x / l, y: f.v.y / l, z: f.v.z / l };
      });
      const m = all.reduce((s, u) => ({ x: s.x + u.x / all.length, y: s.y + u.y / all.length, z: s.z + u.z / all.length }), { x: 0, y: 0, z: 0 });
      return 1 - Math.hypot(m.x, m.y, m.z); // 0: all one way
    };
    expect(spread('crush')).toBeGreaterThan(spread('cut') * 1.5);
  });

  it('the harder the blow the more of it, more again as it kills, and little of a body long dead', () => {
    const n = (o: Partial<WoundBurst>): number => blood(woundBurst(wound(o), false, draws())).length;
    expect(n({ weight: 1 })).toBe(BURST.cut.n[1]);
    expect(n({ weight: 0 })).toBe(BURST.cut.n[0]);
    expect(n({ weight: 1, kill: true })).toBe(Math.round(BURST.cut.n[1] * BURSTS.kill));
    expect(n({ weight: 1, spent: true })).toBeLessThan(BURST.cut.n[1] / 2);
    expect(n({ weight: 1, tall: 6 })).toBeGreaterThan(BURST.cut.n[1]);
    expect(n({ weight: 1, share: 0.25 })).toBeLessThan(BURST.cut.n[1] / 3);
  });

  it('a chop straight down does not drive it all into the ground: it bursts out over it', () => {
    const chop = blood(many(wound({ way: { x: 0, y: -1, z: 0 } })));
    expect(mean(chop, (f) => Math.hypot(f.v.x, f.v.z))).toBeGreaterThan(1.2);
    expect(mean(chop, (f) => f.v.y)).toBeGreaterThan(-1.5);
  });

  it('leaves the wound over a moment, not all at once', () => {
    const all = blood(many(wound()));
    expect(new Set(all.map((f) => f.after)).size).toBeGreaterThan(10);
    expect(Math.max(...all.map((f) => f.after))).toBeLessThanOrEqual(BURST.cut.lasts);
  });

  it('a dry body gives dust and flakes of itself and no drop, a wet one bits only where it is said what it is made of', () => {
    const dry = many(wound({ matter: 'dry' }), true);
    expect(blood(dry)).toHaveLength(0);
    expect(dry.some((f) => f.sort === 'dust')).toBe(true);
    expect(dry.some((f) => f.sort === 'bit')).toBe(true);
    expect(many(wound()).some((f) => f.sort === 'bit')).toBe(false);
    expect(many(wound({ matter: 'chitin' })).some((f) => f.sort === 'bit')).toBe(true);
  });
});

const flat: CollisionWorld = { colliders: [], off: new Set(), ground: () => 0, contain: () => undefined };
const wall = (yaw = 0): CollisionWorld => ({ ...flat, colliders: [{ kind: 'obox', x: 0, z: 2, hx: 3, hz: 0.2, yaw, y0: 0, y1: 3 }] });
const dryLand = (): null => null;

describe('where a drop comes down (render/bloodFlight.ts)', () => {
  const at = { x: 0, y: 1.2, z: 0 };
  it('on level ground, by the fall', () => {
    const l = landing(at, { x: 1, y: 2, z: 0 }, () => 0, dryLand);
    expect(1.2 + 2 * l.t - 0.5 * FALLS * l.t * l.t).toBeCloseTo(0, 5);
    expect(l).toMatchObject({ on: 'ground', y: 0 });
    expect(l.x).toBeCloseTo(l.t, 5);
  });
  it('on the ground as it lies there, not as it lies under the wound', () => {
    const slope = (x: number): number => -0.4 * x;
    const l = landing(at, { x: 3, y: 1, z: 0 }, slope, dryLand);
    expect(Math.abs(l.y - slope(l.x))).toBeLessThan(0.12);
    expect(l.x).toBeGreaterThan(landing(at, { x: 3, y: 1, z: 0 }, () => 0, dryLand).x);
  });
  it('on the water that stands there', () => {
    expect(landing(at, { x: 1, y: 1, z: 0 }, () => -0.6, () => 0)).toMatchObject({ on: 'water', y: 0 });
  });
  it('on the wall it flies into, whichever way that faces', () => {
    for (const yaw of [0, 0.5, -0.5]) {
      const w = wall(yaw);
      const face = wallAhead(w, at, { x: 0, z: 1 })!;
      expect(face, `yaw ${yaw}`).toBeDefined();
      expect(face.nx).toBeCloseTo(-Math.sin(yaw), 2);
      expect(face.nz).toBeCloseTo(-Math.cos(yaw), 2);
      const l = landing(at, { x: 0, y: 1.5, z: 5 }, () => 0, dryLand, face);
      expect(l.on).toBe('wall');
      expect((l.x - face.x) * face.nx + (l.z - face.z) * face.nz).toBeCloseTo(0, 5);
      expect(l.y).toBeGreaterThan(0.2);
    }
    expect(landing(at, { x: 0, y: 0, z: 0.6 }, () => 0, dryLand, wallAhead(wall(), at, { x: 0, z: 1 })).on).toBe('ground'); // too slow to come so far
    expect(landing(at, { x: 0, y: 1.5, z: -5 }, () => 0, dryLand, wallAhead(wall(), at, { x: 0, z: 1 })).on).toBe('ground'); // the other way
  });
  it('and no wall is made of an edge, of a bank of earth, or of what is too far off', () => {
    expect(wallAhead({ ...flat, colliders: [{ kind: 'cylinder', x: 0, z: 1.5, radius: 0.12, y0: 0, y1: 3 }] }, at, { x: 0, z: 1 })).toBeUndefined();
    expect(wallAhead({ ...flat, ground: (_x, z) => (z > 1 ? (z - 1) * 3 : 0) }, at, { x: 0, z: 1 })).toBeUndefined();
    expect(wallAhead({ ...flat, colliders: [{ kind: 'obox', x: 0, z: 2 + GORE_FX.walls, hx: 3, hz: 0.2, yaw: 0, y0: 0, y1: 3 }] }, at, { x: 0, z: 1 })).toBeUndefined();
  });
});

/** A game with one creature in it, before him. */
function facing(creature: string): { g: Game; foe: Entity } {
  const g = createGame({ creature });
  const foe = [...g.ecs.c.actor.keys()].find((id) => id !== g.player.id && g.ecs.c.model.get(id) === `creature:${creature}`)!;
  place(g, g.player.id, 0, 0, 0);
  place(g, foe, 0, 1.4, Math.PI);
  return { g, foe };
}

type Laid = { m: BloodMark; time: number };
function seen(g: Game): { made: ParticleSpec[]; laid: Laid[]; blood: ReturnType<typeof createBlood>; cleared: () => number; run: (from: number, to: number) => void } {
  const [made, laid] = [[] as ParticleSpec[], [] as Laid[]];
  let cleared = 0;
  const fx = { spawn: (p: ParticleSpec) => void made.push(p), update: () => undefined, ground: () => 0 } as unknown as Particles;
  const pools = { lay: (m: BloodMark, time: number) => void laid.push({ m, time }), update: () => undefined, clearBlood: () => void cleared++ } as unknown as BloodPools;
  const b = createBlood(g, fx, pools);
  return {
    made, laid, blood: b, cleared: () => cleared,
    run(from, to) {
      for (let t = from; t <= to; t += 1 / 60) b.update(t);
    },
  };
}

describe('the blood in the game (render/blood.ts)', () => {
  afterEach(() => void (GORE_SETTING.on = true));

  it('every drop flies as one, keeps its own colour, and leaves its mark where and when it comes down', () => {
    const { g } = scriptedGame();
    const s = seen(g);
    s.blood.update(0);
    s.blood.drop({ x: 5, y: 1, z: 5 }, { x: 2, y: 1, z: 0 }, 'red', { size: 0.04, mark: 0.1 }, 0);
    expect(s.made).toHaveLength(1);
    expect(s.made[0]).toMatchObject({ shape: 'gout', own: true, gravity: FALLS });
    const falls = landing({ x: 5, y: 1, z: 5 }, { x: 2, y: 1, z: 0 }, () => 0, dryLand);
    s.run(0, falls.t - 0.05);
    expect(s.laid).toHaveLength(0);
    s.run(falls.t, falls.t + 0.1);
    expect(s.laid).toHaveLength(1);
    expect(s.laid[0].m).toMatchObject({ x: falls.x, z: falls.z, size: 0.1, wet: true, color: BLOOD.red });
    expect(s.laid[0].time).toBeCloseTo(falls.t, 5);
  });

  it('a hard blow leaves the ground beyond it spattered, the main splash of it the way it flew', () => {
    const { g } = scriptedGame();
    const s = seen(g);
    s.blood.burst(wound({ at: { x: 0, y: 1.2, z: 0 }, way: { x: 1, y: 0, z: 0 }, weight: 1, kill: true }), 'red', 0);
    s.run(0, 3);
    expect(s.laid.length).toBeGreaterThan(30);
    const main = s.laid.reduce((a, b) => (b.m.size > a.m.size ? b : a)).m;
    expect(main.size).toBeCloseTo(BURSTS.marks.main[1], 1);
    expect(main.x).toBeGreaterThan(0.5);
  });

  it('with the Gore setting off nothing is thrown, and what was in the air or laid is gone', () => {
    const { g, foe } = facing('deep_one');
    const s = seen(g);
    s.blood.burst(wound(), 'red', 0);
    GORE_SETTING.on = false;
    s.run(0, 3);
    expect(s.laid).toHaveLength(0);
    expect(s.cleared()).toBe(1);
    const before = s.made.length;
    s.blood.burst(wound(), 'red', 3);
    s.blood.drop({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, 'red', { size: 0.04, mark: 0.1 }, 3);
    g.events.emit('Hit', { attacker: g.player.id, target: foe, outcome: 'hit', damage: 30 });
    expect(s.made).toHaveLength(before);
    expect(bleedsNow(g, foe)).toBe(false);
    GORE_SETTING.on = true;
    expect(bleedsNow(g, foe)).toBe(true);
  });

  it('on the sea it lies on the water, wider, and is soon gone', () => {
    const { g } = scriptedGame();
    (g as { overworld: unknown }).overworld = {}; // (out of doors: render/wading.ts)
    const fx = { spawn: () => undefined, update: () => undefined, ground: () => WORLD.seaLevel - 0.5 } as unknown as Particles;
    const laid: BloodMark[] = [];
    const b = createBlood(g, fx, { lay: (m: BloodMark) => void laid.push(m), update: () => undefined, clearBlood: () => undefined } as unknown as BloodPools);
    b.drop({ x: 5, y: WORLD.seaLevel + 1, z: 5 }, { x: 0, y: 0, z: 0 }, 'red', { size: 0.04, mark: 0.1 }, 0);
    for (let t = 0; t < 2; t += 1 / 60) b.update(t);
    expect(laid).toHaveLength(1);
    expect(laid[0]).toMatchObject({ y: WORLD.seaLevel, kind: 0, size: 0.1 * BURSTS.water.wider, life: BURSTS.water.life });
  });

  it('a body drawn as its picture bleeds by the blow’s own word: the way it went, the more the harder; a guard, a dodge or a poison’s tick draws none', () => {
    const { g, foe } = facing('deep_one');
    const s = seen(g);
    const thrown = (e: { outcome: 'hit' | 'kill' | 'blocked' | 'dodged'; damage: number; lingering?: boolean }): ParticleSpec[] => {
      s.made.length = 0;
      g.events.emit('Hit', { attacker: g.player.id, target: foe, ...e });
      return [...s.made];
    };
    const [light, heavy] = [thrown({ outcome: 'hit', damage: 8 }), thrown({ outcome: 'kill', damage: 60 })];
    expect(light.length).toBeGreaterThan(0);
    expect(heavy.length).toBeGreaterThan(light.length);
    expect(heavy.filter((p) => p.shape === 'gout').reduce((a, p) => a + (p.vz ?? 0), 0)).toBeGreaterThan(0); // on, away from him
    expect(thrown({ outcome: 'blocked', damage: 0 })).toEqual([]);
    expect(thrown({ outcome: 'dodged', damage: 0 })).toEqual([]);
    expect(thrown({ outcome: 'hit', damage: 5, lingering: true })).toEqual([]);
  });

  it('what has no blood throws none, and shows a blow by its own light instead', () => {
    const none = Object.keys(GORE).find((id) => goreOf(id)[1] === 'none')!;
    const { g, foe } = facing(none);
    const s = seen(g);
    expect(bleedsNow(g, foe)).toBe(false);
    g.events.emit('Hit', { attacker: g.player.id, target: foe, outcome: 'kill', damage: 60 });
    s.blood.burst(wound(), 'none', 0);
    expect(s.made).toEqual([]);
  });
});
