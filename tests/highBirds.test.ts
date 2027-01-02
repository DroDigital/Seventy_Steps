/** How the high birds of K'n-yan fly (render/wonders/highBirdLife.ts; docs/FAUNA_REALMS.md): far up, without a stroke, and with their wings in the wrong place as they turn. */

import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { HIGH_BIRDS } from '../src/data/wondersFaunaWing';
import { newHighFlock, wheel, wingsOf } from '../src/render/wonders/highBirdLife';

const H = HIGH_BIRDS;
const DT = 1 / 30;
const far = { x: 900, y: 0, z: 0 };

describe('the high birds', () => {
  it('wheel about their middle and never come down; a bird by their look till one lies over', () => {
    const rng = createRng(4);
    const f = newHighFlock({ x: 0, y: H.high[0], z: 0 }, rng);
    let [low, wide, wrong, right, steps] = [999, 0, 0, 0, 0];
    for (let t = 0; t < 240; t += DT) {
      wheel(f, DT, far, false, 1, 0, rng);
      for (const b of f.birds) {
        steps++;
        low = Math.min(low, b.y);
        if (t > 20) wide = Math.max(wide, Math.hypot(b.x, b.z));
        expect(Math.abs(b.bank)).toBeLessThanOrEqual(H.most + 1e-6);
        if (b.wrong > 0.8) wrong++;
        if (b.wrong < 0.2) right++;
      }
    }
    expect(low).toBeGreaterThan(H.high[0] - H.deep - 8);
    expect(wide).toBeLessThan(H.ring[1] * 1.6);
    expect(wrong / steps).toBeGreaterThan(0.03);
    expect(right / steps).toBeGreaterThan(0.4);
  });
  it('have them where a bird has, and where no bird has', () => {
    const b = newHighFlock(far, createRng(1)).birds[0]!;
    for (const [i, form] of H.forms.entries()) {
      b.form = i;
      b.wrong = 0;
      for (const v of [...wingsOf(b).roots.map((at) => at - H.bird), ...wingsOf(b).turns]) expect(v).toBeCloseTo(0, 6);
      b.wrong = 1;
      const w = wingsOf(b);
      for (const k of [0, 1] as const) expect(w.roots[k]).toBeCloseTo(form.roots[k], 6);
      expect(Math.max(Math.abs(w.roots[0] - H.bird), Math.abs(w.roots[1] - H.bird), Math.abs(w.turns[0]), Math.abs(w.turns[1]))).toBeGreaterThan(0.3);
    }
  });
  it('drift to whoever walks under them, not over him; and are up out of sight of a fight', () => {
    const rng = createRng(2);
    const f = newHighFlock({ x: 0, y: 120, z: 0 }, rng);
    const me = { x: 220, y: 0, z: 0 };
    for (let t = 0; t < 200; t += DT) wheel(f, DT, me, true, 1, 0, rng);
    expect(f.at.x).toBeGreaterThan(me.x - H.over - 3);
    expect(f.at.x).toBeLessThanOrEqual(me.x - H.over + 0.1);
    for (let t = 0; t < H.flees[1] + 1; t += DT) wheel(f, DT, me, true, 0, 0, rng);
    expect(f.up).toBe(1);
    for (let t = 0; t < 40; t += DT) wheel(f, DT, me, true, 1, 0, rng);
    expect(f.up).toBe(0);
  });
});
