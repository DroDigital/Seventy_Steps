import { ColliderDesc, type RigidBody } from '@dimforge/rapier3d';
import { describe, expect, it } from 'vitest';
import { createFallen, looseBody, type Fallen } from '../src/render/physics/fallen';
import { knockReader } from '../src/render/physics/knocks';
import { createRng } from '../src/core/rng';
import { field } from './dollBench';

const UP = { x: 0, y: 0, z: 0, w: 1 };

describe('the physics of the fallen (docs/IMPACT.md)', () => {
  it('lets a thing fall onto the game\'s own ground, sloping or level, and lie there', () => {
    for (const ground of [(x: number, z: number) => 3 + 0.12 * x - 0.08 * z + 0.05 * Math.sin(x * 2), () => 7]) {
      const f = createFallen(field(ground));
      const body = f.world.createRigidBody(looseBody({ x: 1, y: ground(1, 2) + 1.2, z: 2 }, { x: 0, y: 0, z: 0, w: 1 }));
      f.shape(ColliderDesc.cuboid(0.3, 0.1, 0.2).setDensity(600).setFriction(0.8), body);
      f.add({ bodies: [body], matter: 'wood', trunk: 0 });
      const read = knockReader();
      let heard = 0;
      for (let t = 0; t < 6; t += 1 / 60) (f.update(t), (heard += read(t).length));
      const p = body.translation();
      expect(p.y - ground(p.x, p.z)).toBeGreaterThan(0.05);
      expect(p.y - ground(p.x, p.z)).toBeLessThan(0.2);
      expect(heard).toBeGreaterThan(0);
      const v = body.linvel();
      expect(Math.hypot(v.x, v.y, v.z), JSON.stringify([v, body.angvel()])).toBeLessThan(0.02);
      expect([...f.things].every((t) => f.lies(t))).toBe(true);
    }
  });
  it('lets a heap of lumps lie on the floor, none of them sunk in it, and lets them go again', () => { // (put to sleep by hand, a third of them went on sinking)
    const rng = createRng(7);
    const rand = (a: number, b: number): number => a + rng() * (b - a);
    const f = createFallen(field());
    const lumps: { body: RigidBody; size: number }[] = [];
    for (let k = 0; k < 480; k++) {
      for (let i = 0; i < (k === 0 || k === 50 || k === 95 || k === 130 ? 14 : 0); i++) {
        const size = rand(0.02, 0.055);
        const body = f.world.createRigidBody(looseBody({ x: rand(-0.1, 0.1), y: 0.9, z: rand(-0.1, 0.1) }, UP).setLinvel(rand(-1, 1.5), rand(0.5, 2), rand(-1, 1)).setAngvel({ x: rand(-12, 12), y: rand(-12, 12), z: rand(-12, 12) }));
        f.shape(ColliderDesc.cuboid(size * 0.95, size * 0.6, size * 0.85).setDensity(1050).setFriction(0.9), body);
        f.add({ bodies: [body], matter: 'gobbet', soft: () => (body.translation().y < size * 1.6 ? 5 : 0) });
        lumps.push({ body, size });
      }
      f.update(k / 60);
    }
    expect(lumps.length).toBe(56);
    for (const { body, size } of lumps) expect(body.translation().y, `one of ${size.toFixed(3)} m`).toBeGreaterThan(size * 0.4);
    expect([...f.things].every((t) => f.lies(t))).toBe(true);
    const low = [...f.things].find((t) => t.bodies[0].translation().y < 0.05)!;
    f.rouse(low);
    expect(f.lies(low)).toBe(false);
    for (let k = 480; k < 700; k++) f.update(k / 60);
    expect(f.lies(low)).toBe(true);
    for (const { body, size } of lumps) expect(body.translation().y).toBeGreaterThan(size * 0.4);
  });
  it('is stopped by the game\'s walls', () => {
    const f = createFallen(field(() => 0, [{ kind: 'obox', x: 2, z: 0, hx: 0.2, hz: 3, yaw: 0, y0: 0, y1: 3 }]));
    const body = f.world.createRigidBody(looseBody({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }).setLinvel(9, 0, 0));
    f.shape(ColliderDesc.ball(0.1), body);
    f.add({ bodies: [body], matter: 'gobbet' });
    for (let t = 0; t < 3; t += 1 / 60) f.update(t);
    expect(body.translation().x).toBeLessThan(1.75);
  });

  const ball = (f: Fallen, x: number, y: number, r = 0.2): RigidBody => {
    const body = f.world.createRigidBody(looseBody({ x, y, z: 0 }, UP));
    f.shape(ColliderDesc.ball(r).setDensity(800).setFriction(0.9), body, 'own');
    return body;
  };
  const apart = (a: RigidBody, b: RigidBody): number => {
    const [p, q] = [a.translation(), b.translation()];
    return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
  };

  it('is asked what may pass through what: Rapier leaves that out unless it is given somewhere to put its events', () => {
    for (const passes of [true, false]) {
      const f = createFallen(field());
      const [a, b] = [ball(f, 0, 1), ball(f, 0.1, 1)];
      f.add({ bodies: [a, b], matter: 'flesh', passes: () => passes });
      for (let t = 0; t < 0.4; t += 1 / 60) f.update(t);
      if (passes) expect(apart(a, b)).toBeLessThan(0.12);
      else expect(apart(a, b)).toBeGreaterThan(0.3);
    }
  });
  it('lets two of the slain fall through one another, and the next lie on one that has come to rest; boards never pass', () => {
    const near = (jointed: boolean, later: number): number => { // the least there ever is between one falling and another dropped onto it `later`
      const f = createFallen(field());
      const under = ball(f, 0, 0.5);
      f.add({ bodies: [under], matter: 'flesh', jointed });
      let least = Infinity;
      let over: RigidBody | undefined;
      for (let t = 0; t < later + 2; t += 1 / 60) {
        if (!over && t >= later) {
          over = ball(f, 0.01, 1);
          over.setLinvel({ x: 0, y: -6, z: 0 }, true);
          f.add({ bodies: [over], matter: 'flesh', jointed });
        }
        f.update(t);
        if (over) least = Math.min(least, apart(under, over));
      }
      return least;
    };
    expect(near(true, 0)).toBeLessThan(0.15);
    expect(near(true, 3)).toBeGreaterThan(0.36);
    expect(near(false, 0)).toBeGreaterThan(0.36);
  });
});
