/**
 * Peaslee's blackboard (2026-12-26, asked for: "every texture should have way more detail"): a slate that has been wiped a thousand times and never washed, the morning's lesson on it, and what the hand
 * draws there by itself: a stair that goes down, and a key at the foot of it. All of it is chalk laid by strokes (ink.ts), so that it has the grain of the board and grows as the hand
 * goes. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { inkPage, lengthOfAll, writing, type P2, type Point, type Stroke } from './ink';
import { drawnSheet, written } from './paper';

export const BOARD = { w: 4.4, h: 1.5, y: 1.78 };
const FINE = 900; // the chalk's pixels to the metre...
const GROUND = 440; // ...and the slate's

const round = (x: number, y: number, r: number, from: number, to: number, n = 28, flat = 1): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(from + ((to - from) * i) / n), y + r * flat * Math.sin(from + ((to - from) * i) / n)] as const);
/** A line as a hand draws one: never quite straight. */
const line = (a: P2, b: P2, seed: number, n = 14): P2[] => {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = i / n;
    const off = Math.min(0.006, long * 0.02) * (Math.sin(s * 3.1 + seed) * 0.6 + Math.sin(s * 7.7 + seed * 2.3) * 0.4) * Math.sin(Math.PI * s);
    return [a[0] + (b[0] - a[0]) * s + nx * off, a[1] + (b[1] - a[1]) * s + ny * off] as const;
  });
};
/** Chalk: broad where it is pressed, thinner as it leaves. */
const chalk = (way: readonly P2[], broad = 0.0085): Stroke => ({ way, wide: (k) => broad * (0.82 + 0.16 * Math.sin(k * 5 + way[0][0] * 9) + 0.12 * Math.exp(-(((k - 0.03) / 0.06) ** 2)) - 1.6 * Math.max(0, k - 0.9)) });

/** A teacher's capitals, in a square of one by one, their foot at 0. */
const LETTERS: Readonly<Record<string, readonly (readonly P2[])[]>> = {
  A: [[[0, 0], [0.2, 0.52], [0.38, 1]], [[0.38, 1], [0.55, 0.5], [0.74, -0.02]], [[0.13, 0.36], [0.62, 0.38]]],
  D: [[[0.06, 1], [0.05, 0]], [[0, 1], [0.35, 0.96], [0.6, 0.76], [0.66, 0.48], [0.55, 0.2], [0.3, 0.03], [0, 0]]],
  E: [[[0.06, 1], [0.04, 0.5], [0.05, 0]], [[0.04, 0.99], [0.55, 1.02]], [[0.04, 0.52], [0.44, 0.54]], [[0.05, 0], [0.58, 0.02]]],
  F: [[[0.06, 1], [0.04, 0]], [[0.04, 0.99], [0.56, 1.02]], [[0.04, 0.52], [0.42, 0.54]]],
  G: [[[0.66, 0.84], [0.45, 1], [0.2, 0.92], [0.03, 0.62], [0.05, 0.28], [0.24, 0.03], [0.5, 0.02], [0.68, 0.2], [0.68, 0.44]], [[0.42, 0.44], [0.8, 0.45]]],
  I: [[[0.08, 1], [0.06, 0]]],
  M: [[[0.02, 0], [0.1, 1]], [[0.1, 1], [0.42, 0.3], [0.74, 1.02]], [[0.74, 1.02], [0.84, 0]]],
  N: [[[0.04, 0], [0.06, 1]], [[0.06, 1], [0.36, 0.48], [0.64, 0.02]], [[0.64, 0.02], [0.66, 1.04]]],
  O: [round(0.36, 0.5, 0.36, 1.9, 1.9 + 6.5, 26, 1.38)],
  R: [[[0.06, 1], [0.04, 0]], [[0, 0.98], [0.38, 1], [0.54, 0.8], [0.42, 0.58], [0.06, 0.5]], [[0.28, 0.52], [0.62, 0]]],
  S: [[[0.54, 0.86], [0.36, 1], [0.12, 0.92], [0.08, 0.7], [0.3, 0.53], [0.5, 0.36], [0.5, 0.12], [0.28, 0], [0.02, 0.12]]],
  T: [[[0, 1], [0.66, 1.02]], [[0.34, 1], [0.32, 0]]],
  Y: [[[0.02, 1.02], [0.32, 0.52]], [[0.66, 1.04], [0.32, 0.52], [0.28, 0]]],
  '1': [[[0.05, 0.78], [0.26, 1], [0.24, 0]]],
  '2': [[[0.04, 0.78], [0.2, 0.99], [0.46, 0.94], [0.5, 0.68], [0.3, 0.36], [0.02, 0.02], [0.58, 0.03]]],
  '6': [[[0.44, 1], [0.16, 0.7], [0.03, 0.32], [0.16, 0.02], [0.4, 0.04], [0.5, 0.28], [0.34, 0.5], [0.08, 0.38]]],
};
/** A smooth way through few points, as a wrist makes it. */
const bowed = (points: readonly P2[]): P2[] => {
  if (points.length < 3) return line(points[0], points[1], points[0][0] * 40 + points[1][1] * 9);
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  return curve.getPoints(points.length * 7).map((p) => [p.x, p.y] as const);
};
function lettered(text: string, x: number, y: number, size: number, apart = 0.26): Stroke[] {
  const out: Stroke[] = [];
  const rng = createRng(text.length * 7 + Math.round(x * 100));
  let at = x;
  for (const c of text) {
    const strokes = LETTERS[c];
    if (!strokes) {
      at += size * 0.6;
      continue;
    }
    const [lift, big] = [(rng() - 0.5) * 0.07 * size, size * (0.95 + 0.1 * rng())];
    for (const s of strokes) out.push(chalk(bowed(s.map(([u, v]) => [at + (u + 0.06 * v) * big, y + lift + v * big] as const)), 0.0052 + size * 0.022));
    at += (Math.max(...strokes.flat().map((p) => p[0])) + apart) * big;
  }
  return out;
}

/** The lesson: how much is left of a thing learnt, and after how long. */
const [OX, OY] = [-1.9, -0.52];
const kept = (s: number): number => 0.17 + 0.62 * Math.exp(-s * 4.2);
const LESSON: readonly Stroke[] = [
  ...lettered('MEMORY', -1.86, 0.42, 0.17),
  chalk(line([-1.88, 0.36], [-0.88, 0.375], 2)),
  chalk(line([OX, OY + 0.84], [OX + 0.008, OY - 0.03], 5)), chalk(line([OX - 0.03, OY], [OX + 1.42, OY + 0.008], 9, 20)),
  chalk(line([OX + 1.36, OY + 0.034], [OX + 1.42, OY + 0.008], 1, 5)), chalk(line([OX + 1.36, OY - 0.02], [OX + 1.42, OY + 0.008], 3, 5)),
  chalk(Array.from({ length: 41 }, (_, i) => [OX + 0.02 + 1.3 * (i / 40), OY + kept(i / 40) + 0.004 * Math.sin(i * 0.7)] as const), 0.01),
  ...[0.05, 0.14, 0.3, 0.52, 0.78, 1].flatMap((s, i) => {
    const [x, y] = [OX + 0.02 + 1.3 * s, OY + kept(s)];
    return [chalk(line([x - 0.018, y - 0.017], [x + 0.018, y + 0.019], i, 4)), chalk(line([x - 0.017, y + 0.018], [x + 0.019, y - 0.018], i + 4, 4)), chalk(line([x, OY + 0.016], [x + 0.002, OY - 0.018], i, 3))];
  }),
  ...lettered('1', OX + 0.16, OY - 0.1, 0.055), ...lettered('2', OX + 0.38, OY - 0.1, 0.055), ...lettered('6', OX + 1.0, OY - 0.1, 0.055), ...lettered('DAYS', OX + 1.12, OY - 0.105, 0.055),
];

/** And what the hand draws, that he does not look at: the stair, some steps at a time, and the key. */
const [TOP, STEP]: readonly [P2, P2] = [[0.34, 0.35], [0.082, 0.077]];
const STEPS = 11;
const corners: readonly P2[] = Array.from({ length: STEPS * 2 + 1 }, (_, i) => [TOP[0] + Math.ceil(i / 2) * STEP[0] + 0.004 * Math.sin(i * 2.7), TOP[1] - Math.floor(i / 2) * STEP[1] + 0.004 * Math.sin(i * 4.1)] as const);
/** The corners `from` to `to` of it, each a little rounded, as they are when they are not lifted between. */
const flight = (from: number, to: number): P2[] => {
  const out: P2[] = [corners[from]];
  for (let i = from + 1; i <= to; i++) {
    const [a, b] = [corners[i - 1], corners[i]];
    const side = line(a, b, i, 8);
    out.push(...side.slice(1, i < to ? -1 : undefined));
  }
  return out;
};
const [KX, KY] = [1.42, -0.2];
export const DRAWING: readonly Stroke[] = [
  ...[[0, 8], [8, 16], [16, 22]].map(([a, b]) => chalk(flight(a, b), 0.0105)),
  chalk(round(KX, KY, 0.062, 1.4, 1.4 + 6.7, 30), 0.0105),
  chalk(round(KX, KY, 0.026, 2.4, 2.4 + 6.5, 16), 0.008),
  chalk(line([KX + 0.002, KY - 0.064], [KX - 0.006, KY - 0.4], 4), 0.011),
  chalk(line([KX - 0.004, KY - 0.385], [KX + 0.082, KY - 0.378], 6, 6), 0.0105),
  chalk(line([KX - 0.003, KY - 0.315], [KX + 0.066, KY - 0.31], 8, 6), 0.0105),
  chalk(line([KX + 0.08, KY - 0.378], [KX + 0.078, KY - 0.335], 2, 4), 0.0105),
];

/** Slate, and on it what a dry cloth has left of other lessons. */
function wiped(ctx: CanvasRenderingContext2D): void {
  const { width: w, height: h } = ctx.canvas;
  const rng = createRng(31);
  ctx.fillStyle = '#1d2524';
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = 'round';
  const haze = (x: number, y: number, r: number, a: number): void => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(196,200,190,${a})`);
    g.addColorStop(1, 'rgba(196,200,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  for (let i = 0; i < 46; i++) haze(rng() * w, rng() * h, h * (0.12 + 0.4 * rng()), 0.025 + 0.05 * rng());
  ctx.save();
  ctx.filter = `blur(${(h * 0.006).toFixed(1)}px)`; // words that were there, and were wiped
  ctx.strokeStyle = 'rgba(205,208,198,.05)';
  for (let row = 0; row < 8; row++) {
    ctx.lineWidth = h * 0.008;
    for (let x = w * (0.4 + 0.1 * rng()); x < w * (0.72 + 0.22 * rng()); x += w * 0.012) { // word after word, each a running hand's ups and downs
      const [long, y0] = [w * (0.018 + 0.05 * rng()), h * (0.1 + row * 0.115)];
      ctx.beginPath();
      for (let k = 0; k <= 1; k += 0.4 * (w * 0.004) / long) ctx.lineTo(x + k * long, y0 + h * 0.016 * (rng() - 0.5) * (rng() < 0.16 ? 3.4 : 1.2) + h * 0.004 * Math.sin(k * 9 + x));
      ctx.stroke();
      x += long;
    }
  }
  ctx.restore();
  for (let i = 0; i < 34; i++) { // each sweep of the arm, in the streaks a cloth leaves
    const [x, y, r] = [rng() * w, h * (0.6 + 1.2 * rng()), h * (0.5 + 0.7 * rng())];
    const [from, long, broad] = [Math.PI * (1.1 + 0.6 * rng()), 0.35 + 0.8 * rng(), 0.1 + 0.08 * rng()];
    for (let n = 0; n < 60; n++) {
      const off = n / 59 - 0.5;
      ctx.strokeStyle = `rgba(${rng() < 0.32 ? '20,26,23' : '206,210,200'},${(0.05 * (1 - 4 * off * off) * rng() ** 1.5).toFixed(4)})`;
      ctx.lineWidth = h * (0.0012 + 0.004 * rng() ** 2);
      ctx.beginPath();
      ctx.arc(x, y, r + off * h * broad, from + 0.05 * rng(), from + long + 0.1 * rng());
      ctx.stroke();
    }
  }
  const low = ctx.createLinearGradient(0, h * 0.72, 0, h); // the dust lies thickest at its foot
  low.addColorStop(0, 'rgba(190,194,184,0)');
  low.addColorStop(1, 'rgba(190,194,184,.13)');
  ctx.fillStyle = low;
  ctx.fillRect(0, h * 0.7, w, h * 0.3);
}

export interface Blackboard {
  mesh: THREE.Mesh;
  /** Where the chalk is `s` seconds after it was first set down, metres from the board's middle, and how much is drawn. */
  at(s: number): Point;
  /** How long all of it takes. */
  secs: number;
  show(done: number): void;
}

/** The chalk's way over it (tools/film/sound reads it too, for its squeak and its knocks). */
export const chalkGoes = (): ReturnType<typeof writing> => writing(DRAWING, { pace: 1.15, gap: 0.2, up: 0.03 });

export function blackboard(): Blackboard {
  const slate = drawnSheet(BOARD.w, BOARD.h, GROUND, 0, { grain: ['rubbed', 0.5, 0.35], gloss: [0.16, 9] });
  wiped(slate.ctx);
  slate.changed();
  const [before, whole] = [LESSON, [...LESSON, ...DRAWING]].map(lengthOfAll);
  const mark = written(slate, inkPage(BOARD.w, BOARD.h, FINE, [...LESSON, ...DRAWING], 'chalk'), [0.93, 0.93, 0.88], [0, 0, 0], 0.0005);
  const hand = chalkGoes();
  return { mesh: slate.mesh, at: hand.at, secs: hand.secs, show: (done) => mark.show((before + done * (whole - before)) / whole) };
}
