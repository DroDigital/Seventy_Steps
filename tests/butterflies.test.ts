/** How the butterflies live (render/wonders/butterflyLife.ts; docs/FAUNA_REALMS.md): the mourning-cloaks as one thing, the white ones about whoever walks. */

import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { CLOAKS, WHITES } from '../src/data/wondersFaunaWing';
import type { Seat } from '../src/render/planting/seats';
import { breathOf, cloaks, flier, whites, type Company } from '../src/render/wonders/butterflyLife';

const rng = createRng(5);
const seat = (r: number): Seat => {
  const [a, d] = [rng() * Math.PI * 2, r * Math.sqrt(rng())];
  return { x: Math.cos(a) * d, y: 0.5 + rng() * 0.4, z: Math.sin(a) * d, nx: 0, ny: 1, nz: 0, sway: 0.05, wind: [0, 0, 0, 0], taken: false };
};
const company = (r: number, n: number): Company => {
  const seats = Array.from({ length: n * 2 }, () => seat(r));
  return { at: { x: 0, y: 0, z: 0 }, seats, fliers: seats.slice(0, n).map((s) => flier(s, 0, 0.2, rng)), to: 1, off: 110, up: 0 };
};
const far = { x: 60, y: 0, z: 0 };
const DT = 1 / 30;

describe('the mourning-cloaks', () => {
  const c = company(CLOAKS.about, 20);
  let t = 0;
  const pass = (s: number, me: typeof far, peace = 1, look?: () => void): void => {
    for (let k = 0; k < s / DT; k++) {
      t += DT;
      cloaks(c, DT, t, me, peace, 0, rng);
      look?.();
    }
  };
  it('open and shut all together, as if one thing breathed them, with their heads to the well', () => {
    pass(20, far);
    let [least, most] = [9, -9];
    pass(8, far, 1, () => {
      const wings = c.fliers.map((f) => f.fore);
      expect(Math.max(...wings) - Math.min(...wings)).toBeLessThan(0.05);
      [least, most] = [Math.min(least, wings[0]!), Math.max(most, wings[0]!)];
    });
    expect(least).toBeLessThan(0.3);
    expect(most).toBeGreaterThan(1.3);
    for (const f of c.fliers) expect(Math.abs(f.yaw - c.to)).toBeLessThan(0.4);
    expect(Math.abs(breathOf(3, 100) - breathOf(3, 104))).toBeLessThan(0.05); // (nobody sees the one before the other)
  });
  it('go up at a stroke when one comes among them, all of them, and come down again when he has gone', () => {
    pass(0.1, { x: 1, y: 0, z: 0 });
    pass(0.8, { x: 1, y: 0, z: 0 });
    expect(c.fliers.every((f) => f.act === 'up')).toBe(true);
    pass(3, { x: 1, y: 0, z: 0 });
    for (const f of c.fliers) {
      expect(f.y).toBeGreaterThan(1);
      expect(f.y).toBeLessThan(7);
      expect(Math.hypot(f.x, f.z)).toBeLessThan(9);
    }
    pass(40, far);
    expect(c.fliers.filter((f) => f.act === 'rest').length).toBe(c.fliers.length);
    for (const f of c.fliers) expect(Math.hypot(f.x - f.seat.x, f.y - f.seat.y, f.z - f.seat.z)).toBeLessThan(0.01);
    expect(new Set(c.fliers.map((f) => f.seat)).size).toBe(c.fliers.length); // (each has a place of its own)
  });
  it('are gone where there is a fight, and back when it is long over', () => {
    pass(3, far, 0);
    expect(c.fliers.every((f) => f.seen === 0)).toBe(true);
    pass(14, far, 1);
    expect(c.fliers.every((f) => f.act === 'rest' && f.seen > 0.5)).toBe(true);
  });
});

describe('the white ones', () => {
  it('sleep with their wings shut, go up about whoever walks through them, and come down behind him', () => {
    const c = company(WHITES.about, 40);
    let t = 0;
    for (; t < 6; t += DT) whites(c, DT, t, far, 0, 0, 1, 0, rng);
    expect(c.fliers.filter((f) => f.act === 'rest').length).toBeGreaterThan(30);
    expect(c.fliers.filter((f) => f.act === 'rest' && f.fore > 1.1).length).toBeGreaterThan(25);
    const me = { x: 0, y: 0, z: -9 };
    let most = 0;
    for (; me.z < 14; t += DT) { // he walks through the middle of them
      me.z += 2 * DT;
      whites(c, DT, t, me, 0, 2, 1, 0, rng);
      most = Math.max(most, c.fliers.filter((f) => f.act === 'up').length);
    }
    expect(most).toBeGreaterThan(8);
    for (let k = 0; k < 20 / DT; k++, t += DT) whites(c, DT, t, me, 0, 0, 1, 0, rng);
    expect(c.fliers.filter((f) => f.act === 'rest').length).toBeGreaterThan(32);
    for (const f of c.fliers) expect(Number.isFinite(f.x + f.y + f.z + f.fore + f.yaw)).toBe(true);
  });
});
