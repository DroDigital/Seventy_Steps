/**
 * The veil with the water in the place of its dark (ui/veil.ts, 2026-12-28): the way from the menu into the world. It is dark at once and stays so,
 * whatever time a late frame bears; the place's name is written once, and by what goes on being drawn while the page is at work; how much is made is
 * told to the water, which is let go of once the veil's own dark has come over it, before anything of the world is seen.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createVeil, OVER, type Under } from '../src/ui/veil';

type Frames = Record<string, string | number>[];
interface Node {
  style: Record<string, string>;
  dataset: Record<string, string>;
  textContent: string;
  children: Node[];
  played: { frames: Frames; cancelled: boolean }[];
}

let made: Node[];
let due: ((now: number) => void)[];
let clock: number;
const node = (): Node => {
  const self = {
    style: { cssText: '' } as Record<string, string>, dataset: {}, textContent: '', children: [] as Node[], played: [] as Node['played'],
    append: (...kids: (Node | string)[]) => void self.children.push(...kids.filter((k): k is Node => typeof k === 'object')),
    replaceChildren: () => void (self.children.length = 0),
    getContext: () => null,
    animate(frames: Frames) {
      const one = { frames, cancelled: false };
      self.played.push(one);
      return { cancel: () => void (one.cancelled = true) };
    },
  };
  made.push(self);
  return self;
};
/** A frame, bearing the time `at` (now, unless it is late). */
const frame = (at = clock): void => {
  const now = due;
  due = [];
  for (const f of now) f(at);
};
/** Lives through `seconds`. */
const pass = (seconds: number, each?: () => void): void => {
  for (const till = clock + seconds * 1000; clock < till; ) {
    clock += 16;
    frame();
    each?.();
  }
};
const water = (stands = true) => ({ stands, kindle: vi.fn(), again: vi.fn(() => Promise.resolve()), end: vi.fn() });

beforeEach(() => {
  [made, due, clock] = [[], [], 1000];
  vi.stubGlobal('document', { createElement: node, body: node() });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('requestAnimationFrame', (f: (now: number) => void) => due.push(f));
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const canvas = (): Node => made.find((n) => 'veil' in n.dataset)!;
const letters = (): Node[] => made.filter((n) => n.textContent.length === 1);

describe('the veil over the water', () => {
  it('is dark at once, and writes the name once, though the first frames bear a time from before it was asked for', () => {
    const veil = createVeil();
    veil.darken('', water());
    expect(veil.covered).toBe(true);
    clock += 40; // the game is being begun
    veil.darken('ARKHAM');
    frame(clock - 35);
    frame(clock - 5);
    frame(clock + 6);
    expect(veil.covered).toBe(true);
    clock += 900; // the page is at work, and draws nothing
    frame();
    pass(1);
    expect(letters().map((l) => l.textContent).join('')).toBe('ARKHAM');
    expect(letters().every((l) => l.played.length === 1 && !l.played[0]!.cancelled)).toBe(true);
  });

  it('writes it with nothing the browser cannot go on drawing by itself, and shows it whether or not another frame comes', () => {
    const inked = (under?: Under): { frames: Frames; seen: string } => {
      made.length = 0;
      const veil = createVeil();
      veil.darken('KADATH', under);
      frame();
      return { frames: letters()[0]!.played[0]!.frames, seen: (document.body as unknown as Node).children.at(-1)!.style.opacity! };
    };
    const [alone, over] = [inked(), inked(water())];
    expect(alone.frames.every((f) => 'filter' in f)).toBe(true); // (a journey's name comes out of a blur, and with the dark's first frames, as ever)
    expect(alone.seen).toBe('0');
    expect(over.frames.some((f) => 'filter' in f)).toBe(false);
    expect(over.frames.map((f) => f.opacity)).toEqual([0, 1]);
    expect(over.seen).toBe('1');
  });

  it('tells the water how much is made, and leaves its own dark unseen while that stands', () => {
    const [veil, under] = [createVeil(), water()];
    veil.darken('', under);
    veil.progress(0.3);
    veil.progress(0.2); // (never less)
    expect(under.kindle.mock.calls.map(([share]) => share)).toEqual([0.3, 0.3]);
    pass(0.5, () => expect(canvas().style.display).toBe('none'));
    expect(under.end).not.toHaveBeenCalled();
  });

  it('comes over the water as it draws back, and lets go of it before it opens', () => {
    const [veil, under] = [createVeil(), water()];
    veil.darken('', under);
    pass(0.2);
    void veil.lift(1.4);
    const began = clock;
    let ended = -1;
    under.end.mockImplementation(() => (ended = (clock - began) / 1000));
    let last = -1;
    pass(OVER, () => {
      if (ended >= 0) return;
      const now = Number(canvas().style.opacity);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    });
    pass(0.05);
    expect(under.end).toHaveBeenCalledTimes(1);
    expect(ended).toBeCloseTo(OVER, 1);
    expect(canvas().style.opacity).toBe(''); // (the dark is the veil's own again: it opens as after any journey)
    expect(veil.covered).toBe(false);
  });

  it('is an ordinary veil where the water has been lost, or stands no more', () => {
    const [veil, under] = [createVeil(), water()];
    veil.darken('', under);
    frame();
    under.stands = false;
    pass(0.1);
    expect(under.end).toHaveBeenCalledTimes(1);
    expect(canvas().style.display).toBe('block');
    expect(veil.settled()).toBeUndefined();
  });

  it('waits for the last of the seventy, but not for ever', async () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    const [veil, under] = [createVeil(), water()];
    under.again.mockReturnValue(new Promise(() => undefined));
    veil.darken('', under);
    let over = false;
    void veil.settled()!.then(() => (over = true));
    await vi.advanceTimersByTimeAsync(1000);
    expect(over).toBe(false);
    await vi.advanceTimersByTimeAsync(500);
    expect(over).toBe(true);
    vi.useRealTimers();
  });
});
