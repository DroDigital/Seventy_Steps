/**
 * The water's clock before the menu and behind it (render/deep/moment.ts): a quick start still shows the seventy, a slow one lets the thing come up unlit
 * in the dark; the menu wakes it; its loop has no seam; and a choice takes us down past it, into the dark that every journey goes through
 * (tests/deepBetween.test.ts). And the grid the picture is drawn on (ui/deep.ts), at every window's size.
 */
import { describe, expect, it } from 'vitest';
import { createBetween } from '../src/render/deep/between';
import { createClock, facing, SINKS, type Clock, type Moment } from '../src/render/deep/moment';
import { SEVENTY, SIGN, type Swim } from '../src/render/deep/seventy';
import { BEATS, LOOP } from '../src/render/deep/thing';
import { gridOf } from '../src/ui/deep';

const FRAME = 1 / 60;
/** Lives through `seconds`; `each` is told of every frame. */
function pass(clock: Clock, seconds: number, each?: (m: Moment, s: number) => void): void {
  for (let s = 0; s < seconds - 1e-9; s += FRAME) {
    clock.pass(FRAME);
    each?.(clock.now, s + FRAME);
  }
}
const seen = (m: Moment): number => {
  let n = 0;
  for (let i = 0; i < SEVENTY; i++) if (m.lights[i * (m.lights.length / SEVENTY) + 2]! > 0) n++;
  return n;
};
const names: Swim['to'] = SIGN.map((_, i) => ({ x: 200 + i, y: 80, at: 0.6 + 0.02 * (SEVENTY - i) }));
const whole = (): Clock => {
  const clock = createClock();
  clock.size(640, 360);
  clock.kindle(1);
  pass(clock, 4);
  return clock;
};

describe('before the menu', () => {
  it('lets the seventy be seen to come however quick the work was, and is not long about it', () => {
    const clock = createClock();
    clock.size(640, 360);
    clock.kindle(1); // all is ready in the first frame
    let took = 0;
    let most = 0;
    let before = 0;
    pass(clock, 6, (m, s) => {
      most = Math.max(most, seen(m) - before);
      before = seen(m);
      if (!took && clock.whole) took = s;
    });
    expect(most).toBeLessThanOrEqual(4); // (never all of them in one frame)
    expect(took).toBeGreaterThan(1.1);
    expect(took).toBeLessThan(2.4);
    expect(clock.now.rise).toBeLessThan(0.01); // nothing has come up yet to be seen
  });

  it('shows as many as there is work done, and never fewer than before', () => {
    const clock = createClock();
    clock.size(640, 360);
    clock.kindle(0.5);
    pass(clock, 3);
    expect(seen(clock.now)).toBe(35);
    clock.kindle(0.2);
    pass(clock, 1);
    expect(seen(clock.now)).toBe(35);
    expect(clock.whole).toBe(false);
  });

  it('brings the thing up in the dark on a long wait, without one light of it', () => {
    const clock = createClock();
    clock.size(640, 360);
    clock.kindle(0.4);
    let last = 0;
    pass(clock, 30, (m) => {
      expect(m.rise).toBeGreaterThanOrEqual(last);
      expect([m.lit, m.open, m.face]).toEqual([0, 0, 0]);
      last = m.rise;
    });
    expect(last).toBe(1);
  });
});

describe('as the menu opens', () => {
  it('the thing takes light from its crown down, is up if it was not, and later turns to look', () => {
    const clock = whole();
    clock.open(names);
    let last = { ...clock.now };
    pass(clock, 6, (m) => {
      for (const k of ['lit', 'open', 'rise'] as const) {
        expect(m[k], k).toBeGreaterThanOrEqual(last[k] - 1e-9);
        expect(m[k] - last[k], k).toBeLessThan(0.05); // (nothing of it comes at a blow)
      }
      last = { ...m };
    });
    expect(clock.now.open).toBe(1);
    expect(clock.now.lit).toBeGreaterThan(2);
    expect(clock.now.rise).toBeGreaterThan(0.99);
    expect(clock.now.face).toBe(0);
    pass(clock, 22);
    expect(clock.now.face).toBe(1);
  });

  it('sends every light on its way, also those that had not come yet (the wait has a limit)', () => {
    const clock = createClock();
    clock.size(640, 360);
    clock.kindle(0.3);
    pass(clock, 3);
    clock.open(names);
    pass(clock, 0.5);
    expect(seen(clock.now)).toBe(SEVENTY);
    pass(clock, 3);
    let left = 0;
    for (let i = 2; i < clock.now.lights.length; i += 4) left = Math.max(left, clock.now.lights[i]!);
    expect(left).toBeLessThan(0.01);
  });

  it('takes up the time that went by before it was told', () => {
    const [a, b] = [whole(), whole()];
    a.open(names);
    pass(a, 0.5);
    b.open(names, 0.5);
    expect(b.now.t).toBeCloseTo(a.now.t - 0.5);
    pass(a, FRAME);
    pass(b, FRAME);
    expect(b.now.open).toBeCloseTo(a.now.open);
    expect(b.now.lit).toBeCloseTo(a.now.lit);
  });

  it('watches the chosen line, turning to it rather than leaping, and sends a ring out only at a choice', () => {
    const clock = whole();
    clock.open(names);
    pass(clock, 3);
    clock.lean([0.5, 0.3], false);
    expect(clock.now.lean[2]).toBeGreaterThan(3);
    clock.lean([0.5, 0.2], true);
    const from = clock.now.lean[1];
    pass(clock, FRAME);
    expect(clock.now.lean[2]).toBeLessThan(0.05);
    expect(Math.abs(clock.now.lean[1] - from)).toBeLessThan(0.02);
    pass(clock, 2);
    expect(clock.now.lean[1]).toBeCloseTo(0.2, 3);
  });
});

describe('its loop', () => {
  it('has no seam: it is as it was after one turn, and a whole number of beats long', () => {
    expect(Number.isInteger(BEATS)).toBe(true);
    for (const c of [0, 13, 41.7, 60]) expect(facing(c + LOOP)).toBeCloseTo(facing(c));
    let last = facing(0);
    let [least, most] = [1, 0];
    for (let c = FRAME; c <= LOOP * 1.1; c += FRAME) {
      const now = facing(c);
      expect(Math.abs(now - last)).toBeLessThan(0.004);
      [last, least, most] = [now, Math.min(least, now), Math.max(most, now)];
    }
    expect([least, most]).toEqual([0, 1]);
  });
});

/** Sunk past the thing, into the dark under it. */
const under = (calm = false): Clock => {
  const clock = whole();
  clock.calm(calm);
  clock.open(names);
  pass(clock, 12);
  clock.sink();
  while (!clock.gone) clock.pass(FRAME);
  return clock;
};

describe('when the dream begins', () => {
  it('sinks faster and faster until the thing is far above and its light is out, and says so once it is', () => {
    const clock = whole();
    clock.open(names);
    pass(clock, 12);
    clock.sink();
    let last = { ...clock.now };
    pass(clock, SINKS - 0.05, (m) => {
      expect(m.speed).toBeGreaterThanOrEqual(last.speed);
      expect(m.dusk).toBeGreaterThanOrEqual(last.dusk);
      expect(m.open).toBeLessThanOrEqual(last.open);
      expect(m.lit).toBeLessThanOrEqual(last.lit); // (back up its threads from their ends, and out at its crown)
      last = { ...m };
    });
    expect(clock.gone).toBe(false);
    pass(clock, 0.1);
    expect(clock.gone).toBe(true);
    expect([clock.now.lit, seen(clock.now)]).toEqual([0, 0]);
    expect(clock.now.dusk).toBeLessThan(0.2); // (what drifts by is still seen: a picture that went black here looked like a game that had stopped)
    expect(clock.now.sunk).toBeGreaterThan(1.5); // (the thing, and the name's own light, are far above by then)
  });

  it('goes on into the dark between two places without a jerk, eases out of the fall there, and drifts on for as long as it takes', () => {
    const clock = under();
    const dark = createBetween();
    dark.size(640, 360);
    let last = { ...clock.now };
    dark.begin({ way: 'title', eye: [0, 0], flame: [320, 180], stress: 0 }, clock.now);
    dark.shut();
    expect(dark.now).toMatchObject({ t: last.t, sunk: last.sunk });
    for (let s = 0; s < 20; s += FRAME) {
      dark.pass(FRAME);
      const m = dark.now;
      expect(m.speed).toBeLessThanOrEqual(last.speed + 1e-9);
      expect(last.speed - m.speed).toBeLessThan(0.25); // (3.6 screens a second, let go of over a second)
      expect(m.speed).toBeGreaterThan(0.04);
      expect(m.sunk).toBeGreaterThan(last.sunk);
      expect(m.dusk).toBeLessThanOrEqual(last.dusk);
      expect([m.lit, m.rise]).toEqual([0, 0]);
      last = { ...m };
    }
    expect(last.dusk).toBe(0);
    expect(last.speed).toBeLessThan(0.05);
  });

  it('only darkens where nothing is to move, and before that stands lit and still', () => {
    const clock = createClock();
    clock.size(640, 360);
    clock.calm(true);
    clock.kindle(1);
    pass(clock, 4);
    clock.open(names);
    pass(clock, 3);
    expect(clock.now).toMatchObject({ t: 0, face: 0, rise: 1, lit: 3 });
    clock.sink();
    let last = 0;
    pass(clock, SINKS - 0.02, (m) => {
      expect(m.dusk).toBeGreaterThanOrEqual(last);
      last = m.dusk;
    });
    expect(last).toBe(1);
    while (!clock.gone) clock.pass(FRAME);
    expect(clock.now).toMatchObject({ t: 0, sunk: 0, speed: 0, dusk: 1 });
    expect(seen(clock.now)).toBe(0);
  });
});

describe('the grid it is drawn on', () => {
  it.each([
    [640, 360, 1, 1], [960, 540, 1, 2], [1280, 720, 1, 2], [1366, 768, 1, 2], [1280, 800, 1, 2], [1920, 1080, 1, 3], [2560, 1080, 1, 3], [2560, 1440, 1, 4], [1280, 720, 2, 4],
    [3840, 2160, 1, 6], [1536, 864, 1.25, 3], [800, 600, 1, 2], [300, 200, 1, 1],
  ])('covers a window of %i x %i at %f with whole pixels, %i to one of its own', (width, height, dpr, k) => {
    const g = gridOf(width, height, dpr);
    expect(g.k).toBe(k);
    for (const [of, at, size] of [[g.w, g.left, Math.round(width * dpr)], [g.h, g.top, Math.round(height * dpr)]] as const) {
      expect(Number.isInteger(of) && Number.isInteger(at)).toBe(true);
      expect(at).toBeLessThanOrEqual(0);
      expect(at + of * g.k).toBeGreaterThanOrEqual(size);
      expect(of * g.k - size).toBeLessThan(g.k);
    }
  });
});
