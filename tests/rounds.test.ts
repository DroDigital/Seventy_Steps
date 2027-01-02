/**
 * 2027-01-01: those that keep a round (data/rounds.ts, world/rounds.ts, render/roundLife.ts; docs/FAUNA_REALMS.md). The places one knows are on ground that is what
 * its rule asks for, the ways between them lead through nothing, and are worn; it goes from place to place and stops at some; it has seen whoever comes, and looks;
 * nearer, it is off, and out of sight; and it is about again only where nobody sees it begin.
 */

import { describe, expect, it, vi } from 'vitest';
import { CRITTERS } from '../src/data/fauna';
import { REGIONS } from '../src/data/regions';
import { ROUNDS } from '../src/data/rounds';
import { ROUND_LIFE } from '../src/data/tuning';
import { birth, live, startle, type Life } from '../src/render/critterLife';
import { roverOf } from '../src/render/roundLife';
import { roundsBy, wornJob, type Round } from '../src/world/rounds';
import { fits } from '../src/world/herds';
import { standable, surface } from '../src/world/terrain';
import { sightClear, wayClear } from '../src/world/wayClear';
import { chunkOf, regionRect } from '../src/world/worldMap';

const DT = 1 / 60;
const FAR = { x: 1e5, y: 0, z: 1e5 };
const realms = Object.keys(ROUNDS);

/** Every round of a realm. */
function roundsOf(id: string): Round[] {
  const r = regionRect(REGIONS.find((q) => q.id === id)!);
  const out = new Set<Round>();
  for (let x = r.x0 + 40; x < r.x1; x += 80) for (let z = r.z0 + 40; z < r.z1; z += 80) for (const round of roundsBy(x, z, 80)) out.add(round);
  return [...out];
}
const some = new Map(realms.map((id) => [id, roundsOf(id)]));
const all = [...some.values()].flat();

const raise = (round: Round): Life => {
  const at = round.stops[0]!;
  const l = birth({ critter: round.rule.critter, x: at.x, y: at.y, z: at.z, seed: round.seed });
  return Object.assign(l, { rover: roverOf(round, l.rng), high: false, mode: 'gone' as const, wait: 0, seen: 0 });
};
const pass = (l: Life, from: number, seconds: number, me = FAR, pace = 0, each: (t: number) => void = () => {}): number => {
  let t = from;
  for (let i = 0; i < seconds * 60; i++) {
    t += DT;
    live(l, DT, t, me, pace);
    each(t);
  }
  return t;
};

describe('those that keep a round', () => {
  it('each realm that has one has rounds of it, on ground that is theirs', () => {
    for (const id of realms) {
      for (const rule of ROUNDS[id]!) expect(some.get(id)!.filter((r) => r.rule === rule).length, `${id}: ${rule.critter}`).toBeGreaterThan(1);
      for (const r of some.get(id)!) {
        expect(r.stops.length).toBeGreaterThanOrEqual(r.rule.stops[0]);
        expect(r.stops.length).toBeLessThanOrEqual(r.rule.stops[1]);
        for (const s of r.stops) {
          expect(standable(s.x, s.z)).toBe(true);
          expect(fits(s.x, s.z, id, r.rule.ground, 1), `${s.x}, ${s.z}`).not.toBeNull();
          expect(s.ways.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('the ways lead through nothing that stands, both ways, and hang together', () => {
    for (const r of all) {
      const seen = new Set([0]);
      for (const k of seen) for (const w of r.stops[k]!.ways) seen.add(w);
      expect(seen.size).toBe(r.stops.length);
      r.stops.forEach((a, k) => {
        for (const w of a.ways) {
          const b = r.stops[w]!;
          expect(b.ways).toContain(k);
          expect(wayClear(a.x, a.z, b.x, b.z)).toBe(true);
        }
      });
    }
  });

  it('what grows on the ways is worn down', () => {
    const r = all[0]!;
    const [a, b] = [r.stops[0]!, r.stops[r.stops[0]!.ways[0]!]!];
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    const job = wornJob(chunkOf(mid.x), chunkOf(mid.z));
    let step = job.next();
    while (!step.done) step = job.next();
    const near = step.value.filter((o) => Math.hypot(o.x - mid.x, o.z - mid.z) < 1.2);
    expect(near.length).toBeGreaterThan(0);
    expect(near.every((o) => o.tall === r.rule.worn)).toBe(true);
  });

  it('left to itself it goes from place to place, through nothing and on the ground, and stops to do this and that', () => {
    for (const r of all.slice(0, 3)) {
      const l = raise(r);
      const acts = new Set<string>();
      let [went, about, was] = [0, false, { x: l.x, z: l.z }];
      pass(l, 0, 240, FAR, 0, () => {
        if (l.mode === 'gone' || !about) { // (it begins at whichever place it likes)
          [about, was] = [l.mode !== 'gone', { x: l.x, z: l.z }];
          return;
        }
        expect(l.mode).not.toBe('flee');
        if (l.act) acts.add(l.act);
        const d = Math.hypot(l.x - was.x, l.z - was.z);
        expect(d).toBeLessThan(6);
        if (d < 0.5) return;
        expect(wayClear(was.x, was.z, l.x, l.z, 0.05), `${l.x}, ${l.z}`).toBe(true);
        expect(l.y).toBeCloseTo(surface(l.x, l.z), 1);
        went += d;
        was = { x: l.x, z: l.z };
      });
      expect(went).toBeGreaterThan(90);
      expect(acts.size).toBeGreaterThanOrEqual(3);
    }
  });

  it('it stands and looks at whoever comes, and is off as they come nearer, until they see it no more', () => {
    for (const r of all.slice(0, 4)) {
      const def = CRITTERS[r.rule.critter];
      const l = raise(r);
      let t = pass(l, 0, 12);
      const at = (d: number): typeof FAR => ({ x: l.x + Math.sin(l.face) * d, y: l.y, z: l.z + Math.cos(l.face) * d });
      let looked = false;
      t = pass(l, t, 1.2, at((def.startle + def.watch!) / 2), 1.5, () => void (looked ||= l.mode === 'rest' && /look|glance/.test(l.act ?? '')));
      expect(looked || l.mode === 'rest').toBe(true);
      const me = at(def.startle * 0.7);
      let [fled, past, was, last] = [false, 0, { x: l.x, z: l.z }, { x: l.x, z: l.z }];
      t = pass(l, t, (def.flight ?? 7) + 4, me, 1.5, () => {
        fled ||= l.mode === 'flee';
        if (l.mode === 'gone') return;
        last = l.seen > 0.3 ? { x: l.x, z: l.z } : last;
        const d = Math.hypot(l.x - was.x, l.z - was.z);
        past = Math.max(past, Math.hypot(l.x - me.x, l.z - me.z));
        if (d < 0.5) return;
        expect(wayClear(was.x, was.z, l.x, l.z, 0.05)).toBe(true);
        was = { x: l.x, z: l.z };
      });
      expect(fled).toBe(true);
      expect(past).toBeGreaterThan(def.startle);
      expect(!sightClear(me.x, me.z, last.x, last.z) || Math.hypot(last.x - me.x, last.z - me.z) > 20, 'never gone before their eyes').toBe(true);
      expect(l.mode === 'gone' || l.seen < 1 || !sightClear(me.x, me.z, l.x, l.z) || Math.hypot(l.x - me.x, l.z - me.z) > def.startle).toBe(true);
    }
  });

  it('it is about again only out of sight, or a good way off, of whoever is about', () => {
    for (const r of all.slice(0, 4)) for (const mate of [false, true]) { // (2027-01-02: or of whoever came with him)
      const l = raise(r);
      const t = pass(l, 0, 5);
      const me = { x: l.x + 3, y: l.y, z: l.z };
      startle(l, me, t);
      let gone = false;
      for (let now = t; now < t + 120; now += DT) {
        live(l, DT, now, mate ? FAR : me, 0, mate ? me : undefined);
        if (gone && l.mode !== 'gone') {
          const d = Math.hypot(l.x - me.x, l.z - me.z);
          expect(d).toBeGreaterThanOrEqual(ROUND_LIFE.back[0] - 1);
          expect(d >= ROUND_LIFE.back[1] - 1 || !sightClear(me.x, me.z, l.x, l.z)).toBe(true);
        }
        gone = l.mode === 'gone';
      }
    }
  });

  it('a shot sends it off', () => {
    const l = raise(all[0]!);
    const t = pass(l, 0, 5);
    expect(startle(l, { x: l.x + 20, y: 0, z: l.z }, t)).toBe(true);
    expect(l.mode).toBe('flee');
  });

  it('a shot as it looks back, in its flight, sends it on by the way it was going: it does not bark again, nor look back anew', () => { // (2027-01-02)
    let looked = 0;
    for (const r of all) for (const aside of [0, 1.6, 3.2, 4.8]) {
      const l = raise(r);
      let t = pass(l, 0, 6);
      if (l.mode === 'gone') continue;
      const me = { x: l.x + Math.sin(aside) * 8, y: l.y, z: l.z + Math.cos(aside) * 8 };
      startle(l, me, t);
      let glances = 0;
      for (let i = 0; i < 9 * 60; i++) {
        t += DT;
        const was = l.act;
        live(l, DT, t, me, 1);
        if (l.act !== was && l.act?.startsWith('glance')) glances++;
        if (!l.rover!.back) continue;
        const looks = l.t;
        expect(startle(l, me, t), 'no cry').toBe(false);
        if (looks < ROUND_LIFE.glimpse) expect(l.act?.startsWith('glance'), 'so long it looks').toBe(true);
        else if (looks > ROUND_LIFE.glimpse) expect([l.mode, l.act], 'and then it is off').toEqual(['flee', undefined]);
      }
      if (!glances) continue;
      expect(glances, 'once').toBe(1);
      looked++;
    }
    expect(looked).toBeGreaterThan(5);
  });

  it('but one that stands and looks at whoever it has seen is off at a shot', () => {
    let stood = 0;
    for (const r of all) {
      const def = CRITTERS[r.rule.critter];
      const l = raise(r);
      let t = pass(l, 0, 6);
      if (l.mode === 'gone') continue;
      const aside = l.face + 2.4; // (behind it: its head goes round, and none of the rest of it)
      const me = { x: l.x + Math.sin(aside) * (def.startle + 3), y: l.y, z: l.z + Math.cos(aside) * (def.startle + 3) };
      for (let i = 0; i < 3 * 60 && !l.act?.startsWith('glance'); i++) live(l, DT, (t += DT), me, 1.5);
      if (!l.act?.startsWith('glance')) continue;
      stood++;
      expect(startle(l, { x: l.x + 20, y: 0, z: l.z }, t)).toBe(true);
      expect(l.mode).toBe('flee');
    }
    expect(stood).toBeGreaterThan(2);
  });

  it('two searches at work on one square find the same round, not two: whoever keeps it is known by its being the same object', async () => { // (2027-01-02: a second fox was raised at the next border)
    vi.resetModules();
    const fresh = await import('../src/world/rounds');
    let some = 0;
    for (const [k, r] of all.entries()) { // (nobody has looked there yet: the worlds of these modules are new)
      const at = r.stops[0]!;
      const cut = fresh.roundsJob(at.x, at.z, 4);
      let step = cut.next();
      for (let i = (k * 37) % 200; i > 0 && !step.done; i--) step = cut.next(); // (it stops in the midst of a square)
      const whole = fresh.roundsBy(at.x, at.z, 4);
      while (!step.done) step = cut.next();
      const own = step.value;
      expect(own.length).toBe(whole.length);
      whole.forEach((q, i) => expect(own[i] === q, `${at.x.toFixed(0)}, ${at.z.toFixed(0)}`).toBe(true));
      some += whole.length;
    }
    expect(some).toBeGreaterThanOrEqual(all.length);
  });
});
