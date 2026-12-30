/**
 * What the thing in the deep does behind the title, beat by beat (render/deep/score.ts): it beats where the theme's great hits are, also over the seam of the
 * theme's own loop; its twelve beats have no seam and nothing in them jumps; and where it stands is where the score says it is seen, in any window.
 */
import { describe, expect, it } from 'vitest';
import { THEME } from '../src/data/tuning';
import { BEAT, BEATS, beatsHeard, createPulse, FIRST, FOCAL, HEM, LAG, LAGS, LOOP, poiseOf, squeeze, standsAt, thrust, type Stance } from '../src/render/deep/score';
import { still, type Four, type Moment } from '../src/render/deep/moment';

const PASS = 205.06; // seconds of the theme's loop (render/audio/themeLoop.ts)
const FRAME = 1 / 60;
const at = (beats: number, more: Partial<Moment> = {}): Moment => Object.assign(still(), { beats, rise: 1, lit: 3, open: 1 }, more);
/** Where a point of the thing (its own measure) is seen: halves of the picture's height from its middle. */
const seen = (m: Moment, aspect: number, [x, y, z]: readonly [number, number, number]): [number, number, number] => {
  const { turns, ats } = poiseOf(m, aspect);
  const p = [0, 1, 2].map((row) => turns[row]! * x + turns[3 + row]! * y + turns[6 + row]! * z + ats[row]!) as [number, number, number];
  return [(p[0] * FOCAL) / -p[2], (p[1] * FOCAL) / -p[2], p[2]];
};

/** Where the page says that the name and the menu stand (their middles and half their sizes, in shares of the picture), read out of the running title. */
const PLACES: readonly { readonly name: string; readonly aspect: number; readonly title: Four; readonly menu: Four }[] = [
  { name: 'no journey kept, 1280x720', aspect: 16 / 9, title: [0.5, 0.677, 0.144, 0.114], menu: [0.5, 0.34, 0.197, 0.132] },
  { name: 'journeys kept, 1280x720', aspect: 16 / 9, title: [0.5, 0.732, 0.144, 0.114], menu: [0.5, 0.34, 0.197, 0.22] },
  { name: 'in French, 2560x1080', aspect: 854 / 360, title: [0.5, 0.732, 0.108, 0.114], menu: [0.5, 0.34, 0.148, 0.22] },
  { name: 'in German, 1024x768', aspect: 4 / 3, title: [0.5, 0.723, 0.18, 0.107], menu: [0.5, 0.34, 0.246, 0.206] },
];

/** And the one in which the name fills the pupil, from corner to corner. */
const TIGHT = { name: 'journeys kept, 960x540', aspect: 16 / 9, title: [0.5, 0.823, 0.192, 0.152] as Four, menu: [0.5, 0.34, 0.263, 0.293] as Four };

describe('its pulse', () => {
  it('falls on the theme\'s great hits, the first of them just after the menu opens', () => {
    expect(FIRST).toBeCloseTo(THEME.hit - THEME.from);
    for (let n = 0; n <= THEME.pulse.last; n++) expect(beatsHeard(THEME.hit + n * THEME.pulse.every, PASS)).toBeCloseTo(n, 6);
    expect(BEATS * BEAT).toBeCloseTo(LOOP);
  });

  it('is drawn out once where the theme\'s ending runs into its beginning, and never stands or goes back', () => {
    let last = beatsHeard(0.25, PASS); // (a pass of the loop comes in a quarter of a second into the track)
    const first = last;
    for (let s = 0.25 + FRAME; s <= PASS + 0.25; s += FRAME) {
      const now = beatsHeard(s, PASS);
      expect(now).toBeGreaterThan(last);
      expect(now - last).toBeLessThan((FRAME / BEAT) * 1.01);
      last = now;
    }
    expect(last - first).toBeCloseTo(THEME.pulse.last + 1, 2);
  });

  it('runs by itself until the theme is heard, and then goes over to it without a jolt', () => {
    const pulse = createPulse();
    pulse.begin(0);
    for (let s = 0; s < FIRST - 1e-9; s += FRAME) pulse.pass(FRAME);
    expect(pulse.beats).toBeCloseTo(0, 1);
    let where = THEME.from + FIRST - 0.4; // it sounded four tenths of a second late
    pulse.hear(where, PASS);
    let last = pulse.beats;
    for (let s = 0; s < 60; s += FRAME) {
      pulse.pass(FRAME);
      where += FRAME;
      expect(pulse.beats).toBeGreaterThan(last - 1e-9);
      expect(pulse.beats - last).toBeLessThan((FRAME / BEAT) * 2.2);
      last = pulse.beats;
      if (s > 6) expect(pulse.beats).toBeCloseTo(beatsHeard(where, PASS), 2);
    }
  });
});

describe('its score', () => {
  const KEYS = ['tip', 'lean', 'turn', 'x', 'y', 'wide', 'words', 'eye', 'whole'] as const;

  it('has no seam, and nothing in it jumps', () => {
    let last: Stance = standsAt(BEATS);
    for (let b = BEATS + FRAME / BEAT; b <= BEATS * 2; b += FRAME / BEAT) {
      const now = standsAt(b);
      for (const k of KEYS) expect(Math.abs(now[k] - last[k]), `${k} at ${b.toFixed(2)}`).toBeLessThan(0.02);
      last = now;
    }
    for (const b of [0.5, 2, 4.4, 7, 9.6, 11.3]) for (const k of KEYS) expect(standsAt(b + BEATS)[k]).toBeCloseTo(standsAt(b + 2 * BEATS)[k], 6);
  });

  it('hangs as a canopy over the name at the first hit, and is the eye at the second', () => {
    for (const b of [-1, -0.2, 0, 0.29]) expect(standsAt(b).eye).toBe(0);
    for (const b of [1.05, 2, 2.99]) expect(standsAt(b).eye).toBe(1);
    expect(standsAt(5).eye).toBeLessThan(0.01);
  });

  it('is thrust on by each beat, quickly, and sinks back slowly until the next', () => {
    expect([thrust(3), thrust(4)]).toEqual([0, 0]);
    let most = 0;
    let when = 0;
    for (let x = 0; x < 1; x += 0.01) if (thrust(x) > most) [most, when] = [thrust(x), x];
    expect(most).toBeGreaterThan(0.95);
    expect(when).toBeLessThan(0.3);
    expect(squeeze(0)).toBeCloseTo(0, 3);
    expect(Math.max(...Array.from({ length: 100 }, (_, i) => squeeze(i / 100)))).toBeGreaterThan(0.95);
    expect(squeeze(0.93)).toBeLessThan(-0.05); // (it opens a little wider before it draws in)
  });
});

describe('where it is seen', () => {
  it('is turned and not bent: its axes stay square to one another', () => {
    for (const b of [0.1, 0.7, 2, 3.6, 5.9]) {
      const { turns } = poiseOf(at(b, { gaze: [0.6, -0.4] }), 16 / 9);
      expect(turns).toHaveLength(LAGS * 9);
      for (let n = 0; n < LAGS; n++) {
        const axis = (c: number): number[] => [0, 1, 2].map((r) => turns[n * 9 + c * 3 + r]!);
        for (const [p, q] of [[0, 0], [1, 1], [2, 2], [0, 1], [1, 2], [0, 2]] as const) expect(axis(p).reduce((s, v, i) => s + v * axis(q)[i]!, 0)).toBeCloseTo(p === q ? 1 : 0, 5);
      }
    }
  });

  it('has its hem in the gap between the name and the menu, as wide as the score says or as its crown has room for, and its crown over the name', () => {
    const m = at(0);
    const { x, y, wide } = standsAt(0);
    const { iris } = poiseOf(m, 16 / 9);
    const [hx, hy] = seen(m, 16 / 9, [0, 0, 0]);
    expect(hx).toBeCloseTo(x, 2);
    expect(hy).toBeCloseTo(m.title[1] - m.title[3] + (m.menu[1] + m.menu[3]) - 1 + y, 2);
    const [[left], [right]] = [seen(m, 16 / 9, [-HEM, 0, 0]), seen(m, 16 / 9, [HEM, 0, 0])]; // (it is turned a little: one side is nearer than the other)
    expect((right - left) / 2).toBeCloseTo(iris[2], 1);
    expect(iris[2]).toBeLessThanOrEqual(wide);
    expect(iris[2]).toBeGreaterThan(wide * 0.8);
    expect(seen(m, 16 / 9, [0, 0.55, 0])[1]).toBeGreaterThan((m.title[1] + m.title[3]) * 2 - 1);
  });

  it.each([...PLACES, TIGHT])('hangs over the name with all of its crown in the picture, wider than the name: $name', ({ aspect, title, menu }) => {
    for (let b = 0; b < 0.3; b += 0.01) {
      const m = at(b, { title, menu });
      const crown = 0.53 * (1 + 0.15 * squeeze(b)); // (its shape: `bell` in thing.ts)
      expect(seen(m, aspect, [0, crown, 0])[1], b.toFixed(2)).toBeLessThan(1);
    }
    expect(poiseOf(at(0, { title, menu }), aspect).iris[2]).toBeGreaterThan(title[2] * 2 * aspect);
  });

  it.each([...PLACES, TIGHT])('never leaps, whatever part of it is looked at, in all of its loop: $name', ({ aspect, title, menu }) => {
    const parts = [[0, 0, 0], [0, 0.55, 0], [HEM, 0, 0], [0, -1, 0]] as const;
    let last = parts.map((p) => seen(at(BEATS, { title, menu }), aspect, p));
    for (let b = BEATS + FRAME / BEAT; b <= BEATS * 2; b += FRAME / BEAT) {
      const m = at(b, { title, menu });
      const now = parts.map((p) => seen(m, aspect, p));
      now.forEach((p, i) => expect(Math.hypot(p[0] - last[i]![0], p[1] - last[i]![1]), `${i} at ${b.toFixed(2)}`).toBeLessThan(0.06));
      last = now;
    }
  });

  it('lets what hangs from it come after: each of the poses it is drawn by is the one it had a little before', () => {
    const [now, then] = [poiseOf(at(0.6), 16 / 9), poiseOf(at(0.6 - LAG), 16 / 9)];
    for (let i = 0; i < 9; i++) expect(now.turns[9 + i]).toBeCloseTo(then.turns[i]!, 5);
    for (let i = 0; i < 3; i++) expect(now.ats[3 + i]).toBeCloseTo(then.ats[i]!, 5);
  });

  it.each(PLACES)('holds the name, to its corners, and all of the menu in its pupil, and that in its iris: $name', ({ aspect, title, menu }) => {
    for (const b of [2, 2.02, 2.05, 2.3]) { // (a beat draws it in)
      const { pupil, iris, eye } = poiseOf(at(b, { title, menu }), aspect);
      expect(eye).toBe(1);
      const within = (x: number, y: number): number => Math.hypot((x - pupil[0]) / pupil[2], (y - pupil[1]) / pupil[3]);
      expect(within(title[2] * 1.8 * aspect, (title[1] + title[3] * 0.5) * 2 - 1)).toBeLessThan(1);
      expect(within(menu[2] * 1.2 * aspect, (menu[1] - menu[3]) * 2 - 1)).toBeLessThan(1);
      expect(iris[2]).toBeGreaterThan(pupil[2] * 1.15);
      expect(iris[2] - Math.abs(iris[0])).toBeLessThan(aspect * 1.05); // (its rim is seen at the sides)
    }
  });

  it.each([...PLACES, TIGHT])('has the light on the wet of it nowhere on a letter of the name, and on the eye: $name', ({ aspect, title, menu }) => {
    for (const b of [2, 2.05, 2.5]) {
      const { glint, pupil, iris } = poiseOf(at(b, { title, menu }), aspect);
      const [side, top] = [title[2] * 1.8 * aspect, (title[1] + title[3] * 0.5) * 2 - 1];
      for (let t = -1; t <= 1; t += 0.1) { // (a short bow, that leans as the pupil's edge does there: `g` in thing.ts)
        const [along, across] = [t * 0.11, -((t * 0.11) ** 2) * 1.6 - 0.024];
        const [x, y] = [glint[0] + (along * 0.8 - across * 0.6) * pupil[3], glint[1] + (along * 0.6 + across * 0.8) * pupil[3]];
        expect(x < -side || y > top, `${b}, ${t.toFixed(1)}: ${x.toFixed(3)} ${y.toFixed(3)} against ${(-side).toFixed(3)} ${top.toFixed(3)}`).toBe(true);
      }
      const far = Math.hypot(glint[0] - pupil[0], glint[1] - pupil[1]);
      expect(far).toBeGreaterThan(pupil[3] * 0.85);
      expect(far).toBeLessThan(iris[2] * 0.8);
    }
  });

  it('turns to what it looks at, its pupil further than the rest of it, and lets no word out of it by that', () => {
    const [us, there] = [poiseOf(at(2), 16 / 9), poiseOf(at(2, { gaze: [1, 0] }), 16 / 9)];
    expect(there.pupil[0] - us.pupil[0]).toBeGreaterThan((there.iris[0] - us.iris[0]) * 2);
    for (const { aspect, title, menu } of PLACES) {
      for (const gaze of [[1, 0], [-1, 0], [0, -1], [0.7, -0.7]] as const) {
        const { pupil } = poiseOf(at(2, { title, menu, gaze }), aspect);
        for (const y of [title[1] * 2 - 1, menu[1] * 2 - 1, (menu[1] - menu[3] * 0.8) * 2 - 1]) expect(Math.hypot(pupil[0] / pupil[2], (y - pupil[1]) / pupil[3])).toBeLessThan(1);
      }
    }
  });

  it('is seen as an eye where it only looks in, between two places, small and where it is told', () => {
    const { iris, pupil, eye } = poiseOf(at(0.3, { looks: true, eye: [0.1, 0.2, 0.5, 1] }), 16 / 9);
    expect(eye).toBe(1);
    expect(iris[0]).toBeCloseTo(0.1 * 2 * (16 / 9), 2);
    expect(iris[1]).toBeCloseTo(0.4, 2);
    expect(iris[2]).toBeGreaterThan(0.5);
    expect(iris[2]).toBeLessThan(0.75);
    expect(pupil[2]).toBeLessThan(iris[2] * 0.5);
  });

  it('goes up past us as we sink, threads and all', () => {
    const [here, gone] = [seen(at(0), 16 / 9, [0, -1.2, 0]), seen(at(0, { sunk: 2 }), 16 / 9, [0, -1.2, 0])];
    expect(gone[1] - here[1]).toBeGreaterThan(3);
  });
});
