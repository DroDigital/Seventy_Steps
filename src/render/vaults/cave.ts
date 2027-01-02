/**
 * A cavern (2027-01-02; docs/SLUMBER.md): not a roof on four walls but one skin of raw rock from the floor to its crown, before the walls that hold a body. It leans in over one's head, hangs with stone that
 * has dripped there for longer than men have slept, goes black with the smoke of its fire toward the top, and is split down its sides by clefts that the fire is seen in. Where a way goes through its wall the
 * rock stands back from the way. In the hall's own frame, as the other roofs are (shape.ts). Pure.
 */

import { fbm } from '../../core/noise';
import { hash2 } from '../../core/rng';
import { DUNGEON } from '../../data/tuning';
import type { HallVault } from '../../data/hallVaults';
import type { P3, Skin } from './shape';

const TAU = Math.PI * 2;
const SEED = 4177;
const WALL = 5; // metres up which it is a wall, before it begins to come over
const ROUND = 0.87; // how full its curve is (1: a ball's)
const COLUMN = 0.62; // metres between its columns along the wall's foot

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, x: number): number => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const noise = (x: number, y: number, o = 4): number => fbm(x + 300, y + 300, SEED, o) - 0.5;

/** A cleft in its side that the fire is seen in: where it is (turns from the far wall's middle, toward the right), how high it goes, and how wide it gapes, in metres. */
export interface Cleft { at: number; from: number; to: number; wide: number }

/** Those of a cavern `a` metres from its middle to its walls: none at a way in or out, no two alike. */
export const CLEFTS: readonly Cleft[] = [
  { at: 0.085, from: 1.1, to: 12.5, wide: 0.5 }, { at: 0.172, from: 0.5, to: 7.2, wide: 0.3 }, { at: 0.243, from: 2.4, to: 15.5, wide: 0.62 }, { at: 0.352, from: 0.9, to: 9.4, wide: 0.36 },
  { at: 0.418, from: 3.4, to: 13.2, wide: 0.44 }, { at: 0.581, from: 1.6, to: 11, wide: 0.5 }, { at: 0.668, from: 0.4, to: 8.1, wide: 0.28 }, { at: 0.752, from: 1.8, to: 14.6, wide: 0.6 },
  { at: 0.836, from: 0.7, to: 6.6, wide: 0.32 }, { at: 0.917, from: 1.3, to: 13.4, wide: 0.52 },
];

/** How far to the side of its own line a cleft runs at a height: it goes as rock breaks, in straight lengths that turn sharply. */
function sway(c: Cleft, y: number): number {
  const k = y / 1.35, i = Math.floor(k), f = k - i;
  const turn = (n: number): number => (hash2(n, Math.round(c.at * 1000), SEED) - 0.5) * 1.7;
  return mix(turn(i), turn(i + 1), f) + noise(y * 1.3, c.at * 90, 2) * 0.5;
}

/** Half its breadth at a height: nothing at its two ends, pinched here and there between them. */
function gape(c: Cleft, y: number): number {
  const s = (y - c.from) / (c.to - c.from);
  if (s <= 0 || s >= 1) return 0;
  return c.wide * Math.sin(Math.PI * s ** 0.7) ** 0.6 * (0.35 + 0.9 * clamp01(0.5 + 1.5 * noise(y * 0.8 + 50, c.at * 70, 2)));
}

/** A pillar of a cavern: what dripped from the roof and what rose under it, grown into one, or not yet. `r`: how thick it is where it holds a body off. */
export function dripstone(u: number, v: number, r: number, high: number, seed: number): Skin[] {
  const own = (k: number): number => hash2(seed, k, SEED + 7);
  const skins: Skin[] = [];
  const sides = 22;
  const waist = 0.42 + 0.2 * own(1), joined = own(2) > 0.35;
  const flute = (t: number, y: number): number => 1 + 0.16 * Math.sin(t * (5 + Math.floor(own(3) * 4)) + own(4) * 9 + y * 0.35) * smooth(0.4, 2, y) + 0.34 * noise(Math.sin(t) * 1.4 + seed * 3.1, Math.cos(t) * 1.4 + y * 0.55, 3);
  const length = (from: number, to: number, wide: (s: number) => number, tip: 'up' | 'down' | null): void => {
    const rings = Math.max(8, Math.round((to - from) / 0.42));
    const at = (i: number, k: number): P3 => {
      const s = i / rings, y = mix(from, to, s), t = ((k % sides) / sides) * TAU;
      const w = (tip === 'up' && i === rings) || (tip === 'down' && i === 0) ? 0 : wide(s) * flute(t, y);
      const lean = 0.22 * r * noise(seed * 5 + 3, y * 0.3, 2);
      return [u + Math.sin(t) * w + lean, v + Math.cos(t) * w - lean, y];
    };
    for (let i = 0; i < rings; i++) for (let k = 0; k < sides; k++) {
      const pts = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)];
      const m = ((k + 0.5) / sides) * TAU;
      skins.push({ pts, toward: [Math.sin(m), Math.cos(m), 0], uv: [[k * 0.2, pts[0]![2]], [(k + 1) * 0.2, pts[1]![2]], [(k + 1) * 0.2, pts[2]![2]], [k * 0.2, pts[3]![2]]], k: pts.map((p) => mix(1.06, 0.3, smooth(3, high, p[2])) * (0.82 + 0.3 * hash2(k, Math.floor(p[2] * 1.3) + 40, seed))), of: 'web' });
    }
  };
  const foot = (y: number): number => r * (1 + 0.55 * Math.exp(-y * 2.2)); // (its skirt)
  if (joined) length(-0.05, high + 0.5, (s) => { const y = s * high; return s < waist ? mix(foot(y), r * 0.46, smooth(2.2 / high, waist, s)) : mix(r * 0.46, r * 2.3, smooth(waist, 1, s) ** 1.5); }, null);
  else {
    const top = 3.6 + 1.9 * own(5);
    length(-0.05, top, (s) => foot(s * top) * (1 - s ** 2.6) ** 0.6 * mix(1, 0.72, s), 'up');
    length(top + 1.1 + own(6) * 1.5, high + 0.5, (s) => r * 1.9 * s ** 1.5 + 0.03, 'down');
  }
  return skins;
}

export interface Cave { skins: Skin[]; heightAt(u: number, v: number): number }

export function cave(vault: HallVault, a: number): Cave {
  const { crown } = vault;
  const skins: Skin[] = [];
  const round = TAU * a; // metres to a turn, near enough
  const dome = (f: number): readonly [far: number, up: number] => [Math.cos(f) ** ROUND, WALL + (crown - WALL) * Math.sin(f) ** ROUND];
  /** To the walls on a bearing, its corners a little rounded, and rounder the higher. */
  const square = (x: number, z: number, y: number): number => {
    const p = mix(18, 3.2, smooth(1, 15, y));
    return a / (Math.abs(x) ** p + Math.abs(z) ** p) ** (1 / p);
  };
  const door = DUNGEON.door / 2, lintel = DUNGEON.lintel;
  /** How far a point of the wall is from the nearer way through it: 0 in the way. */
  const fromWay = (u: number, y: number): number => Math.hypot(Math.max(0, Math.abs(u) - door), Math.max(0, y - lintel));

  // its columns round the wall: even ones, and about each cleft a few that go with its line, so that its two lips are edges of the skin
  interface Column { s: number; cleft: Cleft | null; off: number; lip: -1 | 0 | 1 }
  const columns: Column[] = [];
  const many = Math.round(round / COLUMN);
  for (let i = 0; i < many; i++) {
    const s = (i / many) * round;
    if (CLEFTS.some((c) => Math.abs(s - c.at * round) < 1.5)) continue;
    columns.push({ s, cleft: null, off: 0, lip: 0 });
  }
  for (const c of CLEFTS) for (const [off, lip] of [[-1.5, 0], [-0.95, 0], [-0.5, 0], [-0.2, 0], [0, -1], [0, 1], [0.2, 0], [0.5, 0], [0.95, 0], [1.5, 0]] as const) columns.push({ s: c.at * round + off + lip * 1e-4, cleft: c, off, lip });
  columns.sort((p, q) => p.s - q.s);

  const rows: number[] = [0, 0.28, 0.62]; // up the wall in metres; then over, in radians past it
  for (let y = 1.1; y < WALL - 0.2; y += 0.52) rows.push(y);
  const over = Math.round((crown * 1.25) / 0.66);
  const level = (r: number): readonly [far: number, up: number] => (r < rows.length ? [1, rows[r]!] : dome(((r - rows.length) / over) * (Math.PI / 2)));
  const all = rows.length + over + 1;

  const point = (r: number, c: Column): { p: P3; y: number } => {
    const [far, y0] = level(r);
    const aside = c.cleft ? sway(c.cleft, y0) * smooth(1.5, 0.5, Math.abs(c.off)) + (c.off === 0 ? 0 : Math.sign(c.off) * gape(c.cleft, y0) * smooth(1.5, 0.3, Math.abs(c.off))) + c.lip * gape(c.cleft, y0) : 0;
    const t = ((c.s + aside) / round) * TAU;
    const [x, z] = [Math.sin(t), Math.cos(t)];
    const edge = square(x, z, y0);
    const big = noise(x * 3.1 + 7, z * 3.1 + y0 * 0.13) + 0.45 * noise(x * 8.5, z * 8.5 + y0 * 0.34, 3);
    const ledge = noise(y0 * 0.62, t * 2.2 + 31, 2); // the beds of it stand out one over another
    const body = smooth(1.9, 4.6, y0); // (within a body's reach the rock keeps to the wall)
    let inward = mix(0.16 + 0.5 * Math.max(0, big + 0.25), 0.7 + 4.4 * (big + 0.28) + 1.5 * ledge, body);
    inward += 0.62 * smooth(0.75, 0, y0) * (0.45 + hash2(Math.floor(c.s / 1.1), 7, SEED)); // what has come down lies along its foot
    inward = Math.max(0.1, inward);
    if (c.cleft) { // its lips are broken outward a little, and what is between them goes back into the rock
      const g = gape(c.cleft, y0);
      inward += g > 0 ? 0.34 * smooth(1.3, 0.3, Math.abs(c.off)) * (0.5 + hash2(r, Math.round(c.off * 10) + 60, SEED)) : 0;
    }
    const u0 = x * edge;
    if (Math.abs(z) > Math.abs(x) && y0 < lintel + 3.4) inward *= smooth(0.5, 3, fromWay(u0, y0)); // and about a way it stands back from it
    const q = Math.max(0, edge * far - inward * Math.min(1, far * 1.6));
    const y = y0 + (r >= rows.length ? 1.5 * noise(x * 4 + 90, z * 4 + y0 * 0.2, 3) * smooth(0, 0.3, 1 - far) * smooth(0, 0.14, far) : 0);
    return { p: [x * q, z * q, y], y: y0 };
  };

  const soot = (p: P3): number => {
    const mid = Math.hypot(p[0], p[1]);
    return mix(1, 0.2, smooth(6.5, crown - 2, p[2])) * mix(1, 0.4, smooth(9, 2, mid) * smooth(6, 12, p[2])) * (0.72 + 0.5 * hash2(Math.floor(p[0] * 2.1) + 99, Math.floor((p[1] + p[2]) * 2.1) + 99, SEED));
  };
  const hue = (p: P3): number => soot(p) * (1 - 0.4 * smooth(0.5, 0, p[2])); // (and dark where it goes into the floor)

  const grid = Array.from({ length: all }, (_, r) => columns.map((c) => point(r, c)));
  const uvs = (p: P3, r: number, c: Column): readonly [number, number] => [c.s, r < rows.length ? rows[r]! : WALL + ((r - rows.length) / over) * crown * 1.25 + p[2] * 0];
  for (let r = 0; r + 1 < all; r++) for (let i = 0; i < columns.length; i++) {
    const j = (i + 1) % columns.length;
    const [c, d] = [columns[i]!, columns[j]!];
    const [p0, p1, p2, p3] = [grid[r]![i]!.p, grid[r]![j]!.p, grid[r + 1]![j]!.p, grid[r + 1]![i]!.p];
    const mu = (p0[0] + p2[0]) / 2, mv = (p0[1] + p2[1]) / 2, mh = (p0[2] + p2[2]) / 2;
    if (Math.abs(mv) > a * 0.8 && Math.abs(mu) < door + 0.35 && mh < lintel + 0.35) continue; // a way goes through
    const inwards: P3 = [-mu, -mv, mh > WALL ? -(mh - WALL) * 2 : 0];
    const wrap = j === 0 ? round : 0;
    const uv = [uvs(p0, r, c), uvs(p1, r, d), uvs(p2, r + 1, d), uvs(p3, r + 1, c)].map(([x, y], n) => [x + (n === 1 || n === 2 ? wrap : 0), y] as const);
    if (c.lip === -1 && d.lip === 1 && c.cleft === d.cleft) { // between its lips: the two sides of the break, and the fire at the back of it
      const back = (p: P3, k: number): P3 => { const f = Math.hypot(p[0], p[1]) || 1; return [p[0] + (p[0] / f) * k, p[1] + (p[1] / f) * k, p[2] + (p[2] > 7 ? k * 0.4 : 0)]; };
      const [w0, w1] = [gape(c.cleft!, grid[r]![i]!.y), gape(c.cleft!, grid[r + 1]![i]!.y)];
      if (w0 <= 0 && w1 <= 0) continue;
      const deep = [0.5 + w0 * 1.5, 0.5 + w0 * 1.5, 0.5 + w1 * 1.5, 0.5 + w1 * 1.5];
      const pts = [p0, p1, p2, p3].map((p, n) => back(p, deep[n]!));
      const hot = [w0, w0, w1, w1].map((w, n) => (w <= 0 ? 0.05 : Math.min(1, 0.35 + w * 1.5) * (0.75 + 0.5 * hash2(r + (n > 1 ? 1 : 0), i, SEED + 1))));
      skins.push({ pts, toward: inwards, uv, k: hot, of: 'fire' });
      for (const [e, f, n, m, s] of [[p0, p3, 0, 3, 1], [p1, p2, 1, 2, -1]] as const) { // the sides, lit by it, the deeper the more
        const [b, g] = [pts[n]!, pts[m]!];
        const side: P3 = [(p1[0] - p0[0]) * s, (p1[1] - p0[1]) * s, 0];
        skins.push({ pts: [e, f, g, b], toward: Math.hypot(side[0], side[1]) > 1e-4 ? side : inwards, uv: [[0, e[2]], [0, f[2]], [0.8, g[2]], [0.8, b[2]]], k: [0.1, 0.1, 0.5, 0.5], of: 'fire' });
      }
      continue;
    }
    skins.push({ pts: [p0, p1, p2, p3], toward: inwards, uv, k: [p0, p1, p2, p3].map(hue), of: 'web' });
  }

  /** The height of it over a point, near enough for what hangs from it. */
  const heightAt = (u: number, v: number): number => {
    const d = Math.hypot(u, v);
    if (d < 0.01) return crown;
    let [lo, hi] = [0, Math.PI / 2];
    for (let k = 0; k < 18; k++) { // (its curve falls all the way out)
      const f = (lo + hi) / 2, [far, y] = dome(f);
      if (square(u / d, v / d, y) * far - 1.2 * Math.min(1, far * 1.6) > d) lo = f;
      else hi = f;
    }
    return dome(hi)[1];
  };

  // what has dripped from it: in companies, the longest in the middle of each
  for (let g = 0; g < 17; g++) {
    const t = (g * 0.6180339 + 0.07) * TAU, d = 4.5 + 14.5 * Math.sqrt(hash2(g, 1, SEED));
    for (let n = 0, many_ = 3 + Math.floor(5 * hash2(g, 2, SEED)); n < many_; n++) {
      const [e, w] = [hash2(g, 10 + n, SEED) * TAU, n ? 0.5 + 1.9 * hash2(g, 30 + n, SEED) : 0];
      const [u, v] = [Math.sin(t) * d + Math.sin(e) * w, Math.cos(t) * d + Math.cos(e) * w];
      if (Math.max(Math.abs(u), Math.abs(v)) > a - 1.4) continue;
      const top = heightAt(u, v) + 0.9;
      const long = (n ? 0.8 + 2.2 * hash2(g, 50 + n, SEED) : 2.6 + 3.4 * hash2(g, 3, SEED)) + 0.9;
      const thick = 0.14 + long * (0.085 + 0.05 * hash2(g, 70 + n, SEED));
      const sides = 7, rings = 6;
      const at = (r: number, s: number): P3 => {
        const f = r / rings, turn = (s / sides) * TAU + g;
        const w2 = thick * (1 - f) ** 1.35 * (1 + 0.35 * noise(s * 1.7 + g * 5, r * 0.9 + n * 3, 2)) + (r === rings ? 0 : 0.012);
        return [u + Math.sin(turn) * w2 + 0.12 * f * noise(g + 9, r * 0.5, 2), v + Math.cos(turn) * w2, top - long * f];
      };
      for (let r = 0; r < rings; r++) for (let s = 0; s < sides; s++) {
        const pts = [at(r, s), at(r, s + 1), at(r + 1, s + 1), at(r + 1, s)];
        const m = ((s + 0.5) / sides) * TAU + g;
        skins.push({ pts, toward: [Math.sin(m), Math.cos(m), -0.3], uv: [[s * 0.3, r * 0.5], [s * 0.3 + 0.3, r * 0.5], [s * 0.3 + 0.3, r * 0.5 + 0.5], [s * 0.3, r * 0.5 + 0.5]], k: pts.map((p) => soot(p) * (0.8 + 0.5 * (r / rings))), of: 'web' });
      }
    }
  }
  return { skins, heightAt };
}
