/**
 * The seventy lights (2026-12-28; docs/TITLE.md): one for each step down. Before the menu they come down with the snow, one by one as the game is
 * made ready, and catch on something that cannot be seen; from its root to its crown they show what it is, the Elder Sign. When the menu opens they
 * leave it and swim to the name, and each letter takes fire as its own arrive: five to each of the seven letters of SEVENTY, seven to each of the
 * five of STEPS. A dream begun, we have sunk past them all, and they come again, this time up out of the dark under us, as the world is made. Every
 * place of every light is a function of time, so any moment can be drawn. Pure: no canvas (tests/seventy.test.ts).
 */

import { hash2 } from '../../core/rng';

export const SEVENTY = 70;
/** The most points they are drawn with: each one, and the wake behind it as it swims. */
export const WAKE = 6;
export const LIGHT_POINTS = SEVENTY * WAKE;

/** A light's place in the sign: from its middle, in the picture's pixels (y down), how far along the sign from its root (0 to 1), and where its stroke leaves the stem. */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly along: number;
  readonly joint: number;
}

/** Between two lights, in the picture's pixels; and how far down the picture the sign's middle stands. */
export const STEP = 8 / 3;
export const SIGN_AT = 0.44;

/** The sign, light by light, in the order they come: up the stem from its root, out along each pair of branches as it is reached. */
export const SIGN: readonly Place[] = (() => {
  const out: { x: number; y: number; d: number; side: number; joint: number }[] = [];
  const line = (from: number, angle: number, start: number, end: number): void => {
    for (let s = start; s <= end; s++) {
      const y = (15 - from - Math.cos(angle) * s) * STEP;
      out.push({ x: Math.sin(angle) * s * STEP, y, d: from + s, side: angle, joint: angle ? (15 - from) * STEP : y });
    }
  };
  line(0, 0, 0, 29); // the stem
  line(10, -0.8, 1, 9); // the lower pair
  line(10, 0.8, 1, 9);
  line(19, -0.65, 1, 11); // the upper pair
  line(19, 0.65, 1, 11);
  out.sort((a, b) => a.d - b.d || a.side - b.side);
  return out.map(({ x, y, d, joint }) => ({ x, y, along: d / 30, joint }));
})();

/** The letters of the name in the order they take fire, and how many lights go to each. */
export const LETTERS = [5, 5, 5, 5, 5, 5, 5, 7, 7, 7, 7, 7] as const;
/** The letter light `i` goes to: the last to come (the crown's) are the first to leave, for the letters that take fire first. */
export const letterOf = (i: number): number => {
  let n = SEVENTY - 1 - i;
  for (let k = 0; k < LETTERS.length; k++) if ((n -= LETTERS[k]) < 0) return k;
  return LETTERS.length - 1;
};

/** Seconds a light takes to come down to its place, and to swim to its letter. */
export const FALL = 0.85;
export const SWIM = 1.15;

export interface Swim {
  /** Where each of the seventy is going, in the picture's pixels from its top left, and the second after the opening at which it is there. */
  readonly to: readonly { readonly x: number; readonly y: number; readonly at: number }[];
  /** Seconds since the opening. */
  readonly seconds: number;
}

const clamp = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (v: number): number => v * v * v * (v * (v * 6 - 15) + 10);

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
const UP: Way = { far: [-64, -96], aside: 74, tail: WAKE, apart: 0.02 };

/**
 * Writes the lights at `t` seconds into `into` (x, y, how bright, how large; LIGHT_POINTS of them). `since`: for each, how many seconds ago it set out
 * (below 0: it has not). `w`, `h`: the picture's size. `calm`: nothing sways, falls or swims (reduced motion): they come and go where they are.
 * `sunk`: how far we have sunk past where they hang (pixels). `below`: they come up from under us.
 */
export function lightsAt(into: Float32Array, t: number, since: ArrayLike<number>, w: number, h: number, swim: Swim | null, calm = false, sunk = 0, below = false): void {
  into.fill(0);
  const [cx, cy] = [w / 2, h * SIGN_AT - sunk];
  const way = below ? UP : DOWN;
  for (let i = 0; i < SEVENTY; i++) {
    const age = since[i];
    if (!(age >= 0)) continue;
    const { x, y, along } = SIGN[i];
    const [r1, r2, r3, r4] = [hash2(i, 1, 70), hash2(i, 2, 70), hash2(i, 3, 70), hash2(i, 4, 70)];
    const home = (s: number): [number, number] => calm ? [cx + x, cy + y] : [cx + x + (r1 - 0.5) * 1.1 + sway(along, s) + 0.45 * Math.sin(s * (1.1 + r2) + i), cy + y + (r2 - 0.5) * 1.1 + 0.4 * Math.sin(s * (0.9 + r1) + i * 2.1)];
    const lands = age - FALL;
    const glimmer = 0.66 + 0.2 * r3 + (calm ? 0 : 0.11 * Math.sin(t * (1.3 + 1.9 * r4) + i * 1.7));
    const rest = glimmer + 1.3 * Math.exp(-Math.max(0, lands) * 2.7); // it flares as it catches
    const put = (n: number, px: number, py: number, bright: number, size = 1): void => {
      const o = (i * WAKE + n) * 4;
      [into[o], into[o + 1], into[o + 2], into[o + 3]] = [px, py, bright, size];
    };
    const goal = swim?.to[i];
    if (!goal || calm) {
      const gone = goal ? clamp((swim!.seconds - goal.at + 0.5) / 0.5) : 0;
      if (calm || lands >= 0) put(0, ...home(t), (calm ? clamp(age / FALL) * glimmer : rest) * (1 - gone));
      else { // it comes with the snow, slower as it nears, and brighter
        const left = 1 - age / FALL;
        const [hx, hy] = home(t);
        for (let n = 0; n < way.tail; n++) {
          const k = Math.min(1, left + n * way.apart);
          put(n, hx + (r3 - 0.5) * way.aside * k * k + 3 * Math.sin(k * 5 + i), hy - (way.far[0] + way.far[1] * r4) * k * k, (0.07 + 0.42 * (1 - k)) * (1 - n / (way.tail + 0.34)));
        }
      }
      continue;
    }
    // it leaves its place and swims to its letter: a dart aside first, then a long curve in
    const out = Math.max(0, goal.at - SWIM * (0.86 + 0.28 * r1)); // (not one leaves before the menu opens)
    const [sx, sy] = home(t);
    const side = r2 < 0.5 ? -1 : 1;
    const [ax, ay] = [sx + side * (14 + 34 * r3) + x * 0.6, sy + (r4 - 0.62) * 54];
    const [bx, by] = [goal.x + side * (10 + 26 * r4), goal.y + 16 + 22 * r3];
    for (let n = 0; n < WAKE; n++) {
      const u = clamp((swim!.seconds - n * 0.026 - out) / (goal.at - out));
      if (n && (u <= 0 || u >= 1)) break;
      const e = smooth(u);
      const [a, b, c, d] = [(1 - e) ** 3, 3 * e * (1 - e) ** 2, 3 * e * e * (1 - e), e ** 3];
      const over = Math.max(0, swim!.seconds - goal.at); // it is there: it goes into the stone
      put(n, a * sx + b * ax + c * bx + d * goal.x, a * sy + b * ay + c * by + d * goal.y, (rest + 0.65 * Math.sin(Math.PI * u)) * (1 - n / WAKE) ** 1.5 * Math.exp(-over * 9), 1);
    }
  }
}
