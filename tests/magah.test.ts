/** How the magah birds live (render/wonders/magahLife.ts; docs/FAUNA_REALMS.md): from bough to bough, singing one after another, their tails behind them. */

import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { MAGAH } from '../src/data/wondersFaunaWing';
import { feather, live, singer, trail, wayAt, type Bough, type Grove } from '../src/render/wonders/magahLife';

const rng = createRng(11);
const boughs: Bough[] = Array.from({ length: 7 }, (_, k) => ({ x: Math.cos(k * 0.9) * (6 + k), y: 2 + (k % 3) * 0.7, z: Math.sin(k * 0.9) * (6 + k), yaw: k }));
const grove = (): Grove => ({ at: { x: 0, y: 0, z: 0 }, boughs, birds: [0, 2, 4].map((k) => singer(boughs[k]!, rng)), next: 1, last: null });
const DT = 1 / 60;
const far = { x: 80, y: 0, z: 0 };
const low = (): number => MAGAH.low;

describe('the magah birds', () => {
  it('sing one after another, and go from bough to bough in low swings, two never on one', () => {
    const g = grove();
    const [sang, flew] = [new Set<unknown>(), new Set<unknown>()];
    let lowest = 99;
    for (let t = 0; t < 120; t += DT) {
      live(g, DT, far, 1, 0, rng, low);
      expect(g.birds.filter((b) => b.act === 'sing').length).toBeLessThan(2);
      for (const b of g.birds) {
        if (b.act === 'sing') sang.add(b);
        if (b.act === 'fly') {
          flew.add(b);
          lowest = Math.min(lowest, b.y);
          expect(Math.hypot(b.vx, b.vy, b.vz)).toBeLessThan(MAGAH.speed * 2.2);
        }
      }
      const on = g.birds.filter((b) => b.act !== 'fly' && b.act !== 'spring').map((b) => b.bough);
      expect(new Set(on).size).toBe(on.length);
    }
    expect(sang.size).toBe(3);
    expect(flew.size).toBe(3);
    expect(lowest).toBeGreaterThan(0.9);
    expect(lowest).toBeLessThan(2);
  });
  it('do not let him come under them, and are gone in a fight', () => {
    const g = grove();
    const b = g.birds[0]!;
    const under = { x: b.x + 1, y: 0, z: b.z };
    for (let t = 0; t < 0.3; t += DT) live(g, DT, under, 1, 0, rng, low);
    expect(b.act).toBe('fly');
    expect(Math.hypot(b.way!.to.x - under.x, b.way!.to.z - under.z)).toBeGreaterThan(MAGAH.shy);
    for (let t = 0; t < 8; t += DT) live(g, DT, far, 0, 0, rng, low);
    expect(g.birds.every((q) => q.seen === 0)).toBe(true);
    for (let t = 0; t < 25; t += DT) live(g, DT, far, 1, 0, rng, low);
    expect(g.birds.every((q) => q.seen > 0.9)).toBe(true);
  });
  it('carry a tail that hangs as they sit and streams behind them as they fly, and never stretches', () => {
    const f = feather();
    const still = { x: 0, y: 0, z: 0 };
    const back = { x: 0, y: -0.3, z: -0.95 };
    const long = 1.4;
    const end = (): readonly [number, number, number] => [f.now[f.now.length - 3]!, f.now[f.now.length - 2]!, f.now[f.now.length - 1]!];
    for (let t = 0; t < 6; t += DT) trail(f, still, back, long, still, DT);
    expect(end()[1]).toBeLessThan(-long * 0.55);
    const at = { x: 0, y: 0, z: 0 };
    for (let t = 0; t < 3; t += DT) {
      at.z += 5.4 * DT;
      trail(f, at, { x: 0, y: -0.1, z: -1 }, long, still, DT);
      let whole = 0;
      for (let i = 3; i < f.now.length; i += 3) whole += Math.hypot(f.now[i]! - f.now[i - 3]!, f.now[i + 1]! - f.now[i - 2]!, f.now[i + 2]! - f.now[i - 1]!);
      expect(whole).toBeCloseTo(long, 3);
    }
    expect(at.z - end()[2]).toBeGreaterThan(long * 0.75);
  });
  it('begin and end their way where it begins and ends', () => {
    const w = { from: { x: 0, y: 3, z: 0 }, to: { ...boughs[1]! }, long: 12, side: 0.1, low: 1.5, takes: 3 };
    const at = { x: 0, y: 0, z: 0 };
    wayAt(w, 0, at);
    expect(at).toMatchObject({ x: 0, y: 3, z: 0 });
    wayAt(w, 1, at);
    for (const k of ['x', 'y', 'z'] as const) expect(at[k]).toBeCloseTo(boughs[1]![k], 5);
  });
});
