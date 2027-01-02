/**
 * How often the deep is drawn (render/deep/runner.ts, by render/deep/pace.ts; docs/TITLE.md): a machine that cannot keep up is let off every other frame, and only for as long as that is so and is of use. It
 * was let off for good after a second of slow frames, which come of themselves in the dark before the menu, while the graphics card is busy with the game; and a screen of thirty frames a second had fifteen.
 * And how finely: where there is no graphics card it is drawn plainly from the first picture on, for the menu opened there at 15 pictures a second where the title before it had had 27 (2026-12-30).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPace } from '../src/render/deep/pace';
import type { Told } from '../src/render/deep/runner';

const draw = vi.hoisted(() => vi.fn());
const card = vi.hoisted(() => ({ none: false }));
vi.mock('../src/render/deep/picture', () => ({ createPicture: () => ({ draw, size: vi.fn(), end: vi.fn(), unaided: card.none }) }));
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
  card.none = false;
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

describe('how finely it is drawn', () => {
  const drawn = (): boolean[] => draw.mock.calls.map((c) => c[1] as boolean);

  it('is as finely as can be by a graphics card that keeps up, and plainly by one that does not', () => {
    water();
    runs(KEEPS_UP, 5);
    expect(drawn().every(Boolean)).toBe(true);
    runs({ screen: 1000 / 60, takes: 60 }, 5);
    draw.mockClear();
    runs({ screen: 1000 / 60, takes: 60 }, 5);
    expect(drawn().filter(Boolean).length / drawn().length).toBeLessThan(0.2);
  });

  it('is plainly where there is no graphics card, from the first picture on, and on every other frame as the menu opens; but a photograph is always whole', () => {
    card.none = true;
    const tell = water();
    runs({ screen: 1000 / 60, takes: 12 }, 4); // (the dark is easy)
    tell({ open: [], at: Date.now() });
    expect(runs({ screen: 1000 / 60, takes: 30 }, 0.9, 0.9)).toBeCloseTo(0.5, 1);
    expect(drawn().some(Boolean)).toBe(false);
    draw.mockClear();
    tell({ hold: true });
    tell({ step: 0.1, id: 1, seen: true });
    expect(drawn()).toEqual([true]);
  });
});

describe('its judge', () => {
  /** The share of `n` frames it has drawn, each `gap` ms after the last. */
  const drawn = (pace: ReturnType<typeof createPace>, n: number, gap: (i: number) => number): number => Array.from({ length: n }, (_, i) => pace.frame(gap(i))).filter(Boolean).length / n;

  it('says nothing of a machine for a tab put away, nor for a frame held up now and then', () => {
    expect(drawn(createPace(), 400, (i) => (i % 5 ? 1000 / 60 : 60_000))).toBe(1);
    expect(drawn(createPace(), 400, (i) => (i % 40 ? 1000 / 60 : 390))).toBe(1);
  });

  it('is done within about a second, however slowly the frames come: that is a third of the time in which the name and the menu come', () => {
    for (const gap of [30, 45, 60]) {
      const pace = createPace();
      let spent = 0;
      for (; !pace.eased && spent < 10_000; spent += gap) pace.frame(gap);
      expect(spent, `${gap} ms a frame`).toBeLessThanOrEqual(1100);
    }
  });

  it('begins again as the menu opens, whatever the dark before it was like', () => {
    const pace = createPace();
    drawn(pace, 60, () => (pace.eased ? 30 : 40)); // (busy with the making of the game)
    expect(pace.eased).toBe(true);
    pace.anew();
    expect(pace.eased).toBe(false);
    expect(drawn(pace, 600, () => 1000 / 60)).toBe(1);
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
