/**
 * Roofs from without: slates, shingles and stone slates hung one over another in courses, clapboards on a wall the same way; pitched roofs of any outline (gable, gambrel, saltbox, lean-to,
 * mansard), hipped ones, spires and cones, dormers; their ridges, hips and valleys, the sag of old rafters, the holes. A pitched roof's ridge runs along z, its middle is the origin.
 */

import { add3, clamp, cross3, dim, dot3, lerp, mad3, mix3, mul3, noise2, norm3, Parts, stream, sub3, len3, type Slot, type Tone, type V2, type V3 } from './mesh';
import { pen, rod } from './profile';
import { beam, block } from './stone';
import { freeTrack, ringTrack, sweep } from './sweep';
import { gableHead } from './trusses';
import { wall } from './wall';
import { sash } from './windows';

export type CoverKind = 'slate' | 'shingle' | 'stoneslate' | 'tile' | 'clapboard' | 'lead';
interface Hung { wide: number; show: number; thick: number; vary: number; slot: Slot }
/** How broad each piece is, how much of it shows, how thick it is. */
const HUNG: Record<CoverKind, Hung> = {
  slate: { wide: 0.3, show: 0.2, thick: 0.011, vary: 0.16, slot: 'roof' },
  shingle: { wide: 0.15, show: 0.14, thick: 0.013, vary: 0.2, slot: 'roof' },
  stoneslate: { wide: 0.5, show: 0.34, thick: 0.032, vary: 0.15, slot: 'roof' },
  tile: { wide: 0.18, show: 0.11, thick: 0.016, vary: 0.17, slot: 'roof' },
  clapboard: { wide: 3.4, show: 0.13, thick: 0.014, vary: 0.05, slot: 'board' },
  lead: { wide: 0.7, show: 2.4, thick: 0.006, vary: 0.05, slot: 'lead' },
};

export interface CoverOptions {
  kind?: CoverKind; // ('slate')
  gone?: (u: number, v: number) => boolean; // metres along the lower edge and up from it: where they have slipped off
  holes?: readonly (readonly V2[])[]; // outlines cut through it exactly, (u, v): windows in a boarded wall
  slipped?: number; // 0..1: how many hang loose or are missing singly (0.02)
  coarse?: number; // how many times larger each is, for what is always far (1)
  under?: boolean; // a close skin beneath, so that nothing shines through (true where none are gone)
  seed?: number;
  tone?: Tone;
}

/**
 * Hangs courses over a flat piece of roof or wall: a and b its lower edge from left to right as one looks at it from without, c over b, d over a (c and d may be one point: a hip's end, a
 * spire's side).
 */
export function cover(out: Parts, a: V3, b: V3, c: V3, d: V3, o: CoverOptions = {}): void {
  const k = HUNG[o.kind ?? 'slate'];
  const big = o.coarse ?? 1;
  const seed = o.seed ?? 1;
  const r = stream(seed * 97);
  const U = norm3(sub3(b, a));
  const up = sub3(mix3(d, c, 0.5), mix3(a, b, 0.5));
  const V = norm3(mad3(up, U, -dot3(up, U)));
  const N = cross3(U, V);
  const long = dot3(up, V);
  const [dl, cr] = [dot3(sub3(d, a), U), dot3(sub3(c, a), U)];
  const wide = len3(sub3(b, a));
  const left = (v: number): number => (dl * v) / long;
  const right = (v: number): number => lerp(wide, cr, v / long);
  const at = (u: number, v: number, lift: number): V3 => mad3(mad3(mad3(a, U, u), V, v), N, lift);
  const sheet = out.sheet(k.slot);
  const wood = k.slot === 'board';
  const rows = Math.max(1, Math.round(long / (k.show * big)));
  const show = long / rows;
  const cutsAt = (v: number): [number, number][] => (o.holes ?? []).flatMap((h): [number, number][] => {
    const xs: number[] = [];
    h.forEach((p, i) => {
      const q = h[(i + 1) % h.length];
      if (p[1] > v !== q[1] > v) xs.push(p[0] + ((q[0] - p[0]) * (v - p[1])) / (q[1] - p[1]));
    });
    return xs.length > 1 ? [[Math.min(...xs), Math.max(...xs)]] : [];
  });
  for (let j = 0; j < rows; j++) {
    const v0 = j * show;
    const v1 = Math.min(long, v0 + show * 1.1);
    const gaps = cutsAt(v0 + show * 0.5);
    let u = Math.min(0, left(long)) - r() * k.wide * big;
    const most = Math.max(wide, right(long));
    while (u < most) {
      const w = k.wide * big * (0.72 + r() * 0.56);
      const spans: [number, number][] = [[u, u + w]];
      for (const [g0, g1] of gaps) for (let i = spans.length - 1; i >= 0; i--) {
        const [s0, s1] = spans[i];
        if (s1 <= g0 || s0 >= g1) continue;
        spans.splice(i, 1, ...([[s0, g0], [g1, s1]] as [number, number][]).filter(([p, q]) => q - p > 0.01));
      }
      const loose = r();
      const tone = dim(o.tone ?? [1, 1, 1], 1 + (r() - 0.5) * 2 * k.vary);
      const moss = k.slot === 'roof' ? clamp((noise2(u, v0, seed + 3, 1.6) - 0.62) * 3) : 0;
      const t: Tone = [tone[0] * lerp(1, 0.78, moss), tone[1] * lerp(1, 0.96, moss), tone[2] * lerp(1, 0.66, moss)];
      const lift = k.thick * (wood ? 1.9 : 1.7 + r() * 0.9) * Math.sqrt(big);
      const off: V2 = [r() * 4, r() * 4];
      for (const [s0, s1] of spans) {
        const mid = (s0 + s1) / 2;
        if (loose < (o.slipped ?? 0.02) * 0.6) continue;
        if (o.gone?.(mid, v0 + show / 2)) continue;
        const slid = loose < (o.slipped ?? 0.02) ? show * 0.3 : 0;
        const p = [Math.max(s0, left(v0)), Math.min(s1, right(v0))];
        const q = [Math.max(s0, left(v1)), Math.min(s1, right(v1))];
        if (p[1] - p[0] < 0.004 && q[1] - q[0] < 0.004) continue;
        const safe = (e: number[]): number[] => (e[1] < e[0] ? [(e[0] + e[1]) / 2, (e[0] + e[1]) / 2] : e);
        const [lo, hi] = [safe(p), safe(q)];
        const n = norm3(mad3(N, V, lift / show));
        const uv = (x: number, v: number): V2 => (wood ? [v - v0 + off[1], x + off[0]] : [x - s0 + off[0], v - v0 + off[1]]);
        const put = (x: number, v: number, l: number, nn: V3, s: number): number => sheet.corner(at(x, v - slid, l), nn, ...uv(x, v), t, s);
        sheet.quad(put(lo[0], v0, lift, n, 1), put(lo[1], v0, lift, n, 1), put(hi[1], v1, k.thick * 0.2, n, 0.86), put(hi[0], v1, k.thick * 0.2, n, 0.86));
        const down = mul3(V, -1);
        sheet.quad(put(lo[0], v0, lift, down, 0.62), put(lo[1], v0, lift, down, 0.62), put(lo[1], v0, -0.004, down, 0.35), put(lo[0], v0, -0.004, down, 0.35));
      }
      u += w;
    }
  }
  if (!(o.under ?? !o.gone)) return;
  const dark: Tone = [0.34, 0.33, 0.32];
  const flat = (h: readonly V2[]): V3[] => h.map(([x, y]) => at(x, y, -0.006));
  const skin = dl === cr || len3(sub3(c, d)) < 1e-4 ? [a, b, mix3(c, d, 0.5)] : [a, b, c, d];
  if (o.holes?.length) out.sheet('board').face(skin.map((p) => mad3(p, N, -0.006)), N, dark, 1, [0, 0], null, o.holes.map(flat));
  else {
    const m = Math.max(1, Math.ceil(Math.max(wide, long) / 2.5));
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
      const g = (x: number, y: number): V3 => mad3(mix3(mix3(a, b, x / m), mix3(d, c, x / m), y / m), N, -0.006);
      const f = [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)];
      out.sheet('board').face(len3(sub3(f[2], f[3])) < 1e-5 ? f.slice(0, 3) : f, N, dark);
    }
  }
}

/** Half-round tiles over a ridge or a hip, or a roll of lead. */
export function ridge(out: Parts, a: V3, b: V3, o: { r?: number; lead?: boolean; up?: V3; seed?: number; tone?: Tone } = {}): void {
  const r = o.r ?? 0.11;
  const p = o.lead ? pen(-r * 1.2, -r * 0.5, 3).to(-r * 0.4, 0.01).roll(r * 0.4, 0.01, -r * 0.55, 6).to(r * 1.2, -r * 0.5).done() : pen(-r * 1.25, -r * 0.55, 4).to(-r * 1.2, -r * 0.4).roll(r * 1.2, -r * 0.4, -r * 1.2, 7).to(r * 1.25, -r * 0.55).done();
  const knots = [...p.knots].reverse();
  const l = Math.max(1, Math.ceil(len3(sub3(b, a)) / 1.5));
  sweep(out, { closed: false, knots }, freeTrack([...Array(l + 1).keys()].map((i) => mix3(a, b, i / l)), o.up ?? [0, 1, 0]), { slot: o.lead ? 'lead' : 'roof', seed: o.seed, stones: o.lead ? undefined : 0.36, proud: 0.006, tone: dim(o.tone ?? [1, 1, 1], 0.94), wall: false });
}

export interface PitchedOptions extends CoverOptions {
  profile: readonly V2[]; // across it, (x, y), from the left eaves over the ridge to the right ones: three points a gable, five a gambrel, two a lean-to
  long: number;
  eaves?: number; // metres its edges hang over the wall's face below them (0.32); the profile is that of the wall's head
  verge?: number; // ...and over the gables (0.2)
  sag?: number; // metres its ridge has sunk in the middle (0)
  fallen?: readonly { side: number; z: number; v: number; r: number }[]; // fallen in: on which stretch of the profile, where along it, how far up it
  barge?: boolean; // boards along its gables (true)
  gables?: Slot | null; // closes the ends over the walls' heads with this (null: they are the walls' own affair)
}

/** The outline of common roofs over a room so wide, their eaves at y = 0. */
export const roofLine = {
  gable: (wide: number, rise: number): V2[] => [[-wide / 2, 0], [0, rise], [wide / 2, 0]],
  gambrel: (wide: number, rise: number): V2[] => [[-wide / 2, 0], [-wide * 0.31, rise * 0.64], [0, rise], [wide * 0.31, rise * 0.64], [wide / 2, 0]],
  saltbox: (wide: number, rise: number, low: number): V2[] => [[-wide * 0.5, -low], [wide * 0.14, rise], [wide / 2, 0]],
  lean: (wide: number, rise: number): V2[] => [[-wide / 2, 0], [wide / 2, rise]],
  mansard: (wide: number, rise: number): V2[] => [[-wide / 2, 0], [-wide * 0.38, rise * 0.8], [0, rise], [wide * 0.38, rise * 0.8], [wide / 2, 0]],
} as const;

export function pitched(o: PitchedOptions): Parts {
  const own = new Parts();
  const seed = o.seed ?? 1;
  const [over, verge] = [o.eaves ?? 0.32, o.verge ?? 0.2];
  const p = o.profile.map((q): V2 => [...q]);
  const push = (i: number, j: number): V2 => {
    const d = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]);
    return [p[i][0] + ((p[i][0] - p[j][0]) / d) * over, p[i][1] + ((p[i][1] - p[j][1]) / d) * over];
  };
  const last = p.length - 1;
  const ends: [V2, V2] = [push(0, 1), push(last, last - 1)];
  const pts: V2[] = [ends[0], ...p.slice(1, last), ends[1]];
  const top = pts.reduce((b, q, i) => (q[1] > pts[b][1] ? i : b), 0);
  const h = o.long / 2 + verge;
  for (let i = 0; i < last; i++) {
    const [q, t] = [pts[i], pts[i + 1]];
    const rising = t[1] >= q[1];
    const [lo, hi] = rising ? [q, t] : [t, q];
    const z = rising ? 1 : -1; // from without, its left end is at -z on the left side of the roof
    const own2 = (o.fallen ?? []).filter((w) => w.side === i);
    cover(own, [lo[0], lo[1], -h * z], [lo[0], lo[1], h * z], [hi[0], hi[1], h * z], [hi[0], hi[1], -h * z], {
      ...o, seed: seed * 5 + i, gone: own2.length ? (u, v) => own2.some((w) => Math.hypot(u - (w.z * z + h), v - w.v) < w.r * (0.7 + noise2(u * 2, v * 2, seed) * 0.6)) : o.gone,
    });
    // The eaves' underside, and the board along their edge.
    if (i === 0 || i === last - 1) {
      const wallAt = i === 0 ? p[0] : p[last];
      const e = i === 0 ? ends[0] : ends[1];
      const n = norm3([-(hi[1] - lo[1]) * (rising ? -1 : 1), -Math.abs(hi[0] - lo[0]), 0]);
      own.sheet('board').face([[wallAt[0], wallAt[1] - 0.03, -h], [e[0], e[1] - 0.03, -h], [e[0], e[1] - 0.03, h], [wallAt[0], wallAt[1] - 0.03, h]], n, o.tone, 0.6);
      beam(own, [e[0], e[1] - 0.05, -h], [e[0], e[1] - 0.05, h], 0.024, 0.13, { slot: 'board', seed: seed + i, tone: o.tone });
    }
  }
  for (let i = 1; i < last; i++) if (i === top) ridge(own, [pts[i][0], pts[i][1] + 0.03, -h], [pts[i][0], pts[i][1] + 0.03, h], { seed: seed + i, tone: o.tone, lead: o.kind === 'lead' });
  if (o.barge !== false) for (const s of [-1, 1]) for (let i = 0; i < last; i++) {
    const [q, t] = [pts[i], pts[i + 1]];
    beam(own, [q[0], q[1] - 0.09, s * (h - 0.01)], [t[0], t[1] - 0.09, s * (h - 0.01)], 0.026, 0.2, { slot: 'board', seed: seed + i * 3 + s, tone: o.tone, rough: 0.002 });
    const m = norm3([-(t[1] - q[1]), t[0] - q[0], 0]);
    own.sheet('board').face([[q[0], q[1] - 0.03, s * h], [t[0], t[1] - 0.03, s * h], [t[0], t[1] - 0.03, s * o.long * 0.5], [q[0], q[1] - 0.03, s * o.long * 0.5]], mul3(m, -1), o.tone, 0.6);
  }
  if (o.gables) for (const s of [-1, 1]) own.sheet(o.gables).face(p.map((q): V3 => [q[0], q[1], (s * o.long) / 2]), [0, 0, s], o.tone);
  if (o.sag) own.bend(([x, y, z]) => [x, y - o.sag! * clamp((y - pts[0][1]) / Math.max(0.1, pts[top][1] - pts[0][1])) * Math.cos(clamp(z / h, -1, 1) * Math.PI * 0.5), z]);
  return own;
}

/** Hipped: sloping to all four sides, over a room x across and z along, its walls' heads at y = 0. */
export function hipped(o: CoverOptions & { wide: number; long: number; rise: number; eaves?: number; finial?: boolean }): Parts {
  const out = new Parts();
  const over = o.eaves ?? 0.35;
  const pitch = o.rise / (Math.min(o.wide, o.long) / 2);
  const [a, b] = [o.wide / 2 + over, o.long / 2 + over];
  const y = -over * pitch;
  const m = Math.min(a, b);
  const [rx, rz] = [a - m, b - m]; // half the ridge
  const top = y + m * pitch;
  const C: V3[] = [[-a, y, -b], [a, y, -b], [a, y, b], [-a, y, b]];
  const R: V3[] = [[-rx, top, -rz], [rx, top, -rz], [rx, top, rz], [-rx, top, rz]];
  const seed = o.seed ?? 1;
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    cover(out, C[j], C[i], R[i], R[j], { ...o, seed: seed * 5 + i });
    ridge(out, mad3(C[i], [0, 1, 0], 0.02), mad3(R[i], [0, 1, 0], 0.03), { seed: seed + i, tone: o.tone, lead: o.kind === 'lead' });
    const n = norm3([(C[i][0] + C[j][0]) * -0, -1, 0]);
    out.sheet('board').face([C[i], C[j], mad3(C[j], norm3([-C[j][0], 0, -C[j][2]]), over * 1.5), mad3(C[i], norm3([-C[i][0], 0, -C[i][2]]), over * 1.5)].map((p): V3 => [p[0], y - 0.02, p[2]]), n, o.tone, 0.55);
    beam(out, mad3(C[i], [0, 1, 0], -0.05), mad3(C[j], [0, 1, 0], -0.05), 0.024, 0.13, { slot: 'board', seed: seed + i, tone: o.tone });
  }
  if (rx + rz > 0.1) ridge(out, mad3(rx > rz ? R[0] : R[0], [0, 1, 0], 0.04), mad3(rx > rz ? R[1] : R[3], [0, 1, 0], 0.04), { seed: seed + 9, tone: o.tone });
  if (o.finial) finial(out, [0, top, 0], 0.9, o.tone);
  return out;
}

/** A spire, a cone, a tower's cap: `sides` faces rising from a ring at y = 0 to a point. A round tower's has twenty or so. */
export function spire(o: CoverOptions & { r: number; high: number; sides?: number; from?: number; eaves?: number; bell?: number; hips?: boolean; finial?: boolean; lean?: V2; broken?: number }): Parts {
  const out = new Parts();
  const n = o.sides ?? 8;
  const over = o.eaves ?? 0.25;
  const pitch = o.high / o.r;
  const seed = o.seed ?? 1;
  const r0 = o.r + over;
  const y0 = -over * Math.min(pitch, 0.8);
  const from = o.from ?? Math.PI / n;
  const ring = (r: number, y: number, i: number): V3 => [Math.sin(from + (i / n) * Math.PI * 2) * r, y, -Math.cos(from + (i / n) * Math.PI * 2) * r];
  // Its foot kicks out more gently than it climbs, as a carpenter's sprockets make it.
  const rows: V2[] = [[r0, y0], [o.r * (o.bell ?? 0.86), (o.high * (1 - (o.bell ?? 0.86))) * 0.94], [o.broken ? o.r * (1 - o.broken) : 0, o.high * (o.broken ?? 1)]];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 2; k++) {
      const [lo, hi] = [rows[k], rows[k + 1]];
      // going round by growing angle is clockwise from above: from without its left is the further on
      cover(out, ring(lo[0], lo[1], i + 1), ring(lo[0], lo[1], i), ring(hi[0], hi[1], i), ring(hi[0], hi[1], i + 1), { ...o, seed: seed * 7 + i * 3 + k });
      if (o.hips ?? n <= 8) ridge(out, mul3(ring(lo[0], lo[1], i), 1.002), mad3(ring(hi[0], hi[1], i), [0, 1, 0], 0.02), { r: 0.07, lead: true, seed: seed + i, tone: o.tone });
    }
    out.sheet('board').face([ring(r0, y0 - 0.01, i), ring(r0, y0 - 0.01, i + 1), ring(o.r * 0.9, y0 - 0.01, i + 1), ring(o.r * 0.9, y0 - 0.01, i)], [0, -1, 0], o.tone, 0.5);
  }
  sweep(out, pen(-0.05, -0.1).to(0.012, -0.1).to(0.012, 0.01).to(-0.05, 0.01).done(), ringTrack(r0, y0, n, [0, 0], n <= 8 ? 20 : 50, from), { slot: 'board', wall: false, tone: o.tone });
  if (!o.broken && o.finial !== false) finial(out, [0, o.high - 0.15, 0], clamp(o.high * 0.14, 0.5, 2), o.tone);
  const lean = o.lean;
  if (lean) out.bend(([x, y, z]) => [x + (lean[0] * Math.max(0, y)) / o.high, y, z + (lean[1] * Math.max(0, y)) / o.high]);
  return out;
}

/** An iron rod with a ball and a vane's stump, in its collar of lead. */
export function finial(out: Parts, at: V3, high: number, tone?: Tone): void {
  const own = new Parts();
  sweep(own, rod(1, 8), freeTrack([0, 0.14, 0.2, 0.26, 0.32, 0.38, 1].map((t): V3 => [0, t * high, 0]), [0, 0, 1]), { slot: 'lead', tone, size: (_, t) => high * ([[0, 0.11], [0.14, 0.05], [0.2, 0.1], [0.26, 0.13], [0.32, 0.1], [0.38, 0.03], [1, 0.012]] as const).reduce((v, [q, w], i, all) => (t >= q - 1e-6 ? (i + 1 < all.length ? lerp(w, all[i + 1][1], clamp((t - q) / (all[i + 1][0] - q))) : w) : v), 0.1), end: 'flat' });
  out.add(own, { at });
}

export interface DormerOptions {
  wide: number;
  high: number; // its front, foot to eaves
  pitch: number; // metres the slope it stands in climbs to a metre
  rise?: number; // of its own small gable
  window?: Parameters<typeof sash>[0]; // a sash's measures (windows.ts)
  kind?: CoverKind; // ('shingle')
  seed?: number;
  tone?: Tone;
}

/** A dormer standing out of a slope. Its front is at z = 0, its sill's foot at y = 0; the roof it stands in climbs toward -z by `pitch` metres to a metre, and passes under its foot. */
export function dormer(o: DormerOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const rise = o.rise ?? o.wide * 0.55;
  const a = o.wide / 2;
  const g = gableHead(o.wide, o.high, rise);
  const w = sash({ wide: o.wide * 0.58, high: o.high * 0.78, sill: o.high * 0.14, thick: 0.18, seed, ...o.window });
  out.add(w.parts);
  const front = new Parts();
  wall(front, { x0: -a, x1: a, y1: g.y1, kinks: g.kinks, holes: [w.front], slot: 'board', tone: o.tone });
  out.add(front);
  const deep = o.high / o.pitch;
  const back = (o.high + rise) / o.pitch;
  for (const s of [-1, 1]) {
    // a cheek, clad in the same as the roof
    const own = new Parts();
    cover(own, [0, 0, 0], [0.001, 0, 0], [deep, o.high, 0], [0, o.high, 0], { kind: o.kind ?? 'shingle', seed: seed + s, tone: o.tone });
    out.add(own, s > 0 ? { at: [a, 0, 0], yaw: Math.PI / 2 } : { at: [-a, 0, 0], yaw: Math.PI / 2, scale: [1, 1, -1] });
    const over = 0.14;
    const e = s * (a + over);
    const ey = o.high - (over * rise) / a;
    const A: V3 = [e, ey, 0.16];
    const B: V3 = [e, ey, -ey / o.pitch];
    const C: V3 = [0, o.high + rise, -back];
    const D: V3 = [0, o.high + rise, 0.16];
    if (s > 0) cover(out, A, B, C, D, { kind: o.kind ?? 'shingle', seed: seed + 5, tone: o.tone });
    else cover(out, B, A, D, C, { kind: o.kind ?? 'shingle', seed: seed + 6, tone: o.tone });
    beam(out, [e, ey - 0.06, 0.15], [0, o.high + rise - 0.06, 0.15], 0.024, 0.13, { slot: 'board', seed: seed + 8 + s, tone: o.tone });
    out.sheet('board').face([[e, ey - 0.02, 0.16], [0, o.high + rise - 0.02, 0.16], [0, o.high + rise - 0.02, 0], [e, ey - 0.02, 0]], norm3([s * rise, -a, 0]), o.tone, 0.6);
  }
  ridge(out, [0, o.high + rise + 0.02, 0.17], [0, o.high + rise + 0.02, -back], { r: 0.07, lead: true });
  return out;
}

export interface ChimneyOptions {
  wide: number;
  deep: number;
  high: number;
  flues?: number; // how many pots
  pots?: boolean; // (true)
  slot?: Slot; // ('brick')
  broken?: number; // it ends, torn, at so many metres
  lean?: number; // metres its head stands to the side
  seed?: number;
  tone?: Tone;
}

/** A stack: a foot, a shaft, brick courses oversailing at its head, its pots, or its torn end. */
export function chimney(o: ChimneyOptions): Parts {
  const out = new Parts();
  const slot = o.slot ?? 'brick';
  const seed = o.seed ?? 1;
  const r = stream(seed * 3);
  const c = { slot, tone: o.tone, bevel: 0.006, rough: 0.002, vary: 0.05 };
  const top = o.broken ?? o.high;
  const lay = (w: number, d: number, y: number, h: number, i: number): void => block(out, [0, y, 0], [w, h, d], { ...c, seed: seed + i });
  lay(o.wide, o.deep, -0.3, top + 0.3, 1);
  lay(o.wide + 0.09, o.deep + 0.09, 0.12, 0.09, 2); // the drip course, where the roof meets it
  if (o.broken === undefined) {
    const k = 0.075;
    for (let i = 0; i < 4; i++) lay(o.wide + 0.055 * (i < 3 ? i + 1 : 2), o.deep + 0.055 * (i < 3 ? i + 1 : 2), o.high - 0.34 + i * k, k + 0.002, 4 + i);
    const n = o.flues ?? Math.max(1, Math.round(o.wide / 0.5));
    for (let i = 0; i < n; i++) {
      const x = -o.wide / 2 + (o.wide * (i + 0.5)) / n;
      if (o.pots !== false && r() > 0.15) {
        const own = new Parts();
        sweep(own, pen(-0.02, 0, 4).to(0, 0).to(-0.03, 0.3).roll(-0.03, 0.36, 0.022, 5).to(-0.035, 0.4).to(-0.055, 0.4).to(-0.055, 0.1).done(), ringTrack(0.15, 0, 12), { slot, wall: false, tone: o.tone });
        out.add(own, { at: [x, o.high - 0.06, 0], roll: (r() - 0.5) * 0.06 });
      } else out.sheet('core').face([[x - 0.13, o.high - 0.032, -0.13], [x + 0.13, o.high - 0.032, -0.13], [x + 0.13, o.high - 0.032, 0.13], [x - 0.13, o.high - 0.032, 0.13]], [0, 1, 0], [0.05, 0.05, 0.05]);
    }
  } else for (let i = 0; i < 9; i++) block(out, [(r() - 0.5) * o.wide * 0.86, top - 0.02 + (r() < 0.4 ? 0.07 : 0), (r() - 0.5) * o.deep * 0.86], [0.21, 0.07, 0.1], { ...c, seed: seed + 20 + i, rough: 0.008 });
  if (o.lean) out.bend(([x, y, z]) => [x + (o.lean! * Math.max(0, y)) / o.high, y, z]);
  return out;
}

/** What closes the inner angle where two slopes meet: a gutter of lead from a up to b. */
export function valley(out: Parts, a: V3, b: V3, wide = 0.34): void {
  const s = norm3(cross3([0, 1, 0], sub3(b, a)));
  for (const k of [-1, 1]) {
    const e = (p: V3): V3 => add3(mad3(p, s, (k * wide) / 2), [0, 0.09, 0]);
    const f = [mad3(a, [0, 1, 0], 0.02), mad3(b, [0, 1, 0], 0.02), e(b), e(a)];
    const n = norm3(cross3(sub3(f[1], f[0]), sub3(f[3], f[0])));
    out.sheet('lead').face(f, n[1] < 0 ? mul3(n, -1) : n, [0.8, 0.8, 0.8], 0.8);
  }
}

