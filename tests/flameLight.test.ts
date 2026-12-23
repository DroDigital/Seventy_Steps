import { describe, expect, it } from 'vitest';
import { dance, warmth, wavering } from '../src/render/flameLight';

const SECONDS = 60;
const FPS = 60;
const run = (seed: number, amount: number): number[] => Array.from({ length: SECONDS * FPS }, (_, i) => wavering(seed, 400 + i / FPS, amount));
const mean = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0) / l.length;

/** How a flame's light moves (2026-12-22: it was two sines, the same swell over and over). */
describe('the light of a flame', () => {
  it('holds about its own strength, never leaps, and is never quite still', () => {
    for (const seed of [0.03, 0.41, 0.77]) {
      const w = run(seed, 0.2);
      expect(mean(w)).toBeGreaterThan(0.93);
      expect(mean(w)).toBeLessThan(1.05);
      expect(Math.min(...w)).toBeGreaterThan(0.55);
      expect(Math.max(...w)).toBeLessThan(1.22);
      const steps = w.slice(1).map((v, i) => Math.abs(v - w[i]));
      expect(Math.max(...steps), 'a leap from one frame to the next').toBeLessThan(0.05);
      const seconds = Array.from({ length: SECONDS }, (_, s) => w.slice(s * FPS, (s + 1) * FPS)).map((s) => Math.max(...s) - Math.min(...s));
      expect(Math.min(...seconds), 'a second it stood still').toBeGreaterThan(0.02);
    }
  });

  it('ducks now and then as a draught takes it, some seconds apart', () => {
    let dips = 0;
    const w = run(0.41, 0.2);
    for (let i = 1; i < w.length; i++) if (w[i] < 0.84 && w[i - 1] >= 0.84) dips++;
    expect(dips).toBeGreaterThan(3);
    expect(dips).toBeLessThan(25);
  });

  it('is its own: no two flames swell together, and it does not come round again', () => {
    const [a, b] = [run(0.2, 0.2), run(0.7, 0.2)];
    const [ma, mb] = [mean(a), mean(b)];
    const by = (x: readonly number[], mx: number, y: readonly number[], my: number): number => mean(x.map((v, i) => (v - mx) * (y[i] - my))) / Math.sqrt(mean(x.map((v) => (v - mx) ** 2)) * mean(y.map((v) => (v - my) ** 2)));
    expect(Math.abs(by(a, ma, b, mb))).toBeLessThan(0.25);
    for (const lag of [1, 2, 3.7, 5, 8]) {
      const n = Math.round(lag * FPS);
      expect(Math.abs(by(a.slice(0, -n), ma, a.slice(n), ma)), `${lag} s later`).toBeLessThan(0.4);
    }
  });

  it('a flame that does not waver is steady, and stands where it is', () => {
    expect(wavering(0.4, 12.3, 0)).toBe(1);
    for (let t = 0; t < 20; t += 0.05) for (const v of dance(0.4, t)) expect(Math.abs(v)).toBeLessThanOrEqual(1);
  });

  it('reddens as it sinks, and is its own colour at its own strength', () => {
    expect(warmth(1)).toEqual([1, 1, 1]);
    const low = warmth(0.6);
    expect(low[0]).toBe(1);
    expect(low[1]).toBeLessThan(0.95);
    expect(low[2]).toBeLessThan(low[1]);
    expect(warmth(1.2)[2]).toBeGreaterThan(1);
  });
});
