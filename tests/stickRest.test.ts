/**
 * Where a stick rests (2026-12-25: "when utilizing a gamepad, the player character moves autonomously", until the game was
 * started again): a pad that connects to the desktop shell under a thumb is read from where the stick was held, so the stick
 * let go reads as pushed the other way. Run against the real `core/pads.ts`, with a pad that reads as SDL's binding reads one.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type XY = readonly [number, number];
/** What SDL's binding says of a stick truly at `v`, where it was at `initial` as the pad connected (`joystick::mapAxisValue`; checked against the real library with a virtual pad). */
const sdl = (v: number, initial: number): number => (v - initial) / (v < initial ? initial + 1 : 1 - initial);

let clock = 0;
beforeEach(() => {
  clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

interface Rig {
  /** Holds the left stick at `to` (its true place) for `ms`, moved there over `over` ms, and says what the game reads at the end. */
  hold(to: XY, ms: number, over?: number): XY;
  /** How long the game read a push while the stick was let go for `ms`. */
  pushedWhile(ms: number): number;
  press(on: boolean): void;
  pause(): void;
}

async function rig(from: 'shell' | 'browser', initial: XY = [0, 0], rest: XY = [0, 0]): Promise<Rig> {
  vi.resetModules();
  let at: XY = initial;
  let a = false;
  const list = (): unknown[] => [{
    index: 0, id: 'pad', connected: true, mapping: 'standard', timestamp: clock,
    axes: [...at.map((v, i) => Math.round((from === 'shell' ? sdl(v, initial[i]) : v) * 1000) / 1000), 0, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: a && i === 0, value: a && i === 0 ? 1 : 0 })),
  }];
  vi.stubGlobal('navigator', { getGamepads: from === 'browser' ? list : () => [] });
  vi.stubGlobal('desktop', { pads: from === 'shell' ? list : () => [] });
  const { activePad, recalibratePads } = await import('../src/core/pads');
  const step = (): XY => {
    clock += 1000 / 60;
    const p = activePad();
    return [p?.axes[0] ?? 0, p?.axes[1] ?? 0];
  };
  const r: Rig = {
    hold(to, ms, over = 80) {
      const [start, began] = [at, clock];
      let read: XY = [0, 0];
      do {
        const k = Math.min(1, (clock - began) / Math.max(1, over));
        at = [start[0] + (to[0] - start[0]) * k, start[1] + (to[1] - start[1]) * k];
        read = step();
      } while (clock - began < ms);
      return read;
    },
    pushedWhile(ms) {
      r.hold(rest, 100);
      const began = clock;
      let pushed = 0;
      while (clock - began < ms) if (Math.hypot(...step()) > 0.2) pushed += 1000 / 60;
      return pushed;
    },
    press(on) {
      a = on;
      step();
    },
    pause: () => recalibratePads(),
  };
  step();
  return r;
}
/** Uses the pad (one not yet used is not heard at all). */
const use = (r: Rig): void => (r.press(true), r.press(false));

describe('a controller that connects to the desktop shell while its stick is pushed', () => {
  for (const held of [[0, -0.3], [0, -0.6], [0, -0.97], [0.9, 0], [0.7, -0.7], [-1, 0.4]] as const) {
    it(`held at ${held.join(', ')}: let go, it walks nobody on for more than a second, and never again`, async () => {
      const r = await rig('shell', held);
      r.hold(held, 400);
      use(r);
      expect(r.pushedWhile(8000)).toBeLessThan(1100); // before: all of the eight seconds, for one held far
      for (let i = 0; i < 4; i++) {
        r.hold([0, -1], 700, 120); // each push goes through the place the reader calls 0
        r.hold([0.8, 0.5], 500, 120);
        expect(r.pushedWhile(5000), `after push ${i}`).toBeLessThan(200); // before: it walked on again after every one
      }
    });
  }

  it('pausing sets it right at once, however far off, and for good', async () => {
    const r = await rig('shell', [0, -0.97]);
    r.hold([0, -0.97], 400);
    use(r);
    r.hold([0, 0], 300);
    r.pause();
    expect(r.pushedWhile(3000)).toBe(0); // before: a stick read more than 0.4 off was left as it was
    r.hold([0, 1], 500, 120);
    expect(r.pushedWhile(3000)).toBeLessThan(200);
  });

  it('is pushed the whole of the way either way once its rest is known', async () => {
    const r = await rig('shell', [0, -0.97]);
    r.hold([0, 0], 1500);
    use(r);
    expect(r.hold([0, -1], 400)[1]).toBeCloseTo(-1, 1);
    expect(r.hold([0, 1], 400)[1]).toBeCloseTo(1, 1); // (from half of the way off, the edge on that side was half a push)
  });
});

describe('a controller that connected with its stick held against its edge', () => {
  for (const held of [[0, -1], [0, -0.97], [0.7, -0.7], [-1, 0.4], [0.15, -1]] as const) {
    it(`at ${held.join(', ')}: pushed back to that very place, it runs there for as long as it is held, and stands as it is let go`, async () => {
      const r = await rig('shell', held);
      r.hold(held, 400);
      use(r);
      r.pushedWhile(3000);
      for (let i = 0; i < 3; i++) {
        const read = r.hold(held, 6000); // the reader calls this place 0: it was taken for the stick's centre after 0.15 s, and for good after 4
        expect(read[0], `run ${i}`).toBeCloseTo(held[0], 1);
        expect(read[1], `run ${i}`).toBeCloseTo(held[1], 1);
        expect(r.pushedWhile(5000), `after run ${i}`).toBeLessThan(200);
      }
    });
  }

  it('is known for one though the stick went to and fro before it was first let go', async () => {
    const r = await rig('shell', [0, -1]);
    r.hold([0, -1], 400);
    use(r);
    r.hold([1, 0], 300);
    r.hold([0, -1], 600);
    r.pushedWhile(6000);
    expect(r.hold([0, -1], 6000)[1]).toBeCloseTo(-1, 1);
    expect(r.pushedWhile(5000)).toBeLessThan(200);
  });

  it('runs on at a slightly other angle, and walks at a light push', async () => {
    const r = await rig('shell', [0, -1]);
    r.hold([0, -1], 400);
    use(r);
    r.pushedWhile(3000);
    expect(r.hold([0.2, -1], 6000)[1]).toBeCloseTo(-1, 1);
    expect(r.pushedWhile(5000)).toBeLessThan(200);
    expect(r.hold([0, -0.4], 2000)[1]).toBeCloseTo(-0.4, 1);
  });

  it('pausing in the middle of a run leaves nothing behind it', async () => {
    const r = await rig('shell', [0, -1]);
    r.hold([0, -1], 400);
    use(r);
    r.pushedWhile(3000);
    r.hold([0, -1], 1000);
    r.pause();
    expect(r.pushedWhile(5000)).toBeLessThan(200);
    expect(r.hold([0, -1], 6000)[1]).toBeCloseTo(-1, 1);
  });

  it('is not one whose first push was a steady half of the way: it is known as soon as it has been used and let go again', async () => {
    const r = await rig('shell');
    use(r);
    r.hold([0, -0.5], 2000);
    r.hold([0, 0], 500);
    r.hold([0, 1], 300);
    expect(r.pushedWhile(5000)).toBeLessThan(200);
    r.hold([0, -0.5], 2000);
    expect(r.pushedWhile(5000)).toBeLessThan(200);
  });

  it('is not one that lay untouched for a while after it connected, whatever its first push', async () => {
    const r = await rig('shell');
    r.hold([0, 0], 5000);
    use(r);
    r.hold([0, -0.5], 2000);
    expect(r.pushedWhile(5000)).toBeLessThan(200);
    expect(r.hold([0, -0.5], 900)[1]).toBeCloseTo(-0.5, 1);
  });

  it('is not one whose first push was a steady half of the way: pausing stops at once what that leaves', async () => {
    const r = await rig('shell');
    use(r);
    r.hold([0, -0.5], 2000);
    r.hold([0, 0], 500);
    r.pause();
    expect(r.pushedWhile(5000)).toBe(0);
    expect(r.hold([0, -1], 500)[1]).toBeCloseTo(-1, 1);
    expect(r.pushedWhile(5000)).toBeLessThan(200);
  });
});

describe('a stick that has worn and lies off centre', () => {
  it('walks nobody on after each push, once it is known where it lies', async () => {
    const worn = [0.3, 0] as const;
    const r = await rig('browser', worn, worn);
    use(r);
    r.hold([1, 0], 400);
    r.pushedWhile(6000);
    r.hold([-1, 0], 400, 120);
    expect(r.pushedWhile(5000)).toBeLessThan(200); // before: four seconds after every push that crossed the middle
  });
});

describe('a push is not a rest', () => {
  for (const from of ['shell', 'browser'] as const) {
    it(`${from}: a stick held against its edge is read as it is, for as long as it is held`, async () => {
      const r = await rig(from);
      use(r);
      const read = r.hold([0.3, -0.95], 20000);
      expect(read[0]).toBeCloseTo(0.3, 1); // before: the lesser axis was taken for drift, and the way walked bent
      expect(read[1]).toBeCloseTo(-0.95, 1);
      expect(r.pushedWhile(5000)).toBe(0);
    });

    it(`${from}: a light push held steady for three seconds goes on, once the stick has been let go before`, async () => {
      const r = await rig(from);
      use(r);
      r.hold([0, -1], 300);
      r.hold([0, 0], 400);
      expect(r.hold([0, -0.4], 3000)[1]).toBeCloseTo(-0.4, 1);
    });

    it(`${from}: a light push that was taken for a rest is forgotten as the stick is let go`, async () => {
      const r = await rig(from);
      use(r);
      r.hold([0, -1], 300);
      r.hold([0, 0], 400);
      r.hold([0, -0.35], 6000);
      expect(r.pushedWhile(5000)).toBeLessThan(200);
      expect(r.hold([0, -1], 300)[1]).toBeCloseTo(-1, 1);
    });

    it(`${from}: pausing during a slow walk stops no later walk at that tilt`, async () => {
      const r = await rig(from);
      use(r);
      r.hold([0, -1], 300);
      r.hold([0, 0], 400);
      r.hold([0, -0.35], 800);
      r.pause();
      r.pushedWhile(1000);
      for (const tilt of [-0.35, -0.37]) {
        expect(r.hold([0, tilt], 3000)[1], `at ${tilt}`).toBeCloseTo(tilt, 1); // before: it stopped after 0.2 s...
        expect(r.pushedWhile(1000), `after ${tilt}`).toBeLessThan(50); // ...and walked back as it was let go
      }
    });

    it(`${from}: nor does a slow walk held until it was taken for a rest`, async () => {
      const r = await rig(from);
      use(r);
      r.hold([0, -1], 300);
      r.hold([0, 0], 400);
      r.hold([0, -0.35], 6000);
      r.pushedWhile(1000);
      expect(r.hold([0, -0.35], 3000)[1]).toBeCloseTo(-0.35, 1);
    });

    it(`${from}: pausing in the middle of a push leaves nothing behind it`, async () => {
      const r = await rig(from);
      use(r);
      r.hold([0.3, -0.3], 60, 60);
      r.pause();
      expect(r.pushedWhile(4000)).toBe(0);
      expect(r.hold([0, -1], 300)[1]).toBeCloseTo(-1, 1);
    });
  }
});
