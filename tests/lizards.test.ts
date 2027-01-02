/**
 * 2027-01-01: the lizards of Pnakotus (render/warmStones.ts, render/baskLife.ts; docs/FAUNA_REALMS.md): they lie on the stones as they are drawn, on the faces that look to the light, in rows and all the one way;
 * whoever comes is looked at, and nearer they are over the edge and gone in the blink of an eye; and they come up again where they went when it has been quiet.
 */

import { describe, expect, it } from 'vitest';
import { LIGHT } from '../src/data/tuning';
import { BASK } from '../src/data/lifeTuning';
import { REGIONS } from '../src/data/regions';
import { birth, live, startle, type Life } from '../src/render/critterLife';
import { warmPlace } from '../src/render/warmStones';
import { nestsOf, type Nest } from '../src/world/haunts';
import type { Prop } from '../src/world/props';
import { surface } from '../src/world/terrain';
import { chunkOf, regionRect } from '../src/world/worldMap';

const DT = 1 / 60;
const FAR = { x: 1e5, y: 0, z: 1e5 };
const light = ((d: readonly number[]) => {
  const long = Math.hypot(...d);
  return { x: d[0]! / long, y: d[1]! / long, z: d[2]! / long };
})(LIGHT.nightMoonDir as readonly number[]);

const r = regionRect(REGIONS.find((q) => q.id === 'pnakotus')!);
const stones = new Map<Prop, Nest[]>();
let asked = 0;
for (let cx = chunkOf(r.x0); cx < chunkOf(r.x0) + 5; cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) for (const n of nestsOf(cx, cz)) {
  if (n.critter !== 'lizard') continue;
  asked++;
  const have = stones.get(n.on!) ?? [];
  const lies = warmPlace(n, 'pnakotus', have, light);
  if (lies) stones.set(n.on!, [...have, lies]);
}
const all = [...stones.values()].flat();

describe('the lizards on the warm stones', () => {
  it('there are some on many a stone, off the ground and within sight of it, each with somewhere to go', () => {
    expect(all.length).toBeGreaterThan(asked * 0.5);
    for (const n of all) {
      expect(n.y - surface(n.x, n.z)).toBeGreaterThan(BASK.up[0] - 1e-6);
      expect(Math.hypot(n.rises!.x, n.rises!.z)).toBeLessThanOrEqual(BASK.steep);
      for (const way of n.ways!) expect(way[way.length - 1]!.y, 'down behind the edge').toBeLessThan(way[way.length - 5]!.y);
    }
  });

  it('those of one stone lie beside one another, and all the one way', () => {
    for (const row of stones.values()) for (const n of row.slice(1)) {
      expect(Math.cos(n.yaw! - row[0]!.yaw!)).toBeGreaterThan(Math.cos(BASK.askew));
      const next = Math.min(...row.filter((o) => o !== n).map((o) => Math.hypot(o.x - n.x, o.y - n.y, o.z - n.z)));
      expect(next).toBeGreaterThanOrEqual(BASK.apart[0] - 1e-6);
    }
  });

  it('they do their push-ups, look at whoever comes, are gone in half a second, and come up again when it is quiet', () => {
    const row = [...stones.values()].reduce((a, b) => (b.length > a.length ? b : a)).map(birth);
    const pass = (from: number, seconds: number, me: typeof FAR, pace: number, each: (l: Life, t: number) => void = () => {}): number => {
      let t = from;
      for (let i = 0; i < seconds * 60; i++) {
        t += DT;
        for (const l of row) {
          live(l, DT, t, me, pace);
          each(l, t);
        }
      }
      return t;
    };
    const did = new Set<string>();
    let t = pass(0, 120, FAR, 0, (l) => void did.add(l.act ?? ''));
    expect([...did].filter(Boolean).sort()).toEqual(expect.arrayContaining(['bask', 'bob', 'cock']));
    const at = (d: number): typeof FAR => ({ x: row[0]!.nest.x + d, y: row[0]!.nest.y, z: row[0]!.nest.z });
    t = pass(t, 2, at(6), 1.5);
    expect(row.every((l) => l.act === 'alert' && l.mode === 'rest')).toBe(true);
    const gone = new Map<Life, number>();
    const began = t;
    t = pass(t, 3, at(2), 1.5, (l, now) => void (l.mode === 'gone' && !gone.has(l) && gone.set(l, now)));
    expect(gone.size).toBe(row.length);
    expect(Math.min(...gone.values()) - began).toBeLessThan(0.75);
    t = pass(t, 40, at(2), 0);
    expect(row.every((l) => l.mode === 'gone'), 'not before his eyes').toBe(true);
    pass(t, 45, FAR, 0);
    expect(row.every((l) => l.mode === 'rest' && Math.hypot(l.x - l.nest.x, l.z - l.nest.z) < 0.02)).toBe(true);
  });

  it('a shot sends them off', () => {
    const one = birth(all[0]!);
    expect(startle(one, { x: one.x + 9, y: one.y, z: one.z }, 1)).toBe(true);
    expect(one.mode).toBe('flee');
  });
});
