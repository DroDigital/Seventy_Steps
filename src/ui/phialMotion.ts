/**
 * How what is in a gauge of an affliction moves (docs/AFFLICTION_LOOKS.md §4, "The gauges"; data/gaugeTuning.ts; 2027-01-02): it is told how things stand, in steps, and gives what is to be drawn now
 * (render/instrument/phials.ts), with no jump between: a blow's piece runs in, what wears off leaves its trace on the glass, what takes hold goes on from where the gauge stood, and what a dose ends goes as its own matter does. Numbers only: nothing here knows of the page.
 */

import { GAUGE_FAINT, GAUGE_GOES, PHIAL_MOVES as M } from '../data/gaugeTuning';
import type { PhialFrame } from '../render/instrument/phials';

/** How a gauge stands: how full, how much is left of what has hold of him (0: nothing has). */
export interface Stands {
  readonly fill: number;
  readonly left: number;
}

export type PhialNow = Pick<PhialFrame, 'seen' | 'fill' | 'rest' | 'was' | 'lit' | 'flow' | 'took' | 'ends' | 'beat'>;

/** So long ago that nothing is to be seen of it any more. */
const LONG_AGO = 60;

const near = (now: number, to: number, dt: number, by: number): number => to + (now - to) * Math.exp(-dt / by);
const smooth = (k: number): number => k * k * (3 - 2 * k);

/** How much of a gauge is to be seen, by what is in it. */
export const faint = (s: Stands): number => (s.left > 0 ? 1 : Math.min(1, GAUGE_FAINT.from + (1 - GAUGE_FAINT.from) * (s.fill / GAUGE_FAINT.by)));

export function createPhialMotion() {
  const now = { seen: 0, fill: 0, rest: 0, was: 0, lit: 0, flow: 0, took: LONG_AGO, ends: 0, beat: 0 };
  let to: Stands = { fill: 0, left: 0 };
  let there = false; // it is on the screen
  let risen = LONG_AGO; // seconds since something was added to it
  let goes: { at: number; fill: number; rest: number; seen: number; dries: number } | null = null;

  const fresh = (): void => void Object.assign(now, { seen: 0, fill: 0, rest: 0, was: 0, lit: 0, flow: 0, took: LONG_AGO, ends: 0 });

  return {
    /** Something of it still changes of itself, so that it is worth more pictures a second. */
    get lively(): boolean {
      return now.took < 1.2 || !!goes || risen < 0.3;
    },
    /** How things stand now. */
    set(s: Stands): void {
      if (!there || goes) {
        if (!there) fresh();
        if (!there && s.left > 0) Object.assign(now, { lit: 1, rest: s.left, was: s.left });
        [there, goes, now.ends] = [true, null, 0];
      }
      if (s.fill > to.fill + 0.002) risen = 0;
      to = s;
    },
    /** It takes hold of him this moment. */
    takes(): void {
      if (to.fill <= 0) now.fill = 0; // (the same stuff goes on as what has hold of him)
      Object.assign(now, { took: 0, seen: Math.max(now.seen, M.springs), lit: Math.min(now.lit, 0.25), rest: Math.max(now.was, now.rest) });
    },
    /** Nothing is left of it, or a dose has ended it: it runs dry and goes. */
    leaves(): void {
      const level = Math.max(now.fill, now.rest);
      goes = { at: 0, fill: now.fill, rest: now.rest, seen: now.seen, dries: level < 0.03 ? 0 : GAUGE_GOES.drains / 1000 };
      to = { fill: 0, left: 0 };
    },
    /** It is off the screen. */
    gone(): void {
      if (!there) return;
      there = false;
      goes = null;
      to = { fill: 0, left: 0 };
      fresh();
    },
    /** `dt` seconds later. `still`: nothing moves for its own sake. `heart`: the beats of the heart whose blood it is, where there is one to go by. */
    step(dt: number, still = false, heart?: number): PhialNow {
      const d = Math.min(Math.max(dt, 0), 0.6);
      const [level, held] = [Math.max(now.fill, now.rest), to.left > 0];
      now.took = Math.min(LONG_AGO, still ? LONG_AGO : now.took + d);
      risen = Math.min(LONG_AGO, risen + d);
      if (goes) {
        goes.at += d;
        const k = goes.dries ? Math.min(1, goes.at / goes.dries) : 1;
        now.fill = goes.fill * (1 - smooth(k));
        now.rest = goes.rest * (1 - smooth(k));
        now.ends = goes.dries ? k : 0;
        now.seen = goes.seen * (1 - smooth(Math.min(1, Math.max(0, (goes.at - goes.dries) / (GAUGE_GOES.fades / 1000 - 0.18)))));
        now.flow = near(now.flow, -1, d, 0.1);
        if (!goes.dries) now.lit = near(now.lit, 0, d, M.lets);
      } else {
        now.fill = near(now.fill, to.fill, d, M.fills);
        now.rest = near(now.rest, to.left, d, M.fills);
        now.lit = near(now.lit, held ? 1 : 0, d, held ? M.turns : M.lets);
        now.seen = near(now.seen, faint(to), d, M.seen);
        const falls = level > Math.max(now.fill, now.rest) + 1e-5;
        now.flow = near(now.flow, risen < M.rises ? 1 : falls && !held ? -1 : 0, d, risen < M.rises ? 0.06 : 0.3);
        now.ends = 0;
      }
      const has = Math.max(now.fill, now.rest);
      now.was = Math.max(has, goes ? now.was : near(now.was, has, d, M.clings));
      const full = Math.max(now.fill * 0.8, now.rest);
      if (!still) now.beat = heart ?? (now.beat + d * (M.beats[0] + (M.beats[1] - M.beats[0]) * full)) % 1000;
      return { ...now };
    },
  };
}

export type PhialMotion = ReturnType<typeof createPhialMotion>;
