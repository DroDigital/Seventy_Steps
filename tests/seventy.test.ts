/** The seventy lights (render/deep/seventy.ts): they come down one by one into the Elder Sign, and are thrown out of it to the letters of the name by the first beat of the heart behind them. */
import { describe, expect, it } from 'vitest';
import { FIRST } from '../src/render/deep/score';
import { FALL, FOOT, LETTERS, letterOf, LIGHT_POINTS, lightsAt, ROOT, SEVENTY, SIGN, STEP, type Swim } from '../src/render/deep/seventy';
import { LOGO, letterTime } from '../src/ui/logoPlan';

const [W, H] = [640, 360];
const FRAME = 1 / 60;
/** What they are thrown out from: the heart of what hangs behind them (render/deep/score.ts `heartAt`). */
const HEART = [320, 92] as const;
const STEPS_OF = LIGHT_POINTS / SEVENTY; // the points one light is drawn with
const lights = (t: number, since: ArrayLike<number>, swim: Swim | null = null, calm = false, sunk = 0, below = false) => {
  const into = new Float32Array(LIGHT_POINTS * 4);
  lightsAt(into, t, since, W, H, swim, calm, sunk, below);
  return Array.from({ length: SEVENTY }, (_, i) => {
    const [x, y, bright, size] = into.subarray(i * STEPS_OF * 4);
    return { x: x!, y: y!, bright: bright!, size: size! };
  });
};
const all = (v: number): number[] => new Array<number>(SEVENTY).fill(v);
const apart = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);

describe('the sign they make', () => {
  it('is seventy lights, from its root to its crown in the order they come, the same on either side', () => {
    expect(SIGN).toHaveLength(70);
    expect(SIGN.map((p) => p.along)).toEqual(SIGN.map((p) => p.along).sort((a, b) => a - b));
    expect(SIGN[0]!.y).toBe(Math.max(...SIGN.map((p) => p.y)));
    expect(SIGN.at(-1)!.y).toBeLessThan(Math.min(...SIGN.map((p) => p.y)) + 5); // (the tips of its upper pair)
    for (const p of SIGN) expect(SIGN.some((q) => Math.abs(q.x + p.x) < 1e-9 && Math.abs(q.y - p.y) < 1e-9)).toBe(true);
  });

  it('has its foot where it is told to, and every other light one step from the one before it on its stroke', () => {
    expect(SIGN[0]).toMatchObject({ x: 0, y: ROOT, before: -1 });
    SIGN.slice(1).forEach((p, i) => {
      expect(p.before).toBeGreaterThanOrEqual(0);
      expect(p.before).toBeLessThan(i + 1);
      expect(apart(p, SIGN[p.before]!)).toBeCloseTo(STEP, 6);
    });
  });

  it('is as many lights as the name\'s letters are given: its upper half goes to SEVENTY, its lower to STEPS, and none has to cross another\'s way', () => {
    expect(LETTERS).toHaveLength(LOGO.words.reduce((n, w) => n + w.text.length, 0));
    expect(LETTERS.reduce((a, b) => a + b, 0)).toBe(SEVENTY);
    const goes = SIGN.map((p, i) => ({ ...p, to: letterOf(i) }));
    expect(LETTERS.map((_, l) => goes.filter((g) => g.to === l).length)).toEqual([...LETTERS]);
    const first = LOGO.words[0].text.length;
    const [upper, lower] = [goes.filter((g) => g.to < first), goes.filter((g) => g.to >= first)];
    expect(Math.max(...upper.map((g) => g.y))).toBeLessThanOrEqual(Math.min(...lower.map((g) => g.y)));
    for (const half of [upper, lower]) for (const a of half) for (const b of half) if (a.x < b.x - 1e-9) expect(a.to).toBeLessThanOrEqual(b.to);
  });
});

describe('their coming', () => {
  it('shows none that has not set out, and each in its own place once it has landed', () => {
    const since = all(-1);
    expect(lights(3, since).every((l) => l.bright === 0)).toBe(true);
    since[0] = FALL;
    since[69] = FALL + 4;
    const now = lights(3, since);
    expect(now.filter((l) => l.bright > 0)).toHaveLength(2);
    for (const i of [0, 69]) expect(apart(now[i]!, { x: W / 2 + SIGN[i]!.x, y: H * FOOT - ROOT + SIGN[i]!.y }), `${i}`).toBeLessThan(7); // (it stands in slow water, and sways)
  });

  it('comes down from above, and nothing of it jumps: not as it falls, nor as it lands', () => {
    for (const i of [0, 12, 35, 69]) {
      const since = all(-1);
      since[i] = 0;
      const start = lights(0, since)[i]!;
      let last = start;
      for (let s = 1 / 60; s < FALL + 1; s += 1 / 60) {
        since[i] = s;
        const now = lights(s, since)[i]!;
        expect(apart(now, last), `${i} at ${s.toFixed(2)}`).toBeLessThan(3);
        last = now;
      }
      expect(last.y - start.y).toBeGreaterThan(18);
    }
  });

  it('once we have sunk they come up from under us instead, from farther off, to the very same places', () => {
    for (const i of [0, 12, 35, 69]) {
      const since = all(-1);
      since[i] = 0;
      const start = lights(0, since, null, false, 0, true)[i]!;
      let last = start;
      for (let s = 1 / 60; s < FALL + 1; s += 1 / 60) {
        since[i] = s;
        const now = lights(s, since, null, false, 0, true)[i]!;
        expect(apart(now, last), `${i} at ${s.toFixed(2)}`).toBeLessThan(8);
        last = now;
      }
      expect(start.y - last.y).toBeGreaterThan(50);
      expect(last).toEqual(lights(FALL + 1 - ((FALL + 1) % (1 / 60)), since)[i]);
    }
  });

  it('hang where they are as we sink past them', () => {
    const [here, above] = [lights(5, all(9)), lights(5, all(9), null, false, 200)];
    here.forEach((l, i) => expect(above[i]).toMatchObject({ x: l.x, bright: l.bright, size: l.size }));
    here.forEach((l, i) => expect(l.y - above[i]!.y).toBeCloseTo(200, 3));
  });

  it('flares as it catches, and glimmers after', () => {
    const since = all(FALL);
    const caught = lights(9, since);
    since.fill(FALL + 6);
    const later = lights(9, since);
    for (let i = 0; i < SEVENTY; i++) {
      expect(caught[i]!.bright).toBeGreaterThan(later[i]!.bright + 1);
      expect(later[i]!.bright).toBeGreaterThan(0.45);
      expect(later[i]!.bright).toBeLessThan(1.05);
    }
  });
});

describe('the thread between them', () => {
  const thread = (t: number, since: ArrayLike<number>, swim: Swim | null = null): { x: number; y: number; bright: number }[][] => {
    const into = new Float32Array(LIGHT_POINTS * 4);
    lightsAt(into, t, since, W, H, swim, false, 0, false);
    return Array.from({ length: SEVENTY }, (_, i) => [1, 2].map((n) => {
      const [x, y, bright] = into.subarray((i * STEPS_OF + n) * 4);
      return { x: x!, y: y!, bright: bright! };
    }));
  };

  it('is seen between two that stand, fainter than they are, and comes and goes without a step', () => {
    const since = all(-1);
    since[0] = 9;
    since[1] = FALL;
    expect(thread(4, since)[1]!.every((p) => p.bright === 0)).toBe(true);
    since[1] = FALL + 1;
    const [a, b] = [lights(4, since)[0]!, lights(4, since)[1]!];
    for (const p of thread(4, since)[1]!) {
      expect(apart(p, a) + apart(p, b)).toBeCloseTo(apart(a, b), 1);
      expect(p.bright).toBeGreaterThan(0.1);
      expect(p.bright).toBeLessThan(b.bright * 0.6);
    }
    let last = 0;
    for (let s = FALL; s < FALL + 1; s += 1 / 60) {
      since[1] = s;
      const now = thread(4, since)[1]![0]!.bright;
      expect(Math.abs(now - last)).toBeLessThan(0.03);
      last = now;
    }
  });

  it('draws tight and brighter as the breath is held, and is torn as the beat throws them', () => {
    const to = SIGN.map(() => ({ x: 200, y: 90, at: 1.4 }));
    const at = (seconds: number): number => thread(40, all(60), { to, from: HEART, seconds })[1]![0]!.bright; // (at the sign's root, which the beat's light comes to last)
    expect(at(0)).toBeGreaterThan(0.1);
    expect(at(FIRST - 0.01)).toBeGreaterThan(at(0) * 1.5);
    expect(at(FIRST + 0.06)).toBe(0);
  });
});

describe('their going', () => {
  const to = SIGN.map((_, i) => {
    const l = letterOf(i);
    return { x: 200 + l * 20, y: 90, at: l < 7 ? letterTime(0, l) : letterTime(1, l - 7) };
  });
  const flying = (seconds: number) => lights(40 + seconds, all(60), { to, from: HEART, seconds });

  it('waits for the first beat: until then they are only drawn in toward the heart, and brighten, as a breath is held', () => {
    const still = lights(40, all(60));
    flying(0).forEach((l, i) => expect(apart(l, still[i]!)).toBeLessThan(0.5));
    const heart = { x: HEART[0], y: HEART[1] };
    let last = flying(0);
    for (let s = FRAME; s < FIRST; s += FRAME) {
      const now = flying(s);
      now.forEach((l, i) => expect(apart(l, last[i]!), `${i} at ${s.toFixed(2)}`).toBeLessThan(3));
      last = now;
    }
    last.forEach((l, i) => {
      expect(apart(l, heart)).toBeLessThan(apart(still[i]!, heart) + 1);
      expect(apart(l, still[i]!)).toBeLessThan(apart(still[i]!, heart) * 0.3 + 4);
      expect(l.bright).toBeGreaterThan(still[i]!.bright * 1.8);
    });
  });

  it('is outward, away from the heart, and each is in its letter as that takes fire', () => {
    const [before, after] = [flying(FIRST), flying(FIRST + 0.16)];
    const farther = after.filter((l, i) => apart(l, { x: HEART[0], y: HEART[1] }) > apart(before[i]!, { x: HEART[0], y: HEART[1] }) + 20);
    expect(farther.length).toBeGreaterThan(SEVENTY * 0.9);
    to.forEach(({ at, x, y }, i) => {
      expect(at).toBeGreaterThan(FIRST + 0.3);
      expect(apart(flying(at)[i]!, { x, y }), `${i}`).toBeLessThan(1);
    });
  });

  it('is so quick that they are seen by the streaks behind them: from one frame to the next no way is left out, and then they are gone into the stone', () => {
    for (const i of [0, 21, 33, 50, 69]) {
      const streak = (seconds: number) => {
        const into = new Float32Array(LIGHT_POINTS * 4);
        lightsAt(into, 40 + seconds, all(60), W, H, { to, from: HEART, seconds });
        return Array.from({ length: STEPS_OF }, (_, n) => [...into.subarray((i * STEPS_OF + n) * 4, (i * STEPS_OF + n) * 4 + 3)]).filter((p) => p[2]! > 0).map(([x, y, bright]) => ({ x: x!, y: y!, bright: bright! }));
      };
      let last = streak(FIRST + 0.1);
      for (let s = FIRST + 0.1 + FRAME; s < to[i]!.at; s += FRAME) {
        const now = streak(s);
        const nearest = Math.min(...now.map((p) => apart(p, last[0]!)));
        expect(nearest, `${i} at ${s.toFixed(2)}`).toBeLessThan(9); // (where it was a frame ago lies in its streak)
        for (let n = 1; n < now.length; n++) expect(apart(now[n]!, now[n - 1]!), `${i} at ${s.toFixed(2)}`).toBeLessThan(16);
        last = now;
      }
      expect(flying(to[i]!.at + 0.8)[i]!.bright).toBeLessThan(0.01);
    }
  });
});

describe('where nothing is to move', () => {
  it('they come and go where they are', () => {
    const since = all(9);
    const [a, b] = [lights(1, since, null, true), lights(47, since, null, true)];
    a.forEach((l, i) => expect(apart(l, b[i]!)).toBe(0));
    const to = SIGN.map(() => ({ x: 0, y: 0, at: 1 }));
    const half = lights(47, since, { to, from: HEART, seconds: 0.75 }, true);
    half.forEach((l, i) => {
      expect(apart(l, b[i]!)).toBe(0);
      expect(l.bright).toBeCloseTo(b[i]!.bright / 2);
    });
    expect(lights(47, since, { to, from: HEART, seconds: 1 }, true).every((l) => l.bright === 0)).toBe(true);
  });
});
