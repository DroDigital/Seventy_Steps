/**
 * Living rock: a cave's walls and roof in one skin, of any shape one can say as "how far within": chambers of any outline, passages through to the next, pillars left standing, ledges where the
 * beds come out; and what water hangs in it. The skin is found in the field itself, so there is no seam between wall and roof and nothing to see behind.
 */

import { clamp, dim, lerp, noise2, noise3, norm3, Parts, PLAIN, stream, type Slot, type Tone, type V2, type V3 } from './mesh';
import { loft } from './stone';

/** Metres from p to the hollow's edge: above 0 within the hollow, below 0 in the rock. */
export type Hollow = (x: number, y: number, z: number) => number;

/** A chamber over an outline in plan: upright walls at its foot that lean in and close overhead, highest in its middle. `arch` 0 a flat roof, 1 a full round one. */
export function chamber(o: { line: readonly V2[]; y0?: number; high: number; arch?: number }): Hollow {
  const n = o.line.length;
  const y0 = o.y0 ?? 0;
  const k = o.arch ?? 0.6;
  return (x, y, z) => {
    let best = Infinity;
    let within = false;
    for (let i = 0; i < n; i++) {
      const [a, b] = [o.line[i], o.line[(i + 1) % n]];
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
      best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
      if (a[1] > z !== b[1] > z && x < a[0] + (dx * (z - a[1])) / dz) within = !within;
    }
    const d = within ? best : -best;
    const up = clamp((y - y0) / o.high, 0, 2);
    // the wall comes in as it rises, the roof falls toward the walls
    const side = d - o.high * 0.32 * k * up ** 2.4;
    const roof = y0 + o.high * (1 - 0.35 * k * clamp(1 - d / (o.high * 0.9)) ** 2) - y;
    return softMin(side, roof, 0.9 * k + 0.05);
  };
}

/** A passage from a to b (its floor's middle), so broad and so high. */
export function passage(o: { a: V3; b: V3; wide: number; high: number; to?: { wide: number; high: number } }): Hollow {
  const [dx, dy, dz] = [o.b[0] - o.a[0], o.b[1] - o.a[1], o.b[2] - o.a[2]];
  const l = dx * dx + dz * dz;
  return (x, y, z) => {
    const raw = ((x - o.a[0]) * dx + (z - o.a[2]) * dz) / l;
    const t = clamp(raw);
    const [w, h] = [lerp(o.wide, o.to?.wide ?? o.wide, t) / 2, lerp(o.high, o.to?.high ?? o.high, t)];
    const side = Math.hypot(x - o.a[0] - dx * t, z - o.a[2] - dz * t);
    const u = y - (o.a[1] + dy * t);
    const c = h - w; // straight to here, then round
    if (u > c) return w - Math.hypot(side, (u - c) * (c > 0 ? 1 : w / h));
    return w - side;
  };
}

/** A pillar of rock left from floor to roof. Put it in with `less`. */
export const stump = (x: number, z: number, r: number, high: number): Hollow => (px, y, pz) => r * (1 + 0.9 * (Math.abs(y / high - 0.5) * 2) ** 2.5) - Math.hypot(px - x, pz - z);

const softMin = (a: number, b: number, k: number): number => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k);
  return lerp(b, a, h) - k * h * (1 - h);
};
/** Several hollows run into each other. */
export const both = (...all: readonly Hollow[]): Hollow => (x, y, z) => -all.map((f) => -f(x, y, z)).reduce((a, b) => softMin(a, b, 0.5));
/** A hollow with rock left standing in it. */
export const less = (hollow: Hollow, ...rock: readonly Hollow[]): Hollow => (x, y, z) => rock.reduce((s, f) => softMin(s, -f(x, y, z), 0.6), hollow(x, y, z));

export interface CaveOptions {
  hollow: Hollow;
  min: V3; // the box it lies in, with a metre to spare all round
  max: V3;
  cell?: number; // metres to a face (0.5)
  rough?: number; // how far the rock stands in and out (0.45)
  beds?: number; // 0..1: how much its layers show as ledges (0.35)
  bed?: number; // how thick a layer is (0.9)
  floor?: number; // nothing is drawn below this (min y): floors are laid by others. Give a little under the floor's own height
  open?: (p: V3) => boolean; // where it is left open: a mouth, a way through to another room
  slot?: Slot;
  seed?: number;
  tone?: Tone;
}

/** The rock round a hollow, seen from within. */
export function cave(o: CaveOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const s = o.cell ?? 0.5;
  const [k, beds, bed] = [o.rough ?? 0.45, o.beds ?? 0.35, o.bed ?? 0.9];
  const size = [0, 1, 2].map((i) => Math.ceil((o.max[i] - o.min[i]) / s) + 1);
  const [nx, ny, nz] = size;
  const at = (i: number, j: number, q: number): V3 => [o.min[0] + i * s, o.min[1] + j * s, o.min[2] + q * s];
  const field = (x: number, y: number, z: number): number => {
    const base = o.hollow(x, y, z);
    if (Math.abs(base) > k * 2.2 + 0.6) return base;
    // large folds, then knuckles; and the layers, tipped a little, each standing in or out as it is hard or soft
    const fold = (noise3([x, y, z], seed, 3.4) - 0.5) * 3.4 * k + (noise3([x, y, z], seed + 7, 1.2) - 0.5) * 1.8 * k;
    const layer = (y + x * 0.09 - z * 0.05 + noise2(x, z, seed + 2, 4) * 0.5) / bed;
    const f = layer - Math.floor(layer);
    const shelf = (noise2(Math.floor(layer) * 7.3, 0, seed + 4, 1) - 0.5) * 1.5 + (f < 0.18 ? -(1 - f / 0.18) * 0.5 : 0);
    return base + fold + shelf * beds * 0.7;
  };
  const v = new Float32Array(nx * ny * nz);
  const id = (i: number, j: number, q: number): number => i + nx * (j + ny * q);
  for (let q = 0; q < nz; q++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, q)] = field(...at(i, j, q));
  // One point in each cell the skin goes through, at the middle of its crossings.
  const point = new Map<number, V3>();
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;
  for (let q = 0; q + 1 < nz; q++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((m) => v[id(i + (m & 1), j + ((m >> 1) & 1), q + ((m >> 2) & 1))]);
    const some = c[0] > 0;
    if (c.every((x) => x > 0 === some)) continue;
    const sum = [0, 0, 0];
    let n = 0;
    for (const [a, b] of EDGES) {
      if (c[a] > 0 === c[b] > 0) continue;
      const t = c[a] / (c[a] - c[b]);
      for (let m = 0; m < 3; m++) sum[m] += lerp((a >> m) & 1, (b >> m) & 1, t);
      n++;
    }
    const p = at(i, j, q);
    point.set(id(i, j, q), [p[0] + (sum[0] / n) * s, p[1] + (sum[1] / n) * s, p[2] + (sum[2] / n) * s]);
  }
  const quads: [V3, V3, V3, V3][] = [];
  const floor = o.floor ?? o.min[1];
  const get = (i: number, j: number, q: number): V3 | undefined => point.get(id(i, j, q));
  const add = (a?: V3, b?: V3, c?: V3, d?: V3, turn = false): void => {
    if (a && b && c && d) quads.push(turn ? [d, c, b, a] : [a, b, c, d]);
  };
  for (let q = 1; q + 1 < nz; q++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) {
    const here = v[id(i, j, q)] > 0;
    if (v[id(i + 1, j, q)] > 0 !== here) add(get(i, j, q), get(i, j, q - 1), get(i, j - 1, q - 1), get(i, j - 1, q), here);
    if (v[id(i, j + 1, q)] > 0 !== here) add(get(i, j, q), get(i - 1, j, q), get(i - 1, j, q - 1), get(i, j, q - 1), here);
    if (v[id(i, j, q + 1)] > 0 !== here) add(get(i, j, q), get(i, j - 1, q), get(i - 1, j - 1, q), get(i - 1, j, q), here);
  }
  const e = s * 0.35;
  const sheet = out.sheet(o.slot ?? 'rock');
  const tone = o.tone ?? PLAIN;
  const known = new Map<V3, { n: V3; c: Tone; shade: number }>();
  const light = (p: V3): { n: V3; c: Tone; shade: number } => {
    let w = known.get(p);
    if (!w) {
      const n = norm3([field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]), field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)]);
      // how much open air stands before it: a cleft is dark, a nose light
      const air = clamp(field(p[0] + n[0] * 0.7, p[1] + n[1] * 0.7, p[2] + n[2] * 0.7) / 0.7, 0, 1.2);
      const layer = noise2(0, (p[1] + p[0] * 0.09 - p[2] * 0.05) / bed * 1.7, seed + 6, 1);
      w = { n, c: dim(tone, 0.86 + layer * 0.3), shade: 0.42 + 0.56 * Math.min(1, air) };
      known.set(p, w);
    }
    return w;
  };
  // Three ways its picture can lie; corners are shared where neighbours lie alike, so that it does not tear.
  const ids = new Map<V3, number[]>();
  const corner = (p: V3, axis: number): number => {
    let own = ids.get(p);
    if (!own) ids.set(p, (own = [-1, -1, -1]));
    if (own[axis] < 0) {
      const w = light(p);
      const [u, t] = axis === 0 ? [p[2], p[1]] : axis === 1 ? [p[0], p[2]] : [p[0], p[1]];
      own[axis] = sheet.corner(p, w.n, u, t, w.c, w.shade);
    }
    return own[axis];
  };
  for (const f of quads) {
    if (f.every((p) => p[1] < floor)) continue;
    if (o.open && f.every((p) => o.open!(p))) continue;
    const m = f.map((p) => light(p).n).reduce((x, n): V3 => [x[0] + n[0], x[1] + n[1], x[2] + n[2]], [0, 0, 0] as V3);
    const w = m.map(Math.abs);
    const axis = w[1] > w[0] && w[1] > w[2] ? 1 : w[0] > w[2] ? 0 : 2;
    const [a, b, c, d] = f.map((p) => corner(p, axis));
    // cut along the shorter way across, which folds as rock does
    if (Math.hypot(f[0][0] - f[2][0], f[0][1] - f[2][1], f[0][2] - f[2][2]) < Math.hypot(f[1][0] - f[3][0], f[1][1] - f[3][1], f[1][2] - f[3][2])) {
      sheet.tri(a, b, c);
      sheet.tri(a, c, d);
    } else {
      sheet.tri(a, b, d);
      sheet.tri(b, c, d);
    }
  }
  return out;
}

/** What drips: a stalactite hanging from y = 0 (or, `up`, its stump growing from the floor), ringed where it grew. */
export function dripstone(o: { long: number; r: number; up?: boolean; seed?: number; slot?: Slot; tone?: Tone }): Parts {
  const out = new Parts();
  const r = stream((o.seed ?? 1) * 101);
  const n = 9;
  const rows = Math.max(5, Math.round(o.long / 0.16));
  const tone = o.tone ?? PLAIN;
  const bend: V2 = [(r() - 0.5) * 0.06 * o.long, (r() - 0.5) * 0.06 * o.long];
  const ring = (i: number): V3[] => {
    const t = i / rows;
    const body = o.up ? (1 - t) ** 0.55 * 0.9 + 0.1 * (1 - t) : (1 - t) ** 1.15;
    const q = o.r * Math.max(0.02, body) * (1 + (noise2(i * 0.9, o.seed ?? 1, 3, 1) - 0.5) * 0.45) * (i === 0 ? 1.5 : 1);
    return [...Array(n).keys()].map((k): V3 => {
      const a = (k / n) * Math.PI * 2;
      const w = q * (0.88 + noise2(Math.cos(a) * 2, Math.sin(a) * 2 + t * 2, o.seed ?? 1, 1) * 0.25);
      return [Math.sin(a) * w + bend[0] * t * t, (o.up ? 1 : -1) * t * o.long - (i === 0 ? (o.up ? 0.1 : -0.12) : 0), Math.cos(a) * w + bend[1] * t * t];
    });
  };
  for (let i = 0; i < rows; i++) loft(out, o.slot ?? 'rock', ring(i), ring(i + 1), { closed: true, facing: (p) => [p[0] - bend[0] * 0.3, o.up ? 0.02 : -0.02, p[2] - bend[1] * 0.3], tone: dim(tone, 0.95 + r() * 0.1) });
  return out;
}

/** Drips where the roof is lowest over an area: they keep together in groups, the long with the short, and under the long ones stand their stumps. */
export function drips(o: { at: (x: number, z: number) => { roof: number; floor: number } | null; min: V2; max: V2; groups?: number; longest?: number; seed?: number; slot?: Slot; tone?: Tone }): Parts {
  const out = new Parts();
  const r = stream((o.seed ?? 1) * 103);
  for (let g = 0; g < (o.groups ?? 5); g++) {
    const [cx, cz] = [lerp(o.min[0], o.max[0], r()), lerp(o.min[1], o.max[1], r())];
    for (let i = 0; i < 4 + r() * 7; i++) {
      const [x, z] = [cx + (r() - 0.5) * 1.9, cz + (r() - 0.5) * 1.9];
      const p = o.at(x, z);
      if (!p) continue;
      const long = Math.min((o.longest ?? 1.4) * (0.15 + r() ** 2.2 * 0.85), (p.roof - p.floor) * 0.6);
      out.add(dripstone({ long, r: 0.05 + long * 0.1, seed: g * 31 + i, slot: o.slot, tone: o.tone }), { at: [x, p.roof, z] });
      if (long > 0.7) out.add(dripstone({ long: long * (0.3 + r() * 0.4), r: 0.1 + long * 0.13, up: true, seed: g * 37 + i, slot: o.slot, tone: o.tone }), { at: [x, p.floor, z] });
    }
  }
  return out;
}
