/**
 * What the university's and Arkham's plants are both drawn and put together with (2027-01-01; docs/FLORA.md, "Planting a realm"): a leaf's paint in three tones, blades and leaves drawn with their own shade
 * under them, and the few shapes their plants are made of: a tuft of bent cards, cards that cross, a round that shears once kept. Pure: no Three.js.
 */

import type { V3 } from '../../../core/geom';
import type { Rng } from '../../../core/rng';
import { bow, lit, mixed, type Paint, type Pen, type Point, type RGB } from '../brush';
import type { Form } from '../family';
import { bearing, plus, unit, v, type Make, type Sprout } from '../sprout';

export const UP = v(0, 1, 0);
/** What grows in a crowd is dark at the foot. */
export const CROWD: readonly [number, number] = [0.42, 1.06];
export const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();
export const last = <T>(list: readonly T[]): T => list[list.length - 1]!;
export const among = <T>(r: Rng, list: readonly T[]): T => list[Math.floor(r() * list.length * 0.9999)]!;

/** The three tones of a leaf, foot to tip. */
export type Tones = readonly [deep: RGB, mid: RGB, tip: RGB];
/** A leaf's colour in them: its rib light, one half in its own shade, its side veins darker. */
export const leafOf = ([deep, mid, tip]: Tones, veins = 7.3) => (k = 1, from = 0, to = 1): Paint => (t, s) => {
  const h = from + (to - from) * t;
  const c = h < 0.55 ? mixed(deep, mid, h / 0.55) : mixed(mid, tip, (h - 0.55) / 0.45);
  const a = Math.abs(s);
  const rib = a < 0.18 ? 1.18 : s > 0 ? 1.04 : 0.84;
  const vein = veins && a > 0.18 && Math.abs(((t * veins - a * 0.9 + 9) % 1) - 0.5) < 0.13 ? 0.84 : 1;
  return lit(c, k * rib * vein * (a > 0.86 ? 0.78 : 1));
};
export const flat = (c: RGB, k = 1): Paint => (_, s) => lit(c, k * (1 - 0.18 * Math.max(0, s)));

/** Blades from a foot `foot` texels to either side of the middle, those behind first and darker, each bowed its own way. */
export function blades(p: Pen, r: Rng, many: number, foot: number, wide: number, tall: readonly [number, number], lean: number, paint: (k: number) => Paint, wry = 0): void {
  for (let k = 0; k < many; k++) {
    const front = k / many;
    const side = (r() * 2 - 1) * (0.35 + 0.65 * r());
    const high = p.h * between(r, tall[0], tall[1]) * (1 - 0.22 * Math.abs(side));
    const a: Point = [p.w / 2 + side * foot, -2];
    const b: Point = [p.w / 2 + side * lean * p.w + (r() - 0.5) * 22, high];
    const bend = -side * between(r, 0.1, 0.28) + (r() - 0.5) * wry;
    p.stroke(bow(a, b, bend, 10), (t) => wide * (1 - t) ** 0.6 + 0.3, paint(0.7 + 0.42 * front));
  }
}

/** A leaf laid on others: the shade it throws on them first, a little lower, and then itself. */
export function laid(p: Pen, at: Point, turn: number, long: number, wide: number, paint: Paint, bend = 0, full = 0.42, foot = 0.3, shade = 0.5): void {
  p.petal([at[0] + 1.6, at[1] - 2.2], turn, long * 1.02, wide * 1.1, (t, s) => lit(paint(t, s), 0.24), bend, full, foot);
  if (shade < 1) p.petal(at, turn, long, wide, paint, bend, full, foot);
}

/** The points round a stem's end: how far along it, and a step to each side of it. */
export function along(line: readonly Point[], t: number): { at: Point; way: number } {
  const f = Math.min(0.9999, Math.max(0, t)) * (line.length - 1);
  const i = Math.floor(f);
  const [a, b] = [line[i]!, line[i + 1]!];
  return { at: [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)], way: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}

/** Fills a cell whole with a colour that is never quite even (what shows between the leaves of a close-clipped thing). */
export function filled(p: Pen, paint: Paint): void {
  p.stroke([[p.w / 2, -p.h], [p.w / 2, p.h * 2]], () => p.w, paint);
}

/** Bent cards in a round, leaning out. */
export function tuft(b: Sprout, r: Rng, n: number, half: number, reach: number, steps: number, cells: readonly string[], o: Make = {}, high = 1): void {
  for (let k = 0; k < n; k++) {
    const yaw = ((k + (r() - 0.5) * 0.5) / n) * Math.PI * 2;
    const foot = plus(v(0, -0.06, 0), bearing(yaw), 0.16 * half);
    b.card(foot, yaw, high * between(r, 0.82, 1.06), reach * between(r, 0.7, 1.2), half * between(r, 0.85, 1.12), among(r, cells), steps, { light: CROWD, flutter: 0.1, ...o }, (r() - 0.5) * 0.5);
  }
}

/** Cards that cross in the middle: what stands far off. */
export function crossed(b: Sprout, r: Rng, n: number, half: number, cells: readonly string[], high = 1, o: Make = {}): void {
  const turn = r() * 3;
  for (let k = 0; k < n; k++) b.card(v(0, -0.04, 0), turn + (k / n) * Math.PI, high * between(r, 0.92, 1.04), 0.06, half, among(r, cells), 1, { light: [0.5, 1.04], ...o }, 0);
}

/** A round's outline from its foot (0) to the middle of its crown (1): how far out, how high. */
export type Outline = (t: number) => readonly [out: number, up: number];
export interface Round {
  readonly line: Outline;
  /** How many staves it is put together of, and of how many pieces each. */
  readonly staves: number;
  readonly steps: number;
  readonly cell: string;
  /** What has grown out of it since it was last clipped: sprays close on it, and single long shoots. */
  readonly sprays?: { readonly cell: string; readonly many: number; readonly size: number; /** From where to where of the outline they grow; unsaid: nearly all of it, the crown most. */ readonly over?: readonly [from: number, to: number] };
  readonly whips?: { readonly cell: string; readonly many: number; readonly long: readonly [number, number]; readonly half: number };
  /** One of several that have grown into each other: where its foot is, and how big it is. */
  readonly at?: V3;
  readonly big?: number;
}
/** What was clipped once: a close shell of leaves with an outline a pair of shears gave it, and what has grown out of that since. */
export function round(b: Sprout, r: Rng, q: Round, o: Make = {}): void {
  const big = q.big ?? 1;
  const turn = r() * 6.28;
  const dent = Array.from({ length: q.staves }, () => between(r, 0.9, 1.08));
  const point = (yaw: number, t: number, k = 1): V3 => {
    const [out, up] = q.line(t);
    return plus(plus(q.at ?? v(0, 0, 0), UP, up * big), bearing(yaw), out * k * big);
  };
  const wide = Math.tan(Math.PI / q.staves) * 1.16 * big;
  for (let k = 0; k < q.staves; k++) {
    const yaw = turn + (k / q.staves) * Math.PI * 2;
    const line = Array.from({ length: q.steps + 1 }, (_, i) => point(yaw, i / q.steps, dent[k]! * (i === q.steps ? 1 : between(r, 0.95, 1.05))));
    const mid = q.steps >> 1; // (in two pieces, each with as much of the cell's height as it is high, so that its leaves are as long as they are broad)
    const most = Math.max(...line.map((_, i) => q.line(i / q.steps)[0])) * wide;
    for (const [from, to] of [[0, mid], [mid, q.steps]] as const) {
      const [a, e] = [from / q.steps, to / q.steps];
      const piece = line.slice(from, to + 1);
      const long = piece.reduce((sum, p, i) => (i ? sum + Math.hypot(p.x - piece[i - 1]!.x, p.y - piece[i - 1]!.y, p.z - piece[i - 1]!.z) : 0), 0);
      const part = Math.min(1, long / (4 * most));
      b.strip(piece, (t) => Math.max(0.012, q.line(a + (e - a) * t)[0] * wide), bearing(yaw + Math.PI / 2), q.cell, {
        light: [0.5 + 0.55 * a, 0.5 + 0.55 * e], flex: 0.3, flutter: 0.03, u: (k + (from ? 1 : 0)) % 2 ? [0, 0.5] : [0.5, 1], v: from ? [1 - part, 1] : [0, part], even: most, ...o,
      });
    }
  }
  const phase = r();
  if (q.sprays) for (let k = 0; k < q.sprays.many; k++) {
    const { over } = q.sprays;
    const t = over ? between(r, over[0], over[1]) : 0.14 + 0.84 * Math.sqrt((k + r()) / q.sprays.many);
    const yaw = turn + k * 2.399 + (r() - 0.5) * 0.5;
    const at = point(yaw, t, 0.96);
    const size = q.sprays.size * between(r, 0.7, 1.25);
    const way = unit(plus(plus(bearing(yaw), UP, t * 1.5 - 0.35), bearing(yaw + 1.57), (r() - 0.5) * 1.1));
    const side = unit(plus(bearing(yaw + Math.PI / 2), UP, (r() - 0.5) * 0.9));
    b.strip([at, plus(at, way, size)], () => size * 0.5, side, q.sprays.cell, { light: [0.66 + 0.2 * t, 1.02 + 0.12 * t], flex: 0.4, flutter: 0.12, bough: [0, 0.06], phase: (phase + r() * 0.2) % 1, normal: unit(plus(bearing(yaw), UP, 0.5 + t)), ...o });
  }
  if (q.whips) for (let k = 0; k < q.whips.many; k++) {
    const t = between(r, 0.5, 0.98);
    const yaw = turn + k * 2.1 + r();
    const at = point(yaw, t, 0.9);
    const long = between(r, q.whips.long[0], q.whips.long[1]);
    const way = unit(plus(bearing(yaw + (r() - 0.5)), UP, between(r, 1.4, 4)));
    const line = [0, 0.5, 1].map((s) => plus(plus(at, way, long * s), bearing(yaw), long * 0.22 * s * s));
    b.strip(line, () => q.whips!.half, bearing(yaw + between(r, 0.6, 2.4)), q.whips.cell, { light: [0.8, 1.14], flex: 0.9, bough: [0, 0.16], phase: (phase + r() * 0.3) % 1, flutter: 0.1, ...o });
  }
}

/** A swathe of grass that went over: it goes up, bows, and lies down toward `yaw`. */
function over(b: Sprout, foot: V3, yaw: number, half: number, high: number, reach: number, cell: string, steps: number, o: Make): void {
  const line = Array.from({ length: steps + 1 }, (_, k): V3 => {
    const t = k / steps;
    return plus(plus(foot, UP, high * (t < 0.42 ? Math.sin((t / 0.42) * 1.57) : 1 - 0.86 * ((t - 0.42) / 0.58) ** 1.6)), bearing(yaw), reach * t ** 1.4);
  });
  b.strip(line, (t) => half * (0.8 + 0.34 * t), bearing(yaw + 1.57), cell, { light: [0.66, 1.03], flex: 0.5, normal: unit(plus(UP, bearing(yaw), 0.3)), ...o });
}
/** Long grass that has lain down: swathes of it across each other, no two as long, and a few blades that still stand. */
export const fallen = (cell: string, half: readonly [number, number, number], reach: number): Form => ({
  variants: [4, 3, 2], bows: true, uneven: 0.14,
  make(b, level, r) {
    const n = [3, 2, 2][level]!;
    const o: Make = level === 0 ? { bough: [0, 0.05], flutter: 0.06 } : {};
    for (let k = 0; k < n; k++) {
      const foot = v((k - (n - 1) / 2) * half[level]! * 0.9 + (r() - 0.5) * 0.4, -0.12, between(r, -1, 0));
      over(b, foot, (k - (n - 1) / 2) * 0.4 + (r() - 0.5) * 1.5, half[level]! * between(r, 0.75, 1.25), between(r, 0.5, 1), reach * between(r, 0.7, 1.5), cell, [4, 3, 2][level]!, { ...o, phase: r() });
    }
    if (level < 2) b.card(v((r() - 0.5) * 0.9, -0.08, (r() - 0.5) * 0.9), (r() - 0.5) * 1.4, between(r, 1.05, 1.4), between(r, 0.3, 0.8), half[level]! * 0.62, cell, level === 0 ? 2 : 1, { light: [0.5, 1.08], ...o, phase: r() }, (r() - 0.5) * 1.6);
  },
});
