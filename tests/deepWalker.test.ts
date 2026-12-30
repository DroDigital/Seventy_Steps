/** Whoever walked into a gate walks on in its window (render/deep/walker.ts, docs/VEIL.md): where they are, and which of the pictures of them is seen. */

import { describe, expect, it } from 'vitest';
import { createWalker, LANDS, type Shot, sideSeen, SLOTS, type Walk, type Walker, type Walks } from '../src/render/deep/walker';

const DT = 1 / 60;
const HZ = 1.33;
const TO = 4;

/** As the world tells of them, `out` metres past the pane. */
const walks = (out: number, phase: number, o: Partial<Walks> = {}): Walks => ({
  at: [0.2, 0, out], to: [0, 0.4, TO], rises: [0, 0, 0, 0, 0, 0, 0.2, 0.4, 0.4, 0.4], phase, hz: HZ, pace: 2.4,
  middle: [1, 0], rests: [-0.4, 1, -3], wick: [0.3, 0.8, 0.1, 1], light: [1, 0.7, 0.3], reach: [9, 0.4], dark: 0.5, ...o,
});
const slotOf = (phase: number): number => Math.floor((phase - Math.floor(phase)) * SLOTS) % SLOTS;
const shotAt = (phase: number): Shot => ({ slot: slotOf(phase), phase, wick: [0.3, 0.8, 0.1] });

/** They walk in for so many seconds, a picture of each frame on its way for `late` of them; and what is seen in each. */
function walkedIn(w: Walker, seconds = 1.3, late = 2, from = 0.4): { phase: number; seen: { slot: number; phase: number }[] } {
  let phase = from;
  const seen = [];
  const under: Shot[] = [];
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) {
    phase += HZ * DT;
    w.told(walks(-1.6 + (3.2 * i) / n, phase));
    if (w.now) seen.push({ slot: w.now.slot, phase });
    under.push(shotAt(phase));
    if (under.length > late) w.shot(under.shift()!);
    w.pass(DT, false);
  }
  for (const s of under) w.shot(s);
  return { phase, seen };
}
/** How far one phase is from another, round the stride. */
const apart = (a: number, b: number): number => Math.abs(a - b - Math.round(a - b));
const phaseOf = (slot: number): number => (slot + 0.5) / SLOTS;
const run = (w: Walker, seconds: number, made = false): Walk[] => Array.from({ length: Math.round(seconds / DT) }, () => (w.pass(DT, made), w.now!));

describe('one whom the world takes back (2026-12-30: a fight took hold of them on the way in)', () => {
  it.each([0, 0.5])('goes from where they were seen to where it has them, at no leap, though it told nothing of them for a while and has walked them %f m on since', (on) => {
    const w = createWalker();
    const { phase } = walkedIn(w);
    w.free();
    let was = run(w, 0.4).at(-1)!.middle[2];
    w.back();
    let out = 1.6 + on;
    for (let i = 0; i < 40; i++) {
      out -= 4 * DT;
      w.told(walks(out, phase + i / 30));
      w.pass(DT, false);
      const at = w.now!.middle[2];
      expect(Math.abs(at - was)).toBeLessThan(0.3);
      expect(at).toBeLessThanOrEqual(was); // (and never on into it again)
      was = at;
    }
    expect(was).toBeCloseTo(out, 1);
  });

  it('is not seen where the last one was, when another walks in', () => {
    const w = createWalker();
    walkedIn(w);
    w.free();
    run(w, 0.4);
    w.back();
    w.clear();
    walkedIn(w, 0.5);
    expect(w.now!.middle[2]).toBeCloseTo(-1.6 + (3.2 * 29) / 30, 5);
  });
});

describe('whoever walked into a gate walks on in its window', () => {
  it('nobody is seen before there is a picture of them, nor once the world has them again', () => {
    const w = createWalker();
    w.told(walks(-1, 0.1));
    expect(w.now).toBeNull();
    walkedIn(w);
    expect(w.now).not.toBeNull();
    w.clear();
    expect(w.now).toBeNull();
    w.pass(DT, true);
    expect(w.now).toBeNull();
  });

  it('while the world has them they are where it has them, in the step they were last seen in', () => {
    const w = createWalker();
    for (const s of walkedIn(w, 1.6).seen) expect(apart(phaseOf(s.slot), s.phase)).toBeLessThan(0.09);
    expect(w.now!.middle[2]).toBeCloseTo(1.6, 1);
  });

  it('a picture of the run they came in at never comes back among those of their walk', () => {
    const w = createWalker();
    for (let k = 0; k < SLOTS; k++) w.shot(shotAt(-0.6 + k / SLOTS)); // (a stride before)
    const { phase } = walkedIn(w, 0.7 / HZ, 0, 0.4); // seven tenths of a stride: the other places have no picture of it
    const own = new Set(Array.from({ length: 100 }, (_, i) => slotOf(phase - (0.72 * i) / 100)));
    w.free();
    for (const { slot } of run(w, 0.2)) expect(own.has(slot) || apart(phaseOf(slot), phase - 0.85) < 0.2, String(slot)).toBe(true);
    const old = createWalker();
    for (let k = 0; k < SLOTS; k++) old.shot(shotAt(-0.6 + k / SLOTS));
    old.shot(shotAt(phase + 3)); // (three strides on: none of the others is of their walk)
    old.told(walks(0, phase + 3));
    old.free();
    for (const { slot } of run(old, 0.5)) expect(slot).toBe(slotOf(phase));
  });

  it('they go on from there without a leap: no farther in a frame than they walk, and through every step in its turn', () => {
    const w = createWalker();
    walkedIn(w, 1.6);
    w.told(walks(1.6, 0.4 + 1.6 * HZ));
    let was = w.now!;
    w.free();
    for (const now of run(w, 0.6)) {
      expect(now.middle[2] - was.middle[2]).toBeGreaterThanOrEqual(0);
      expect(now.middle[2] - was.middle[2]).toBeLessThan(3 * DT);
      expect(Math.abs(now.middle[1] - was.middle[1])).toBeLessThan(0.03);
      expect(apart(phaseOf(now.slot), phaseOf(was.slot))).toBeLessThan(0.07);
      was = now;
    }
  });

  it('where that land is long in the making they stand and wait short of their place, with their boots together', () => {
    const w = createWalker();
    walkedIn(w);
    w.shot({ slot: 'stands', phase: 0, wick: [0.3, 0.7, 0] });
    w.free();
    const seen = run(w, 4);
    const end = seen.at(-1)!;
    expect(end.stands).toBe(1);
    expect(TO - end.middle[2]).toBeGreaterThan(1.2);
    expect(end.middle[2]).toBe(seen.at(-60)!.middle[2]);
    const [half] = [phaseOf(end.slot) * 2];
    expect(apart(half, 0.54)).toBeLessThan(0.12); // (a boot under them: stridePhase.ts STRIDE_START.from)
    const dies = seen.findIndex((s) => s.stands > 0);
    expect(end.middle[2] - seen[dies]!.middle[2]).toBeLessThan(0.3); // (nobody who still walks is seen to stand)
  });

  it('a boot that comes down on this clock is told of, the right and the left by turns: none while the world has them, none while they stand (2026-12-30)', () => {
    const w = createWalker();
    const fell: (number | null)[] = [];
    const goes = (seconds: number, made = false): number[] => {
      const n = [];
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        w.pass(DT, made);
        if (w.fell) n.push(w.fell);
      }
      return n;
    };
    w.told(walks(-1, 0.1));
    fell.push(w.fell);
    walkedIn(w);
    fell.push(w.fell);
    expect(fell).toEqual([null, null]);
    w.free();
    const on = goes(4);
    expect(on.length).toBeGreaterThan(0);
    expect(goes(1)).toEqual([]); // (they stand by now)
    w.lands();
    const last = goes(LANDS + 2 * DT, true);
    const all = [...on, ...last];
    for (let i = 1; i < all.length; i++) expect(all[i]).toBe(-all[i - 1]!);
    w.clear();
    expect(w.fell).toBeNull();
  });

  for (const waits of [0, 0.3, 1.1, 3]) {
    it(`they are at their place as the world has them there, after ${waits} s in the dark`, () => {
      const w = createWalker();
      const { phase } = walkedIn(w);
      w.free();
      w.shot({ slot: 'stands', phase, wick: [0.3, 0.7, 0] });
      run(w, waits);
      w.shot({ slot: 'arrived', phase, wick: [0.3, 0.75, 0], tint: [0.8, 0.9, 1.4] });
      const from = w.now!.middle[2];
      w.lands();
      const seen = run(w, LANDS + 2 * DT, true);
      let was = from;
      for (const s of seen) {
        expect(s.middle[2]).toBeGreaterThanOrEqual(was - 1e-6); // never back
        expect(s.middle[2] - was).toBeLessThan(0.16);
        was = s.middle[2];
      }
      const end = seen.at(-1)!;
      expect(end.middle).toEqual([expect.closeTo(0, 5), expect.closeTo(1.4, 5), expect.closeTo(TO, 5)]);
      expect(end.arrived).toBe(1);
      expect(end.stands).toBe(0);
      expect(end.slot).toBe(slotOf(phase)); // the step that the world stands still in
      expect(end.tint).toEqual([0.8, 0.9, 1.4].map((v) => expect.closeTo(v, 5)));
      expect(seen[Math.floor(seen.length / 2)]!.arrived).toBe(0);
    });
  }

  it('the pictures of them from two sides lie on the way round from the one eye to the other', () => {
    expect(sideSeen(1, [0, 0, -1], [1, 0, 0], [0, 0, -1])).toBe(0);
    expect(sideSeen(3, [0, 0, -1], [1, 0, 0], [0, 0, -4])).toBeCloseTo(0, 5);
    expect(sideSeen(3, [0, 0, -1], [1, 0, 0], [2, 0, 0])).toBeCloseTo(2, 5);
    expect(sideSeen(3, [0, 0, -1], [1, 0, 0], [1, 0, -1])).toBeCloseTo(1, 5);
    expect(sideSeen(3, [0, 0, -1], [1, 0, 0], [-1, 0, -1])).toBeCloseTo(0, 5); // (off that way altogether)
  });
});
