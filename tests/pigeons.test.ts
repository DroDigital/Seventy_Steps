/**
 * 2027-01-01: the pigeons of Providence (data/wondersFaunaWing.ts, render/wonders/pigeonLife.ts, pigeonRoosts.ts; docs/FAUNA_REALMS.md). They sit in rows on what is drawn of its roofs,
 * and on none near the black church; a roof that goes up turns as one and comes down each to its own seat; and a flock over the church parts before its steeple and closes behind it.
 */

import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { REGIONS } from '../src/data/regions';
import { PIGEONS as P } from '../src/data/wondersFaunaWing';
import { bird, crossing, fly, goUp, restAll, type Bird, type Flock, type Roost } from '../src/render/wonders/pigeonLife';
import { roofsIn, roostOn, shunnedChurch } from '../src/render/wonders/pigeonRoosts';
import { surface } from '../src/world/terrain';
import { chunkOf, regionRect } from '../src/world/worldMap';

const DT = 1 / 60;
const church = shunnedChurch()!;
const r = regionRect(REGIONS.find((q) => q.id === P.region)!);
const roosts: Roost[] = [];
let asked = 0;
for (let cx = chunkOf(r.x0); cx < chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) for (const p of roofsIn(cx, cz, church.rooms)) {
  asked++;
  const roost = roostOn(p);
  if (roost) roosts.push(roost);
}

describe('the pigeons of Providence', () => {
  it('sit in rows high on its roofs, apart from one another, and on most of the roofs that were asked', () => {
    expect(roosts.length).toBeGreaterThan(12);
    expect(roosts.length).toBeGreaterThan(asked * 0.7);
    for (const { seats, birds } of roosts) {
      expect(birds.length).toBeGreaterThanOrEqual(P.row[0] - 2);
      for (const b of birds) expect(b.y - surface(b.x, b.z)).toBeGreaterThan(P.least - 1.5);
      seats.forEach((s, i) => seats.slice(i + 1).forEach((o) => expect(Math.hypot(s.x - o.x, s.y - o.y, s.z - o.z)).toBeGreaterThan(P.apart[0] - 1e-6)));
      const beside = birds.map((b) => Math.min(...birds.filter((o) => o !== b).map((o) => Math.hypot(b.x - o.x, b.z - o.z))));
      expect(beside.sort((a, b) => a - b)[Math.floor(beside.length / 2)]).toBeLessThan(0.9); // (a row, and not one here and one there)
    }
  });

  it('none sits on the black church, nor near it', () => {
    for (const { seats } of roosts) for (const s of seats) for (const room of church.rooms) expect(Math.hypot(s.x - room.x, s.z - room.z)).toBeGreaterThan(P.shunned.keeps - 8);
  });

  it('on the roof they shuffle along and bow, and none sits down on another', () => {
    const rng = createRng(5);
    const roost = roosts.find((q) => q.birds.length >= 7)!;
    const acts = new Set<string>();
    for (let t = 0; t < 240; t += DT) {
      restAll(roost, DT, rng);
      for (const b of roost.birds) acts.add(b.act);
    }
    for (const a of ['sit', 'alert', 'walk', 'bow']) expect(acts.has(a), a).toBe(true);
    for (const b of roost.birds) for (const o of roost.birds) if (o !== b) expect(Math.hypot(b.x - o.x, b.y - o.y, b.z - o.z)).toBeGreaterThan(0.1);
  });

  const pass = (f: Flock, seconds: number, each: (t: number) => void = () => {}): void => {
    const rng = createRng(11);
    for (let t = 0; t < seconds && !f.over; t += DT) {
      fly(f, DT, rng);
      each(t);
      for (const b of f.birds) expect(Number.isFinite(b.x + b.y + b.z + b.yaw + b.bank)).toBe(true);
    }
  };

  it('a roof goes up, all of it turns at once, and each comes down to a seat of its own on the other', () => {
    const rng = createRng(3);
    const from = roosts.filter((q) => q.birds.length >= 8)[1]!;
    const to = [...roosts].filter((q) => q !== from && q.seats.length - q.birds.length >= 5).sort((a, b) => Math.hypot(a.at.x - from.at.x, a.at.z - from.at.z) - Math.hypot(b.at.x - from.at.x, b.at.z - from.at.z))[0]!;
    const had = [...to.birds];
    const f = goUp(from, to, Math.min(from.birds.length, to.seats.length - to.birds.length), rng);
    const going = [...f.birds];
    let [turned, one, high, fastest] = [0, 0, 0, 0];
    pass(f, 90, (t) => {
      for (const b of f.birds) {
        high = Math.max(high, b.y - from.at.y);
        fastest = Math.max(fastest, Math.hypot(b.vx, b.vy, b.vz));
      }
      const air = f.birds.filter((b) => b.act === 'fly' && b.t > 2);
      if (t < 4 || air.length < 4 || Math.abs(f.lead.turning) < 0.5) return;
      turned++;
      const leans = air.filter((b) => Math.sign(b.bank) === -Math.sign(f.lead.turning)).length / air.length;
      if (leans > 0.85) one++;
    });
    expect(f.over).toBe(true);
    expect(going.every((b) => b.seat && to.birds.includes(b)), 'each is down').toBe(true);
    expect(new Set(to.birds.map((b) => b.seat)).size, 'each on its own seat').toBe(to.birds.length);
    expect(to.birds.length).toBe(had.length + going.length);
    expect(high).toBeGreaterThan(5);
    expect(fastest).toBeLessThan(P.speed * 2.2);
    expect(turned).toBeGreaterThan(60);
    expect(one / turned, 'they lean into their turns together').toBeGreaterThan(0.8);
  });

  it('over the church they part, on both sides of its steeple, and close again', () => {
    const rng = createRng(9);
    for (const yaw of [0.3, 2.1, 4.4]) {
      const c = church.at;
      const f = crossing(c, c.y, yaw, 26, rng, () => bird(null, c, rng));
      const aside = (b: Bird): number => (b.x - c.x) * Math.cos(yaw) - (b.z - c.z) * Math.sin(yaw);
      const wide = (): number => f.birds.reduce((m, b) => m + Math.abs(aside(b)), 0) / f.birds.length;
      let [nearest, left, right, before, after] = [Infinity, 0, 0, 0, 0];
      pass(f, 60, () => {
        const along = (f.middle.x - c.x) * Math.sin(yaw) + (f.middle.z - c.z) * Math.cos(yaw);
        for (const b of f.birds) nearest = Math.min(nearest, Math.hypot(b.x - c.x, b.z - c.z));
        if (Math.abs(along) < 1) [left, right] = [f.birds.filter((b) => aside(b) < 0).length, f.birds.filter((b) => aside(b) > 0).length];
        if (Math.abs(along + 75) < 1) before = wide();
        if (Math.abs(along - 75) < 1) after = wide();
      });
      expect(f.over).toBe(true);
      expect(nearest, 'none comes near the steeple').toBeGreaterThan(P.shunned.parts * 0.55);
      expect(Math.min(left, right), 'some to each side').toBeGreaterThan(5);
      expect(before).toBeLessThan(6);
      expect(after).toBeLessThan(6.5);
    }
  });
});
