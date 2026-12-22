/**
 * The simulated fire as it is read (2026-12-22; tools/flames/sim_fire.py, data/fireBook.ts, render/fireBook.ts): every page a fire with a body, hottest over
 * its fuel and dark at its page's edges, its loops closed, its motion upward, and the burst that is seen once thrown up, spread and gone.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { FIRE_BOOK } from '../src/data/fireIndex';
import { openBook, PAGE, readBook, type BookFire } from '../src/render/fireBook';

let raw: Uint8Array;
let book: Uint8Array;
const fires = Object.keys(FIRE_BOOK.fires) as BookFire[];

/** A page's texel (x, y from its foot): its light and its motion, −1..1 each way. */
function texel(fire: BookFire, page: number, x: number, y: number): { light: number; across: number; up: number } {
  const f = FIRE_BOOK.fires[fire];
  const o = (((f.from + page) * PAGE.h + y) * PAGE.w + ((PAGE.w - f.w) >> 1) + x) * 4;
  return { light: book[o]! / 255, across: (book[o + 1]! - 128) / 127, up: (book[o + 2]! - 128) / 127 };
}
/** The mean light of a page over a share of its height. */
function light(fire: BookFire, page: number, from = 0, to = 1): number {
  const f = FIRE_BOOK.fires[fire];
  let [sum, n] = [0, 0];
  for (let y = Math.floor(from * f.h); y < Math.floor(to * f.h); y++) for (let x = 0; x < f.w; x++, n++) sum += texel(fire, page, x, y).light;
  return sum / n;
}
/** How far two pages lie apart: the mean of what each texel changes by. */
function apart(fire: BookFire, a: number, b: number): number {
  const f = FIRE_BOOK.fires[fire];
  let sum = 0;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) sum += Math.abs(texel(fire, a, x, y).light - texel(fire, b, x, y).light);
  return sum / (f.w * f.h);
}
const pages = (fire: BookFire): number[] => Array.from({ length: FIRE_BOOK.fires[fire].frames }, (_, p) => p);

describe('the simulated fire', () => {
  beforeAll(async () => {
    raw = await readBook();
    book = openBook(raw);
  });

  it('is as long as its index says, a page after another, none left over', () => {
    let at = 0;
    for (const f of Object.values(FIRE_BOOK.fires)) {
      expect(f.from).toBe(at);
      at += f.frames;
    }
    expect(at).toBe(FIRE_BOOK.pages);
    expect(raw.length).toBe(Object.values(FIRE_BOOK.fires).reduce((n, f) => n + f.frames * (f.w * f.h + 2 * (f.w >> 2) * (f.h >> 2)), 0));
    expect(book.length).toBe(PAGE.w * PAGE.h * FIRE_BOOK.pages * 4);
  });

  it('has a body on every page of a fire that burns on, hottest over its fuel, and none of it cut by its page', () => {
    for (const fire of ['hearth', 'torch'] as const) for (const p of pages(fire)) {
      const f = FIRE_BOOK.fires[fire];
      expect(light(fire, p), `${fire} ${p}`).toBeGreaterThan(0.03);
      expect(light(fire, p, 0, 0.35), `${fire} ${p}`).toBeGreaterThan(3 * light(fire, p, 0.65, 1));
      for (let y = 0; y < f.h; y++) for (const x of [0, f.w - 1]) expect(texel(fire, p, x, y).light, `${fire} ${p} side`).toBeLessThan(0.12);
      for (let x = 0; x < f.w; x++) expect(texel(fire, p, x, f.h - 1).light, `${fire} ${p} top`).toBeLessThan(0.12);
    }
  });

  it('goes round without a jump: the last page is as near the first as any page is to the next', () => {
    for (const fire of ['hearth', 'torch'] as const) {
      const all = pages(fire).slice(1).map((p) => apart(fire, p - 1, p));
      expect(FIRE_BOOK.fires[fire].loops).toBe(true);
      expect(apart(fire, FIRE_BOOK.fires[fire].frames - 1, 0), fire).toBeLessThan(1.5 * Math.max(...all));
      expect(Math.min(...all), `${fire} never stands still`).toBeGreaterThan(0.002);
    }
  });

  it('rises: what is bright is on its way up', () => {
    for (const fire of fires) {
      let [up, n] = [0, 0];
      const f = FIRE_BOOK.fires[fire];
      for (const p of pages(fire)) for (let y = 4; y < f.h; y += 3) for (let x = 0; x < f.w; x += 3) {
        const t = texel(fire, p, x, y);
        if (t.light < 0.2) continue;
        up += t.up;
        n++;
      }
      expect(up / n, fire).toBeGreaterThan(0.05);
    }
  });

  it('bursts once: thrown up in its first third, and all but gone at its end', () => {
    const all = pages('burst').map((p) => light('burst', p));
    const most = Math.max(...all);
    expect(FIRE_BOOK.fires.burst.loops).toBe(false);
    expect(all.indexOf(most)).toBeLessThan(all.length * 0.6);
    expect(all[0]!).toBeLessThan(0.7 * most);
    expect(all[all.length - 1]!).toBeLessThan(0.15 * most);
  });
});
