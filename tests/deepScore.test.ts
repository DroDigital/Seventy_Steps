/**
 * What the thing in the deep does behind the title, beat by beat (render/deep/score.ts): it beats where the theme's great hits are, also over the seam of the
 * theme's own loop; its twelve beats have no seam and nothing in them jumps; and where it stands is where the score says it is seen, in any window.
 */
import { describe, expect, it } from 'vitest';
import { THEME } from '../src/data/tuning';
import { BEAT, BEATS, beatsHeard, createPulse, FIRST, FOCAL, heaved, HEM, LAG, LAGS, LOOP, poiseOf, squeeze, standsAt, thrust, type Stance } from '../src/render/deep/score';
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
  const KEYS = ['tip', 'lean', 'turn', 'x', 'y', 'wide', 'words', 'eye', 'whole', 'woven', 'open', 'sees'] as const;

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
    for (const b of [-1, -0.2, 0, 0.29]) expect(standsAt(b)).toMatchObject({ eye: 0, woven: 0, open: 0, sees: 0 });
    for (const b of [1.25, 2, 2.99]) expect(standsAt(b)).toMatchObject({ eye: 1, woven: 1, open: 1, sees: 1 });
    expect(standsAt(1).open).toBeGreaterThan(0.95); // (the hit finds it open)
    expect(standsAt(5)).toMatchObject({ eye: 0, woven: 0, open: 0, sees: 0 });
  });

  it('becomes the eye, and is itself again, in one movement whose parts begin and end one after another, and none of them in a moment', () => {
    const spans = (from: number, to: number): Record<(typeof KEYS)[number], [number, number]> => {
      const all = {} as Record<(typeof KEYS)[number], [number, number]>;
      for (const k of KEYS) {
        const [a, z] = [standsAt(from)[k], standsAt(to)[k]];
        const share = (b: number): number => (standsAt(b)[k] - a) / (z - a);
        const steps = Array.from({ length: 2001 }, (_, i) => from + ((to - from) * i) / 2000);
        all[k] = [steps.find((b) => share(b) > 0.02)!, steps.find((b) => share(b) > 0.98)!];
      }
      return all;
    };
    for (const [from, to] of [[0.3, 1.25], [7.5, 9.4]] as const) {
      const is = spans(from, to);
      expect(is.tip[0]).toBeLessThan(is.woven[0]); // it turns; its ribs fray into an iris; the pupil opens in that; and it sees
      expect(is.woven[0]).toBeLessThan(is.open[0]);
      expect(is.open[1]).toBeLessThan(is.sees[1]);
      expect(is.open[0]).toBeLessThan(is.tip[1]); // (one runs into the other: nothing waits)
      expect(is.woven[0]).toBeLessThan(is.tip[0] + (is.tip[1] - is.tip[0]) * 0.75);
      for (const k of ['woven', 'open'] as const) expect((is[k][1] - is[k][0]) * BEAT, k).toBeGreaterThan(1.2); // seconds (it had come and gone in a third of one)
    }
    for (const [from, to] of [[3, 4.4], [10, 11.95]] as const) {
      const is = spans(from, to);
      expect(is.sees[1]).toBeLessThan(is.open[1]); // it lets go of what it looked at; the pupil shuts; the fibres gather into ribs; and it turns away
      expect(is.open[1]).toBeLessThan(is.woven[1]);
      expect(is.woven[1]).toBeLessThan(is.tip[1]);
      expect(is.tip[0]).toBeLessThan(is.woven[1]);
      for (const k of ['woven', 'open'] as const) expect((is[k][1] - is[k][0]) * BEAT, k).toBeGreaterThan(1.2);
    }
  });

  it('heaves once, softly, on the bar between two hits to turn into the eye and out of it, and at no other time', () => {
    const at_ = Array.from({ length: BEATS * 200 }, (_, i) => i / 200).filter((b, i, all) => i > 0 && heaved(b) < heaved(all[i - 1]!));
    expect(at_.map((b) => Math.round(b * 2) / 2)).toEqual([0.5, 3.5, 8.5, 10.5]);
    for (const b of at_) expect(standsAt(b + 0.35).tip).not.toBeCloseTo(standsAt(b - 0.02).tip, 1);
    expect(heaved(0.4)).toBeGreaterThan(1);
    expect(heaved(-0.5)).toBeGreaterThan(1);
    expect(heaved(BEATS * 3 + 0.7)).toBeCloseTo(0.2, 6);
  });

  it('is thrust on by each beat, quickly, and sinks back slowly until the next', () => {
    expect([thrust(2), thrust(3)]).toEqual([0, 0]);
    expect(thrust(0.74)).toBeGreaterThan(thrust(1.74) * 1.5); // (and once more, by a heave)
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
      const { turns } = poiseOf(at(b), 16 / 9);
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
      const { pupil, iris, eye, looks, opens } = poiseOf(at(b, { title, menu }), aspect);
      expect([eye, looks, opens]).toEqual([1, 1, 1]);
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

  it('turns to what it looks at, straight toward it, its pupil further than the rest of it, and lets no word out of it by that', () => {
    const [us, there] = [poiseOf(at(2), 16 / 9), poiseOf(at(2, { gaze: [1, 0], trails: [1, 0] }), 16 / 9)];
    expect(there.pupil[0] - us.pupil[0]).toBeGreaterThan((there.iris[0] - us.iris[0]) * 2);
    for (const { name, aspect, title, menu } of PLACES) {
      const from = poiseOf(at(2, { title, menu }), aspect).pupil;
      for (let turn = 0; turn < 24; turn++) {
        const gaze = [Math.cos((turn * Math.PI) / 12), Math.sin((turn * Math.PI) / 12)] as const;
        const { pupil } = poiseOf(at(2, { title, menu, gaze, trails: gaze }), aspect);
        const [x, y] = [pupil[0] - from[0], pupil[1] - from[1]];
        expect((x * gaze[0] + y * gaze[1]) / Math.hypot(x, y), name).toBeGreaterThan(0.999); // (one can tell by it where the pointer is)
        const within = (px: number, py: number): number => Math.hypot((px - pupil[0]) / pupil[2], (py - pupil[1]) / pupil[3]);
        for (const side of [-1, 1]) {
          expect(within(side * title[2] * 1.8 * aspect, (title[1] + title[3] * 0.5) * 2 - 1), `${name}, ${turn}`).toBeLessThan(1);
          expect(within(side * menu[2] * 1.2 * aspect, (menu[1] - menu[3]) * 2 - 1), `${name}, ${turn}`).toBeLessThan(1);
        }
      }
    }
  });

  it('follows nothing but as an eye that is open: its body never, and nothing of it before it is one or once it is none any more', () => {
    let [seeing, blind] = [0, 0];
    for (let b = 0; b < BEATS; b += 0.01) {
      const [left, right] = [[-1, 0.6], [1, -0.6]].map(([x, y]) => poiseOf(at(b, { gaze: [x!, y!], trails: [x!, y!], stirs: x! > 0 ? 1 : 0 }), 16 / 9)) as [ReturnType<typeof poiseOf>, ReturnType<typeof poiseOf>];
      for (const k of ['turns', 'ats', 'faceds', 'heart'] as const) expect(Array.from(left[k]), `${k} at ${b.toFixed(2)}`).toEqual(Array.from(right[k]));
      if (left.looks > 0.95 && left.opens > 0.9) seeing++;
      else {
        blind++;
        for (const k of ['iris', 'pupil', 'glint', 'aside'] as const) left[k].forEach((v, i) => expect(v, `${k} at ${b.toFixed(2)}`).toBeCloseTo(right[k][i]!, 9));
        expect(left.awake, `awake at ${b.toFixed(2)}`).toBeCloseTo(right.awake, 9);
      }
    }
    const open = [0, 1].map((stirs) => poiseOf(at(2, { stirs }), 16 / 9).awake) as [number, number];
    expect(open[0]).toBeGreaterThan(0.1); // (its iris does not go out between two beats, or nobody could tell where it looks)
    expect(open[1]).toBeGreaterThan(open[0] * 1.5);
    expect(seeing).toBeGreaterThan(300);
    expect(blind).toBeGreaterThan(500);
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
