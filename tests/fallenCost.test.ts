/** What the fallen may cost a picture (docs/IMPACT.md, "What a fight costs"): not in milliseconds, which are the machine's, but in what is asked of the physics. Each of these was a cause of the lag of 2026-12-30. */

import { Collider, ColliderDesc, World, type RigidBody } from '@dimforge/rapier3d';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRng } from '../src/core/rng';
import { looseBody } from '../src/render/physics/fallen';
import { apart2, createLimbs } from '../src/render/physics/limbs';
import type { Collider as Wall } from '../src/world/colliders';
import { fell, field } from './dollBench';

const UP = { x: 0, y: 0, z: 0, w: 1 };
const chance = Math.random;
beforeEach(() => {
  const rng = createRng(11);
  Math.random = () => rng();
});
afterEach(() => {
  Math.random = chance;
  vi.restoreAllMocks();
});

/** Three of the slain, one on another, the last still falling. */
function heap(): ReturnType<typeof fell> {
  const one = fell('ghoul')!;
  one.step(4);
  const two = fell('cthulhu_cultist', 'idle', 0, undefined, one)!;
  two.step(4);
  const three = fell('deep_one', 'idle', 0, undefined, one)!;
  three.step(0.5);
  return three;
}

describe('what the fallen ask of the physics', () => {
  it('limbs are told apart by plain numbers: a heap comes to rest without one question of shapes', () => {
    const asks = [vi.spyOn(Collider.prototype, 'intersectsShape'), vi.spyOn(Collider.prototype, 'contactCollider')];
    const last = heap()!;
    last.step(5);
    expect(last.doll.still).toBe(true);
    for (const a of asks) expect(a).not.toHaveBeenCalled();
  }, 60000);

  it('and the numbers say what the physics says', () => {
    const f = heap()!.f;
    const [a, b, c] = [...f.things];
    const look = createLimbs().look();
    let [near, all] = [0, 0];
    for (const [s, t] of [[a, b], [b, c], [a, c]]) for (const p of s.bodies) for (const q of t.bodies) {
      const [i, j] = [p.collider(0), q.collider(0)]; // (each limb of these three is one capsule)
      const inside = i.intersectsShape(j.shape, j.translation(), j.rotation());
      if (look.touch(p, q, 0) !== inside) expect(Math.abs(i.contactCollider(j, 1)!.distance), 'they differ by no more than the physics errs by').toBeLessThan(0.01); // (told apart by a walk along both limbs: the numbers were right, and the physics 2 mm out)
      all++;
      if (inside) near++;
    }
    expect(all).toBeGreaterThan(900);
    expect(near).toBeGreaterThan(10);
  }, 60000);

  it('two segments: crossing, side by side, end to end, and points', () => {
    expect(apart2([-1, 0, 0, 1, 0, 0], 0, [0, 2, -1, 0, 2, 1], 0)).toBeCloseTo(4);
    expect(apart2([0, 0, 0, 4, 0, 0], 0, [1, 3, 0, 2, 3, 0], 0)).toBeCloseTo(9);
    expect(apart2([0, 0, 0, 1, 0, 0], 0, [3, 0, 0, 5, 0, 0], 0)).toBeCloseTo(4);
    expect(apart2([0, 0, 0, 0, 0, 0], 0, [0, 1, -1, 0, 1, 1], 0)).toBeCloseTo(1);
    expect(apart2([0, 1, -1, 0, 1, 1], 0, [0, 0, 5, 0, 0, 5], 0)).toBeCloseTo(17);
  });

  it('a lump of flesh lies on the ground and touches no body: each that did was reckoned in as many passes as a whole body is', () => {
    const rng = createRng(3);
    const r = fell('ghoul')!;
    r.step(4);
    const [x, , z] = r.doll.middle();
    const lumps: RigidBody[] = Array.from({ length: 12 }, () => {
      const body = r.f.world.createRigidBody(looseBody({ x: x + rng() * 0.3 - 0.15, y: 1, z: z + rng() * 0.3 - 0.15 }, UP));
      r.f.shape(ColliderDesc.cuboid(0.03, 0.02, 0.025).setDensity(1050).setFriction(0.9), body, 'lump');
      r.f.add({ bodies: [body], matter: 'gobbet', lump: true });
      return body;
    });
    let met = 0;
    r.step(3, () => {
      for (const b of lumps) r.f.world.contactPairsWith(b.collider(0), (o) => { if (o.parent()) met++; });
    });
    expect(met).toBe(0);
    for (const b of lumps) expect(b.translation().y).toBeLessThan(0.06);
    for (const b of lumps) expect(b.translation().y).toBeGreaterThan(0.01);
    expect(r.doll.still, 'and it wakes nothing').toBe(true);
  }, 60000);

  it('a look about it asks the world once for all its limbs, and lays out every wall that is near one of them', () => {
    const rng = createRng(5);
    const at = (): [number, number] => { // (not where it stands: a body born in a wall is thrown out of it at 70 m/s)
      const [x, z] = [rng() * 24 - 12, rng() * 24 - 12];
      return Math.hypot(x, z) > 2.2 ? [x, z] : at();
    };
    const town: Wall[] = Array.from({ length: 1800 }, (_, i): Wall => {
      const [x, z] = at();
      const [y0, y1] = [rng() * 5, 5 + rng()]; // (some hang over its head: those are not near)
      if (i % 3 === 0) return { kind: 'cylinder', x, z, radius: 0.1 + rng() * 0.4, y0, y1 };
      if (i % 3 === 1) return { kind: 'obox', x, z, hx: 0.1 + rng(), hz: 0.1, yaw: rng() * 6, y0, y1 };
      return { kind: 'box', min: { x: x - 0.1 - rng(), y: y0, z: z - 0.1 }, max: { x: x + 0.1 + rng(), y: y1, z: z + 0.1 } };
    });
    const g = field();
    const near = vi.fn((_x0: number, _z0: number, _x1: number, _z1: number) => town);
    g.world.near = near;
    const r = fell('ghoul', 'idle', 0, g)!;
    const name = (x: number, z: number): string => `${x.toFixed(3)} ${z.toFixed(3)}`;
    const middle = (c: Wall): string => (c.kind === 'box' ? name((c.min.x + c.max.x) / 2, (c.min.z + c.max.z) / 2) : name(c.x, c.z));
    let [looks, found] = [0, 0];
    for (let i = 0; i < 90; i++) {
      const feels = [...r.f.things].flatMap((t) => t.bodies.filter((b, k) => !b.isSleeping() || k === t.trunk).map((b) => {
        const [p, v] = [b.translation(), b.linvel()];
        return { x: p.x, y: p.y, z: p.z, far: 1.2 + 0.2 * Math.hypot(v.x, v.z) };
      }));
      near.mockClear();
      r.f.update((r.clock.now += 1 / 60));
      if (!near.mock.calls.length) continue;
      looks++;
      expect(near).toHaveBeenCalledTimes(1);
      const want = town.filter((c) => feels.some(({ x, y, z, far }) => (c.kind === 'box'
        ? x > c.min.x - far && x < c.max.x + far && z > c.min.z - far && z < c.max.z + far && y > c.min.y - far && y < c.max.y + far
        : y > c.y0 - far && y < c.y1 + far && Math.hypot(x - c.x, z - c.z) < far + (c.kind === 'cylinder' ? c.radius : Math.hypot(c.hx, c.hz)))));
      const laid: string[] = [];
      r.f.world.forEachCollider((c) => { if (!c.parent() && c.translation().y > 0) laid.push(name(c.translation().x, c.translation().z)); }); // (what is under 0 is the ground)
      expect(laid.sort()).toEqual(want.map(middle).sort());
      found = Math.max(found, want.length);
    }
    expect(looks).toBeGreaterThan(8);
    expect(found, 'walls near it').toBeGreaterThan(5);
  });

  it('and the dead of two fights far apart are looked about one by one: the land between them is not asked for, which would all have to be made', () => {
    const g = field();
    const post = (x: number, z: number): Wall => ({ kind: 'cylinder', x, z, radius: 0.2, y0: 0, y1: 3 });
    const town = [post(0.9, 0), post(1500, 0), post(3000.9, 2000)];
    const near = vi.fn((x0: number, z0: number, x1: number, z1: number) => town.filter((c) => c.kind === 'cylinder' && c.x > x0 - 1 && c.x < x1 + 1 && c.z > z0 - 1 && c.z < z1 + 1));
    g.world.near = near;
    const r = fell('ghoul', 'idle', 0, g)!;
    for (const [x, z] of [[3000, 2000], [3001, 2001]]) { // two staves of a cask, in another town
      const body = r.f.world.createRigidBody(looseBody({ x, y: 1, z }, UP));
      r.f.shape(ColliderDesc.cuboid(0.1, 0.1, 0.4).setDensity(600), body);
      r.f.add({ bodies: [body], matter: 'wood' });
    }
    near.mockClear();
    r.step(0.2);
    for (const [x0, z0, x1, z1] of near.mock.calls) expect(Math.max(x1 - x0, z1 - z0)).toBeLessThan(30);
    const laid: number[] = [];
    r.f.world.forEachCollider((c) => { if (!c.parent() && c.translation().y > 0) laid.push(Math.round(c.translation().x)); });
    expect(laid.sort((p, q) => p - q), 'the post by each of them').toEqual([1, 3001]);
  });

  it('a picture takes one step, and two if it is slower than thirty a second: more would make a slow one slower still', () => {
    const r = fell('ghoul')!;
    const steps = vi.spyOn(World.prototype, 'step');
    for (const [rate, a] of [[1000, 1], [360, 1], [144, 1], [60, 1], [50, 1], [30, 1], [24, 2], [12, 2], [2, 2]]) {
      steps.mockClear();
      for (let i = 0; i < 10; i++) r.f.update((r.clock.now += 1 / rate));
      expect(steps.mock.calls.length, `at ${rate} pictures a second`).toBe(10 * a);
      expect(r.f.world.timestep, `at ${rate} pictures a second`).toBeCloseTo(Math.min(1 / rate / a, 1 / 30), 5);
    }
  });
});
