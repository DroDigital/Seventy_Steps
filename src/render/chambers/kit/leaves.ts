/**
 * What shuts an opening: doors of planks, of panels, of oak bound in iron, a grille, a portcullis. A leaf's own origin is the foot of its hinge, so it is hung by placing it
 * there and opened by turning it: it runs to +x (a right-hand leaf, to -x), its face looks to +z. It is cut to the head it stands under.
 */

import { archLine, headLine, type Head } from './curve';
import { lerp, Parts, stream, type Tone, type V2, type V3 } from './mesh';
import { bar, rod } from './profile';
import { beam, block, stone } from './stone';
import { archTrack, freeTrack, sweep } from './sweep';

export interface LeafOptions {
  head: Head; // the opening it shuts (its clear breadth and height)
  side?: 'whole' | 'left' | 'right'; // of a pair, which
  thick?: number;
  seed?: number;
  tone?: Tone;
  worn?: number; // 0..1: how far its foot has rotted, and its boards have shrunk
  gap?: number; // metres clear all round (0.012)
}

interface Leaf {
  out: Parts;
  x0: number; // of the leaf in the opening's own frame, its middle 0
  x1: number;
  top: (x: number) => number; // the head over each x of the leaf's own frame
  wide: number;
  dir: 1 | -1;
}

function leafOf(o: LeafOptions): Leaf {
  const gap = o.gap ?? 0.012;
  const a = o.head.wide / 2 - gap;
  const side = o.side ?? 'whole';
  const [x0, x1] = side === 'left' ? [-a, -gap / 3] : side === 'right' ? [gap / 3, a] : [-a, a];
  const line = headLine({ ...o.head, sill: 0 }, -gap, 14, 0);
  const at = (x: number): number => {
    let y = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i], line[i + 1]];
      const [l, r] = p[0] < q[0] ? [p, q] : [q, p];
      if (r[0] - l[0] < 1e-6 || x < l[0] - 1e-6 || x > r[0] + 1e-6) continue;
      y = Math.max(y, lerp(l[1], r[1], (x - l[0]) / (r[0] - l[0])));
    }
    return y || o.head.high - gap;
  };
  const dir = side === 'right' ? -1 : 1;
  const from = dir > 0 ? x0 : x1;
  return { out: new Parts(), x0, x1, wide: x1 - x0, dir, top: (x) => at(from + x * dir) };
}

/** Upright boards side by side, cut to the head, each a hair before or behind the next. */
function boards(l: Leaf, thick: number, z: number, o: LeafOptions, each = 0.19): void {
  const r = stream((o.seed ?? 1) * 41);
  const n = Math.max(2, Math.round(l.wide / each));
  const worn = o.worn ?? 0.2;
  let x = 0;
  const cuts = [...Array(n - 1).keys()].map((i) => (l.wide * (i + 1 + (r() - 0.5) * 0.3)) / n);
  for (const [i, end] of [...cuts, l.wide].entries()) {
    const gap = 0.0025 + worn * 0.006 * r();
    const [a, b] = [x + (i ? gap : 0), end - (i < n - 1 ? gap : 0)];
    const c: V3[] = [];
    const foot = (): number => 0.008 + worn * r() ** 2 * 0.06;
    const [fa, fb] = [foot(), foot()];
    const dz = (r() - 0.5) * 0.003 * (1 + worn * 2);
    // A board under a curve is cut in two or three, or the arch would show through its corner.
    const steps = Math.abs(l.top(a) - l.top(b)) > 0.02 ? 3 : 1;
    const seed = (o.seed ?? 1) * 100 + i;
    if (steps === 1) {
      for (let k = 0; k < 8; k++) c.push([(k & 1 ? b : a) * l.dir, k & 2 ? l.top(k & 1 ? b : a) : k & 1 ? fb : fa, z + dz + (k & 4 ? thick / 2 : -thick / 2)]);
      stone(l.out, c, { slot: 'board', seed, bevel: 0.006, rough: 0.0008, vary: 0.16, tone: o.tone, long: 1 });
    } else {
      const tone = o.tone;
      const front = [...Array(steps + 1).keys()].map((k): V2 => [lerp(a, b, k / steps), l.top(lerp(a, b, k / steps))]);
      const ring = [[a, fa] as V2, ...front, [b, fb] as V2].map((p): V2 => [p[0] * l.dir, p[1]]);
      const sheet = l.out.sheet('board');
      const shade = 0.88 + r() * 0.24;
      const off: V2 = [r() * 4, r() * 4];
      sheet.face(ring.map((p): V3 => [p[0], p[1], z + dz + thick / 2]), [0, 0, 1], tone, shade, off);
      sheet.face(ring.map((p): V3 => [p[0], p[1], z + dz - thick / 2]), [0, 0, -1], tone, shade, off);
      for (let k = 0; k < ring.length; k++) {
        const [p, q] = [ring[k], ring[(k + 1) % ring.length]];
        const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
        const len = Math.hypot(dx, dy) || 1;
        const s = l.dir;
        sheet.face([[p[0], p[1], z + dz - thick / 2], [q[0], q[1], z + dz - thick / 2], [q[0], q[1], z + dz + thick / 2], [p[0], p[1], z + dz + thick / 2]], [(-dy / len) * s, (dx / len) * s, 0], tone, shade * 0.7);
      }
    }
    x = end;
  }
}

/** A forged nail's head: four facets to a point. */
export function stud(out: Parts, at: V3, r = 0.013, n: 1 | -1 = 1): void {
  const s = out.sheet('iron');
  const c: V3[] = [[-r, -r, 0], [r, -r, 0], [r, r, 0], [-r, r, 0]].map((p): V3 => [at[0] + p[0], at[1] + p[1], at[2]]);
  const top: V3 = [at[0], at[1], at[2] + r * 0.75 * n];
  const f = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let i = 0; i < 4; i++) s.face([c[i], c[(i + 1) % 4], top], [f[i][0] * 0.6, f[i][1] * 0.6, 0.8 * n], [0.8, 0.8, 0.8]);
}

/** A strap hinge: its eye on the pin, the strap drawn thin along the door to a spade or a pair of horns. */
function strap(l: Leaf, y: number, z: number, long: number, seed: number, horns = false): void {
  const { out, dir } = l;
  const r = stream(seed);
  sweep(out, rod(0.018, 8), freeTrack([[0, y - 0.05, z + 0.006], [0, y + 0.05, z + 0.006]], [0, 0, 1]), { slot: 'iron', start: 'flat', end: 'flat' });
  const at = (x: number, w: number, t = 0): V3[] => [[x * dir, y - w / 2 + t, z], [x * dir, y + w / 2 + t, z]];
  const strip = (a: V3[], b: V3[]): void => {
    const c: V3[] = [a[0], b[0], a[1], b[1], ...[a[0], b[0], a[1], b[1]].map((p): V3 => [p[0], p[1], p[2] + 0.007])];
    stone(out, c, { slot: 'iron', bevel: 0.0025, rough: 0, vary: 0.05, seed, skip: ['-z'] });
  };
  strip(at(0.01, 0.062), at(long * 0.82, 0.036));
  const tip = long;
  strip(at(long * 0.82, 0.036), at(long * 0.9, 0.082));
  strip(at(long * 0.9, 0.082), at(tip, 0.008));
  if (horns) for (const s of [-1, 1]) { // the C of a Norman hinge
    const line: V3[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * Math.PI * 0.82;
      line.push([(long * 0.34 + Math.sin(t) * 0.15) * dir, y + s * (0.03 + (1 - Math.cos(t)) * 0.125), z + 0.004]);
    }
    sweep(out, bar(0.03, 0.009, 0.003), freeTrack(line, [0, 0, 1]), { slot: 'iron', end: 'flat', size: (_, t) => 1 - t * 0.55 });
  }
  const n = Math.max(3, Math.round(long / 0.16));
  for (let i = 0; i < n; i++) stud(out, [(0.07 + ((long * 0.8 - 0.07) * i) / (n - 1)) * dir, y + (r() - 0.5) * 0.006, z + 0.0066], 0.009);
}

/** A ring to pull by, on its plate, hanging. */
function ringPull(out: Parts, x: number, y: number, z: number, n: 1 | -1 = 1, k = 1): void {
  sweep(out, rod(0.05 * k, 12), freeTrack([[x, y, z], [x, y, z + 0.006 * n]], [0, 1, 0]), { slot: 'iron', end: 'flat' });
  const line: V3[] = [...Array(14).keys()].map((i): V3 => {
    const t = (i / 14) * Math.PI * 2;
    return [x + Math.sin(t) * 0.055 * k, y - 0.045 * k + Math.cos(t) * 0.055 * k, z + (0.018 + Math.cos(t) * 0.006) * n];
  });
  sweep(out, rod(0.0075 * k, 6), freeTrack(line, [0, 0, 1], true), { slot: 'iron' });
  sweep(out, rod(0.012 * k, 6), freeTrack([[x, y + 0.012, z], [x, y + 0.012, z + 0.032 * n]], [0, 1, 0]), { slot: 'iron', end: 'flat' });
}

/** Boards on three ledges, hung on straps: a cellar's, a barn's, a poor church's. */
export function plankDoor(o: LeafOptions & { braces?: boolean }): Parts {
  const l = leafOf(o);
  const { out } = l;
  const t = o.thick ?? 0.032;
  const seed = o.seed ?? 1;
  boards(l, t, 0, o);
  const low = Math.min(l.top(0.05), l.top(l.wide - 0.05));
  const rows = [0.24, low * 0.52, low - 0.24];
  for (const [i, y] of rows.entries()) {
    block(out, [(l.wide / 2) * l.dir, y - 0.075, -t / 2 - 0.0155], [l.wide - 0.05, 0.15, 0.032], { slot: 'board', seed: seed * 3 + i, bevel: 0.008, rough: 0.002, tone: o.tone, long: 0, skip: ['+z'] });
  }
  if (o.braces) for (const i of [0, 1]) beam(out, [0.08 * l.dir, rows[i] + 0.07, -t / 2 - 0.0145], [(l.wide - 0.1) * l.dir, rows[i + 1] - 0.07, -t / 2 - 0.0145], 0.03, 0.12, { slot: 'board', seed: seed * 3 + 7 + i, tone: o.tone });
  for (const [i, y] of [rows[0], rows[2]].entries()) strap(l, y, t / 2 + 0.001, l.wide * 0.78, seed + i);
  for (const y of rows) for (let x = 0.1; x < l.wide - 0.05; x += 0.19) stud(out, [x * l.dir, y + (Math.round(x * 100) % 2 ? 0.03 : -0.03), y === rows[1] ? t / 2 : -t / 2 - 0.0315], 0.007, y === rows[1] ? 1 : -1);
  ringPull(out, (l.wide - 0.1) * l.dir, 1.05, t / 2 + 0.001);
  ringPull(out, (l.wide - 0.1) * l.dir, 1.05, -t / 2 - 0.001, -1);
  return out;
}

/** The joiner's door of 1750: stiles and rails, and fielded panels let in between them. */
export function panelDoor(o: LeafOptions & { panels?: 2 | 4 | 6 }): Parts {
  const l = leafOf(o);
  const { out } = l;
  const t = o.thick ?? 0.042;
  const seed = o.seed ?? 1;
  const high = l.top(l.wide / 2);
  const [st, mun] = [0.115, 0.1];
  const b = { slot: 'board' as const, bevel: 0.003, rough: 0.0008, tone: o.tone, vary: 0.05 };
  for (const x of [st / 2, l.wide - st / 2]) block(out, [x * l.dir, 0.008, 0], [st, high - 0.008, t], { ...b, seed: seed + x });
  const count = o.panels ?? 6;
  const rails: [number, number][] = count === 6 ? [[0.008, 0.23], [0.86, 0.2], [high - 0.46, 0.11], [high - 0.115, 0.115]] : count === 4 ? [[0.008, 0.23], [0.86, 0.2], [high - 0.115, 0.115]] : [[0.008, 0.23], [0.95, 0.16], [high - 0.115, 0.115]];
  for (const [i, [y, h]] of rails.entries()) block(out, [(l.wide / 2) * l.dir, y, 0], [l.wide - st * 2 + 0.002, h, t - 0.002], { ...b, seed: seed + 10 + i, long: 0 });
  const cols = count === 2 ? 1 : 2;
  const inner = l.wide - st * 2;
  for (let i = 0; i + 1 < rails.length; i++) {
    const [y0, y1] = [rails[i][0] + rails[i][1], rails[i + 1][0]];
    if (cols === 2) block(out, [(l.wide / 2) * l.dir, y0 - 0.001, 0], [mun, y1 - y0 + 0.002, t - 0.004], { ...b, seed: seed + 20 + i });
    for (let j = 0; j < cols; j++) {
      const w = (inner - (cols - 1) * mun) / cols;
      const x = st + w / 2 + j * (w + mun);
      const at: V3 = [x * l.dir, y0 - 0.006, 0];
      block(out, at, [w + 0.012, y1 - y0 + 0.012, 0.012], { ...b, bevel: 0, seed: seed + 30 + i * 2 + j });
      for (const s of [-1, 1]) { // the raised field: a slope from its groove to its flat
        const m = 0.045;
        const [bx, by] = [w / 2 - 0.004, (y1 - y0) / 2 - 0.004];
        const cy = (y0 + y1) / 2;
        const c: V3[] = [];
        for (let k = 0; k < 8; k++) {
          const near = (k & 4 ? 1 : -1) === s;
          const f = near ? m : 0;
          c.push([x * l.dir + (k & 1 ? 1 : -1) * (bx - f), cy + (k & 2 ? 1 : -1) * (by - f), near ? s * (t / 2 - 0.005) : s * 0.0055]);
        }
        stone(out, c, { ...b, seed: seed + 60 + i * 4 + j * 2 + s, bevel: 0.0015, rough: 0, long: 1, skip: [s > 0 ? '-z' : '+z'] });
      }
    }
  }
  for (const s of [-1, 1] as const) { // knob and plate
    block(out, [(l.wide - 0.058) * l.dir, 0.93, (t / 2 + 0.002) * s], [0.09, 0.13, 0.006], { slot: 'iron', bevel: 0.002, rough: 0, seed });
    const line: V3[] = [0, 0.02, 0.034, 0.048, 0.062, 0.07].map((d): V3 => [(l.wide - 0.05) * l.dir, 1.0, s * (t / 2 + d)]);
    const size = [0.4, 0.4, 0.86, 1, 0.8, 0.3];
    sweep(out, rod(0.028, 10), freeTrack(line, [0, 1, 0]), { slot: 'iron', end: 'flat', size: (_, u) => size[Math.min(5, Math.round((u * 70) / 14))] ?? 1 });
  }
  for (const y of [0.24, high - 0.3]) block(out, [0, y, t / 2 + 0.004], [0.022, 0.1, 0.014], { slot: 'iron', bevel: 0.004, rough: 0, seed });
  return out;
}

/** A castle's or a church's leaf: two skins of oak, bands of iron across it and round its edge, and a nail at every crossing. */
export function boundDoor(o: LeafOptions & { bands?: number; lattice?: boolean }): Parts {
  const l = leafOf(o);
  const { out } = l;
  const t = o.thick ?? Math.min(0.14, 0.06 + o.head.high * 0.012);
  const seed = o.seed ?? 1;
  boards(l, t * 0.55, t * 0.22, o, 0.24);
  // The inner skin lies across.
  const low = Math.min(l.top(0.06), l.top(l.wide - 0.06));
  const rows = Math.round(low / 0.26);
  for (let i = 0; i < rows; i++) block(out, [(l.wide / 2) * l.dir, 0.01 + (low * i) / rows + 0.002, -t * 0.28], [l.wide, low / rows - 0.004, t * 0.42], { slot: 'board', seed: seed * 7 + i, bevel: 0.005, rough: 0.0015, long: 0, tone: o.tone, vary: 0.14 });
  const z = t * 0.5;
  const n = o.bands ?? Math.max(2, Math.round(low / 0.8));
  const ys = [...Array(n).keys()].map((i) => lerp(0.3, low - 0.24, n > 1 ? i / (n - 1) : 0.5));
  for (const [i, y] of ys.entries()) strap(l, y, z + 0.0015, l.wide * 0.94, seed + i, l.wide > 0.9);
  // Iron round the edge, following the arch.
  const cut = [0.03, l.wide * 0.25, l.wide * 0.5, l.wide * 0.75, l.wide - 0.03].flatMap((x, i, all) => (i ? [lerp(all[i - 1], x, 0.5), x] : [x]));
  const rim: V3[] = [[0.03 * l.dir, 0.05, z + 0.0035], ...cut.map((x): V3 => [x * l.dir, l.top(x) - 0.035, z + 0.0035]), [(l.wide - 0.03) * l.dir, 0.05, z + 0.0035]];
  sweep(out, bar(0.055, 0.007, 0.002), freeTrack(rim, [0, 0, 1], false, 18), { slot: 'iron', start: 'flat', end: 'flat' });
  if (o.lattice) for (const s of [-1, 1]) for (let i = 1; i < 6; i++) {
    const x = (l.wide * i) / 6;
    const y0 = 0.1;
    const run = Math.min(low - 0.2, s > 0 ? l.wide - x : x);
    if (run > 0.2) beam(out, [x * l.dir, y0, z + 0.0025], [(x + s * run) * l.dir, y0 + run, z + 0.0025], 0.005, 0.035, { slot: 'iron', bevel: 0.001, rough: 0, seed: seed + i });
  }
  const step = Math.max(0.17, l.wide / 9);
  for (let y = 0.17; y < low - 0.08; y += step) for (let x = step * 0.6; x < l.wide - 0.06; x += step) if (ys.every((b) => Math.abs(b - y) > 0.06)) stud(out, [x * l.dir, y, z + 0.002], 0.013 + o.head.high * 0.0012);
  ringPull(out, (l.wide - 0.14) * l.dir, 1.12, z + 0.002, 1, 1 + o.head.high * 0.09);
  return out;
}

/** Round bars through flat ones, a frame, a lock: a crypt's, a prison's. */
export function grille(o: LeafOptions & { each?: number; spears?: boolean }): Parts {
  const l = leafOf(o);
  const { out } = l;
  const seed = o.seed ?? 1;
  const r = stream(seed * 5);
  const each = o.each ?? 0.115;
  const n = Math.max(2, Math.round(l.wide / each));
  const low = Math.min(l.top(0.02), l.top(l.wide - 0.02));
  const flats = [0.08, low * 0.5 + 0.02, low - 0.06];
  for (const x of [0.02, l.wide - 0.02]) beam(out, [x * l.dir, 0.02, 0], [x * l.dir, l.top(x) - 0.01, 0], 0.035, 0.035, { slot: 'iron', bevel: 0.005, rough: 0.001, up: [0, 0, 1], seed });
  for (const y of flats) beam(out, [0.02 * l.dir, y, 0], [(l.wide - 0.02) * l.dir, y, 0], 0.016, 0.05, { slot: 'iron', bevel: 0.003, rough: 0.001, seed: seed + y });
  for (let i = 1; i < n; i++) {
    const x = (l.wide * i) / n;
    const top = o.spears ? low + 0.1 : l.top(x) - 0.012;
    const worn = (r() - 0.5) * 0.008;
    sweep(out, rod(0.0105, 7), freeTrack([[x * l.dir, 0.02, 0], [(x + worn) * l.dir, top * 0.5, worn], [x * l.dir, top, 0]], [0, 0, 1]), { slot: 'iron', start: 'flat', end: 'flat' });
    if (o.spears) sweep(out, bar(0.036, 0.014, 0.004), freeTrack([[x * l.dir, top - 0.01, 0], [x * l.dir, top + 0.03, 0], [x * l.dir, top + 0.11, 0]], [0, 0, 1]), { slot: 'iron', start: 'flat', end: 'flat', size: (_, u) => (u < 0.1 ? 0.5 : u > 0.9 ? 0.06 : 1) });
  }
  if (!o.spears && o.head.kind !== 'flat') {
    const line = archLine({ ...o.head, sill: 0 }, -0.03, 8).filter((p) => (o.side === 'left' ? p[0] <= 0.001 : o.side === 'right' ? p[0] >= -0.001 : true));
    const from = l.dir > 0 ? l.x0 : l.x1;
    if (line.length > 1) sweep(out, bar(0.03, 0.03, 0.004), archTrack(line.map((p): V2 => [p[0] - from, p[1]])), { slot: 'iron', start: 'flat', end: 'flat' });
  }
  block(out, [(l.wide - 0.1) * l.dir, low * 0.5 - 0.07, 0], [0.14, 0.18, 0.06], { slot: 'iron', bevel: 0.006, rough: 0.001, seed: seed + 9 });
  return out;
}

/** The great grid that falls in its grooves: oak uprights shod with iron points, oak across, a plate at every crossing. Its middle is x = 0, its points y = 0; it is drawn up by raising it. */
export function portcullis(o: { wide: number; high: number; each?: number; seed?: number; iron?: boolean; tone?: Tone }): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const each = o.each ?? 0.3;
  const n = Math.max(3, Math.round(o.wide / each) + 1);
  const m = Math.max(2, Math.round((o.high - 0.35) / each));
  const [w, d] = o.iron ? [0.035, 0.035] : [0.095, 0.085];
  const slot = o.iron ? 'iron' : 'timber';
  const xs = [...Array(n).keys()].map((i) => lerp(-o.wide / 2 + w / 2, o.wide / 2 - w / 2, i / (n - 1)));
  const ys = [...Array(m + 1).keys()].map((j) => lerp(0.35, o.high - w, j / m));
  for (const [i, x] of xs.entries()) {
    block(out, [x, 0.2, 0.0], [w, o.high - 0.2, d], { slot, seed: seed * 3 + i, bevel: 0.008, rough: 0.002, tone: o.tone, vary: 0.16 });
    const c: V3[] = [];
    for (let k = 0; k < 8; k++) c.push([x + (k & 1 ? 0.5 : -0.5) * (k & 2 ? w + 0.012 : 0.008), k & 2 ? 0.26 : 0, (k & 4 ? 0.5 : -0.5) * (k & 2 ? d + 0.012 : 0.008)]);
    stone(out, c, { slot: 'iron', seed, bevel: 0.002, rough: 0, skip: ['+y'] });
  }
  for (const [j, y] of ys.entries()) {
    for (const s of o.iron ? [0] : [-1, 1]) beam(out, [-o.wide / 2, y, s * (d / 2 + 0.018)], [o.wide / 2, y, s * (d / 2 + 0.018)], o.iron ? 0.018 : 0.038, w * 0.92, { slot, seed: seed * 5 + j + s, rough: 0.002, tone: o.tone, bevel: o.iron ? 0.003 : 0.008 });
    if (!o.iron) for (const x of xs) for (const s of [-1, 1] as const) stud(out, [x, y, s * (d / 2 + 0.0365)], 0.018, s);
  }
  return out;
}
