/** A single stone or timber: eight corners, its arrises worn round, each a little out of true; and lumps of rubble, and what is stretched between two lines. */

import {
  add3, cross3, dim, dot3, grained, len3, lerp, mad3, mul3, norm3, Parts, PLAIN, stream, sub3, toneOf,
  type Slot, type Tone, type V3,
} from './mesh';

/** Which side of a block: along x, y or z, the lesser or the greater. */
export type Side = '-x' | '+x' | '-y' | '+y' | '-z' | '+z';
const SIDES: readonly Side[] = ['-x', '+x', '-y', '+y', '-z', '+z'];

export interface BlockOptions {
  slot?: Slot;
  bevel?: number; // metres its arrises are worn (0.012)
  rough?: number; // metres its corners may be off (0.004)
  seed?: number;
  tone?: Tone;
  vary?: number;
  skip?: readonly Side[]; // sides no eye will see: left out, and what meets them runs on whole
  shade?: (p: V3, n: V3) => number;
  long?: 0 | 1 | 2; // the way its grain runs; by default its longest
}

/** The eight corners of an upright box, its foot's middle at `at`: numbered x + 2y + 4z. */
export function boxCorners(at: V3, size: V3): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < 8; i++) out.push([at[0] + (i & 1 ? 0.5 : -0.5) * size[0], at[1] + (i & 2 ? size[1] : 0), at[2] + (i & 4 ? 0.5 : -0.5) * size[2]]);
  return out;
}

/** The corners of a beam from a to b, `w` broad and `h` high, `up` the way its height lies; its length is its z. */
export function beamCorners(a: V3, b: V3, w: number, h: number, up: V3 = [0, 1, 0]): V3[] {
  const d = norm3(sub3(b, a));
  let x = cross3(up, d);
  if (len3(x) < 1e-4) x = cross3([0, 0, 1], d);
  if (len3(x) < 1e-4) x = [1, 0, 0];
  x = norm3(x);
  const y = cross3(d, x);
  const out: V3[] = [];
  for (let i = 0; i < 8; i++) out.push(add3(mad3(i & 4 ? b : a, x, (i & 1 ? 0.5 : -0.5) * w), mul3(y, (i & 2 ? 0.5 : -0.5) * h)));
  return out;
}

const STEP = [1, 2, 4];

/** A stone given by its eight corners (numbered as `boxCorners`), which need not be square. */
export function stone(out: Parts, corners: readonly V3[], o: BlockOptions = {}): void {
  const slot = o.slot ?? 'trim';
  const sheet = out.sheet(slot);
  const r = stream((o.seed ?? 1) * 17 + 3);
  const tone = mulTone(o.tone ?? PLAIN, toneOf(r, o.vary ?? 0.1));
  const rough = o.rough ?? 0.004;
  const c = rough ? corners.map((p): V3 => [p[0] + (r() - 0.5) * 2 * rough, p[1] + (r() - 0.5) * 2 * rough, p[2] + (r() - 0.5) * 2 * rough]) : corners;
  const skip = new Set(o.skip ?? []);
  const edge = (i: number, a: number): V3 => sub3(c[i ^ STEP[a]], c[i]);
  const spans = [0, 1, 2].map((a) => len3(edge(0, a)));
  const long = o.long ?? (spans[1] >= spans[0] && spans[1] >= spans[2] ? 1 : spans[2] >= spans[0] ? 2 : 0);
  const bevel = Math.min(o.bevel ?? 0.012, Math.min(...spans) * 0.3);
  const middle = mul3(c.reduce((s, p) => add3(s, p), [0, 0, 0] as V3), 1 / 8);
  const hidden = (a: number, i: number): boolean => skip.has(SIDES[a * 2 + (i & STEP[a] ? 1 : 0)]);
  // Of each corner, a point on each of the three faces that meet there, drawn in from the arrises.
  const ids = new Map<number, number>();
  const places = new Map<number, readonly [u: number, v: number, p: V3]>(); // where each lies on the picture
  const normals: V3[] = [];
  for (let f = 0; f < 6; f++) {
    const a = f >> 1;
    const [u, v] = [(a + 1) % 3, (a + 2) % 3];
    const base = f & 1 ? STEP[a] : 0;
    const [p0, p1, p2, p3] = [c[base], c[base | STEP[u]], c[base | STEP[v]], c[base | STEP[u] | STEP[v]]];
    let n = norm3(cross3(sub3(p3, p0), sub3(p2, p1)));
    if (dot3(n, sub3(mul3(add3(add3(p0, p1), add3(p2, p3)), 0.25), middle)) < 0) n = mul3(n, -1);
    normals.push(n);
    if (skip.has(SIDES[f])) continue;
    // The picture: v up, or along the grain.
    const g = grained(slot) ? (long === a ? (spans[u] > spans[v] ? u : v) : long) : u === 1 ? u : v;
    const h = g === u ? v : u;
    const from = [r() * 4, r() * 4];
    // By where a corner truly lies on its face, so that a stone that tapers keeps its picture's size.
    const t = norm3(edge(base, g));
    const q = cross3(n, t);
    const s = norm3(dot3(q, edge(base, h)) < 0 ? mul3(q, -1) : q);
    for (const bu of [0, 1]) {
      for (const bv of [0, 1]) {
        const i = base | (bu ? STEP[u] : 0) | (bv ? STEP[v] : 0);
        let p = c[i];
        if (!hidden(u, i)) p = mad3(p, norm3(edge(i, u)), bevel);
        if (!hidden(v, i)) p = mad3(p, norm3(edge(i, v)), bevel);
        const d = sub3(p, p0);
        const place = [dot3(d, s) + from[0], dot3(d, t) + from[1], p] as const;
        places.set(i * 6 + f, place);
        ids.set(i * 6 + f, sheet.corner(p, n, place[0], place[1], tone, o.shade?.(p, n) ?? 1));
      }
    }
  }
  const at = (i: number, f: number): number | undefined => ids.get(i * 6 + f);
  for (let f = 0; f < 6; f++) {
    if (skip.has(SIDES[f])) continue;
    const a = f >> 1;
    const [u, v] = [STEP[(a + 1) % 3], STEP[(a + 2) % 3]];
    const base = f & 1 ? STEP[a] : 0;
    sheet.quad(at(base, f)!, at(base | u, f)!, at(base | u | v, f)!, at(base | v, f)!);
  }
  if (bevel <= 0) return;
  for (let a = 0; a < 3; a++) { // the twelve arrises
    const [u, v] = [(a + 1) % 3, (a + 2) % 3];
    for (const bu of [0, 1]) {
      for (const bv of [0, 1]) {
        const i = (bu ? STEP[u] : 0) | (bv ? STEP[v] : 0);
        const [fu, fv] = [u * 2 + bu, v * 2 + bv];
        const q = [at(i, fu), at(i, fv), at(i | STEP[a], fv), at(i | STEP[a], fu)];
        if (!q.every((x) => x !== undefined)) continue;
        if (bevel < 0.007) {
          sheet.quad(q[0]!, q[1]!, q[2]!, q[3]!);
          continue;
        }
        // A broad arris goes on with the picture of one of its faces, where a narrow one may smear from the one to the other.
        const [w0, w3, inner] = [places.get(i * 6 + fu)!, places.get((i | STEP[a]) * 6 + fu)!, places.get((i ^ STEP[v]) * 6 + fu)!];
        const along = Math.hypot(w3[0] - w0[0], w3[1] - w0[1]) || 1;
        const m = [(w3[1] - w0[1]) / along, -(w3[0] - w0[0]) / along];
        const sign = m[0] * (w0[0] - inner[0]) + m[1] * (w0[1] - inner[1]) < 0 ? -1 : 1;
        const over = (k: number, w: typeof w0): number => {
          const p = places.get(k * 6 + fv)![2];
          const d = len3(sub3(p, w[2])) * sign;
          return sheet.corner(p, normals[fv], w[0] + m[0] * d, w[1] + m[1] * d, tone, o.shade?.(p, normals[fv]) ?? 1);
        };
        sheet.quad(q[0]!, over(i, w0), over(i | STEP[a], w3), q[3]!);
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    const q = [0, 1, 2].map((a) => at(i, a * 2 + (i & STEP[a] ? 1 : 0)));
    if (q.every((x) => x !== undefined)) sheet.tri(q[0]!, q[1]!, q[2]!);
  }
}

/** An upright block, the middle of its foot at `at`. */
export const block = (out: Parts, at: V3, size: V3, o: BlockOptions = {}): void => stone(out, boxCorners(at, size), o);

/** A squared timber or bar from a to b. */
export const beam = (out: Parts, a: V3, b: V3, w: number, h: number, o: BlockOptions & { up?: V3 } = {}): void => stone(out, beamCorners(a, b, w, h, o.up), { slot: 'timber', long: 2, bevel: 0.01, ...o });

/** A broken stone: no two corners alike. `size` its breadth, height and depth. */
export function lump(out: Parts, at: V3, size: V3, seed: number, o: BlockOptions = {}): void {
  const r = stream(seed * 13 + 1);
  const yaw = r() * Math.PI * 2;
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const pts = boxCorners([0, 0, 0], size).map((p): V3 => {
    const k = (): number => 0.62 + r() * 0.5;
    const [x, y, z] = [p[0] * k(), p[1] * (p[1] > 0 ? k() : 1), p[2] * k()];
    return [at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c];
  });
  stone(out, pts, { slot: 'core', bevel: Math.min(...size) * 0.14, rough: 0, seed, vary: 0.18, ...o });
}

/** The skin between two lines of as many points. `flat`: each strip has its own light; else it runs over them. */
export function loft(out: Parts, slot: Slot, a: readonly V3[], b: readonly V3[], o: { facing: (p: V3, i: number) => V3; flat?: boolean; closed?: boolean; tone?: Tone; shade?: (p: V3, n: V3) => number; from?: readonly [number, number]; across?: number; swap?: boolean }): void {
  const sheet = out.sheet(slot);
  const m = o.closed ? a.length : a.length - 1;
  const cuts = o.across ?? 1;
  const tone = o.tone ?? PLAIN;
  let s = o.from?.[0] ?? 0;
  const v0 = o.from?.[1] ?? 0;
  const own: V3[] = [];
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % a.length;
    const n = norm3(cross3(sub3(a[j], a[i]), add3(sub3(b[i], a[i]), sub3(b[j], a[j]))));
    own.push(dot3(n, o.facing(a[i], i)) < 0 ? mul3(n, -1) : n);
  }
  const lit = (i: number, k: number): V3 => {
    if (o.flat) return own[i];
    const q = k;
    const [p, n] = [o.closed ? own[(q + m - 1) % m] : own[Math.max(0, q - 1)], o.closed ? own[q % m] : own[Math.min(m - 1, q)]];
    return dot3(p, n) > 0.86 ? norm3(add3(p, n)) : own[i];
  };
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % a.length;
    const l = len3(sub3(a[j], a[i]));
    const [na, nb] = [lit(i, i), lit(i, i + 1)];
    let last: [number, number] | null = null;
    const [wa, wb] = [len3(sub3(b[i], a[i])), len3(sub3(b[j], a[j]))];
    for (let k = 0; k <= cuts; k++) {
      const t = k / cuts;
      const [p, q]: [V3, V3] = [
        [lerp(a[i][0], b[i][0], t), lerp(a[i][1], b[i][1], t), lerp(a[i][2], b[i][2], t)],
        [lerp(a[j][0], b[j][0], t), lerp(a[j][1], b[j][1], t), lerp(a[j][2], b[j][2], t)],
      ];
      const put = (c: V3, n: V3, u: number, v: number): number => (grained(slot) !== !!o.swap ? sheet.corner(c, n, v, u, tone, o.shade?.(c, n) ?? 1) : sheet.corner(c, n, u, v, tone, o.shade?.(c, n) ?? 1));
      const ids: [number, number] = [put(p, na, s, v0 + wa * t), put(q, nb, s + l, v0 + wb * t)];
      if (last) sheet.quad(last[0], last[1], ids[1], ids[0]);
      last = ids;
    }
    s += l;
  }
}

export const mulTone = (a: Tone, b: Tone): Tone => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
export { dim };
