/**
 * 2027-01-01: the companies of the ground (data/herds.ts, world/herds.ts, render/herdLife.ts; docs/FAUNA_REALMS.md). Each keeps to ground that is what it
 * asks for, away from foes, sites and ways; what grows there is bitten down, so that it is seen; it feeds and strolls and keeps to its ground; somebody near is
 * seen by one and then by all; nearer, or at a shot, they are off together, through nothing that stands; and they come back once it is quiet.
 */

import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/core/geom';
import { CRITTERS } from '../src/data/fauna';
import { HERD_CLEAR, HERDS } from '../src/data/herds';
import { PLANTINGS } from '../src/data/plantings';
import { REGIONS } from '../src/data/regions';
import { FAUNA, HERD_LIFE, ROW_LIFE } from '../src/data/tuning';
import { birth, live, startle, type Life } from '../src/render/critterLife';
import { omenBy, tellOf } from '../src/render/forebodings';
import { companyOf, forebode, scare, type Company } from '../src/render/herdLife';
import { chunkContent } from '../src/world/chunks';
import { foothold, grazedIn, ground, herdsIn, waterOver, type Herd } from '../src/world/herds';
import { nestsOf } from '../src/world/haunts';
import { bandAt } from '../src/world/planting';
import { inDungeon, surface } from '../src/world/terrain';
import { sightClear, wayClear } from '../src/world/wayClear';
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
      if (!CRITTERS[rule.critter].pace) continue; // (one that keeps its place: below)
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
      const short = def.goes === 'dives' || def.goes === 'digs'; // (it goes no farther than the water, or its hole)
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
      if (!short) {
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
      expect(went.length, `${rule.critter}: one cry for all of them`).toBe(1); // (2027-01-02: most went without a sound; whose cry it is: tests/faunaAbout.test.ts)
      expect(c.all.every((l) => l.mode === 'flee'), rule.critter).toBe(true);
      expect(c.all, rule.critter).toContain(c.first);
    }
  });

  it('what ran or took wing is not there again before anybody\'s eyes, be it ever so quiet: only behind something, or too far off to be drawn', () => { // (2027-01-02)
    let [watched, hidden] = [0, 0];
    for (const id of realms) for (const rule of HERDS[id]!) {
      const def = CRITTERS[rule.critter];
      if (!def.startle || def.back || def.goes === 'shuts') continue;
      for (const h of some.get(id)!.filter((q) => q.rule === rule).slice(0, 6)) for (const mate of [false, true]) {
        const c = raise(h);
        let t = pass(c, 0, 1);
        startle(c.all[0]!, { x: h.x + 31, y: 0, z: h.z }, t);
        const me = { x: h.x + HERD_LIFE.backBeyond + 2, y: 0, z: h.z }; // (as near as they bear with, if they do not see him)
        const gone = new Set<Life>();
        for (let i = 0; i < 110 * 60; i++) {
          t += DT;
          for (const l of c.all) {
            live(l, DT, t, mate ? FAR : me, 0, mate ? me : undefined); // (or it is whoever came with him that stands there)
            if (l.mode === 'gone') gone.add(l);
            else if (gone.delete(l)) {
              hidden++;
              const d = Math.hypot(l.x - me.x, l.z - me.z);
              expect(d > (def.far ?? FAUNA.draw) || !sightClear(me.x, me.z, l.x, l.z), `${id}: ${rule.critter} ${d.toFixed(0)} m off`).toBe(true);
            }
          }
        }
        watched += [...gone].filter((l) => sightClear(me.x, me.z, l.nest.x, l.nest.z)).length;
        t = pass(c, t, 4, FAR);
        expect(c.all.every((l) => l.mode !== 'gone' && l.seen > 0.9), `${id}: ${rule.critter} back when nobody looks`).toBe(true);
      }
    }
    expect(watched, 'some stayed away for being looked at').toBeGreaterThan(20);
    expect(hidden, 'and some came back behind something').toBeGreaterThan(0);
  });

  it('one that does not stroll keeps its place, and does there what its kind does', () => {
    for (const id of realms) for (const rule of HERDS[id]!) {
      const def = CRITTERS[rule.critter];
      if (def.pace) continue;
      const c = raise(some.get(id)!.find((h) => h.rule === rule)!);
      const was = c.all.map((l) => ({ x: l.x, z: l.z }));
      pass(c, 0, 20, FAR, 0, (l, t) => void (t > 0.1 && expect(def.rests, rule.critter).toContain(l.act)));
      c.all.forEach((l, i) => expect(Math.hypot(l.x - was[i]!.x, l.z - was[i]!.z), rule.critter).toBe(0));
    }
  });

  it('bull-frogs sit at the brink of a pool, and go into it one after another, each with a splash at the place where it goes in', () => {
    const c = raise(some.get('dunwich')!.filter((h) => h.rule.critter === 'bullfrog').reduce((a, b) => (b.nests.length > a.nests.length ? b : a)));
    for (const l of c.all) expect(Math.abs(waterOver(l.x, l.z)), 'at the waterline').toBeLessThan(0.14);
    let t = pass(c, 0, 2);
    const first = c.all[0]!;
    const me = { x: first.x + (first.x - c.herd.x) * 0.3, y: first.y, z: first.z + (first.z - c.herd.z) * 0.3 };
    const [went, wet]: [Life[], number[]] = [[], []];
    t = pass(c, t, 14, me, 1.5, (l, now) => {
      if (!l.splash) return;
      l.splash = false;
      went.push(l);
      wet.push(now);
      expect(waterOver(l.leap!.to.x, l.leap!.to.z), 'into the water').toBeGreaterThan(0.02);
    });
    expect(went.length, 'once each').toBe(c.all.length);
    expect(new Set(went).size).toBe(c.all.length);
    expect(Math.max(...wet) - Math.min(...wet), 'one after another').toBeGreaterThan(0.8);
    expect(c.all.every((l) => l.mode === 'gone')).toBe(true);
  });

  it('a crab goes sideways, in starts, turns its claws to whoever comes, and is down its hole at the last', () => {
    for (const [id, kind] of [['innsmouth', 'crab'], ['rlyeh', 'crab_pale']] as const) {
      const c = raise(some.get(id)!.find((h) => h.rule.critter === kind)!);
      let [goes, stands, aside] = [0, 0, 0];
      const look = (l: Life): void => {
        const pace = Math.hypot(l.vx, l.vz);
        if (pace < 0.02) return void stands++;
        goes++;
        aside = Math.max(aside, Math.abs(Math.cos(Math.atan2(l.vx, l.vz) - l.face)));
      };
      let t = pass(c, 0, 60, FAR, 0, (l) => void (l.mode === 'move' && l.t > 0 && look(l)));
      expect(goes, kind).toBeGreaterThan(30);
      expect(stands, kind).toBeGreaterThan(30);
      expect(aside, `${kind}: never the way it faces`).toBeLessThan(1e-3);
      const out = c.all.reduce((a, b) => (Math.hypot(b.x - c.herd.x, b.z - c.herd.z) > Math.hypot(a.x - c.herd.x, a.z - c.herd.z) ? b : a)); // (come up to the outermost of them, to where it has seen him and not yet run)
      const [way, off] = [Math.atan2(out.x - c.herd.x, out.z - c.herd.z), (CRITTERS[kind].startle + CRITTERS[kind].watch!) / 2];
      const me = { x: out.x + Math.sin(way) * off, y: out.y, z: out.z + Math.cos(way) * off };
      t = pass(c, t, 2.5, me, 1.5);
      const up = c.all.filter((l) => l.act === 'alert');
      expect(up.length, kind).toBeGreaterThan(0);
      for (const l of up) expect(Math.cos(Math.atan2(me.x - l.x, me.z - l.z) - l.face), `${kind}: faces whoever it is`).toBeGreaterThan(0.9);
      const near = c.all.reduce((a, b) => (Math.hypot(b.x - me.x, b.z - me.z) < Math.hypot(a.x - me.x, a.z - me.z) ? b : a));
      let under = 0;
      pass(c, t, 9, { x: near.x + 0.8, y: near.y, z: near.z }, 1.5, (l) => void (under = Math.max(under, l.act === 'dig' ? l.through ?? 0 : 0)));
      expect(under, `${kind}: it digs`).toBeGreaterThan(0.9);
      expect(c.all.every((l) => l.mode === 'gone'), kind).toBe(true);
    }
  });

  it("the gardens' grazers lie in rows along the edges of the beds, each with the bed at its left, and go along it together and never turn", () => {
    const planting = PLANTINGS.yuggoth!;
    const across = (x: number, z: number): number => Math.abs(bandAt(planting, x, z, surface(x, z)) - 2 * Math.round(bandAt(planting, x, z, surface(x, z)) / 2)); // (0 in the middle of a runnel)
    const rows = some.get('yuggoth')!;
    expect(rows.length).toBeGreaterThan(4);
    for (const h of rows) {
      for (const n of h.nests) {
        const at = (d: number): number => across(n.x + Math.cos(n.yaw!) * d, n.z - Math.sin(n.yaw!) * d);
        expect(at(0), 'in the runnel').toBeLessThan(0.131);
        expect(at(0.3), 'and the bed at its left').toBeGreaterThan(at(0));
        expect(at(0.5)).toBeGreaterThan(0.131);
      }
      h.nests.slice(1).forEach((n, i) => expect(Math.hypot(n.x - h.nests[i]!.x, n.z - h.nests[i]!.z), 'one behind the other').toBeGreaterThan(0.5));
    }
    const c = raise(rows.reduce((p, q) => (q.nests.length > p.nests.length ? q : p)));
    const faces = c.all.map((l) => l.face);
    let most = 0;
    pass(c, 0, 240, FAR, 0, (l) => {
      most = Math.max(most, l.along! - l.nest.along!);
      expect(Math.cos(l.face - faces[c.all.indexOf(l)]!), 'never turns').toBeGreaterThan(0.6);
    });
    expect(Math.abs(most), 'they draw on by').toBeGreaterThan(0.05);
  });

  it('light shuts a row one after another from where it falls, and they open again when it has been dark for a while', () => {
    const c = raise(some.get('yuggoth')!.reduce((p, q) => (q.nests.length > p.nests.length ? q : p)));
    c.light = 3.5;
    let t = pass(c, 0, 3);
    const end = c.all[0]!;
    const me = { x: end.x + Math.cos(end.face) * 3, y: end.y, z: end.z - Math.sin(end.face) * 3 };
    const shut = new Map<Life, number>();
    t = pass(c, t, 6, me, 0, (l, now) => void (l.act === 'shut' && !shut.has(l) && shut.set(l, now)));
    expect(shut.size, 'all of them').toBe(c.all.length);
    const order = [...shut.keys()].map((l) => c.all.indexOf(l));
    expect(order.filter((k, i) => i > 0 && k < order[i - 1]! - 1).length, 'along the row').toBe(0);
    expect(Math.max(...shut.values()) - Math.min(...shut.values()), 'one after another').toBeGreaterThan(0.7);
    t = pass(c, t, 20, me);
    expect(c.all.every((l) => l.act === 'shut'), 'as long as the light is there').toBe(true);
    t = pass(c, t, 2, FAR);
    expect(c.all.every((l) => l.act === 'shut'), 'and a while').toBe(true);
    pass(c, t, 22, FAR);
    expect(c.all.every((l) => l.mode !== 'flee' && l.act !== 'shut'), 'open again').toBe(true);
  });

  it('a shot shuts a row for as long as the light does, and a fight for as long as it lasts, each of them once', () => { // (2027-01-02: they were open again after a second, and shut, and open)
    const c = raise(some.get('yuggoth')!.reduce((p, q) => (q.nests.length > p.nests.length ? q : p)));
    c.light = 0;
    const [cries, opened] = [new Map<Life, number>(), new Map<Life, number>()];
    const gun = { x: c.all[0]!.x + 9, y: c.all[0]!.y, z: c.all[0]!.z };
    /** `seconds` of it, something at `gun` that frightens them every so many seconds; whoever shuts, and whoever opens, is written down. */
    const go = (from: number, seconds: number, every = Infinity): number => {
      let t = from;
      for (let at = 0; at < seconds; at += DT) {
        t += DT;
        if (at % every < DT && every < Infinity) scare(c, gun, t);
        for (const l of c.all) {
          const was = l.act;
          if (live(l, DT, t, FAR, 0)) cries.set(l, (cries.get(l) ?? 0) + 1);
          if (l.act === 'open' && was !== 'open') opened.set(l, t);
        }
      }
      return t;
    };
    let t = go(0, 1);
    const shot = t;
    expect(scare(c, gun, t)).toBe(true);
    t = go(t, 20);
    expect([...cries.values()], 'each shuts once').toEqual(c.all.map(() => 1));
    expect(opened.size, 'and is open again').toBe(c.all.length);
    for (const at of opened.values()) expect(at - shot, 'not before the first of them would be').toBeGreaterThan(ROW_LIFE.holds[0]);
    expect(Math.max(...opened.values()) - shot).toBeLessThan(ROW_LIFE.holds[1] + 4);
    cries.clear();
    opened.clear();
    t = go(t, 30, 0.4); // (a foe that hunts beside them is looked at so often: render/fauna.ts)
    expect([...cries.values()], 'through all of a fight').toEqual(c.all.map(() => 1));
    expect(opened.size).toBe(0);
    go(t, 20);
    expect(opened.size, 'and open when it is over').toBe(c.all.length);
  });

  it('a seal wakes, looks, scratches and lies down again, and goes over the ice to its water when one comes too near', () => {
    const herds = some.get('mountains')!.filter((h) => h.rule.critter === 'seal');
    const c = raise(herds.reduce((p, q) => (q.nests.length > p.nests.length ? q : p)));
    for (const h of herds) for (const n of h.nests) expect(waterOver(n.x, n.z), 'on the ice').toBeLessThan(-0.05);
    const noses = herds.flatMap((h) => h.nests.map((n) => waterOver(n.x + Math.sin(n.yaw!) * 1.1, n.z + Math.cos(n.yaw!) * 1.1)));
    expect(noses.filter((d) => d > 0).length, 'and hardly one with its nose in the water').toBeLessThan(noses.length * 0.1);
    const did = new Set<string>();
    let t = pass(c, 0, 90, FAR, 0, (l) => void did.add(l.act ?? ''));
    expect([...did].sort()).toEqual(['sleep', 'wake']);
    const near = c.all[0]!;
    let wet = 0;
    t = pass(c, t, 26, { x: near.x + (near.x - c.herd.x) * 0.3, y: near.y, z: near.z + (near.z - c.herd.z) * 0.3 }, 1.5, (l) => {
      if (!l.splash) return;
      l.splash = false;
      wet++;
      expect(waterOver(l.leap!.to.x, l.leap!.to.z), 'into deep enough water').toBeGreaterThan(0.1);
    });
    expect(wet).toBe(c.all.length);
    expect(c.all.every((l) => l.mode === 'gone')).toBe(true);
  });

  it('of the deer most are does, with a young one or a buck among them, and one of them stamps before they go', () => {
    const herds = some.get('vermont')!.filter((h) => h.rule.critter === 'deer');
    for (const h of herds) expect(h.nests.filter((n) => n.critter === 'deer').length).toBeGreaterThanOrEqual(Math.ceil(h.nests.length / 3));
    expect(herds.some((h) => h.nests.some((n) => n.critter !== 'deer'))).toBe(true);
    const c = raise(herds[0]!);
    const stamped = new Set<Life>();
    const def = CRITTERS.deer;
    const far = c.herd.rule.spread + (def.startle + def.watch!) / 2;
    const near = c.all.reduce((a, b) => (b.x > a.x ? b : a));
    pass(c, pass(c, 0, 3), 7, { x: Math.max(near.x + def.startle + 4, c.herd.x + far - 4), y: near.y, z: near.z }, 1.5, (l) => void (l.act === 'stamp' && stamped.add(l)));
    expect(stamped.size).toBe(1);
    expect(c.all.every((l) => l.mode !== 'flee')).toBe(true);
  });

  it('the deer know of what comes over before it is there: every head is up and to that side, and they are off as it comes', () => {
    const c = raise(some.get('vermont')!.find((h) => h.rule.critter === 'deer')!);
    let t = pass(c, 0, 4);
    const start = t;
    const at = (now: number): V3 | null => (now > start + 30 ? null : { x: c.herd.x + 110 - (now - start) * 10, y: 20, z: c.herd.z });
    tellOf({ who: 'mi_go', at });
    const knows = c.herd.rule.knows!;
    let [up, went] = [0, 0];
    while (t < start + 30 && !went) {
      const omen = omenBy(c.herd.x, c.herd.z, knows, t);
      if (omen) forebode(c, omen.at, omen.off < omen.flees, t);
      if (c.all.some((l) => l.mode === 'flee')) went = t;
      if (!up && c.all.every((l) => l.act === 'alert' || l.act === 'stamp')) up = t;
      if (!went) t = pass(c, t, 0.4);
    }
    expect(up).toBeGreaterThan(0);
    expect(went).toBeGreaterThan(up + 2);
    expect(Math.hypot(at(went)!.x - c.herd.x, 0)).toBeGreaterThan(20);
    expect(omenBy(c.herd.x, c.herd.z, knows, start + 31)).toBeUndefined();
    expect(omenBy(c.herd.x, c.herd.z, [{ who: 'dark', hears: 500, flees: 1 }], start + 1)).toBeUndefined();
  });
});
