/**
 * 2027-01-02: how the companies of the ground are looked for (world/herds.ts, world/wetLand.ts). It held the picture for up to three seconds by Innsmouth's shore: each place tried asked for the tide
 * in two hundred spots about it, over land where there is none for half a kilometre. Now what is known to be dry is not asked, the search goes on a little at a time, and it finds the very companies
 * that the whole of it found.
 */

import { afterAll, describe, expect, it, vi } from 'vitest';
import { HERDS } from '../src/data/herds';
import { REGIONS } from '../src/data/regions';
import { herdsIn, herdsJob, waterOver, type Herd } from '../src/world/herds';
import { marshIn } from '../src/world/marsh';
import { mayBeWet, mayHoldWater } from '../src/world/wetLand';
import { chunkOf, chunkRect, regionRect } from '../src/world/worldMap';

const rectOf = (id: string) => regionRect(REGIONS.find((q) => q.id === id)!);
/** The chunks of a part of a realm, its shore (or its farthest side) and what lies off it among them. */
function chunksOf(id: string): [cx: number, cz: number][] {
  const r = rectOf(id);
  const out: [number, number][] = [];
  const [x0, x1, z0, z1] = [chunkOf(r.x0), chunkOf(r.x1 - 1), chunkOf(r.z0), chunkOf(r.z1 - 1)];
  for (let cz = z0 - 1; cz <= z1 + 1; cz++) for (const cx of [x0 - 1, x0, x0 + 1, x0 + 4, x1 - 2, x1 - 1, x1, x1 + 1]) out.push([cx, cz]);
  return out;
}
/** All there is to a company, in words (but for the way back from each of its places to the company itself). */
const told = (h: Herd): string => JSON.stringify([h.rule.critter, h.region, h.x, h.y, h.z, h.seed, h.water, h.nests, h.line], (key, value: unknown) => (key === 'herd' ? undefined : value));

afterAll(() => {
  vi.doUnmock('../src/world/wetLand');
  vi.doUnmock('../src/world/terrain');
  vi.doUnmock('../src/world/wayClear');
  vi.resetModules();
});

describe('the search for the companies of the ground', () => {
  it('finds the very ones it finds where no piece of land is known to be dry', async () => {
    vi.resetModules();
    vi.doMock('../src/world/wetLand', () => ({ mayBeWet: () => true, mayHoldWater: () => true }));
    const plain = await import('../src/world/herds');
    expect(plain.herdsIn).not.toBe(herdsIn);
    let some = 0;
    for (const id of ['innsmouth', 'rlyeh', 'mountains', 'dunwich']) for (const [cx, cz] of chunksOf(id)) {
      const all = herdsIn(cx, cz);
      expect(all.map(told), `${id} ${cx},${cz}`).toEqual(plain.herdsIn(cx, cz).map(told));
      some += all.length;
    }
    expect(some).toBeGreaterThan(100);
  }, 300_000);

  it('land that is said to be dry is dry, in every realm that has companies and off its shores', () => {
    for (const id of Object.keys(HERDS)) {
      const r = rectOf(id);
      let [wet, dry] = [0, 0];
      for (let x = r.x0 - 90.3; x < r.x1 + 90; x += 5.7) for (let z = r.z0 - 90.1; z < r.z1 + 90; z += 5.3) {
        if (mayBeWet(x, z)) {
          wet++;
          continue;
        }
        dry++;
        expect(waterOver(x, z), `${id} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThanOrEqual(0);
      }
      expect(dry, id).toBeGreaterThan(wet); // (else nothing is spared)
    }
  }, 300_000);

  it('a piece of land that may be wet is one of which some of its points may be', () => {
    for (const id of ['innsmouth', 'rlyeh', 'dunwich']) for (const [cx, cz] of chunksOf(id)) {
      const r = chunkRect(cx, cz);
      let any = false;
      for (let x = r.x0 + 1; x < r.x1 && !any; x += 2) for (let z = r.z0 + 1; z < r.z1 && !any; z += 2) any = mayBeWet(x, z);
      if (any) expect(mayHoldWater(r), `${id} ${cx},${cz}`).toBe(true);
    }
  });

  let asked = 0; // (how often it is asked what nearly all of the time is spent on: the height of the ground, or whether a way is clear)
  /** All that a search asks, and the most of it in one step. */
  const costs = (job: Generator<void, unknown>): { all: number; most: number; steps: number } => {
    const out = { all: 0, most: 0, steps: 0 };
    for (let done: boolean | undefined = false; !done; out.steps++) {
      asked = 0;
      done = job.next().done;
      out.all += asked;
      out.most = Math.max(out.most, asked);
    }
    return out;
  };

  it('goes on a little at a time, and asks for hardly a height where the land is dry', async () => {
    const counted = async (wet: boolean): Promise<typeof import('../src/world/herds')> => {
      vi.resetModules();
      if (wet) vi.doMock('../src/world/wetLand', () => ({ mayBeWet: () => true, mayHoldWater: () => true }));
      else vi.doUnmock('../src/world/wetLand');
      vi.doMock('../src/world/terrain', async (original) => {
        const real = await original<typeof import('../src/world/terrain')>();
        return {
          ...real,
          surface: (x: number, z: number) => (asked++, real.surface(x, z)),
          strandAt: (x: number, z: number) => (asked++, real.strandAt(x, z)),
        };
      });
      return import('../src/world/herds');
    };
    const r = rectOf('innsmouth');
    const inland = [chunkOf(r.x0) + 3, chunkOf(r.z0) + 5] as const;
    const shore = [chunkOf(r.x1) - 1, chunkOf(r.z0) + 5] as const;
    const knows = await counted(false);
    const [dry, wet] = [costs(knows.grazedJob(...inland)), costs(knows.grazedJob(...shore))];
    expect(wet.steps).toBeGreaterThan(300);
    expect(wet.most, 'the shore: no step is more than a small part of it').toBeLessThan(wet.all / 100);
    expect(costs(knows.herdsJob(...shore)), 'and is done once').toEqual({ all: 0, most: 0, steps: 1 });
    const asks = await counted(true);
    const was = costs(asks.grazedJob(...inland));
    expect(was.all, 'as it was: each place asked two hundred times over').toBeGreaterThan(100_000);
    expect(dry.all, 'inland: nothing to look for').toBeLessThan(was.all / 50);
  }, 120_000);

  it('and so do those for the round of one that goes alone, and for the place where one comes to drink', async () => {
    const middle = (id: string): readonly [number, number] => {
      const r = rectOf(id);
      return [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
    };
    vi.resetModules();
    vi.doUnmock('../src/world/terrain');
    vi.doMock('../src/world/wayClear', async (original) => {
      const real = await original<typeof import('../src/world/wayClear')>();
      return { ...real, wayClear: (...way: Parameters<typeof real.wayClear>) => (asked++, real.wayClear(...way)) };
    });
    const { roundsJob } = await import('../src/world/rounds');
    const { drinkPlacesJob } = await import('../src/world/drinkPlaces');
    for (const job of [roundsJob(...middle('hub'), 200), drinkPlacesJob(...middle('dreamlands'), 200)]) {
      const c = costs(job);
      expect(c.all).toBeGreaterThan(500);
      expect(c.most, 'no step is more than a small part of it').toBeLessThan(c.all / 200);
    }
  }, 120_000);

  it('two searches at work on one piece of land come to the same companies, not to two of each', () => {
    const r = rectOf('rlyeh');
    let some = 0;
    for (let cz = chunkOf(r.z0) + 2; cz < chunkOf(r.z0) + 6; cz++) {
      const at = [chunkOf(r.x0) + 2, cz] as const; // (where no other test has looked)
      const [one, other] = [herdsJob(...at), herdsJob(...at)];
      for (let k = 0; k < 60; k++) one.next();
      let b = other.next();
      while (!b.done) b = other.next();
      let a = one.next();
      while (!a.done) a = one.next();
      expect(a.value).toBe(b.value);
      expect(herdsIn(...at)).toBe(b.value);
      some += b.value.length;
    }
    expect(some).toBeGreaterThan(0);
  });

  it('the pools of a marsh are the same whoever looked first', () => {
    const r = rectOf('dunwich');
    for (let cz = chunkOf(r.z0); cz < chunkOf(r.z0) + 6; cz++) expect(marshIn(chunkOf(r.x0) + 2, cz)).toBe(marshIn(chunkOf(r.x0) + 2, cz));
  });
});
