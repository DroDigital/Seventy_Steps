/**
 * 2027-01-01: those that come out of a wood to drink (data/drinkers.ts, world/drinkPlaces.ts, render/drinkLife.ts; docs/FAUNA_REALMS.md). Each has a shore it can kneel
 * on with its lip at the water, a wood it is at home in, and a way between them through nothing that stands, trodden down; it comes, looks about, goes down, drinks,
 * gets up and goes home; her young one does as she does, and neither walks through the other; whoever comes near is looked at, and then it is off home in haste.
 */

import { describe, expect, it, vi } from 'vitest';
import { DRINKERS } from '../src/data/drinkers';
import { CRITTERS } from '../src/data/fauna';
import { LIFE_MODELS } from '../src/data/lifeModels';
import { REGIONS } from '../src/data/regions';
import { DRINK_LIFE } from '../src/data/tuning';
import { birth, live, startle, type Life } from '../src/render/critterLife';
import { comersTo, setThem } from '../src/render/drinkLife';
import { chunkContent } from '../src/world/chunks';
import { drinkPlacesBy, troddenJob, type DrinkPlace } from '../src/world/drinkPlaces';
import { waterOver } from '../src/world/herds';
import { roadsAbout } from '../src/world/plantSheet';
import { segmentDistance } from '../src/world/roads';
import { standable } from '../src/world/terrain';
import { sightClear, wayClear } from '../src/world/wayClear';
import { chunkOf, regionRect } from '../src/world/worldMap';

const DT = 1 / 60;
const FAR = { x: 1e5, y: 0, z: 1e5 };
const realms = Object.keys(DRINKERS);

/** Every place of a realm that one comes to. */
function placesOf(id: string): DrinkPlace[] {
  const r = regionRect(REGIONS.find((q) => q.id === id)!);
  const out = new Set<DrinkPlace>();
  for (let x = r.x0 + 32; x < r.x1; x += 64) for (let z = r.z0 + 32; z < r.z1; z += 64) for (const p of drinkPlacesBy(x, z, 46)) out.add(p);
  return [...out];
}
const some = new Map(realms.map((id) => [id, placesOf(id)]));
const all = [...some.values()].flat();

const come = (p: DrinkPlace, salt = 0): Life[] => {
  const nest = (critter: 'buopoth' | 'buopoth_young', seed: number) => ({ critter, x: p.x, y: p.brink.y, z: p.brink.z, seed: seed + salt });
  return comersTo(p, birth(nest(p.rule.critter as 'buopoth', p.seed)), p.beside ? birth(nest(p.rule.young as 'buopoth_young', p.seed + 1)) : undefined);
};
const at = (l: Life): string => l.drinker!.at;
const pass = (ls: readonly Life[], from: number, seconds: number, me: { x: number; y: number; z: number } = FAR, pace = 0, each: () => void = () => {}): number => {
  let t = from;
  for (let i = 0; i < seconds * 60; i++) {
    t += DT;
    for (const l of ls) live(l, DT, t, me, pace);
    each();
  }
  return t;
};
const off = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

describe('those that come out of a wood to drink', () => {
  it('each realm that has one has places for it, some of them for a mother and her young one', () => {
    for (const id of realms) {
      expect(some.get(id)!.length, id).toBeGreaterThan(8);
      expect(some.get(id)!.filter((p) => p.beside).length, id).toBeGreaterThan(1);
    }
  });

  it('it stands dry with its lip at the water, and its way leads through nothing into the wood, off the roads and far from any post', () => {
    for (const p of all) {
      const { rule } = p;
      for (const [b, scale] of [[p.brink, LIFE_MODELS[rule.critter]!.scale], ...(p.beside ? [[p.beside, LIFE_MODELS[rule.young]!.scale]] : [])] as [typeof p.brink, number][]) {
        expect(waterOver(b.x, b.z), `${b.x}, ${b.z}`).toBeLessThan(0);
        expect(waterOver(b.x + Math.sin(b.face) * rule.lip[0] * scale, b.z + Math.cos(b.face) * rule.lip[0] * scale)).toBeGreaterThan(0.02);
      }
      const end = p.way[p.way.length - 1]!;
      expect((p.way.length - 1) * 0.5).toBeGreaterThanOrEqual(rule.home[0] - 1);
      const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)];
      const near = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => chunkContent(cx + i, cz + j)));
      expect(near.flatMap((c) => c.props).filter((q) => (q.kind === 'tree' || q.kind === 'pine') && off(q, end) < rule.wood.within + 1).length).toBeGreaterThanOrEqual(rule.wood.trees);
      p.way.forEach((q, i) => {
        expect(standable(q.x, q.z)).toBe(true);
        if (i) expect(waterOver(q.x, q.z), `${p.x}, ${p.z}: ${i}`).toBeLessThan(0);
        if (i) expect(wayClear(p.way[i - 1]!.x, p.way[i - 1]!.z, q.x, q.z, rule.body * 0.6), `${p.x}, ${p.z}: ${i}`).toBe(true);
        for (const s of near.flatMap((c) => c.spawns)) expect(off(s.at, q)).toBeGreaterThan(rule.foe - 1.5);
        for (const s of roadsAbout(cx, cz)) expect(segmentDistance(q.x, q.z, s.a, s.b) - s.width / 2).toBeGreaterThan(rule.road - 1.5);
      });
    }
  });

  it('what grows on its way is trodden down', () => {
    const p = all[0]!;
    const job = troddenJob(chunkOf(p.x), chunkOf(p.z));
    let step = job.next();
    while (!step.done) step = job.next();
    for (const q of p.way.slice(0, 12)) expect(step.value.some((o) => off(o, q) < 1 && o.tall === p.rule.worn)).toBe(true);
  });

  it('left to itself it comes, looks about a long time, kneels, drinks, gets up and goes home, and comes again; her young one with her', () => {
    for (const p of all) {
      const ls = come(p);
      setThem(ls, 'comes', (p.way.length - 1) * 0.5 - 3);
      const did = ls.map(() => new Set<string>());
      let [looks, nearest] = [0, Infinity];
      const was = ls.map((l) => ({ x: l.x, z: l.z }));
      pass(ls, 0, 400, FAR, 0, () => {
        ls.forEach((l, i) => {
          did[i]!.add(at(l));
          if (at(l) === 'home') return void Object.assign(was[i]!, { x: l.x, z: l.z });
          expect(standable(l.x, l.z)).toBe(true);
          if (off(l, was[i]!) < 0.5) return;
          expect(wayClear(was[i]!.x, was[i]!.z, l.x, l.z, 0.2), `${p.x}, ${p.z}: ${l.nest.critter} ${at(l)}`).toBe(true);
          Object.assign(was[i]!, { x: l.x, z: l.z });
        });
        if (at(ls[0]!) === 'peers') looks += DT;
        if (ls[1] && ls.every((l) => l.seen > 0.3)) nearest = Math.min(nearest, off(ls[0]!, ls[1]));
      });
      for (const [i, d] of did.entries()) for (const what of ['comes', 'there', 'peers', 'kneels', 'drinks', 'rises', 'shakes', 'goes', 'home']) expect(d.has(what), `${p.x}, ${p.z}: ${i} ${what}`).toBe(true);
      expect(looks).toBeGreaterThan(DRINK_LIFE.peers[0]);
      if (ls[1]) expect(nearest, `${p.x}, ${p.z}`).toBeGreaterThan(1.1);
    }
  });

  it('whoever comes near is looked at, and it is off; it is never gone before their eyes', () => {
    for (const [n, p] of all.entries()) for (const begins of ['comes', 'drinks', 'peers'] as const) {
      const ls = come(p, n);
      setThem(ls, begins);
      const way = n * 2.4 + begins.length;
      const [s, c] = [Math.sin(way), Math.cos(way)];
      const me = { x: p.x + s * 70, y: 0, z: p.z + c * 70 };
      let [stared, least, last]: [boolean, number, { d: number; seen: boolean }] = [false, Infinity, { d: Infinity, seen: false }];
      pass(ls, 0, 60, me, 1.9, () => {
        const d = Math.max(9, off(me, p) - 1.9 * DT);
        [me.x, me.z] = [p.x + s * d, p.z + c * d];
        stared ||= at(ls[0]!) === 'caught' || (at(ls[0]!) === 'rises' && ls[0]!.drinker!.seen);
        if (at(ls[0]!) === 'flees') least = Math.min(least, off(ls[0]!, me));
        if (ls[0]!.seen > 0.3) last = { d: off(ls[0]!, me), seen: sightClear(me.x, me.z, ls[0]!.x, ls[0]!.z) };
      });
      expect(stared, `${p.x}, ${p.z} ${begins}`).toBe(true);
      expect(at(ls[0]!), `${p.x}, ${p.z} ${begins}`).toBe('home');
      expect(least, `${p.x}, ${p.z} ${begins}`).toBeGreaterThan(6); // (it does not run them down)
      expect(!last.seen || last.d > 14, `${p.x}, ${p.z} ${begins}: ${last.d}`).toBe(true);
    }
  });

  it('a shot sends it off at once, from its knees too; and one who stands still may come nearer', () => {
    const p = all.find((q) => q.beside)!;
    const ls = come(p);
    setThem(ls, 'drinks');
    let t = pass(ls, 0, 1);
    expect(startle(ls[0]!, { x: p.x + 20, y: 0, z: p.z }, t)).toBe(true);
    t = pass(ls, t, DRINK_LIFE.rises);
    expect(ls.map(at)).toEqual(['flees', 'flees']);
    const def = CRITTERS[p.rule.critter];
    setThem(ls, 'peers');
    const me = { x: p.x + Math.sin(p.brink.face) * def.watch! * 0.75, y: 0, z: p.z + Math.cos(p.brink.face) * def.watch! * 0.75 };
    pass(ls, t, 3, me, 0);
    expect(at(ls[0]!)).toBe('peers');
    pass(ls, t, 1, me, 1.9);
    expect(at(ls[0]!)).toBe('caught');
  });

  it('it does not set out while anybody stands by its way, whichever of the two it is', () => { // (2027-01-02: whoever came with the investigator was not reckoned with)
    const p = all[0]!;
    const by = p.way[Math.floor(p.way.length / 2)]!;
    for (const [me, other] of [[by, FAR], [FAR, by]] as const) {
      const l = come({ ...p, beside: null })[0]!;
      l.drinker!.at = 'home';
      Object.assign(l, { mode: 'gone', wait: 1, seen: 0 });
      for (let t = 0; t < 120; t += DT) {
        live(l, DT, t, me, 0, other);
        expect(at(l)).toBe('home');
      }
      for (let t = 120; t < 130 && at(l) === 'home'; t += DT) live(l, DT, t, FAR, 0, FAR);
      expect(at(l), 'and it comes when they have gone').toBe('comes');
    }
  });

  it('two searches at work on one pool find the same place, not two: the beasts that come to it are known by its being the same object', async () => { // (2027-01-02: a second mother and young one came to it, and stood in the first)
    vi.resetModules();
    const fresh = await import('../src/world/drinkPlaces');
    for (const [k, p] of all.entries()) { // (nobody has looked there yet: the worlds of these modules are new)
      const cut = fresh.drinkPlacesJob(p.x, p.z, 1);
      let step = cut.next();
      for (let i = (k * 61) % 400; i > 0 && !step.done; i--) step = cut.next(); // (it stops in the midst of a pool)
      const whole = fresh.drinkPlacesBy(p.x, p.z, 1);
      while (!step.done) step = cut.next();
      const own = step.value;
      expect(own.length, `${p.x}, ${p.z}`).toBe(1);
      expect(whole.length).toBe(1);
      expect(own[0] === whole[0], `${p.x}, ${p.z}`).toBe(true);
    }
  });
});
