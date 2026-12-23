import { describe, expect, it } from 'vitest';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { covered, stepAt } from '../src/systems/travel';

describe('how a move carries him (systems/travel.ts)', () => {
  it('covers the whole of its distance over its window and none outside it, eased or not', () => {
    for (const weapon of WEAPON_IDS) {
      for (const [move, def] of Object.entries(armedMoves(weapon))) {
        if (!def.motion) continue;
        const steps = Array.from({ length: def.frames }, (_, f) => stepAt(def.motion!, f));
        const what = `${weapon} ${move}`;
        expect(steps.reduce((a, b) => a + b, 0), what).toBeCloseTo(def.motion.distance, 6);
        steps.forEach((s, f) => (f < def.motion!.window[0] || f >= def.motion!.window[1] ? expect(s, `${what} @${f}`).toBe(0) : expect(s, `${what} @${f}`).toBeGreaterThan(0)));
      }
    }
  });

  it('goes evenly where it says nothing of it, and otherwise gathers, holds and settles with no jump in his pace', () => {
    const even = { window: [2, 12] as const, distance: 1 };
    for (let f = 2; f < 12; f++) expect(stepAt(even, f)).toBeCloseTo(0.1, 9);
    for (const ease of [[0.3, 0.5], [0.08, 0.5], [0.5, 0.5], [0.16, 0.42]] as const) {
      const n = 4000;
      const pace = Array.from({ length: n }, (_, i) => (covered((i + 1) / n, ease) - covered(i / n, ease)) * n);
      const top = Math.max(...pace);
      expect(top).toBeCloseTo(1 / (1 - (ease[0] + ease[1]) / 2), 2);
      expect(pace[0]).toBeLessThan(0.01 * top);
      expect(pace[n - 1]).toBeLessThan(0.01 * top);
      for (let i = 1; i < n; i++) expect(Math.abs(pace[i] - pace[i - 1])).toBeLessThan((1.01 * top) / (n * Math.min(...ease)));
      expect(covered(0, ease)).toBe(0);
      expect(covered(1, ease)).toBe(1);
    }
  });

  it('gathers every blow and dodge of his, and carries no short step faster than a man can throw himself', () => {
    for (const weapon of WEAPON_IDS) {
      for (const [move, def] of Object.entries(armedMoves(weapon))) {
        if (!def.motion || !(def.hit || /roll|backstep/.test(move))) continue;
        expect(def.motion.ease, `${weapon} ${move}`).toBeDefined();
        const top = Math.max(...Array.from({ length: def.frames }, (_, f) => stepAt(def.motion!, f)));
        expect(top * 60, `${weapon} ${move}: metres a second`).toBeLessThan(def.motion.distance > 2 ? 17 : 10);
      }
    }
  });
});
