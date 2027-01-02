/**
 * The water's clock before the menu and behind it (render/deep/moment.ts): a quick start still shows the seventy, a slow one lets the thing come up unlit
 * in the dark; its first beat lights it, where the theme's first hit is; as an eye it looks at what moves and what is chosen; and a choice takes us down past
 * it, into the dark that every journey goes through (tests/deepBetween.test.ts). What it does beat by beat: tests/deepScore.test.ts. And the grid the
 * picture is drawn on (ui/deep.ts), at every window's size.
 */
import { describe, expect, it } from 'vitest';
import { createBetween } from '../src/render/deep/between';
import { createClock, SINKS, type Clock, type Moment } from '../src/render/deep/moment';
import { BEAT, beatsHeard, FIRST, poiseOf } from '../src/render/deep/score';
import { SEVENTY, SIGN, type Swim } from '../src/render/deep/seventy';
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
    pass(clock, 30, (m, s) => {
      expect(m.rise).toBeGreaterThanOrEqual(last);
      expect([m.lit, m.open]).toEqual([0, 0]);
      if (s < 5) expect(m.shade).toBe(0); // (a quick start never sees it)
      last = m.rise;
    });
    expect([last, clock.now.shade]).toEqual([1, 1]);
  });
});

describe('as the menu opens', () => {
  it.each([['a quick start', 4], ['a long wait', 24]])('after %s its first beat lights it where it hangs, from its heart out, and the second finds it an eye', (_, waits) => {
    const clock = createClock();
    clock.size(640, 360);
    clock.kindle(waits > 4 ? 0.9 : 1);
    pass(clock, waits);
    clock.open(names);
    let last = { ...clock.now };
    pass(clock, 6, (m, s) => {
      for (const k of ['lit', 'open'] as const) {
        expect(m[k], k).toBeGreaterThanOrEqual(last[k] - 1e-9);
        expect(m[k] - last[k], k).toBeLessThan(0.05); // (nothing of it comes at a blow)
      }
      expect(m.shade).toBeLessThanOrEqual(last.shade); // the dark it was goes back into the dark
      if (m.rise > last.rise + 0.01) expect([m.shade, m.lit]).toEqual([0, 0]); // it is in its place at once, and nobody sees it come there
      if (s < FIRST - FRAME) expect(m.lit).toBe(0);
      if (s > FIRST + 2 * FRAME) expect([m.lit > 0, m.rise]).toEqual([true, 1]);
      last = { ...m };
    });
    expect([clock.now.open, clock.now.lit]).toEqual([1, 3]);
    expect(poiseOf(clock.now, 16 / 9).opens).toBeLessThan(0.05);
    pass(clock, FIRST + BEAT * 1.05 - 6);
    expect(poiseOf(clock.now, 16 / 9)).toMatchObject({ eye: 1, looks: 1, opens: 1 });
  });

  it('is quiet behind the words as they come, not before: there is no hole in its light for a menu that is not there', () => {
    const clock = whole();
    clock.open(names);
    pass(clock, 0.7, (m) => expect(m.open).toBe(0));
    pass(clock, 1);
    expect(clock.now.open).toBe(1);
  });

  it('beats with the theme from where that is heard to be, by itself while it is not', () => {
    const clock = whole();
    clock.open(names);
    pass(clock, 3);
    expect(clock.now.beats).toBeCloseTo((3 - FIRST) / BEAT, 6);
    let track = 5.4;
    clock.hear(track, 205.06);
    pass(clock, 8, () => (track += FRAME));
    expect(clock.now.beats).toBeCloseTo(beatsHeard(track, 205.06), 2);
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

describe('what it looks at', () => {
  /** An open menu, and the thing at rest behind it, looking at us. */
  const awake = (): Clock => {
    const clock = whole();
    clock.open(names);
    pass(clock, 3);
    return clock;
  };
  const aside = (m: Moment): number => Math.hypot(m.gaze[0], m.gaze[1]);

  it('is the pointer, all the way across the window and to its very edges', () => {
    const clock = awake();
    let last = -2;
    for (const x of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
      clock.look([x, 0.5]);
      pass(clock, 1.2);
      expect(clock.now.gaze[0] - last, String(x)).toBeGreaterThan(0.05); // (nowhere does it go on and the eye not)
      last = clock.now.gaze[0];
      expect(aside(clock.now)).toBeLessThanOrEqual(1 + 1e-9);
    }
    expect(last).toBeGreaterThan(0.8);
    expect(Math.abs(clock.now.gaze[1])).toBeLessThan(0.1);
  });

  it('follows it as it moves, without a stop and without a jolt, and close behind it', () => {
    const clock = awake();
    clock.look([0.05, 0.5]);
    pass(clock, 1.5);
    let [stood, most, last, goes, jolt] = [0, 0, clock.now.gaze[0], 0, 0];
    for (let s = 0; s < 2; s += FRAME) {
      clock.look([0.05 + 0.45 * s, 0.5]);
      clock.pass(FRAME);
      const step = clock.now.gaze[0] - last;
      if (s > 0.15 && step < 0.002) stood++;
      [most, jolt] = [Math.max(most, step), Math.max(jolt, Math.abs(step - goes))];
      [last, goes] = [clock.now.gaze[0], step];
    }
    expect(stood).toBe(0); // (it had stood still in 97 frames of 121, and leapt in the others)
    expect(most).toBeLessThan(0.035);
    expect(jolt).toBeLessThan(0.006);
    const came = clock.now.gaze[0];
    pass(clock, 1);
    expect(clock.now.gaze[0] - came).toBeLessThan(0.2);
  });

  it('is found at once when it leaps, softly at both ends, and never overshot; and the rest of the eye comes a little after its pupil', () => {
    const clock = awake();
    clock.look([0.1, 0.3]);
    pass(clock, 2);
    clock.look([0.9, 0.8]);
    const [from, steps] = [[...clock.now.gaze] as [number, number], [] as number[]];
    let last = from[0];
    let behind = 0;
    pass(clock, 1.2, (m) => {
      steps.push(m.gaze[0] - last);
      last = m.gaze[0];
      behind = Math.max(behind, m.gaze[0] - m.trails[0]);
    });
    const all = last - from[0];
    const by = (s: number): number => steps.slice(0, Math.round(s / FRAME)).reduce((a, v) => a + v, 0) / all;
    expect(by(0.1)).toBeGreaterThan(0.1);
    expect(by(0.45)).toBeGreaterThan(0.85);
    expect(Math.min(...steps)).toBeGreaterThan(-1e-4);
    expect(steps[0]).toBeLessThan(Math.max(...steps) * 0.5);
    expect(Math.max(...steps)).toBeLessThan(all * 0.13);
    expect(behind).toBeGreaterThan(0.08);
    expect(clock.now.trails[0]).toBeCloseTo(clock.now.gaze[0], 2);
  });

  it('lights up as it follows, and that dies down while it rests: by no leap either way, and by none of a pointer that lies still', () => {
    const clock = awake();
    clock.look([0.1, 0.5]);
    pass(clock, 6);
    expect(clock.now.stirs).toBeLessThan(0.03);
    let [last, most] = [clock.now.stirs, 0];
    const lit = (m: Moment): void => void ([last, most] = [m.stirs, Math.max(most, Math.abs(m.stirs - last))]);
    clock.look([0.9, 0.5]);
    pass(clock, 0.4, lit);
    expect(clock.now.stirs).toBeGreaterThan(0.5);
    expect(clock.now.stirs).toBeLessThanOrEqual(1);
    pass(clock, 1, lit);
    expect(clock.now.stirs).toBeGreaterThan(0.15);
    pass(clock, 3, lit);
    expect(clock.now.stirs).toBeLessThan(0.05);
    expect(most).toBeLessThan(0.08);
  });

  it('stays the pointer while that rests, whatever line is lit under it; then it is us for a while, and the pointer again', () => {
    const clock = awake();
    clock.look([0.85, 0.75]);
    clock.lean([0.5, 0.2], true); // (the line under the pointer is lit as it comes over it)
    pass(clock, 1.5);
    const there = [...clock.now.gaze];
    expect(there[0]).toBeGreaterThan(0.5);
    expect(there[1]).toBeGreaterThan(0.1);
    pass(clock, 5, (m) => m.gaze.forEach((v, i) => expect(v).toBeCloseTo(there[i]!, 1)));
    let [us, back, before] = [0, 0, false];
    pass(clock, 40, (m) => {
      const now = aside(m) < 0.02;
      if (now && !before) us++;
      if (!now && before) back++;
      before = now;
      if (us && !now) expect(Math.sign(m.gaze[0])).toBe(1); // (never at the line, which nobody touched)
    });
    expect(us).toBeGreaterThan(1);
    expect(us).toBeLessThan(7);
    expect(back).toBeGreaterThan(1);
  });

  it('is the chosen line where that is chosen by the keys, or the pointer has left the window; and us again in between', () => {
    const clock = awake();
    clock.look([0.9, 0.9]);
    pass(clock, 1);
    clock.look(null);
    clock.lean([0.5, 0.2], true);
    pass(clock, 1);
    expect(clock.now.gaze[1]).toBeLessThan(-0.25); // (down, to where the line is)
    expect(Math.abs(clock.now.gaze[0])).toBeLessThan(0.02);
    let [us, line, before] = [0, 0, false];
    pass(clock, 60, (m) => {
      const now = aside(m) < 0.01;
      if (now !== before) (now ? us++ : line++);
      before = now;
    });
    expect(us).toBeGreaterThan(2);
    expect(line).toBeGreaterThan(2);
    expect(us + line).toBeLessThan(24);
  });

  it('is come to alike at any number of frames a second', () => {
    const [many, few] = [awake(), awake()];
    for (const c of [many, few]) c.look([0.9, 0.3]);
    for (let i = 0; i < 24; i++) many.pass(1 / 120);
    for (let i = 0; i < 5; i++) few.pass(1 / 25);
    expect(few.now.gaze[0]).toBeCloseTo(many.now.gaze[0], 1);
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

  it('only darkens where nothing is to move, and before that comes up out of the dark as a whole and stands lit and still', () => {
    const clock = createClock();
    clock.size(640, 360);
    clock.calm(true);
    clock.kindle(1);
    pass(clock, 4);
    clock.open(names);
    clock.lean([0.5, 0.2], true);
    clock.look([0.9, 0.9]);
    let shown = 0;
    let beats: number | null = null;
    pass(clock, 3, (m) => {
      expect(m).toMatchObject({ t: 0, rise: 1, lit: 3, gaze: [0, 0], trails: [0, 0], stirs: 0, stroke: 99 });
      expect(m.beats).toBe((beats ??= m.beats)); // (one instant of its beat, and that one for good)
      expect(m.eye[3] - shown).toBeGreaterThanOrEqual(0);
      expect(m.eye[3] - shown).toBeLessThan(0.03);
      shown = m.eye[3];
    });
    expect(shown).toBe(1);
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
