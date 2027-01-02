/**
 * What a pen or a piece of chalk leaves as it goes (2026-12-26, asked for: "sometimes the movements are stuttering (like when armitage draws the sign)"). The strokes are laid out in time as a hand makes
 * them: it sets the point down, draws, quickest in the middle, lifts it as it still goes, and carries it through the air to where the next begins. What is written is one picture, made
 * once: how much lies at each place, and how far along the whole of it that came. The sheet's own shader shows as much as has been written (`INKED` in shaders/world.ts), so nothing is
 * drawn anew while the film runs. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { over } from './filmMotion';

export type P2 = readonly [x: number, y: number];
export interface Stroke {
  /** The way it goes, metres on the sheet from its middle, y up; close together where it bends. */
  way: readonly P2[];
  /** Its breadth, metres, from its beginning (0) to its end (1). */
  wide(k: number): number;
}
export interface Hand {
  /** Metres a second, about, at a stroke's quickest... */
  pace: number;
  /** ...and the seconds between one and the next, if that is near: further off it takes the hand longer. */
  gap: number;
  /** How high the point goes between them, metres. */
  up: number;
}
export interface Point {
  x: number;
  y: number;
  /** Metres off the sheet. */
  up: number;
  /** How far along all of it the ink has come, 0 to 1. */
  done: number;
}

/** A quintic from a place, its speed and its change of speed to others in `T` seconds: no leap in any of the three. */
function quintic(p: number, v: number, a: number, q: number, w: number, b: number, T: number): (t: number) => number {
  const d = q - p - v * T - 0.5 * a * T * T;
  const e = (w - v - a * T) * T;
  const f = (b - a) * T * T;
  const [c3, c4, c5] = [10 * d - 4 * e + 0.5 * f, -15 * d + 7 * e - f, 6 * d - 3 * e + 0.5 * f];
  return (t) => {
    const u = t / T;
    return p + v * t + 0.5 * a * t * t + u * u * u * (c3 + u * (c4 + u * c5));
  };
}

const PAUSE = 0.05; // metres that count for each lift of the point, so that no stroke shows before it is begun
const lengthOf = (s: Stroke): number => s.way.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - s.way[i][0], p[1] - s.way[i][1]), 0);
/** How long all of it is, by the measure that `done` goes by. */
export const lengthOfAll = (strokes: readonly Stroke[]): number => strokes.reduce((sum, s) => sum + lengthOf(s) + PAUSE, 0);

const LEAVES = 0.45; // the share of its middling pace a stroke still has where the point leaves the sheet
const HURRIES = 4.5; // metres a second, each second: how hard a hand turns and hurries, before all of a stroke is set to the time it takes
const GOES = 0.68; // seconds, by the root of the metres: how long a hand takes from the end of one stroke to a place that far off (it hurries by 12 metres a second, each second, at the most)
const TICKS = 240; // a second
const ROUNDS = [0.3, 0.2, 0.1, 0.04] as const; // how much of the places before and after it a place is made of: a corner is a little rounder than it is drawn

/** Places along a stroke, each as far from the last. */
function evenly({ way }: Stroke, cells: number, step: number): P2[] {
  const out: P2[] = [way[0]];
  let [i, gone] = [1, 0]; // the piece it is on, and how far along the stroke that begins
  for (let n = 1; n <= cells; n++) {
    const want = n * step;
    let long = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
    while (gone + long < want && i < way.length - 1) {
      gone += long;
      i++;
      long = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
    }
    const k = Math.min(1, (want - gone) / Math.max(long, 1e-9));
    out.push([way[i - 1][0] + (way[i][0] - way[i - 1][0]) * k, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * k]);
  }
  return out;
}

/** How much a way turns at `b`, from `a` and on to `c`. */
const bendAt = (a: P2, b: P2, c: P2): number => {
  const [x, y, u, v] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
  return Math.abs(Math.atan2(x * v - y * u, x * u + y * v));
};

/**
 * A stroke tick by tick, `secs` of it (2026-12-27: at one pace round every corner, the arm was flung about by the chalk): [x, y, how far along it that is]. Slow into its bends and round its corners and quick
 * where it is straight, as hands go; it ends at rest, or, if the point `leaves` the sheet there, on its way.
 */
function drawnOut(s: Stroke, long: number, pace: number, secs: number, leaves: boolean): number[][] {
  const cells = Math.max(12, Math.ceil(long / 0.001));
  const step = long / cells;
  const places = evenly(s, cells, step);
  const wide = Math.max(1, Math.round(Math.min(0.006, long * 0.05) / step)); // cells: what a bend is judged by
  const most = 1.25 * pace;
  const speed = places.map((p, i) => {
    const turn = i < wide || i > cells - wide ? 0 : bendAt(places[i - wide], p, places[i + wide]);
    return Math.min(most, Math.sqrt((HURRIES * wide * step) / Math.max(turn, 1e-4)));
  });
  speed[0] = 0;
  speed[cells] = leaves ? LEAVES * (long / secs) : 0;
  for (let i = 1; i <= cells; i++) speed[i] = Math.min(speed[i], Math.sqrt(speed[i - 1] ** 2 + 2 * HURRIES * step));
  for (let i = cells - 1; i >= 0; i--) speed[i] = Math.min(speed[i], Math.sqrt(speed[i + 1] ** 2 + 2 * HURRIES * step));
  const when = [0];
  for (let i = 0; i < cells; i++) when.push(when[i] + (2 * step) / (speed[i] + speed[i + 1]));
  const ticks = Math.max(8, Math.round(secs * TICKS));
  let i = 0;
  let row = Array.from({ length: ticks + 1 }, (_, n) => {
    const t = (when[cells] * n) / ticks;
    while (i < cells - 1 && when[i + 1] < t) i++;
    const hurries = (speed[i + 1] ** 2 - speed[i] ** 2) / (2 * step);
    const on = Math.min(step, speed[i] * (t - when[i]) + 0.5 * hurries * (t - when[i]) ** 2);
    const [a, b, k] = [places[i], places[i + 1], on / step];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, i * step + on];
  });
  /** What `was` told at a tick; before its beginning and after its end, as if it had come and went on as it goes there. */
  const at = (was: number[][], n: number, c: number): number => {
    if (n < 0) return 2 * was[0][c] - was[Math.min(ticks, -n)][c];
    if (n > ticks) return 2 * was[ticks][c] - was[Math.max(0, 2 * ticks - n)][c];
    return was[n][c];
  };
  const all = ROUNDS.reduce((sum, w, d) => sum + (d ? 2 * w : w), 0);
  for (const apart of [1, 2, 3]) {
    const was = row;
    row = was.map((_, n) => [0, 1, 2].map((c) => ROUNDS.reduce((sum, w, d) => sum + (d ? w * (at(was, n - d * apart, c) + at(was, n + d * apart, c)) : w * was[n][c]), 0) / all));
  }
  return row;
}

/** The way of a hand that writes `strokes`: where its point is so many seconds after it is first set down, and how long all of it takes. */
export function writing(strokes: readonly Stroke[], hand: Hand): { at(t: number): Point; secs: number } {
  const lengths = strokes.map(lengthOf);
  const whole = lengthOfAll(strokes);
  interface Piece { from: number; secs: number; at(t: number): Point }
  const pieces: Piece[] = [];
  let [now, before] = [0, 0];
  strokes.forEach((s, i) => {
    const [long, start] = [lengths[i], before];
    const secs = 0.12 + (long / hand.pace) * 1.55; // (a short one is no quicker than a finger is)
    const row = drawnOut(s, long, hand.pace, secs, i < strokes.length - 1);
    const ticks = row.length - 1;
    pieces.push({ from: now, secs, at: (t) => {
      const n = Math.min(ticks, Math.max(0, (t / secs) * ticks));
      const j = Math.min(ticks - 1, Math.floor(n));
      const [x, y, gone] = row[j].map((v, c) => v + (row[j + 1][c] - v) * (n - j));
      return { x, y, up: 0, done: (start + Math.min(long, Math.max(0, gone))) / whole };
    } });
    now += secs;
    before += long + PAUSE;
    const next = strokes[i + 1];
    if (!next) return;
    const gap = Math.max(hand.gap, GOES * Math.sqrt(Math.hypot(next.way[0][0] - row[ticks][0], next.way[0][1] - row[ticks][1])));
    const [x, y] = [0, 1].map((c) => quintic(row[ticks][c], ((row[ticks][c] - row[ticks - 1][c]) * ticks) / secs, 0, next.way[0][c], 0, 0, gap));
    const done = (before - PAUSE) / whole;
    pieces.push({ from: now, secs: gap, at: (t) => ({ x: x(t), y: y(t), up: hand.up * over(t / gap), done }) });
    now += gap;
  });
  return {
    secs: now,
    at(t) {
      const clamped = Math.min(now, Math.max(0, t));
      const piece = [...pieces].reverse().find((x) => clamped >= x.from) ?? pieces[0];
      return piece.at(clamped - piece.from);
    },
  };
}

/** How what is written looks: ink that runs a little into the paper and stands darker at its edges, or chalk that catches on the board's grain. */
export type InkKind = 'ink' | 'chalk';

/** Metres round about a stroke that are told of when it came and how near it is: what is seen from far off is a mean of many of its places, and a stroke that gives light lights the sheet about it. */
const ABOUT = 0.011;
/** A light a few millimetres over the sheet, all along the strokes: how high it is, metres, and how many of its places are told of for each of the picture's. */
const [HIGH, COARSE] = [0.0042, 12];

/** The picture of it, `w` by `h` metres at `px` pixels to the metre: how much lies at each place (r), how far along it came there (g), and, of ink, how much light lies there if the strokes give light (b). */
export function inkPage(w: number, h: number, px: number, strokes: readonly Stroke[], kind: InkKind): THREE.DataTexture {
  const [W, H] = [Math.round(w * px), Math.round(h * px)];
  const wet = kind === 'ink';
  const about = wet ? ABOUT : 3 / px;
  // How far each place is from the nearest edge of a stroke (below 0 within it), how broad that one is there, and when it came. (2026-12-27, the review: each short piece of a stroke had its own edge, and there
  // were ribs across all of them where one piece ended within the next.)
  const [outside, half, came] = [new Float32Array(W * H).fill(1), new Float32Array(W * H), new Float32Array(W * H).fill(1)];
  const rng = createRng(wet ? 5 : 11);
  const grain = Float32Array.from({ length: 256 * 256 }, rng);
  /** Smooth noise, `per` to a pixel. */
  const noise = (x: number, y: number): number => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - i, y - j];
    const g = (a: number, b: number): number => grain[((b & 255) << 8) | (a & 255)];
    const [s, t] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)];
    return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t;
  };
  const lengths = strokes.map(lengthOf);
  const whole = lengthOfAll(strokes);
  let before = 0;
  strokes.forEach((s, n) => {
    let gone = 0;
    const most = Math.max(...Array.from({ length: 21 }, (_, i) => s.wide(i / 20))) / 2 + about;
    for (let i = 1; i < s.way.length; i++) {
      const [a, b] = [s.way[i - 1], s.way[i]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const long = Math.hypot(dx, dy);
      if (long < 1e-9) continue;
      const box = (k: 0 | 1, size: number): [number, number] => {
        const at = [a[k], b[k]].map((v) => (v / size + 0.5) * (k ? H : W));
        return [Math.max(0, Math.floor(Math.min(...at) - most * px)), Math.min((k ? H : W) - 1, Math.ceil(Math.max(...at) + most * px))];
      };
      const [x0, x1] = box(0, w);
      const [y0, y1] = box(1, h);
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const [mx, my] = [((x + 0.5) / W - 0.5) * w, ((y + 0.5) / H - 0.5) * h];
          const k = Math.min(1, Math.max(0, ((mx - a[0]) * dx + (my - a[1]) * dy) / (long * long)));
          const off = Math.hypot(mx - a[0] - dx * k, my - a[1] - dy * k);
          if (off > most) continue;
          const broad = s.wide((gone + k * long) / lengths[n]) / 2;
          const cell = y * W + x;
          const out = off - broad;
          const when = (before + gone + k * long) / whole;
          if (out < 0) came[cell] = outside[cell] < 0 ? Math.min(came[cell], when) : when; // (where two cross it is there from the first of them on)
          else if (out < outside[cell]) came[cell] = when;
          if (out >= outside[cell]) continue;
          outside[cell] = out;
          half[cell] = broad;
        }
      gone += long;
    }
    before += lengths[n] + PAUSE;
  });
  const shines = wet ? shineOf(w, h, W, H, strokes) : null;
  const of = wet ? 4 : 2;
  const data = new Uint16Array(W * H * of);
  for (let y = 0, i = 0; y < H; y++)
    for (let x = 0; x < W; x++, i++) {
      const fray = wet ? 0.00032 * (noise(x * 0.23, y * 0.23) - 0.5) + 0.0002 * (noise(x * 0.7, y * 0.7) - 0.5) : 0.0018 * (noise(x * 0.4, y * 0.4) - 0.5);
      const inside = Math.min(1, Math.max(0, (fray - outside[i]) / (wet ? 0.00016 : 0.0011) + 0.5));
      if (inside > 0) {
        const aside = (outside[i] + half[i]) / Math.max(half[i] + fray, 1e-5); // 0 in the stroke's middle, 1 at its edge
        data[i * of] = THREE.DataUtils.toHalfFloat(wet
          ? inside * (0.8 + 0.2 * Math.min(1, Math.max(0, aside - 0.55) / 0.35) - 0.12 * noise(x * 0.06, y * 0.06))
          : inside * Math.min(1, Math.max(0, 1.5 * (0.42 + 0.75 * noise(x * 0.8, y * 0.8) + 0.5 * noise(x * 0.17, y * 0.17) - 0.55 * aside ** 2))));
      }
      data[i * of + 1] = THREE.DataUtils.toHalfFloat(wet || inside > 0 ? came[i] : 1);
      if (shines) data[i * of + 2] = THREE.DataUtils.toHalfFloat(shines(x, y));
    }
  const page = new THREE.DataTexture(data, W, H, wet ? THREE.RGBAFormat : THREE.RGFormat, THREE.HalfFloatType);
  page.minFilter = page.magFilter = THREE.LinearFilter;
  if (wet) { // (a page that lies across a table is seen from its side: without means of its places the strokes were torn into dashes)
    page.minFilter = THREE.LinearMipmapLinearFilter;
    page.generateMipmaps = true;
    page.anisotropy = 8;
  }
  page.needsUpdate = true;
  return page;
}

/** How much light lies on each place of a sheet whose strokes shine: 1 right over a long one, and less and less away from it. */
function shineOf(w: number, h: number, W: number, H: number, strokes: readonly Stroke[]): (x: number, y: number) => number {
  const step = 0.0015; // metres from one light of a stroke to the next
  const lights = strokes.flatMap((s) => evenly(s, Math.ceil(lengthOf(s) / step), step));
  const [cols, rows] = [Math.ceil(W / COARSE) + 2, Math.ceil(H / COARSE) + 2];
  const lies = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const [x, y] = [((i * COARSE) / W - 0.5) * w, ((j * COARSE) / H - 0.5) * h];
      let sum = 0;
      for (const [u, v] of lights) sum += HIGH / ((x - u) ** 2 + (y - v) ** 2 + HIGH ** 2) ** 1.5;
      lies[j * cols + i] = (sum * step * HIGH) / 2; // (right under a long straight one all of them together come to 2 / HIGH)
    }
  return (x, y) => {
    const [u, v] = [(x + 0.5) / COARSE, (y + 0.5) / COARSE];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [u - i, v - j];
    const at = (a: number, b: number): number => lies[b * cols + a];
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
}
