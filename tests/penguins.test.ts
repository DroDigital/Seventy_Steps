/** How the penguins live (render/wonders/penguinLife.ts and penguinWays.ts; docs/FAUNA_REALMS.md): in file, on their breasts down a slope, backs to a squall, and unafraid of a man. */

import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { PENGUINS } from '../src/data/wondersFaunaWing';
import { goes, newFile, type About, type Act, type File } from '../src/render/wonders/penguinLife';
import { lyingAt, mayGo, offDoors, roundAt, roundOf, seekRound, shunnedDoors, type Round } from '../src/render/wonders/penguinWays';
import { regionRect } from '../src/world/worldMap';
import { REGIONS } from '../src/data/regions';

const P = PENGUINS;
const DT = 1 / 30;
/** Snow that goes down to the east, over ten metres of it, by a fifth, and is flat elsewhere. */
const height = (x: number): number => -0.24 * Math.min(12, Math.max(0, x + 6));
const corners = Array.from({ length: 9 }, (_, k) => ({ x: Math.sin((k * Math.PI * 2) / 9) * 24, z: Math.cos((k * Math.PI * 2) / 9) * 24 }));
const round = roundOf(corners, height, [0.02, 9]);
const about = (o: Partial<About> = {}): About => ({
  me: { x: 500, y: 0, z: 0 }, peace: 1, gale: 0, wind: { x: 0, z: 1 }, blows: 1, may: () => true, room: () => ({ room: 9, x: 0, z: 0 }), clear: () => true, height, doors: () => 500, ...o,
});
const run = (f: File, seconds: number, a: About, rng: () => number, each?: (t: number) => void): void => {
  for (let t = 0; t < seconds; t += DT) {
    goes(f, DT, a, rng);
    each?.(t);
  }
};
/** No two of them in one place, and none of them anywhere at a leap. */
const whole = (f: File): (() => void) => {
  const was = new Map(f.birds.map((b) => [b, { x: b.x, z: b.z }]));
  return () => {
    for (const b of f.birds) {
      const p = was.get(b)!;
      expect(Math.hypot(b.x - p.x, b.z - p.z), `${b.n} ${b.mode} ${b.act}`).toBeLessThan(P.fastest * 1.5 * DT + 0.02);
      was.set(b, { x: b.x, z: b.z });
    }
  };
};

describe('the penguins', () => {
  it('go in file: the whole round of them, one behind the other, on their feet and on their breasts, and stand about', () => {
    const rng = createRng(5);
    const f = newFile(round, rng);
    const looked = whole(f);
    const acts = new Map<Act, number>();
    const from = f.lead;
    let [fastest, closest] = [0, 99];
    run(f, 420, about(), rng, () => {
      looked();
      for (const b of f.birds) {
        acts.set(b.act, (acts.get(b.act) ?? 0) + DT);
        fastest = Math.max(fastest, b.v);
        if (b.act === 'coast' || b.act === 'sled') expect(b.y).toBeCloseTo(height(b.x), 3);
      }
      const inLine = f.birds.filter((b) => b.mode === 'file');
      for (let k = 1; k < inLine.length; k++) closest = Math.min(closest, inLine[k - 1]!.s - inLine[k]!.s);
    });
    const all = [...acts.values()].reduce((a, b) => a + b, 0);
    for (const act of ['sit', 'call', 'walk', 'run', 'drop', 'coast', 'sled', 'rise'] as const) expect(acts.get(act) ?? 0, act).toBeGreaterThan(0);
    expect((acts.get('walk') ?? 0) / all).toBeGreaterThan(0.15);
    expect(f.lead - from).toBeGreaterThan(60);
    expect(fastest).toBeGreaterThan(1.5);
    expect(fastest).toBeLessThanOrEqual(P.fastest);
    expect(closest).toBeGreaterThan(0.15);
    if (process.env.SHOW) console.log([...acts].map(([k, v]) => `${k} ${((100 * v) / all).toFixed(1)}%`).join(', '), `round ${round.long.toFixed(0)} m, gone ${(f.lead - from).toFixed(0)} m, fastest ${fastest.toFixed(2)}, closest ${closest.toFixed(2)}`, round.lies);
  });
  it('turn their backs to a squall, and go on after it', () => {
    const rng = createRng(6);
    const f = newFile(round, rng);
    run(f, 5, about(), rng);
    const wind = { x: 0.6, z: 0.8 };
    run(f, 45, about({ gale: 0.9, wind, blows: 1.8 }), rng);
    const still = f.birds.filter((b) => b.act === 'huddle');
    expect(still.length).toBeGreaterThan(f.birds.length * 0.7);
    for (const b of still) expect(Math.sin(b.yaw) * wind.x + Math.cos(b.yaw) * wind.z).toBeGreaterThan(0.75);
    const [mx, mz] = [f.birds.reduce((s, b) => s + b.x, 0) / f.birds.length, f.birds.reduce((s, b) => s + b.z, 0) / f.birds.length];
    for (const b of still) expect(Math.hypot(b.x - mx, b.z - mz)).toBeLessThan(3.5);
    run(f, 40, about(), rng);
    expect(f.birds.filter((b) => b.mode === 'file').length).toBeGreaterThan(f.birds.length * 0.6);
  });
  it('come up to whoever stands there, look at him, and go back to the others', () => {
    const rng = createRng(7);
    const f = newFile(round, rng);
    const mid = f.birds[4]!;
    const me = { x: mid.x * 0.72, y: 0, z: mid.z * 0.72 };
    const a = about({ me });
    let [came, peered] = [99, 0];
    const looked = whole(f);
    run(f, 40, a, rng, () => {
      looked();
      for (const b of f.birds) if (b.mode === 'comes') {
        came = Math.min(came, Math.hypot(b.x - me.x, b.z - me.z));
        if (b.act === 'alert') peered += DT;
      }
    });
    expect(came).toBeGreaterThan(0.9);
    expect(came).toBeLessThan(P.comes[1] + 0.3);
    expect(peered).toBeGreaterThan(4);
    a.me = { x: 500, y: 0, z: 0 };
    run(f, 60, a, rng, looked);
    expect(f.birds.filter((b) => b.mode === 'comes').length).toBe(0);
    expect(f.birds.filter((b) => b.mode === 'file' || b.mode === 'stands').length).toBeGreaterThan(f.birds.length * 0.7);
  });
  it('do not go up to him by the doors of the city under the ice', () => {
    const rng = createRng(7);
    const f = newFile(round, rng);
    const mid = f.birds[4]!;
    const me = { x: mid.x * 0.72, y: 0, z: mid.z * 0.72 };
    run(f, 20, about({ me, doors: (x, z) => Math.hypot(x - me.x, z - me.z) }), rng, () => expect(f.birds.some((b) => b.mode === 'comes')).toBe(false));
  });
  it('run from one who runs at them, and are gone in a fight, and back long after it', () => {
    const rng = createRng(8);
    const f = newFile(round, rng);
    run(f, 2, about(), rng);
    const b = f.birds[3]!;
    const me = { x: b.x + 9, y: 0, z: b.z };
    const a = about({ me });
    let ran = false;
    run(f, 1.6, a, rng, () => {
      a.me = { ...a.me, x: a.me.x - 5.5 * DT };
      ran ||= f.birds.some((q) => q.mode === 'runs');
    });
    expect(ran).toBe(true);
    run(f, 14, about({ me, peace: 0 }), rng);
    expect(f.birds.every((q) => q.mode === 'gone' && q.seen === 0)).toBe(true);
    run(f, P.back[0] + 6, about({ me }), rng);
    expect(f.birds.every((q) => q.seen > 0.9)).toBe(true);
    for (const q of f.birds) expect(Math.hypot(q.x - me.x, q.z - me.z)).toBeGreaterThan(15);
  });
  it('have their rounds on the open snow, well away from the doors', () => {
    const region = REGIONS.find((r) => r.id === P.region)!;
    const r = regionRect(region);
    const all = shunnedDoors();
    expect(all.doors.length).toBeGreaterThan(0);
    const found: Round[] = [];
    let squares = 0;
    for (let i = Math.floor(r.x0 / P.every); i <= Math.floor(r.x1 / P.every); i++) for (let j = Math.floor(r.z0 / P.every); j <= Math.floor(r.z1 / P.every); j++) {
      squares++;
      const seek = seekRound(all, i, j);
      let q = seek.next();
      while (!q.done) q = seek.next();
      if (q.value) found.push(q.value);
    }
    if (process.env.SHOW) for (const q of found) console.log(`${(q.at.x - r.x0).toFixed(0)}, ${(q.at.z - r.z0).toFixed(0)}: ${q.long.toFixed(0)} m, ${q.lies.map((l) => `${l.down ? 'down' : 'flat'} ${(l.to - l.from).toFixed(0)}`).join(' ')}, door ${offDoors(all, q.at.x, q.at.z).toFixed(0)}`);
    if (process.env.SHOW) console.log(`${found.length} of ${squares} squares`, r);
    expect(found.length).toBeGreaterThan(4);
    for (const q of found) {
      for (let k = 0; k < q.x.length; k += 4) {
        expect(mayGo(all, q.x[k]!, q.z[k]!)).toBe(true);
        for (const d of all.doors) expect(Math.hypot(d.x - q.x[k]!, d.z - q.z[k]!)).toBeGreaterThan(P.doors);
      }
      expect(q.lies.length).toBeGreaterThan(0);
      const on = q.lies[0]!;
      expect(lyingAt(q, (on.from + on.to) / 2)?.on).toBe(on);
      const [a, b] = [roundAt(q, q.long - 0.01, 0, { x: 0, y: 0, z: 0, yaw: 0, grade: 0 }), roundAt(q, 0.01, 0, { x: 0, y: 0, z: 0, yaw: 0, grade: 0 })];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.1);
    }
  });
});
