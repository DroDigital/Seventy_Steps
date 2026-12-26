/**
 * What a pen or a piece of chalk leaves as it goes (2026-12-26, asked for: "sometimes the movements are stuttering (like when armitage draws the sign)"). The strokes are laid out in time as a hand makes
 * them: it sets the point down, draws, quickest in the middle, lifts it as it still goes, and carries it through the air to where the next begins. What is written is one picture, made
 * once: how much lies at each place, and how far along the whole of it that came. The sheet's own shader shows as much as has been written (`INKED` in shaders/world.ts), so nothing is
 * drawn anew while the film runs. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';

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
  /** ...and the seconds between one and the next. */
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

const LEAVES = 0.45; // the share of its quickest pace a stroke still has where the point leaves the sheet

/** The way of a hand that writes `strokes`: where its point is so many seconds after it is first set down, and how long all of it takes. */
export function writing(strokes: readonly Stroke[], hand: Hand): { at(t: number): Point; secs: number } {
  const lengths = strokes.map(lengthOf);
  const whole = lengthOfAll(strokes);
  /** The place and the way there `gone` metres along a stroke. */
  const along = (s: Stroke, gone: number): { p: P2; way: P2 } => {
    let left = gone;
    for (let i = 1; i < s.way.length; i++) {
      const [a, b] = [s.way[i - 1], s.way[i]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (left <= long || i === s.way.length - 1) {
        const k = left / Math.max(long, 1e-9);
        return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], way: [(b[0] - a[0]) / Math.max(long, 1e-9), (b[1] - a[1]) / Math.max(long, 1e-9)] };
      }
      left -= long;
    }
    return { p: s.way[0], way: [0, 0] };
  };
  interface Piece { from: number; secs: number; at(t: number): Point }
  const pieces: Piece[] = [];
  let [now, before] = [0, 0];
  strokes.forEach((s, i) => {
    const [long, start] = [lengths[i], before];
    const secs = 0.12 + (long / hand.pace) * 1.55; // (a short one is no quicker than a finger is)
    const off = i < strokes.length - 1 ? (LEAVES * long) / secs : 0;
    const gone = quintic(0, 0, 0, long, off, 0, secs);
    pieces.push({ from: now, secs, at: (t) => {
      const g = Math.min(long, Math.max(0, gone(t)));
      const { p } = along(s, g);
      return { x: p[0], y: p[1], up: 0, done: (start + g) / whole };
    } });
    now += secs;
    before += long + PAUSE;
    const next = strokes[i + 1];
    if (!next) return;
    const { p, way } = along(s, long);
    const [x, y] = [0, 1].map((k) => quintic(p[k], way[k] * off, 0, next.way[0][k], 0, 0, hand.gap));
    const done = (before - PAUSE) / whole;
    pieces.push({ from: now, secs: hand.gap, at: (t) => ({ x: x(t), y: y(t), up: hand.up * Math.sin(Math.PI * Math.min(1, t / hand.gap)) ** 1.5, done }) });
    now += hand.gap;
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

/** The picture of it, `w` by `h` metres at `px` pixels to the metre: how much lies at each place (r), and how far along it came there (g). */
export function inkPage(w: number, h: number, px: number, strokes: readonly Stroke[], kind: InkKind): THREE.DataTexture {
  const [W, H] = [Math.round(w * px), Math.round(h * px)];
  const [much, came] = [new Float32Array(W * H), new Float32Array(W * H).fill(1)];
  const rng = createRng(kind === 'ink' ? 5 : 11);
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
    const most = Math.max(...Array.from({ length: 21 }, (_, i) => s.wide(i / 20))) / 2 + 3 / px;
    for (let i = 1; i < s.way.length; i++) {
      const [a, b] = [s.way[i - 1], s.way[i]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const long = Math.hypot(dx, dy);
      if (long < 1e-9) continue;
      const box = (k: 0 | 1, size: number, sign: number): [number, number] => {
        const at = [a[k], b[k]].map((v) => (sign * v / size + 0.5) * (k ? H : W));
        return [Math.max(0, Math.floor(Math.min(...at) - most * px)), Math.min((k ? H : W) - 1, Math.ceil(Math.max(...at) + most * px))];
      };
      const [x0, x1] = box(0, w, 1);
      const [y0, y1] = box(1, h, 1);
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const [mx, my] = [((x + 0.5) / W - 0.5) * w, ((y + 0.5) / H - 0.5) * h];
          const k = Math.min(1, Math.max(0, ((mx - a[0]) * dx + (my - a[1]) * dy) / (long * long)));
          const off = Math.hypot(mx - a[0] - dx * k, my - a[1] - dy * k);
          if (off > most) continue;
          const share = (gone + k * long) / lengths[n];
          const fray = kind === 'ink' ? 0.00032 * (noise(x * 0.23, y * 0.23) - 0.5) + 0.0002 * (noise(x * 0.7, y * 0.7) - 0.5) : 0.0018 * (noise(x * 0.4, y * 0.4) - 0.5);
          const half = s.wide(share) / 2 + fray;
          const soft = kind === 'ink' ? 0.00016 : 0.0011;
          const inside = Math.min(1, Math.max(0, (half - off) / soft + 0.5));
          if (inside <= 0) continue;
          const lies = kind === 'ink'
            ? inside * (0.8 + 0.2 * Math.min(1, Math.max(0, off / Math.max(half, 1e-5) - 0.55) / 0.35) - 0.12 * noise(x * 0.06, y * 0.06))
            : inside * Math.min(1, Math.max(0, 1.5 * (0.42 + 0.75 * noise(x * 0.8, y * 0.8) + 0.5 * noise(x * 0.17, y * 0.17) - 0.55 * (off / Math.max(half, 1e-5)) ** 2)));
          const cell = y * W + x;
          if (lies > much[cell]) much[cell] = lies;
          came[cell] = Math.min(came[cell], (before + gone + k * long) / whole);
        }
      gone += long;
    }
    before += lengths[n] + PAUSE;
  });
  const data = new Uint16Array(W * H * 2);
  for (let i = 0; i < W * H; i++) {
    data[i * 2] = THREE.DataUtils.toHalfFloat(much[i]);
    data[i * 2 + 1] = THREE.DataUtils.toHalfFloat(came[i]);
  }
  const page = new THREE.DataTexture(data, W, H, THREE.RGFormat, THREE.HalfFloatType);
  page.minFilter = page.magFilter = THREE.LinearFilter;
  page.needsUpdate = true;
  return page;
}
