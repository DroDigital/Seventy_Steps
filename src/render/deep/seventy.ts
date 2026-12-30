/**
 * The seventy lights (2026-12-28; docs/TITLE.md): one for each step down. Before the menu they come down with the snow, one by one as the game is
 * made ready, and catch on something that cannot be seen; from its root to its crown they show what it is, the Elder Sign. When the menu opens the sign
 * draws itself in and brightens, as a breath is held; and at the first beat of the great heart behind it (score.ts: the theme's first hit) they are thrown out
 * of it, each toward a letter on its own side, which takes fire as its own arrive: five to each of the seven letters of SEVENTY, seven to each of the
 * five of STEPS (2026-12-30; before it they swam there one after another). A dream begun, we have sunk past them all, and they come again, this time up out of
 * the dark under us, as the world is made. Every place of every light is a function of time, so any moment can be drawn. Pure: no canvas (tests/seventy.test.ts).
 */

import { hash2 } from '../../core/rng';
import { FIRST } from './score';

export const SEVENTY = 70;
/** The most points they are drawn with: each one, and the streak behind it as it flies. */
export const WAKE = 14;
export const LIGHT_POINTS = SEVENTY * WAKE;

/** A light's place in the sign: from its middle, in the picture's pixels (y down), how far along the sign from its root (0 to 1), where its stroke leaves the stem, and which light is before it on that (-1: it is the root). */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly along: number;
  readonly joint: number;
  readonly before: number;
}

/** Between two lights, in the picture's pixels; and from the sign's middle down to its root. */
export const STEP = 10 / 3;
export const ROOT = 15 * STEP;
/** How far down the picture (shares of its height) all that stands in the dark has its foot, the sign's root among it: close over the place's name (ui/veilWords.ts). And where the water's own middle is, which we go toward, and sink down. */
export const FOOT = 0.572;
export const SIGN_AT = 0.44;

/** The sign, light by light, in the order they come: up the stem from its root, out along each pair of branches as it is reached. */
export const SIGN: readonly Place[] = (() => {
  interface Light { x: number; y: number; d: number; side: number; joint: number; prior: Light | null }
  const out: Light[] = [];
  const line = (from: number, angle: number, start: number, end: number, joins: Light | null): void => {
    let prior = joins;
    for (let s = start; s <= end; s++) {
      const y = (15 - from - Math.cos(angle) * s) * STEP;
      out.push((prior = { x: Math.sin(angle) * s * STEP, y, d: from + s, side: angle, joint: angle ? (15 - from) * STEP : y, prior }));
    }
  };
  line(0, 0, 0, 29, null); // the stem
  const [low, high] = [out[10]!, out[19]!];
  line(10, -0.8, 1, 9, low); // the lower pair
  line(10, 0.8, 1, 9, low);
  line(19, -0.65, 1, 11, high); // the upper pair
  line(19, 0.65, 1, 11, high);
  out.sort((a, b) => a.d - b.d || a.side - b.side);
  return out.map(({ x, y, d, joint, prior }) => ({ x, y, along: d / 30, joint, before: prior ? out.indexOf(prior) : -1 }));
})();

/** The letters of the name, and how many lights go to each. */
export const LETTERS = [5, 5, 5, 5, 5, 5, 5, 7, 7, 7, 7, 7] as const;
/** The letter each light goes to: the upper half of them to SEVENTY, the lower to STEPS, and in either from left to right, so that none has to cross the others' way. */
const GOES: readonly number[] = (() => {
  const out: number[] = [];
  const down = SIGN.map((p, i) => ({ ...p, i })).sort((a, b) => a.y - b.y || a.x - b.x);
  for (const [half, first] of [[down.slice(0, SEVENTY / 2), 0], [down.slice(SEVENTY / 2), 7]] as const) {
    half.sort((a, b) => a.x - b.x || hash2(a.i, 5, 70) - hash2(b.i, 5, 70)); // (those of the stem stand over one another: any of them may go to any of the middle letters)
    half.forEach(({ i }, n) => (out[i] = first + Math.floor(n / LETTERS[first])));
  }
  return out;
})();
export const letterOf = (i: number): number => GOES[i];

/** Seconds a light takes to come down to its place. */
export const FALL = 0.85;
/** The breath before they are thrown: how far they are drawn in toward the heart (of their way to it), and how much brighter they are by the end of it. */
const BREATH = { draws: 0.2, bright: 1.7 } as const;
/** The beat's light goes out through them, so fast (pixels a second), and each is thrown as it is reached; so far out it goes at first (pixels, and as many more); and so many seconds of its way are seen behind it as a streak. */
const THROWN = { ring: 900, out: [96, 118], streak: 0.06 } as const;

export interface Swim {
  /** Where each of the seventy is going, in the picture's pixels from its top left, and the second after the opening at which it is there. */
  readonly to: readonly { readonly x: number; readonly y: number; readonly at: number }[];
  /** What they are thrown out from: the great heart behind them, in the same pixels. */
  readonly from: readonly [number, number];
  /** Seconds since the opening. */
  readonly seconds: number;
}

const clamp = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (v: number): number => v * v * v * (v * (v * 6 - 15) + 10);

/** Between two lights that stand, a thread of light: so many points of it, and how bright each is against the light it leads to. */
export const THREAD = { points: 2, bright: 0.34 } as const;

/** The sign bends in the slow water as a frond does, from its root: how far aside a light at `along` is carried at `t` (pixels). */
export const sway = (along: number, t: number): number => 3.4 * along ** 1.6 * Math.sin(t * 0.83 - along * 1.7) + 1.1 * along * Math.sin(t * 0.37 + along * 2.3);

/** How they come to their places: down with the snow, before the menu; or, once we have sunk, up from under us, out of a deeper dark and from farther off. */
interface Way {
  readonly far: readonly [number, number]; // from how far above (below 0: below), in pixels: the least, and as much more as the farthest
  readonly aside: number; // how far to the side
  readonly tail: number; // points behind it, and how far apart they are (of its way)
  readonly apart: number;
}
const DOWN: Way = { far: [24, 26], aside: 26, tail: 3, apart: 0.055 };
const UP: Way = { far: [-64, -96], aside: 74, tail: 6, apart: 0.02 };

/**
 * Writes the lights at `t` seconds into `into` (x, y, how bright, how large; LIGHT_POINTS of them). `since`: for each, how many seconds ago it set out
 * (below 0: it has not). `w`, `h`: the picture's size. `calm`: nothing sways, falls or flies (reduced motion): they come and go where they are.
 * `sunk`: how far we have sunk past where they hang (pixels). `below`: they come up from under us.
 */
export function lightsAt(into: Float32Array, t: number, since: ArrayLike<number>, w: number, h: number, swim: Swim | null, calm = false, sunk = 0, below = false): void {
  into.fill(0);
  const [cx, cy] = [w / 2, h * FOOT - ROOT - sunk];
  const way = below ? UP : DOWN;
  /** Where light `n` stands at `t`. */
  const stands = (n: number): [number, number] => {
    const { x, y, along } = SIGN[n];
    if (calm) return [cx + x, cy + y];
    const [r1, r2] = [hash2(n, 1, 70), hash2(n, 2, 70)];
    return [cx + x + (r1 - 0.5) * 1.1 + sway(along, t) + 0.45 * Math.sin(t * (1.1 + r2) + n), cy + y + (r2 - 0.5) * 1.1 + 0.4 * Math.sin(t * (0.9 + r1) + n * 2.1)];
  };
  const seconds = swim?.seconds ?? 0;
  const breath = swim && !calm ? smooth(clamp(seconds / FIRST)) ** 2 : 0;
  /** As the breath is held they are drawn in. */
  const drawn = ([x, y]: [number, number]): [number, number] => (swim ? [x + (swim.from[0] - x) * BREATH.draws * breath, y + (swim.from[1] - y) * BREATH.draws * breath] : [x, y]);
  for (let i = 0; i < SEVENTY; i++) {
    const age = since[i];
    if (!(age >= 0)) continue;
    const { before } = SIGN[i];
    const [r1, r2, r3, r4] = [hash2(i, 1, 70), hash2(i, 2, 70), hash2(i, 3, 70), hash2(i, 4, 70)];
    const lands = age - FALL;
    const glimmer = 0.66 + 0.2 * r3 + (calm ? 0 : 0.11 * Math.sin(t * (1.3 + 1.9 * r4) + i * 1.7));
    const rest = (glimmer + 1.3 * Math.exp(-Math.max(0, lands) * 2.7)) * (1 + BREATH.bright * breath); // it flares as it catches
    const put = (n: number, px: number, py: number, bright: number, size = 1): void => {
      const o = (i * WAKE + n) * 4;
      [into[o], into[o + 1], into[o + 2], into[o + 3]] = [px, py, bright, size];
    };
    /** Where it is `left` of its way from its place (1: it has not set out; 0: it is there). */
    const comes = ([x, y]: [number, number], left: number): [number, number] => [x + (r3 - 0.5) * way.aside * left * left + 3 * Math.sin(left * 5 + i) * Math.min(1, left * 8), y - (way.far[0] + way.far[1] * r4) * left * left];
    const goal = swim?.to[i];
    const home = drawn(stands(i));
    const go = swim && !calm ? FIRST + Math.min(0.09, Math.hypot(home[0] - swim.from[0], home[1] - swim.from[1]) / THROWN.ring) : Infinity;
    if (before >= 0) { // the thread between it and the one before it, once both stand; it is torn as they are thrown
      const torn = swim ? (calm ? clamp(1 - seconds / 0.3) : clamp(1 - (seconds - FIRST) / 0.05)) : 1;
      const held = clamp((Math.min(age, since[before]) - FALL) / 0.5) * torn * glimmer * THREAD.bright * (1 + BREATH.bright * breath);
      const [bx, by] = held > 0 ? drawn(stands(before)) : [0, 0];
      for (let n = 1; held > 0 && n <= THREAD.points; n++) put(n, home[0] + ((bx - home[0]) * n) / (THREAD.points + 1), home[1] + ((by - home[1]) * n) / (THREAD.points + 1), held);
    }
    if (!goal || calm || seconds < go) {
      const gone = goal && calm ? clamp((seconds - goal.at + 0.5) / 0.5) : 0;
      if (calm || lands >= 0) put(0, home[0], home[1], (calm ? clamp(age / FALL) * glimmer : rest) * (1 - gone));
      else { // it comes with the snow, slower as it nears, and brighter
        const left = 1 - age / FALL;
        for (let n = 0; n < way.tail; n++) {
          const k = Math.min(1, left + n * way.apart);
          put(n, ...comes(home, k), (0.07 + 0.42 * (1 - k)) * (1 - n / (way.tail + 0.34)));
        }
      }
      continue;
    }
    // it is thrown out from the heart, and turns in a wide curve to its letter, slower and slower
    const [hx, hy] = comes(home, clamp(1 - (age - (seconds - go)) / FALL)); // (one that was still on its way down is thrown from where it had got to)
    const turned = Math.atan2(hy - swim!.from[1], hx - swim!.from[0]) + (r1 - 0.5) * 1.9;
    const far = THROWN.out[0] + THROWN.out[1] * r3;
    const [ax, ay] = [hx + Math.cos(turned) * far, hy + Math.sin(turned) * far * 0.85];
    const [bx, by] = [goal.x + (goal.x - w / 2) * 0.12 + (r4 - 0.5) * 34, goal.y + 12 + 20 * r2];
    const whole = goal.at - go;
    let [lx, ly] = [0, 0];
    for (let n = 0; n < WAKE; n++) {
      const s = seconds - go - (n * THROWN.streak) / (WAKE - 1);
      if (n && s <= 0) break;
      const e = 1 - (1 - clamp(s / whole)) ** 2.3;
      const [a, b, c, d] = [(1 - e) ** 3, 3 * e * (1 - e) ** 2, 3 * e * e * (1 - e), e ** 3];
      const [x, y] = [a * hx + b * ax + c * bx + d * goal.x, a * hy + b * ay + c * by + d * goal.y];
      const thin = n ? Math.min(1, Math.hypot(x - lx, y - ly) / 1.5) : 1; // (where it is slow its streak lies upon itself)
      const over = Math.max(0, seconds - goal.at); // it is there: it goes into the stone
      put(n, x, y, (1.1 + 1.5 * (1 - e)) * (1 - n / WAKE) ** 1.3 * thin * Math.exp(-over * 9), 1);
      [lx, ly] = [x, y];
    }
  }
}
