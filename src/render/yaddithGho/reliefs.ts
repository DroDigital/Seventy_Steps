/**
 * What is carved in the crypt (2026-12-22; "certain carvings on the walls", "so hideous": "Out of the Aeons"): the god over the people of
 * K'naa, his looks falling on them and those they fall on set; the mountain with the fortress on it and the trap-door under it; T'yog
 * climbing with his scroll; and signs in no hand anyone reads. Heights only (carving.ts); each picture its own place on the walls. Pure.
 */

import { fbm, valueNoise } from '../../core/noise';
import { createRng, type Rng } from '../../core/rng';
import { anyOf, bar, bothOf, cutIn, disc, hoop, hoseOf, lay, limb, plate, raise, relief, without, type P, type Relief, type Shape } from './carving';

const GROUND = 0.34;

/** A curl: from `a`, heading `turn` radians (0 right, a quarter up), bending as it goes. */
function curl(a: P, turn: number, length: number, bend: (t: number) => number, steps = 14): P[] {
  const out: P[] = [a];
  let [x, y, h] = [a[0], a[1], turn];
  for (let k = 1; k <= steps; k++) {
    h += bend(k / steps) / steps;
    x += (Math.cos(h) * length) / steps;
    y += (Math.sin(h) * length) / steps;
    out.push([x, y]);
  }
  return out;
}

/** An arm of his: its skin rounded, a row of suckers down it. */
function arm(r: Relief, pts: readonly P[], r0: number, r1: number, top: number): void {
  lay(r, hoseOf(pts, r0, r1), GROUND, top, r0 * 0.8);
  for (let i = 1; i < pts.length - 1; i++) {
    const s = (r0 + ((r1 - r0) * i) / pts.length) * 0.42;
    if (s > 0.75) cutIn(r, disc(pts[i][0], pts[i][1], s), top - 0.3, 1);
  }
}

/** One of his three eyes: a lid's ridge, the ball, the pupil lying across it. */
function eye(r: Relief, x: number, y: number, s: number): void {
  lay(r, disc(x, y, s * 1.42, 0.86), 0.5, 0.86, s * 0.5);
  cutIn(r, disc(x, y, s, 0.86), 0.42, 1.6);
  raise(r, disc(x, y, s * 0.84, 0.86), 1, s * 0.5);
  cutIn(r, bothOf(bar(x - s * 0.62, y - s * 0.16, x + s * 0.62, y + s * 0.16), disc(x, y, s * 0.8, 0.86)), 0.3, 1);
}

type Pose = 'pray' | 'shield' | 'fallen' | 'stand';

/** Someone of K'naa, `s` texels to the head's breadth; `f` which way they face. */
function someone(r: Relief, x: number, y: number, s: number, f: 1 | -1, pose: Pose, top = 0.92): void {
  const p = (dx: number, dy: number): P => [x + dx * s * f, y + dy * s];
  const body = (shape: Shape): void => lay(r, shape, GROUND, top, s * 0.75);
  if (pose === 'fallen') {
    body(anyOf(limb(p(-2.6, 0.8), p(1, 1), s * 0.8, s * 1), limb(p(1, 0.7), p(3, 0.6), s * 0.5, s * 0.4), limb(p(-2.6, 0.6), p(-4.6, 0.6), s * 0.5, s * 0.35)));
    body(disc(...p(2.3, 1.5), s * 0.85));
    return;
  }
  if (pose === 'stand') {
    body(plate([p(-1.1, 0), p(1.1, 0), p(0.8, 4.2), p(-0.8, 4.2)]));
    body(anyOf(limb(p(0.6, 3.9), p(2.1, 5.6), s * 0.5, s * 0.36), limb(p(-0.4, 3.9), p(1.6, 6.2), s * 0.5, s * 0.36)));
    body(disc(...p(0.1, 5.4), s * 0.95));
    return;
  }
  body(anyOf(limb(p(-1.4, 0.6), p(1.1, 0.6), s * 0.55), limb(p(-1.2, 1), p(0.2, 1.4), s * 0.75, s * 0.65)));
  body(limb(p(-0.9, 1.3), p(0.1, 3.4), s * 1, s * 0.85));
  const head = p(0.7, 4.6);
  body(disc(head[0], head[1], s * 0.95));
  if (pose === 'pray') body(anyOf(limb(p(0.2, 3.3), p(1.9, 4.2), s * 0.42, s * 0.38), limb(p(1.9, 4.2), p(2.6, 6), s * 0.36, s * 0.3)));
  else body(anyOf(limb(p(0.1, 3.2), p(1.7, 3.6), s * 0.42), limb(p(1.7, 3.6), p(1.7, 5.4), s * 0.42, s * 0.5))); // the hands before the face
}

/** A sign of no known hand in a cell `s` texels across: hooks, coils, tines and looks, turned any way, so that none is a letter. */
export function sign(r: Relief, x: number, y: number, s: number, rng: Rng, depth = 0.4): void {
  const quarter = Math.floor(rng() * 4) * (Math.PI / 2) + (rng() - 0.5) * 0.3;
  const f = rng() < 0.5 ? 1 : -1;
  const at = (u: number, v: number): P => {
    const [a, b] = [u * f, v];
    return [x + (a * Math.cos(quarter) - b * Math.sin(quarter)) * s, y + (a * Math.sin(quarter) + b * Math.cos(quarter)) * s];
  };
  const w = Math.max(0.75, s * 0.07);
  const line = (...pts: P[]): void => cutIn(r, hoseOf(pts, w, w), depth, 1);
  const dot = (u: number, v: number, k = 0.09): void => cutIn(r, disc(...at(u, v), Math.max(0.9, s * k)), depth, 1);
  const arc = (cu: number, cv: number, rad: number, a0: number, a1: number, end = rad, n = 9): P[] => Array.from({ length: n + 1 }, (_, k) => {
    const a = a0 + ((a1 - a0) * k) / n;
    const q = rad + ((end - rad) * k) / n;
    return at(cu + Math.cos(a) * q, cv + Math.sin(a) * q);
  });
  const kind = Math.floor(rng() * 7);
  if (kind === 0) line(...arc(0, 0.06, 0.36, -1.9, 5.6, 0.06, 16)), line(at(-0.12, -0.28), at(-0.1, -0.46)); // a coil on a stem
  else if (kind === 1) line(at(0, -0.44), at(0.04, 0.02)), line(...arc(0.02, 0.36, 0.34, Math.PI, Math.PI * 2, 0.34, 7)), line(at(0.04, 0), at(0.02, 0.42)); // a fork of three tines
  else if (kind === 2) line(...arc(0.1, 0, 0.36, 0.75, 5.5)), dot(0.12, 0, 0.11), line(at(0.34, 0), at(0.46, 0)); // a jaw and what is in it
  else if (kind === 3) for (const k of [-0.27, 0, 0.27]) line(at(k - 0.09, -0.42), at(k + 0.09, -0.14), at(k - 0.09, 0.14), at(k + 0.09, 0.42)); // three that crawl
  else if (kind === 4) line(...arc(0, 0, 0.42, 0.35, 2.8, 0.42, 6)), line(...arc(0, 0.26, 0.42, 3.5, 5.95, 0.42, 6)), dot(0, 0.13, 0.1), line(at(0, -0.2), at(0, -0.44)); // a look
  else if (kind === 5) line(at(-0.36, 0.4), at(-0.36, -0.1), at(0, -0.36), at(0.34, -0.12), at(0.2, 0.16), at(-0.04, 0.02)), dot(0.22, 0.4), dot(-0.06, 0.38); // a hook
  else line(at(-0.44, -0.3), at(-0.16, -0.3), at(-0.16, 0.06), at(0.14, 0.06), at(0.14, 0.38), at(0.44, 0.38)), dot(0.3, -0.18), dot(-0.3, 0.2); // steps
}

/** A band of signs within a moulding. */
function band(r: Relief, x0: number, y0: number, x1: number, y1: number, rng: Rng): void {
  lay(r, bar(x0, y0, x1, y1), 0.7, 0.86, 2);
  const [w, h] = [x1 - x0, y1 - y0];
  const s = Math.min(w, h) * 0.86;
  const n = Math.floor(Math.max(w, h) / s);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    sign(r, w > h ? x0 + w * t : x0 + w / 2, w > h ? y0 + h / 2 : y0 + h * t, s, rng);
  }
}

const BROAD = 6; // texels

/** A slow noise felt for here and there, and taken between. */
function broadly(w: number, h: number, f: (x: number, y: number) => number): (x: number, y: number) => number {
  const n = Math.ceil(w / BROAD) + 2;
  const at = Array.from({ length: n * (Math.ceil(h / BROAD) + 2) }, (_, i) => f((i % n) * BROAD, Math.floor(i / n) * BROAD));
  return (x, y) => {
    const [i, j] = [Math.floor(x / BROAD), Math.floor(y / BROAD)];
    const [u, v] = [x / BROAD - i, y / BROAD - j];
    const k = j * n + i;
    return (at[k] * (1 - u) + at[k + 1] * u) * (1 - v) + (at[k + n] * (1 - u) + at[k + n + 1] * u) * v;
  };
}

/** The stone's own age: a slow wearing down, chips, a long crack, so that no line is whole. */
export function wear(cut: Relief, seed: number): Relief {
  const rng = createRng(seed);
  const r: Relief = { ...cut, at: cut.at.slice() };
  const slow = broadly(r.w, r.h, (x, y) => fbm(x / 34, y / 34, seed, 3, 64));
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const i = y * r.w + x;
    const h = r.at[i];
    r.at[i] = h + (0.7 - h) * Math.max(0, (slow(x, y) - 0.56) * 2.6) - 0.05 * (valueNoise(x / 5, y / 5, seed + 9, 64) - 0.5); // worn nearly flat in places
  }
  const crack = curl([r.w * (0.2 + 0.6 * rng()), r.h + 2], -Math.PI / 2 + (rng() - 0.5) * 0.7, r.h * (0.5 + 0.45 * rng()), (t) => Math.sin(t * 9 + seed) * 2.6, 22);
  cutIn(r, hoseOf(crack, 1.1, 0.35), 0.05, 1.2);
  for (let k = 0; k < 7; k++) { // chipped along its edges
    const side = Math.floor(rng() * 4);
    const t = rng();
    const c: P = side === 0 ? [t * r.w, 0] : side === 1 ? [t * r.w, r.h] : side === 2 ? [0, t * r.h] : [r.w, t * r.h];
    const size = 3 + rng() * 9;
    cutIn(r, plate(Array.from({ length: 7 }, (_, i): P => {
      const a = (i / 7) * Math.PI * 2;
      const q = size * (0.5 + 0.7 * rng());
      return [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q];
    })), 0.1, 3);
  }
  return r;
}

/** The field of a picture: sunk within a moulded border, bands of signs down both sides. */
function field(w: number, h: number, rng: Rng): Relief {
  const r = relief(w, h, 0.9);
  cutIn(r, bar(4, 4, w - 4, h - 4), 0.6, 2);
  raise(r, without(bar(4, 4, w - 4, h - 4), bar(7, 7, w - 7, h - 7)), 0.95, 1.5);
  cutIn(r, bar(22, 9, w - 22, h - 9), GROUND, 2.5);
  band(r, 8, 9, 20, h - 9, rng);
  band(r, w - 20, 9, w - 8, h - 9, rng);
  return r;
}

/** The god above K'naa. */
function theGod(w: number, h: number, seed: number): Relief {
  const rng = createRng(seed);
  const r = field(w, h, rng);
  const cx = w / 2;
  const foot = h * 0.4;
  for (let k = 0; k < 9; k++) { // his looks, falling
    const a = -Math.PI / 2 + ((k - 4) / 4) * 0.62;
    cutIn(r, bothOf(limb([cx, h * 0.7], [cx + Math.cos(a) * h, h * 0.7 + Math.sin(a) * h], 0.6, 1.8), bar(23, 10, w - 23, foot + 10)), 0.12, 1.2);
  }
  for (const f of [-1, 1] as const) for (let k = 0; k < 3; k++) {
    const pts = curl([cx + f * (20 + k * 4), foot + 5 + k * 3], f > 0 ? -0.25 + k * 0.3 : Math.PI + 0.25 - k * 0.3, 40 + k * 5, (t) => f * (k === 1 ? -1.6 : 1.5) * Math.sin(t * 5.2) * 2.3);
    arm(r, pts, 5.4 - k * 0.6, 1.1, 0.8 - k * 0.06);
  }
  const side = (f: number): P[] => [[cx + f * 33, foot], [cx + f * 27, foot + 13], [cx + f * 23.5, foot + 32], [cx + f * 20, foot + 52], [cx + f * 12, h - 22]];
  lay(r, plate([...side(-1), ...side(1).reverse()]), GROUND, 0.88, 11);
  for (let k = 0; k < 6; k++) cutIn(r, hoseOf(curl([cx - 25 + k * 10, foot + 3], Math.PI / 2 + (2.5 - k) * 0.09, 26 + (k % 2) * 9, () => 0.2), 1, 0.4), 0.5, 1.2);
  arm(r, curl([cx, h * 0.69], -Math.PI / 2, 46, (t) => (t < 0.45 ? 0.2 : 5.4)), 7, 2, 1);
  for (const k of [-1, 0, 1]) eye(r, cx + k * 14.5, h * 0.73 + (k ? 0 : 3.5), 5.4);
  const poses: Pose[] = ['shield', 'pray', 'fallen', 'shield', 'pray', 'shield'];
  poses.forEach((p, k) => someone(r, 32 + (k * (w - 64)) / 5, 11 + (k % 2) * 3, 2.7, k < 3 ? 1 : -1, p));
  return r;
}

/** The mountain, the fortress on it, and what is under the door. */
function theMountain(w: number, h: number, seed: number): Relief {
  const rng = createRng(seed);
  const r = field(w, h, rng);
  const cx = w / 2;
  for (let k = 0; k < 7; k++) cutIn(r, bothOf(limb([cx, h * 0.72], [cx + Math.cos(0.35 + (k * 2.44) / 6) * h, h * 0.72 + Math.sin(0.35 + (k * 2.44) / 6) * h], 0.7, 1.6), bar(23, 20, w - 23, h - 10)), 0.1, 1.2);
  const slope = (f: number): P[] => [[cx + f * (cx - 24), 40], [cx + f * 30, h * 0.44], [cx + f * 17, h * 0.62]];
  lay(r, plate([[cx - (cx - 24), 10], ...slope(-1), ...slope(1).reverse(), [cx + (cx - 24), 10]]), GROUND, 0.8, 9);
  const blocks: [number, number, number, number, number][] = [[-15, 0, 30, 12, 0.05], [-13, 11, 10, 14, -0.1], [-1, 11, 13, 9, 0.12], [2, 19, 7, 15, 0.2], [-10, 24, 5, 9, -0.22]];
  for (const [x, y, bw, bh, lean] of blocks) { // the fortress, no wall of it upright
    const [x0, y0] = [cx + x, h * 0.6 + y];
    lay(r, plate([[x0, y0], [x0 + bw, y0], [x0 + bw + lean * bh, y0 + bh], [x0 + lean * bh, y0 + bh + 2]]), GROUND, 0.96, 3);
  }
  lay(r, bar(cx - 25, 38, cx + 25, 44), GROUND, 0.98, 2); // the door
  cutIn(r, plate([[cx - 28, 37], [cx + 28, 37], [cx + 20, 10], [cx - 20, 10]]), 0.12, 3);
  for (let k = 0; k < 5; k++) arm(r, curl([cx - 16 + k * 8, 10], Math.PI / 2 + (2 - k) * 0.16, 26, (t) => (k % 2 ? 1 : -1) * 3 * Math.sin(t * 5)), 3.4, 1, 0.9);
  eye(r, cx, 24, 4.4);
  for (let k = 0; k < 6; k++) someone(r, cx - 36 + (k % 3) * 9 + (k > 2 ? 46 : 0), 52 + (k > 2 ? (2 - (k % 3)) * 7 : (k % 3) * 7), 1.7, k > 2 ? -1 : 1, 'stand', 0.98); // those who go up to it
  return r;
}

/** T'yog, who climbed with a scroll that was not the true one. */
function theScroll(w: number, h: number, seed: number): Relief {
  const rng = createRng(seed);
  const r = field(w, h, rng);
  const cx = w / 2;
  for (let k = 0; k < 7; k++) arm(r, curl([cx + (k - 3) * 15, h - 9], -Math.PI / 2 + (k - 3) * 0.1, 48 + ((k * 5) % 3) * 9, (t) => (k % 2 ? 1 : -1) * 3.4 * Math.sin(t * 4.6)), 5, 1.1, 0.78);
  lay(r, disc(cx, h - 34, 22, 0.86), GROUND, 0.9, 9);
  eye(r, cx, h - 34, 12);
  for (let k = 0; k < 6; k++) lay(r, bar(24 + k * 9, 10 + k * 5, w - 24 - k * 9, 16 + k * 5), GROUND, 0.7 + k * 0.03, 2); // the steps he stands on
  someone(r, cx - 3, 44, 5.6, 1, 'stand', 1);
  lay(r, bar(cx + 1, 72, cx + 25, 85), GROUND, 1, 2);
  for (const x of [cx + 1, cx + 25]) lay(r, limb([x, 70], [x, 87], 2.2), GROUND, 1, 2);
  for (let k = 0; k < 3; k++) sign(r, cx + 7 + k * 6.2, 78.5, 6.4, rng, 0.45);
  for (const f of [-1, 1] as const) for (let k = 0; k < 2; k++) someone(r, cx + f * (36 - k * 11), 12 + k * 9, 2.4, f > 0 ? -1 : 1, k ? 'pray' : 'shield');
  return r;
}

/** Signs in rows, a sign of the god among them. */
export function theSigns(w: number, h: number, seed: number, cell = 17): Relief {
  const rng = createRng(seed);
  const r = relief(w, h, 0.9);
  const cols = Math.max(1, Math.round((w - 8) / cell));
  const rows = Math.round((h - 8) / cell);
  const eyeAt = Math.floor(rows * 0.72);
  for (let j = 0; j < rows; j++) {
    const y = 4 + ((j + 0.5) * (h - 8)) / rows;
    if (j) cutIn(r, bar(5, y - (h - 8) / rows / 2 - 0.8, w - 5, y - (h - 8) / rows / 2 + 0.8), 0.45, 1);
    if (j === eyeAt) {
      eye(r, w / 2, y, cell * 0.36);
      continue;
    }
    for (let i = 0; i < cols; i++) sign(r, 4 + ((i + 0.5) * (w - 8)) / cols, y, cell * 0.8, rng, 0.25);
  }
  return r;
}

/** The trap-door's own face: rings of signs about the look that was under it, and the marks of what pushed it up. */
export function theDoor(w: number, h: number, seed: number): Relief {
  const rng = createRng(seed);
  const r = relief(w, h, 0.9);
  const [cx, cy] = [w / 2, h * 0.52];
  const most = Math.min(w, h) / 2 - 5;
  for (const [rad, half] of [[most, 1.6], [most * 0.74, 1.3], [most * 0.47, 1.6]]) cutIn(r, hoop(cx, cy, rad, half), 0.2, 1.4);
  for (const [rad, n, s] of [[most * 0.87, 22, most * 0.2], [most * 0.605, 15, most * 0.19]]) for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    sign(r, cx + Math.sin(a) * rad, cy + Math.cos(a) * rad, s, rng, 0.25);
  }
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    cutIn(r, limb([cx + Math.sin(a) * most * 0.33, cy + Math.cos(a) * most * 0.33], [cx + Math.sin(a) * most * 0.44, cy + Math.cos(a) * most * 0.44], 1.4, 0.7), 0.3, 1);
  }
  eye(r, cx, cy, most * 0.23);
  for (let k = 0; k < 5; k++) { // it was shut a long time, and something under it was not still
    const x = w * (0.12 + 0.76 * rng());
    const pts = curl([x, -2], Math.PI / 2 + (rng() - 0.5) * 0.6, h * (0.22 + 0.4 * rng()), (t) => Math.sin(t * 5 + k) * 1.4, 12);
    cutIn(r, hoseOf(pts, 3.4, 0.8), 0.08, 3);
  }
  return r;
}

export const PICTURES = { god: theGod, mountain: theMountain, scroll: theScroll } as const;
