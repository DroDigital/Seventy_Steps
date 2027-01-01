/**
 * 2027-01-01: the companies of the ground (data/herds.ts, world/herds.ts, render/herdLife.ts; docs/FAUNA_REALMS.md). Each keeps to ground that is what it
 * asks for, away from foes, sites and ways; what grows there is bitten down, so that it is seen; it feeds and strolls and keeps to its ground; somebody near is
 * seen by one and then by all; nearer, or at a shot, they are off together, through nothing that stands; and they come back once it is quiet.
 */

import { describe, expect, it } from 'vitest';
import { CRITTERS } from '../src/data/fauna';
import { HERD_CLEAR, HERDS } from '../src/data/herds';
import { REGIONS } from '../src/data/regions';
import { HERD_LIFE } from '../src/data/tuning';
import { birth, live, startle, type Life } from '../src/render/critterLife';
import { companyOf, type Company } from '../src/render/herdLife';
import { chunkContent } from '../src/world/chunks';
import { foothold, grazedIn, ground, herdsIn, waterOver, type Herd } from '../src/world/herds';
import { nestsOf } from '../src/world/haunts';
import { inDungeon, surface } from '../src/world/terrain';
import { wayClear } from '../src/world/wayClear';
import { chunkOf, regionRect } from '../src/world/worldMap';

const DT = 1 / 60;
const FAR = { x: 1e5, y: 0, z: 1e5 };

/** The companies of a part of a realm (the whole of one is a matter of minutes), by kind. */
function herdsOf(id: string): Herd[] {
  const r = regionRect(REGIONS.find((q) => q.id === id)!);
  const out: Herd[] = [];
  for (let cx = chunkOf(r.x0); cx < Math.min(chunkOf(r.x0) + 9, chunkOf(r.x1)); cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) out.push(...herdsIn(cx, cz));
  if (HERDS[id]!.some((rule) => rule.ground.depth)) for (let cx = chunkOf(r.x1) - 1; cx < chunkOf(r.x1) + 2; cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) out.push(...herdsIn(cx, cz)); // those that wade are in the shallows off the shore, past the border of the land
  return out;
}
const realms = Object.keys(HERDS);
const some = new Map(realms.map((id) => [id, herdsOf(id)]));
const raise = (herd: Herd): Company => {
  const company = companyOf(herd);
  company.all.push(...herd.nests.map((n) => ({ ...birth(n), company })));
  return company;
};
const pass = (c: Company, from: number, seconds: number, me = FAR, pace = 0, each: (l: Life, t: number) => void = () => {}): number => {
  let t = from;
  for (let i = 0; i < seconds * 60; i++) {
    t += DT;
    for (const l of c.all) {
      live(l, DT, t, me, pace);
      each(l, t);
    }
  }
  return t;
};

describe('the companies of the ground', () => {
  it('each realm that has a kind of them has companies of it, on ground that is theirs', () => {
    for (const id of realms) {
      for (const rule of HERDS[id]!) expect(some.get(id)!.filter((h) => h.rule === rule).length, `${id}: ${rule.critter}`).toBeGreaterThan(0);
      for (const h of some.get(id)!) {
        const where = `${id}: ${h.rule.critter} at ${h.x.toFixed(0)}, ${h.z.toFixed(0)}`;
        expect(h.nests.length, where).toBeGreaterThanOrEqual(h.rule.count[0]);
        expect(inDungeon(h.x, h.z), where).toBe(false);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of chunkContent(chunkOf(h.x) + i, chunkOf(h.z) + j).spawns) expect(Math.hypot(s.at.x - h.x, s.at.z - h.z), where).toBeGreaterThanOrEqual(HERD_CLEAR.post);
        for (const n of h.nests) {
          expect(foothold(n.x, n.z, h.rule.ground.depth), where).toBe(true);
          expect(Math.hypot(n.x - h.x, n.z - h.z), where).toBeLessThanOrEqual(h.rule.spread);
          if (h.rule.ground.depth) expect(waterOver(n.x, n.z), where).toBeLessThanOrEqual(h.rule.ground.depth[1]);
          else expect(waterOver(n.x, n.z), where).toBeLessThan(0);
        }
      }
    }
  });

  it('what grows where they feed is bitten down', () => {
    for (const id of realms) for (const h of some.get(id)!.slice(0, 20)) {
      if (h.rule.bitten === undefined) continue;
      const low = grazedIn(chunkOf(h.x), chunkOf(h.z)).find((o) => o.x === h.x && o.z === h.z);
      expect(low?.tall, id).toBe(h.rule.bitten);
      expect(low?.r, id).toBe(h.rule.spread);
    }
  });

  it('a cat or a rat of the ground has a place trodden for it in what grows; one on a roof has none', () => {
    const r = regionRect(REGIONS.find((q) => q.id === 'arkham')!);
    let [low, high] = [0, 0];
    for (let cx = chunkOf(r.x0); cx < chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) {
      const open = grazedIn(cx, cz);
      for (const n of nestsOf(cx, cz)) {
        const at = open.some((o) => o.x === n.x && o.z === n.z && o.tall <= 0.1);
        const ground = ['cat', 'rat'].includes(n.critter) && Math.abs(n.y - surface(n.x, n.z)) < 0.3;
        expect(at, `${n.critter} at ${n.x.toFixed(0)}, ${n.z.toFixed(0)}`).toBe(ground);
        if (ground) low++;
        else high++;
      }
    }
    expect(low).toBeGreaterThan(5);
    expect(high).toBeGreaterThan(5);
  });

  it('undisturbed they feed and stroll, each on their own ground and on the ground, and none walks through a thing that stands', () => {
    for (const id of realms) for (const rule of HERDS[id]!) {
      const c = raise(some.get(id)!.find((h) => h.rule === rule)!);
      let went = 0;
      const was = new Map(c.all.map((l) => [l, { x: l.x, z: l.z }]));
      const patient = CRITTERS[rule.critter].feeds; // (one that stands half a minute in one place is watched for longer)
      pass(c, 0, patient ? patient[1] * 6 : 70, FAR, 0, (l) => {
        const w = was.get(l)!;
        const d = Math.hypot(l.x - w.x, l.z - w.z);
        went += d;
        if (d > 0.6) {
          expect(wayClear(w.x, w.z, l.x, l.z), rule.critter).toBe(true);
          Object.assign(w, { x: l.x, z: l.z });
        } else went -= d;
        expect(Math.hypot(l.x - c.herd.x, l.z - c.herd.z), rule.critter).toBeLessThan(rule.spread + 0.6);
        if (l.mode === 'move') expect(l.y, rule.critter).toBeCloseTo(rule.ground.depth ? ground(l.x, l.z) : surface(l.x, l.z), 3);
        if (rule.ground.depth && l.mode !== 'gone') expect(waterOver(l.x, l.z), rule.critter).toBeLessThan(rule.ground.depth[1] + 0.05);
      });
      expect(went, rule.critter).toBeGreaterThan(1.5);
    }
  });

  it('whoever comes near is seen by one, then by all; nearer, they go, all one way, and are back when it is quiet', () => {
    for (const id of realms) for (const rule of HERDS[id]!) {
      const def = CRITTERS[rule.critter];
      if (!def.startle || def.goes === 'shuts') continue;
      const c = raise(some.get(id)!.find((h) => h.rule === rule && h.nests.length > 1) ?? some.get(id)!.find((h) => h.rule === rule)!);
      let t = pass(c, 0, 4);
      const near = c.all.reduce((a, b) => (Math.hypot(b.x - c.herd.x, b.z - c.herd.z) > Math.hypot(a.x - c.herd.x, a.z - c.herd.z) ? b : a));
      const out = Math.atan2(near.x - c.herd.x, near.z - c.herd.z);
      const at = (d: number): typeof FAR => ({ x: near.x + Math.sin(out) * d, y: near.y, z: near.z + Math.cos(out) * d });
      const ups: number[] = [];
      t = pass(c, t, 3, at(((def.watch ?? def.startle * 2) + def.startle) / 2), 1.5, (l, now) => void (l.act === 'alert' && !ups.includes(c.all.indexOf(l)) && ups.push(c.all.indexOf(l)) && expect(now).toBeGreaterThan(0)));
      expect(ups.length, `${rule.critter}: heads up`).toBe(c.all.length);
      const me = at(def.startle * 0.7);
      const off = (): number => c.all.reduce((sum, l) => sum + Math.hypot(l.x - me.x, l.z - me.z), 0) / c.all.length;
      const [before, was] = [off(), c.all.map((l) => ({ x: l.x, z: l.z }))];
      t = pass(c, t, Math.min(2, (def.flight ?? HERD_LIFE.flight) - 0.5), me, 1.5);
      if (def.goes !== 'dives') {
        expect(off(), `${rule.critter}: away`).toBeGreaterThan(before + 2);
        c.all.forEach((l, i) => expect(Math.hypot(l.x - was[i]!.x, l.z - was[i]!.z), `${rule.critter}: each of them`).toBeGreaterThan(3));
      }
      t = pass(c, t, Math.max(6, def.flight ?? 0), me); // (one that rows away low is in sight for longer)
      expect(c.all.every((l) => l.mode === 'gone' && l.seen === 0), `${rule.critter}: gone`).toBe(true);
      t = pass(c, t, 100, me);
      expect(c.all.every((l) => l.mode === 'gone'), `${rule.critter}: not back before one's eyes`).toBe(true);
      pass(c, t, 4, FAR);
      expect(c.all.every((l) => l.mode !== 'gone' && l.seen > 0.9), `${rule.critter}: back`).toBe(true);
    }
  });

  it('a shot sends the whole company off', () => {
    for (const id of realms) for (const rule of HERDS[id]!) {
      if (!CRITTERS[rule.critter].startle) continue;
      const c = raise(some.get(id)!.find((h) => h.rule === rule)!);
      const t = pass(c, 0, 3);
      const went = c.all.filter((l) => startle(l, { x: c.herd.x + 20, y: 0, z: c.herd.z }, t));
      expect(went.length, rule.critter).toBeLessThanOrEqual(1); // (one of them cries, if any)
      expect(c.all.every((l) => l.mode === 'flee'), rule.critter).toBe(true);
    }
  });
});
