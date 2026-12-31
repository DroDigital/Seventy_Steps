import { afterEach, describe, expect, it, vi } from 'vitest';
import { LETTERS, SEVENTY } from '../src/render/deep/seventy';
import { BEATS, FIRST, heaved } from '../src/render/deep/score';
import { LOGO, letterBehind, letterLight, letterTime, SETTLED, sigilLight } from '../src/ui/logoPlan';

const [W, H] = LOGO.size;

describe('the title’s wordmark (round 20: ui/logoPlan.ts)', () => {
  it('the wordmark is two words and a sign, all within the picture, with no flight of steps under them', () => {
    expect(LOGO.size[1]).toBeLessThan(100);
    for (const w of LOGO.words) expect(w.baseline).toBeLessThanOrEqual(H);
    expect(LOGO.sigil.y).toBeLessThan(LOGO.words[0].baseline);
    expect(W).toBeGreaterThan(H);
    expect('steps' in LOGO).toBe(false);
  });

  it('the letters take fire from the middle of either word outward, each flashing and settling, and the sign last', () => {
    for (const [i, w] of LOGO.words.entries()) {
      const times = [...w.text].map((_, k) => letterTime(i as 0 | 1, k));
      const middle = (times.length - 1) / 2;
      expect(Math.min(...times)).toBe(times[middle]);
      expect(times[middle]).toBeGreaterThan(FIRST + 0.3); // (the lights that bring it are on their way since the first beat)
      for (let k = 1; k <= middle; k++) {
        expect(times[middle + k]).toBeCloseTo(times[middle - k]!, 9);
        expect(times[middle + k]).toBeGreaterThan(times[middle + k - 1]!);
      }
      for (let k = 0; k < w.text.length; k++) {
        const at = letterTime(i as 0 | 1, k);
        expect(letterLight(i as 0 | 1, k, at - 0.01)).toBe(0);
        expect(letterLight(i as 0 | 1, k, at + 0.12)).toBeGreaterThan(1.4); // the flash
        const rest = letterLight(i as 0 | 1, k, at + 8);
        expect(rest).toBeGreaterThan(0.85);
        expect(rest).toBeLessThan(1.05);
      }
    }
    expect(sigilLight(LOGO.sigil.at - 0.1)).toBe(0);
    expect(sigilLight(LOGO.sigil.at + 0.3)).toBeGreaterThan(1);
    expect(sigilLight(SETTLED + 10)).toBeGreaterThan(0.7);
    for (const [i, w] of LOGO.words.entries()) {
      expect(LOGO.sigil.at).toBeGreaterThan(letterTime(i as 0 | 1, w.text.length - 1)); // it crowns what is already lit
      expect(SETTLED).toBeGreaterThan(letterTime(i as 0 | 1, w.text.length - 1));
    }
  });

  it('the light of each beat behind it goes by its letters from the middle outward, with the beat, and is spent before the next', () => {
    expect(letterBehind(0, 3, -0.01)).toBe(0);
    for (let n = 0; n < BEATS; n++) {
      const peak = (k: number): number => {
        let [most, when] = [0, 0];
        for (let b = 0; b < 0.3; b += 0.001) if (letterBehind(0, k, n + b) > most) [most, when] = [letterBehind(0, k, n + b), b];
        expect(most).toBeGreaterThan(0.9);
        return when;
      };
      const [middle, beside, last] = [peak(3), peak(4), peak(6)];
      expect(middle).toBeLessThan(0.05); // (a third of a second after the hit, at most)
      expect([beside > middle, last > beside, last < 0.1]).toEqual([true, true, true]);
      const heaves = heaved(n + 0.99) < 1; // (half way to the next it has heaved once more, softly: by that it turns into the eye, or out of it)
      expect(letterBehind(0, 3, n + 0.99)).toBeLessThan(heaves ? 0.12 : 0.06);
      expect(letterBehind(0, 3, n + 0.53)).toBeGreaterThan(heaves ? 0.5 : 0);
      expect(letterBehind(0, 3, n + 0.53)).toBeLessThan(heaves ? 0.75 : 0.13);
    }
  });
});

describe('the lights that bring its fire (2026-12-28: render/deep/seventy.ts)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  /** A page whose letters are blocks: each as wide as its size says, and as high. */
  const page = (): void => {
    let size = 0;
    let ink = new Uint8ClampedArray(W * H * 4);
    const ctx = {
      set font(f: string) { size = Number(/(\d+)px/.exec(f)![1]); },
      textBaseline: '', fillStyle: '',
      measureText: () => ({ width: size * 0.7 }),
      clearRect: () => void (ink = new Uint8ClampedArray(W * H * 4)),
      fillText(_: string, x: number, y: number) {
        for (let j = Math.round(y - size * 0.7); j < y; j++) for (let i = Math.round(x); i < x + size * 0.6; i++) ink[(j * W + i) * 4 + 3] = 255;
      },
      getImageData: () => ({ data: ink }),
      createImageData: () => ({ data: new Uint8ClampedArray(W * H * 4) }),
      putImageData: () => undefined,
    };
    const canvas = (): object => ({ style: {}, setAttribute: () => undefined, getContext: () => ctx, isConnected: true, getBoundingClientRect: () => ({ left: 100, top: 50, width: W * 2, height: H * 2 }) });
    vi.stubGlobal('document', { createElement: canvas, body: {}, hidden: false });
    vi.stubGlobal('MutationObserver', class { observe(): void { /* nothing moves here */ } });
    vi.stubGlobal('requestAnimationFrame', () => 0);
  };

  it('go to seventy places of their own, on the letters where the page has them, spread over the whole of each', async () => {
    page();
    vi.resetModules();
    const { wordmark } = await import('../src/ui/logo');
    const { letterOf } = await import('../src/render/deep/seventy');
    const spots = wordmark().spots();
    expect(spots).toHaveLength(SEVENTY);
    expect(new Set(spots.map((s) => `${s.x} ${s.y}`)).size).toBe(SEVENTY);
    for (let l = 0; l < LETTERS.length; l++) {
      const mine = spots.filter((_, i) => letterOf(i) === l);
      expect(mine).toHaveLength(LETTERS[l]);
      const [xs, ys] = [mine.map((s) => s.x), mine.map((s) => s.y)];
      const size = LOGO.words[l < LOGO.words[0].text.length ? 0 : 1].size;
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(size * 0.6); // (two CSS pixels to one of the letter's: from side to side)
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(size * 0.7);
      expect(Math.min(...ys)).toBeGreaterThan(50);
      expect(Math.max(...ys)).toBeLessThan(50 + H * 2);
    }
  });

  it('are there as the letter takes fire: the first of them just before it, none after', async () => {
    page();
    vi.resetModules();
    const { wordmark } = await import('../src/ui/logo');
    const { letterOf } = await import('../src/render/deep/seventy');
    const spots = wordmark().spots();
    const first = LOGO.words[0].text.length;
    for (let l = 0; l < LETTERS.length; l++) {
      const lit = l < first ? letterTime(0, l) : letterTime(1, l - first);
      const at = spots.filter((_, i) => letterOf(i) === l).map((s) => s.at);
      expect(Math.max(...at)).toBeLessThanOrEqual(lit + 0.05);
      expect(Math.min(...at)).toBeGreaterThan(lit - 0.25);
      expect(Math.min(...at)).toBeLessThan(lit);
    }
  });
});
