/**
 * How often the deep is drawn (render/deep/runner.ts, by render/deep/pace.ts; docs/TITLE.md): a machine that cannot keep up is let off every other frame, and only for as long as that is so and is of use. It
 * was let off for good after a second of slow frames, which come of themselves in the dark before the menu, while the graphics card is busy with the game; and a screen of thirty frames a second had fifteen.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPace } from '../src/render/deep/pace';
import type { Told } from '../src/render/deep/runner';

const draw = vi.hoisted(() => vi.fn());
vi.mock('../src/render/deep/picture', () => ({ createPicture: () => ({ draw, size: vi.fn(), end: vi.fn() }) }));
import { createRunner } from '../src/render/deep/runner';

/** What a machine takes: ms from one frame to the next of the screen's own, and of the graphics card for a picture of the water. */
interface Machine {
  readonly screen: number;
  readonly takes: number;
}
const KEEPS_UP: Machine = { screen: 1000 / 60, takes: 4 };

let clock = 0;
let next: (() => void) | null = null;
beforeEach(() => {
  clock = 1000;
  next = null;
  draw.mockReset();
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => ((next = fn), 1));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The water, up and drawn. */
const water = (): ((m: Told) => void) => {
  const tell = createRunner({ addEventListener: () => undefined } as unknown as HTMLCanvasElement, () => undefined);
  tell({ size: [640, 360] });
  return tell;
};
/** `seconds` on such a machine; the share of the screen's frames that the water was drawn in over the last of them. */
function runs({ screen, takes }: Machine, seconds: number, last = 1): number {
  const ends = clock + seconds * 1000;
  let [all, drawn, busy] = [0, 0, 0];
  while (clock < ends) {
    const before = draw.mock.calls.length;
    next!();
    const drew = draw.mock.calls.length > before;
    if (clock >= ends - last * 1000) [all, drawn] = [all + 1, drawn + (drew ? 1 : 0)];
    busy = drew ? takes : 0;
    clock += Math.max(1, Math.ceil(busy / screen - 1e-6)) * screen; // (the screen waits for what is not done yet)
  }
  return drawn / all;
}

describe('the water', () => {
  it('is drawn on every frame by a machine that keeps up', () => {
    water();
    expect(runs(KEEPS_UP, 10, 10)).toBe(1);
  });

  it('is so again once a machine that was busy with the making of the game holds sixty', () => {
    water();
    runs({ screen: 30, takes: 4 }, 2.5);
    runs(KEEPS_UP, 3);
    expect(runs(KEEPS_UP, 5, 5)).toBe(1);
  });

  it('has all the frames of a screen that itself has thirty a second, and is not half a minute about finding that out', () => {
    water();
    const thirty = { screen: 1000 / 30, takes: 4 };
    runs(thirty, 2.6);
    expect(runs(thirty, 30, 30)).toBe(1);
    expect(runs(KEEPS_UP, 5, 5)).toBe(1); // (the laptop is plugged in)
  });

  it('lets a machine off that it is too much for, and goes on letting it off: it is tried again, and ever more seldom', () => {
    water();
    const weak = { screen: 1000 / 60, takes: 28 };
    runs(weak, 30);
    const share = runs(weak, 120, 120);
    expect(share).toBeGreaterThanOrEqual(0.5);
    expect(share).toBeLessThan(0.54);
    runs(KEEPS_UP, 60); // (its other work is done: it is found out within a minute, whatever was tried before)
    expect(runs(KEEPS_UP, 5, 5)).toBe(1);
  });
});

describe('its judge', () => {
  /** The share of `n` frames it has drawn, each `gap` ms after the last. */
  const drawn = (pace: ReturnType<typeof createPace>, n: number, gap: (i: number) => number): number => Array.from({ length: n }, (_, i) => pace.frame(gap(i))).filter(Boolean).length / n;

  it('says nothing of a machine for a tab put away', () => {
    const pace = createPace();
    expect(drawn(pace, 400, (i) => (i % 5 ? 1000 / 60 : 60_000))).toBe(1);
  });

  it('draws every frame where letting it off is of no use, whatever holds them up, and still finds a slower one out', () => {
    const pace = createPace();
    drawn(pace, 90, () => 31);
    expect(drawn(pace, 300, () => 30)).toBe(1); // (the page is at work on the world, and the water is drawn on the page)
    expect(drawn(pace, 300, () => 60)).toBeLessThan(1);
    drawn(pace, 60, () => 1000 / 60);
    expect(drawn(pace, 300, () => 1000 / 60)).toBe(1);
  });

  it('says that a machine is let off just as long as it is, for the picture is drawn plainer then too', () => {
    const pace = createPace();
    drawn(pace, 300, () => 1000 / 60);
    expect(pace.eased).toBe(false);
    let [drew, eased, all] = [true, 0, 0];
    for (let i = 0; i < 2400; i++) { // (a picture takes it two of the screen's frames)
      drew = pace.frame(drew ? 100 / 3 : 50 / 3);
      if (i >= 1200) [all, eased] = [all + 1, eased + (pace.eased ? 1 : 0)];
    }
    expect(eased / all).toBeGreaterThan(0.9);
    drawn(pace, 3600, () => 1000 / 60);
    expect(pace.eased).toBe(false);
  });

  it('is not at odds with itself on a machine at the edge: two frames in three, or all, and not a change every second', () => {
    const pace = createPace();
    let [changes, was] = [0, 1];
    for (let s = 0; s < 240; s++) {
      const now = drawn(pace, 50, (i) => (was < 1 ? 20 : 26.5 + (i % 3) * 0.2)) < 0.9 ? 0.5 : 1;
      if (now !== was) changes++;
      was = now;
    }
    expect(changes).toBeLessThan(16);
  });
});
