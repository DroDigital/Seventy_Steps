/**
 * What the monuments' built pieces are dressed with (render/workShapes*.ts; 2026-12-25): courses of stone standing proud of a wall, a
 * range of small blocks under a cornice, the pointed or round opening of a window with its frame and tracery, rows of slates, a fluted
 * shaft, a ring of leaves, and the finish that lays the texture by the metre and lets the light tell a top from an underside. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../world/props';
import { groundShade, worldUv } from './meshKit';
import type { Rgb } from './palette';
import type { Piece, PropMat } from './propShapes';
import { bx, k, placed, ring, sheet, strand, tube, twoSided, type G } from './scenes/kit';
import { body, IRON, merged, rnd, stone, stuffOf, TIMBER } from './workKit';

export type Groups = Partial<Record<PropMat, G[]>>;
const PLAIN: ReadonlySet<PropMat> = new Set(['glow', 'glass', 'glassware', 'rune', 'mirror', 'liquid']);
export const MASONRY: ReadonlySet<PropMat> = new Set(['stone', 'rock', 'slab', 'cobble']);

/** Tops catch the sky and what settles on them, undersides are in their own shade, and no two stones are of one tone. */
function weathered(g: G, seed: number): G {
  const [pos, nor, col] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('color')];
  for (let i = 0; i < pos.count; i += 3) { // (a face at a time: the geometry has no index)
    const ny = (nor.getY(i) + nor.getY(i + 1) + nor.getY(i + 2)) / 3;
    const cell = Math.floor(pos.getX(i) / 1.7) * 7 + Math.floor(pos.getY(i) / 1.3) * 13 + Math.floor(pos.getZ(i) / 1.7) * 29;
    const s = (ny > 0.6 ? 1.16 : ny < -0.6 ? 0.62 : 1) * (0.95 + 0.1 * rnd(seed, cell % 997));
    for (let j = i; j < i + 3; j++) col.setXYZ(j, col.getX(j) * s, col.getY(j) * s, col.getZ(j) * s);
  }
  return g;
}

/**
 * How far a piece stands off its level, by the way it looks and its place in its row: no more than a few fingers. Where two walls, arches or
 * lintels meet, their tops, feet and courses would else lie in one plane, and every stone being of its own tone, they would flicker.
 */
export const offLevel = (p: Prop): number => (p.seed % 7) * 0.014 + ((((p.yaw / Math.PI) % 1) + 1) % 1 < 0.5 ? 0 : 0.007);

/** ...and how far past its ends its corner stones run: beyond the face of the wall it meets there, and beyond the next one's in its row. */
export const pastEnd = (p: Prop): number => 0.1 + (p.seed % 7) * 0.005;

/** A form of flat sides, each shaded as one: its corners sharp, and its texture laid on every side by where that side looks. */
export function crisp(g: G): G {
  const own = g.index ? g.toNonIndexed() : g;
  own.computeVertexNormals();
  return own;
}

/** A round form's texture wound about its upright, by the metre at radius `r` (laid flat from four sides, as all else is, it smears where it turns): `finished` leaves it so. */
export function wound(g: G, r: number, metres = 2): G {
  const own = g.index ? g.toNonIndexed() : g;
  const [pos, uv] = [own.getAttribute('position'), own.getAttribute('uv')];
  const turns = Math.max(1, Math.round((r * Math.PI * 2) / metres)); // (a whole number of repeats: it meets itself behind)
  for (let i = 0; i < pos.count; i += 3) {
    if (Math.abs(pos.getY(i) - pos.getY(i + 1)) + Math.abs(pos.getY(i) - pos.getY(i + 2)) < 1e-4) { // its top or its foot: laid flat
      for (let j = 0; j < 3; j++) uv.setXY(i + j, pos.getX(i + j) / metres, pos.getZ(i + j) / metres);
      continue;
    }
    const us = [0, 1, 2].map((j) => Math.atan2(pos.getX(i + j), pos.getZ(i + j)) / (Math.PI * 2));
    const at = [0, 1, 2].map((j) => Math.hypot(pos.getX(i + j), pos.getZ(i + j)) > 1e-3); // (a point on the axis has no side of its own)
    const some = us.filter((_, j) => at[j]);
    const high = Math.max(...some);
    const fixed = us.map((u) => (high - u > 0.5 ? u + 1 : u));
    const known = fixed.filter((_, j) => at[j]);
    const mid = known.reduce((a, b) => a + b, 0) / Math.max(1, known.length);
    for (let j = 0; j < 3; j++) uv.setXY(i + j, (at[j] ? fixed[j]! : mid) * turns, pos.getY(i + j) / metres);
  }
  own.userData.wound = true;
  return own;
}

/** The pieces by material, each with its texture laid by the metre. `foot`: how dark its foot is (1: it stands on something else). */
export function finished(p: Prop, groups: Groups, extra: readonly Piece[] = [], o: { foot?: number; reach?: number; metres?: number } = {}): Piece[] {
  const out: Piece[] = [];
  for (const [mat, geos] of Object.entries(groups) as [PropMat, G[]][]) {
    if (!geos.length) continue;
    if (PLAIN.has(mat)) {
      out.push({ mat, geo: merged(geos) });
      continue;
    }
    const flat = geos.filter((g) => !g.userData.wound);
    const round = geos.filter((g) => g.userData.wound);
    const laid = [...(flat.length ? [worldUv(merged(flat), { x: 0, z: 0 }, o.metres ?? 2)] : []), ...round];
    out.push({ mat, geo: groundShade(weathered(merged(laid), p.seed), o.foot ?? 0.7, o.reach ?? 1.6) });
  }
  return [...out, ...extra];
}

/** Stones of a wall's courses that stand proud of both its faces, by chance: `share` of them. `clear` says where none may (an opening). */
export function proudStones(p: Prop, L: number, y0: number, y1: number, T: number, share: number, o: { clear?: (x: number, y: number, half: number) => boolean; c?: Rgb } = {}): G[] {
  const out: G[] = [];
  const rows = Math.max(1, Math.round((y1 - y0) / 0.46));
  const tall = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) {
    let x = -L / 2 - rnd(p.seed, r + 3) * 0.7;
    for (let i = 0; x < L / 2; i++) {
      const n = r * 37 + i * 5;
      const len = 0.62 + rnd(p.seed, n) * 0.7;
      const [a, b] = [Math.max(-L / 2 + 0.02, x + 0.025), Math.min(L / 2 - 0.02, x + len - 0.025)];
      x += len;
      if (b - a < 0.24 || rnd(p.seed, n + 1) > share || o.clear?.((a + b) / 2, y0 + (r + 0.5) * tall, (b - a) / 2)) continue;
      const tone = 0.84 + rnd(p.seed, n + 2) * 0.34;
      out.push(bx(b - a, tall - 0.04, T + 0.052 + rnd(p.seed, n + 3) * 0.036, (a + b) / 2, y0 + (r + 0.5) * tall, 0, o.c ? k(o.c, tone) : stone(p, tone)));
    }
  }
  return out;
}

/** Dressed stones up a wall's end, long and short by turns. `at`: the end's x, `s`: which way the wall lies from it. */
export function quoins(p: Prop, L: number, s: number, y0: number, y1: number, T: number, c = 1.12): G[] {
  const rows = Math.max(1, Math.round((y1 - y0) / 0.56));
  const tall = (y1 - y0) / rows;
  return Array.from({ length: rows }, (_, i) => {
    const past = pastEnd(p);
    const long = L < 1.4 ? (L + past * 2) * (i % 2 === (s > 0 ? 1 : 0) ? 0.62 : 0.38) - 0.012 : (i % 2 ? 0.44 : 0.74) + past - 0.05; // (a pier's are bonded, long by short: in one another they flickered)
    return bx(long, tall - 0.03, T + 0.14, s * (L / 2 + past - long / 2), y0 + (i + 0.5) * tall, 0, stone(p, c + (rnd(p.seed, i + 60) - 0.5) * 0.16));
  });
}

/** A range of small blocks along x under a cornice, on both faces. */
export function dentils(L: number, y: number, T: number, c: Rgb, o: { every?: number; w?: number; h?: number; d?: number } = {}): G[] {
  const every = o.every ?? 0.42;
  const n = Math.max(1, Math.floor((L - 0.1) / every));
  return Array.from({ length: n }, (_, i) => bx(o.w ?? every * 0.55, o.h ?? 0.16, T + 2 * (o.d ?? 0.1), (i - (n - 1) / 2) * every, y, 0, c));
}

/** The outline of an opening `w` half broad, from its sill to its springing, and over that a pointed head (`rise` over half its breadth) or a round one (`rise` 1). */
export function archOutline(x: number, sill: number, spring: number, w: number, rise: number, seg = 5): [number, number][] {
  const side = (s: number): [number, number][] => Array.from({ length: seg + 1 }, (_, i) => {
    const t = i / seg;
    const a = t * (Math.PI / 2);
    return [x + s * w * (rise > 1.05 ? 1 - t ** 1.6 : Math.cos(a)), spring + w * rise * (rise > 1.05 ? Math.sin(a) ** 0.92 : Math.sin(a))];
  });
  const right = side(1);
  const left = side(-1).reverse();
  return [[x - w, sill], [x + w, sill], ...right, ...left.slice(1)];
}

/** A face of an outline (x, y) with openings cut through it, `T` thick about z 0. */
export function pierced(outline: readonly (readonly [number, number])[], holes: readonly (readonly (readonly [number, number])[])[], T: number, c: Rgb): G {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, steps: 1 }).translate(0, 0, -T / 2);
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set(c, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/** The stones about an opening, laid along its outline, through the wall and proud of it: every other a little more so. */
export function framed(hole: readonly (readonly [number, number])[], T: number, wide: number, c: Rgb, from = 1): G[] {
  const out: G[] = [];
  for (let i = from; i < hole.length; i++) {
    const [a, b] = [hole[i]!, hole[(i + 1) % hole.length]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.02) continue;
    const n = Math.max(1, Math.round(len / 0.55));
    const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.5) / n) * len;
      const w = wide * (j % 2 || i % 2 ? 1 : 1.24);
      out.push(placed(bx(len / n + (n === 1 ? wide * 0.5 : -0.02), w, T + (((i + j) % 2) + 1) * 0.07, 0, 0, 0, k(c, 0.94 + ((i * 3 + j) % 3) * 0.07)), a[0] + ux * t + uy * w * 0.36, a[1] + uy * t - ux * w * 0.36, 0, 0, 0, Math.atan2(uy, ux)));
    }
  }
  return out;
}

/** A mullion, two lights under a foil, and the irons across them: what is left in an old window's opening. */
export function tracery(x: number, sill: number, spring: number, w: number, rise: number, c: Rgb): { stone: G[]; metal: G[] } {
  const bars: G[] = [bx(0.09, spring - sill + w * 0.3, 0.14, x, (sill + spring) / 2 + w * 0.15, 0, c)];
  for (const s of [-1, 1]) {
    const mid = x + (s * w) / 2;
    bars.push(strand([[mid - w * 0.5, spring - w * 0.1, 0], [mid - w * 0.34, spring + w * 0.36, 0], [mid, spring + w * 0.62, 0], [mid + w * 0.34, spring + w * 0.36, 0], [mid + w * 0.5, spring - w * 0.1, 0]], 0.05, 0.05, c, 5));
  }
  if (rise > 1) bars.push(ring(w * 0.27, 0.045, x, spring + w * (rise - 0.62), 0, c, 'z', 14));
  const n = Math.max(1, Math.round((spring - sill) / 0.62));
  const irons = Array.from({ length: n }, (_, i) => bx(w * 2, 0.03, 0.03, x, sill + ((i + 0.6) * (spring - sill)) / n, 0, IRON));
  return { stone: bars, metal: irons };
}

/** Upright boards on a wall's two faces, no two of one height or tone, and the rails they are nailed to. */
export function boarded(p: Prop, L: number, y0: number, y1: number, T: number, o: { clear?: (x: number, y: number, half: number) => boolean; ragged?: number } = {}): G[] {
  const n = Math.max(2, Math.round(L / 0.27));
  const w = L / n;
  const out: G[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const x = -L / 2 + (i + 0.5) * w;
    const top = y1 - rnd(p.seed, i * 3 + s) * (o.ragged ?? 0.02);
    const foot = y0 + rnd(p.seed, i * 5 + s + 9) * 0.05;
    if (rnd(p.seed, i * 7 + s + 21) < 0.03) continue; // (one gone here and there)
    const tone = body(p, 0.74 + rnd(p.seed, i * 11 + s) * 0.46, 'wood');
    const runs: [number, number][] = [];
    let from = foot;
    for (let y = foot; y <= top; y += 0.1) if (o.clear?.(x, y, w / 2)) {
      if (y - from > 0.12) runs.push([from, y]);
      from = y + 0.1;
    }
    if (top - from > 0.05) runs.push([from, top]);
    for (const [a, b] of runs) out.push(placed(bx(w - 0.02, b - a, 0.035, 0, 0, 0, tone), x, (a + b) / 2, s * (T / 2 + 0.012 + (i % 2) * 0.012), 0, 0, (rnd(p.seed, i + 77) - 0.5) * 0.008));
  }
  return out;
}

/** Slates (or boards, slabs, sheets) in rows down one side of a roof: `L` its length along x, from the ridge at (`H`, 0) to the eave at (-`drop`, `side` `S`). `gone` says which are missing. */
export function slates(p: Prop, L: number, S: number, H: number, drop: number, side: number, mat: PropMat, gone: (u: number, v: number) => boolean = () => false): G[] {
  const [slope, angle] = [Math.hypot(S, H + drop), Math.atan2(H + drop, S)];
  const big = mat === 'slab' || mat === 'stone' ? 1.05 : mat === 'metal' ? 2.4 : 0.52;
  const rows = Math.max(3, Math.round(slope / big));
  const deep = slope / rows;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const out: G[] = [];
  for (let r = 0; r < rows; r++) {
    const wide = mat === 'metal' ? 0.9 : big * 1.7;
    const n = Math.max(2, Math.round(L / wide));
    for (let i = 0; i < n; i++) {
      const salt = r * 41 + i * 3 + (side > 0 ? 500 : 0);
      if (gone((i + 0.5) / n, (r + 0.5) / rows)) continue;
      const len = L / n;
      const x = -L / 2 + (i + 0.5) * len;
      const s = (r + 0.5) * deep + deep * 0.12 + (rnd(p.seed, salt) - 0.5) * deep * 0.12;
      const lift = 0.05 + (i % 2) * 0.014 + (rnd(p.seed, salt + 1) < 0.06 ? deep * 0.075 : 0); // (one worked loose here and there: by half as much again as a row stands over the next, or it lay in that one's plane)
      const tone = body(p, 0.62 + 0.24 * rnd(p.seed, salt + 2) + (r % 3) * 0.02, 'shingle');
      out.push(placed(bx(len - 0.025, 0.055, deep * 1.24, 0, 0, 0, tone), x, H - s * sin + cos * lift, side * (s * cos + sin * lift), 0, side * (angle - 0.05), 0));
    }
  }
  return out;
}

/** Rows of slates about a roof of any plan drawn in to a point: the plan's corners (x, z), its height, how much its foot is flared. */
export function tiers(p: Prop, plan: readonly (readonly [number, number])[], H: number, o: { rows?: number; flare?: number; y?: number; end?: number; tone?: number } = {}): G[] {
  const rows = o.rows ?? Math.max(4, Math.round(H / 0.5));
  const [flare, end, y] = [o.flare ?? 0.1, o.end ?? 0, o.y ?? 0];
  const size = (t: number): number => (1 - t * (1 - end)) + flare * (1 - t) ** 4;
  const out: G[] = [];
  const n = plan.length;
  for (let r = 0; r < rows; r++) {
    const [t0, t1] = [r / rows, (r + 1) / rows];
    const [low, high] = [size(t0) + 0.035, Math.max(0.004, size(t1) - 0.01)];
    const c = body(p, 0.62 + 0.18 * rnd(p.seed, r + 30) + (r % 2) * 0.06, 'shingle');
    out.push(sheet(n, 2, (u, v) => k(c, (v === 0 ? 0.7 : 1) * (0.92 + 0.16 * rnd(p.seed, Math.round(u * n) + r * 9))), (u, v) => {
      const q = plan[Math.round(u * n) % n]!;
      const s = v === 0 ? low - 0.05 : v < 1 ? low : high;
      const h = v === 0 ? t0 * H - 0.05 : v < 1 ? t0 * H : t1 * H;
      return [q[0] * s, y + h, q[1] * s];
    }));
  }
  return out.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => {
    g.computeVertexNormals();
    return g;
  });
}

/** A many-sided plan of radius `r`, for `tiers`: turning the way that faces its sides out. */
export const planOf = (n: number, r: number, turn = 0): [number, number][] => Array.from({ length: n }, (_, i) => [Math.sin(turn + (i / n) * Math.PI * 2) * r, Math.cos(turn + (i / n) * Math.PI * 2) * r]);

/** A shaft from `y0` up `h`, `r0` at its foot and `r1` at its head, swelling a little between, with `n` flutes cut in it; `broken`: its head gone, on a slant. */
export function fluted(r0: number, r1: number, y0: number, h: number, n: number, c: Rgb, o: { broken?: number; deep?: number } = {}): G {
  const seg = n * 3;
  const rows = Math.max(3, Math.round(h / 1.6));
  const g = sheet(seg, rows, (u, v) => k(c, (Math.round(u * seg) % 3 === 0 ? 1.12 : 0.84) * (0.92 + 0.12 * Math.abs(Math.sin(v * 9 + r0 * 7)))), (u, v) => {
    const a = u * Math.PI * 2;
    const i = Math.round(u * seg) % 3;
    const r = (r0 + (r1 - r0) * v ** 1.4) * (i === 0 ? 1 : 1 - (o.deep ?? 0.075));
    const top = o.broken !== undefined ? 1 - o.broken * (0.5 + 0.5 * Math.sin(a + r0 * 11)) * (0.7 + 0.3 * Math.sin(a * 7)) : 1;
    return [Math.sin(a) * r, y0 + h * v * top, Math.cos(a) * r];
  });
  return wound(g, r0);
}

/** Leaves standing about a capital's bell, bent out at the tip. */
export function leaves(n: number, r: number, y: number, h: number, c: Rgb, o: { out?: number; turn?: number; wide?: number } = {}): G[] {
  const half = ((Math.PI * r) / n) * (o.wide ?? 0.95);
  return Array.from({ length: n }, (_, i) => {
    const leaf = twoSided(sheet(4, 5, (u, v) => k(c, (0.72 + v * 0.45) * (Math.abs(u - 0.5) < 0.1 ? 1.12 : 0.95)), (u, v) => {
      const across = (u - 0.5) * 2 * half * Math.sin(Math.PI * (0.18 + 0.8 * (1 - v)) ** 0.8) * 0.98;
      const bend = (o.out ?? 0.35) * h * v ** 2.6;
      return [across, y + h * (v - 0.22 * v ** 6), r + 0.015 + bend + 0.03 * Math.abs(u - 0.5)];
    }));
    return leaf.rotateY((o.turn ?? 0) + (i / n) * Math.PI * 2);
  });
}

/** What stands on a roof's point: a collar, a ball and a spike. */
export const finial = (x: number, y: number, z: number, s: number, c: Rgb = IRON): G[] => [
  tube([x, y - s * 0.3, z], [x, y + s, z], s * 0.075, c, 7, s * 0.02), ring(s * 0.14, s * 0.05, x, y + s * 0.08, z, c, 'y', 10), placed(new THREE.SphereGeometry(s * 0.15, 9, 7), x, y + s * 0.34, z),
].map((g) => {
  if (g.getAttribute('color')) return g;
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set(c, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(col, 3));
});

/** Straps of iron about a square post, with their rivets. */
export const straps = (w: number, d: number, ys: readonly number[]): G[] => ys.flatMap((y) => [bx(w + 0.05, 0.1, d + 0.05, 0, y, 0, IRON), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => bx(0.05, 0.05, d + 0.1, s * w * 0.3, y + q * 0.001, 0, k(IRON, 1.5))))]);

/** The body's stuff, and whether it is masonry, boards, brick or iron: each is dressed in its own way. */
export const madeOf = (p: Prop, fallback: PropMat = 'stone'): 'stone' | 'wood' | 'brick' | 'metal' | 'other' => {
  const m = stuffOf(p, fallback);
  return MASONRY.has(m) ? 'stone' : m === 'wood' ? 'wood' : m === 'brick' ? 'brick' : m === 'metal' ? 'metal' : 'other';
};
export { TIMBER };
