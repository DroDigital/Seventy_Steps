/**
 * A profile drawn along a line: the one tool behind mouldings, the orders of an arch, ribs, drums, copings, strings and rails. The line may be straight, round or
 * cornered (true mitres), open or closed; the matter may be cut in stones, whose joints are grooves both neighbours share, so that nothing gapes; each stone stands a
 * hair before or behind its fellows, has its own shade and its own piece of the picture. Its ends are left, cut flat, returned into the wall, or broken.
 */

import {
  add3, clamp, cross3, dim, dot3, grained, lerp, mad3, mul3, noise2, norm3, Parts, PLAIN, stream, sub3, toneOf,
  type Slot, type Tone, type V2, type V3,
} from './mesh';
import { linesOf, shadeOf, type Lines, type Profile } from './profile';

/** A line for a profile to run along: its points, and at each stretch which way the profile's x and y lie. */
export interface Track {
  at: readonly V3[];
  x: readonly V3[]; // one to a stretch
  y: readonly V3[];
  closed: boolean;
  soft: number; // degrees: a turn of less is a curve and is lit as one, more is a corner
}

/**
 * Along a wall's foot, head or middle: `points` in plan (x, z), at a height (or a height at each point, for what climbs). The profile's x stands out to the right of
 * the way it goes, looking down on it with x to the right and z toward one; `side` -1: to the left.
 */
export function runTrack(points: readonly V2[], y: number | readonly number[] = 0, closed = false, side: 1 | -1 = 1, soft = 20): Track {
  const at = points.map((p, i): V3 => [p[0], typeof y === 'number' ? y : y[i], p[1]]);
  const n = closed ? at.length : at.length - 1;
  const [x, up]: [V3[], V3[]] = [[], []];
  for (let i = 0; i < n; i++) {
    const d = norm3(sub3(at[(i + 1) % at.length], at[i]));
    const l = Math.hypot(d[0], d[2]) || 1;
    const out: V3 = [(-d[2] / l) * side, 0, (d[0] / l) * side];
    x.push(out);
    up.push([0, 1, 0]);
  }
  return { at, x, y: up, closed, soft };
}

/** Round an opening in a wall: `points` (x, y) from its left foot over its head to its right, at `z`. The profile's x runs away from the opening, its y out of the wall. */
export function archTrack(points: readonly V2[], z = 0, closed = false, soft = 24): Track {
  const at = points.map((p): V3 => [p[0], p[1], z]);
  const n = closed ? at.length : at.length - 1;
  const [x, y]: [V3[], V3[]] = [[], []];
  for (let i = 0; i < n; i++) {
    const d = norm3(sub3(at[(i + 1) % at.length], at[i]));
    x.push([-d[1], d[0], 0]);
    y.push([0, 0, 1]);
  }
  return { at, x, y, closed, soft };
}

/** Round an upright round of `n` sides: the profile's x stands out from its middle. For turned mouldings, rings, discs. */
export function ringTrack(r: number, y: number, n: number, at: V2 = [0, 0], soft = n <= 8 ? 20 : 50, from = 0): Track {
  return runTrack([...Array(n).keys()].map((i): V2 => [at[0] + Math.sin(from + (i / n) * Math.PI * 2) * r, at[1] - Math.cos(from + (i / n) * Math.PI * 2) * r]), y, true, -1, soft);
}

/** Any line through space: the profile's y keeps as near to `up` as it can, its x lies to the right of the way it goes. */
export function freeTrack(at: readonly V3[], up: V3 | ((i: number) => V3) = [0, 1, 0], closed = false, soft = 24): Track {
  const n = closed ? at.length : at.length - 1;
  const [x, y]: [V3[], V3[]] = [[], []];
  for (let i = 0; i < n; i++) {
    const d = norm3(sub3(at[(i + 1) % at.length], at[i]));
    const u = typeof up === 'function' ? up(i) : up;
    let side = cross3(d, u);
    if (dot3(side, side) < 1e-8) side = x[i - 1] ?? cross3(d, [0, 0, 1]);
    side = norm3(side);
    x.push(side);
    y.push(norm3(cross3(side, d)));
  }
  return { at, x, y, closed, soft };
}

export type End = 'open' | 'flat' | 'return' | 'broken';

export interface SweepOptions {
  slot?: Slot; // 'trim'
  seed?: number;
  stones?: number | readonly number[]; // about how long each stone is; or where along the line the joints lie. None: one piece
  joint?: number; // half a joint's breadth at its mouth (0.008). 0: no groove, only the change from stone to stone, for what is never nearer than a few metres
  deep?: number; // how deep it is cut (0.012)
  proud?: number; // how far a stone may stand before or behind its fellows (0.004)
  vary?: number; // how far a stone's shade may be off (0.1)
  tone?: Tone;
  start?: End; // 'open': it runs into something
  end?: End;
  wall?: boolean; // whether matter lies behind x = 0 (an open profile's does)
  floor?: boolean; // ...and under y = 0
  size?: (s: number, t: number) => number; // the profile's size on the way (a column's entasis): metres along, and share
  turn?: (s: number) => number; // radians it is turned about the line on the way (a twisted shaft)
  shade?: (p: V3, n: V3) => number; // its own dark besides
  step?: number; // metres: a line longer than this between points is cut, for what bends, sizes or shades it
  marks?: boolean; // false: the picture runs on over the joints
}

interface Station {
  s: number;
  p: V3;
  X: V3; // where the profile's x and y lead here (mitred)
  Y: V3;
  xa: V3; // how they lie for the light, on the way in and on the way out
  ya: V3;
  xb: V3;
  yb: V3;
  sharp: boolean;
}

/** Draws `profile` along `track` into `out`. */
export function sweep(out: Parts, profile: Profile, track: Track, o: SweepOptions = {}): void {
  const slot = o.slot ?? 'trim';
  const sheet = out.sheet(slot);
  const lines = linesOf(profile, o.wall ?? !profile.closed, o.floor);
  const r = stream((o.seed ?? 1) * 31 + 7);
  const all = stationsOf(track, o.step);
  const total = all[all.length - 1].s;
  const [b, deep] = [o.joint ?? 0.008, o.deep ?? 0.012];
  const joints = jointsOf(o.stones, total, b || 0.02, r);
  const along = grained(slot);
  const size = (s: number): number => o.size?.(s, s / total) ?? 1;

  // Whether x × y runs with the line or against it: the same for a whole track.
  const way = Math.sign(dot3(cross3(track.x[0], track.y[0]), dirOf(track, 0))) || 1;

  /** The profile's ring at `s`, `grow` metres larger all round, before and after a corner. */
  const ring = (st: Station, grow: number, after: boolean, lean: number, tone: Tone, mid: number, off: V2, dark: number): number[] => {
    const k = size(st.s);
    const w = o.turn?.(st.s) ?? 0;
    const [c, q] = [Math.cos(w), Math.sin(w)];
    const [xx, yy] = after ? [st.xb, st.yb] : [st.xa, st.ya];
    const d = cross3(xx, yy);
    const bow = o.stones && o.marks !== false ? bowAt(st.s, mid) : 0;
    return lines.corners.map((e) => {
      const g = lines.out[e.k];
      const [px, py] = [e.x * k + g[0] * grow, e.y * k + g[1] * grow];
      const p = add3(mad3(st.p, st.X, px * c - py * q), mul3(st.Y, px * q + py * c));
      const [nx, ny] = [e.nx * c - e.ny * q, e.nx * q + e.ny * c];
      let n: V3 = add3(mul3(xx, nx), mul3(yy, ny));
      if (lean) n = norm3(mad3(n, d, lean * way));
      const u = o.stones && o.marks !== false ? (st.s - mid) * Math.max(0.05, 1 + bow * e.x * k) + off[0] : st.s + off[0];
      const v = e.s * k + off[1];
      const shade = shadeOf(e.open) * dark * (o.shade?.(p, n) ?? 1);
      return along ? sheet.corner(p, n, v, u, tone, shade) : sheet.corner(p, n, u, v, tone, shade);
    });
  };
  const band = (a: readonly number[], z: readonly number[]): void => {
    for (const [i, j] of lines.lines) sheet.quad(a[i], a[j], z[j], z[i]);
  };

  const bounds = [0, ...joints, total];
  const closed = track.closed;
  for (let i = 0; i + 1 < bounds.length; i++) {
    const [from, to] = [bounds[i], bounds[i + 1]];
    const cutA = b > 0 && (i > 0 || (closed && joints.length > 0));
    const cutB = b > 0 && (i + 2 < bounds.length || (closed && joints.length > 0));
    const [sa, sb] = [cutA ? from + b : from, cutB ? to - b : to];
    if (sb <= sa) continue;
    const tone = scaleTone(o.tone ?? PLAIN, toneOf(r, o.stones ? o.vary ?? 0.1 : (o.vary ?? 0.1) * 0.4));
    const grow = o.stones && b > 0 ? (r() - 0.5) * 2 * (o.proud ?? 0.004) : 0;
    const off: V2 = [r() * 4, r() * 4];
    const mid = (from + to) / 2;
    const inner = all.filter((st) => st.s > sa + 1e-4 && st.s < sb - 1e-4);
    const own = [stationAt(all, sa), ...inner, stationAt(all, sb)];
    let last: number[] | null = null;
    own.forEach((st, j) => {
      const [first, final] = [j === 0, j === own.length - 1];
      const g = (first && !cutA) || (final && !cutB) ? 0 : grow;
      if (!first) {
        const a = ring(st, g, false, final && cutB ? 0.35 : 0, tone, mid, off, 1);
        band(last!, a);
        last = a;
      }
      if (first) last = ring(st, g, true, cutA ? -0.35 : 0, tone, mid, off, 1);
      else if (st.sharp && !final) last = ring(st, g, true, 0, tone, mid, off, 1);
      if (first && cutA) band(ring(stationAt(all, from), -deep, true, -1.2, tone, mid, off, 0.5), last!);
      if (final && cutB) band(last!, ring(stationAt(all, to), -deep, false, 1.2, tone, mid, off, 0.5));
    });
    if (!closed && i === 0) ending(out, slot, profile, lines, all[0], o.start ?? 'open', -1, way, tone, size(0), r);
    if (!closed && i + 2 === bounds.length) ending(out, slot, profile, lines, all[all.length - 1], o.end ?? 'open', 1, way, tone, size(total), r);
  }

  /** How much longer the line is for each metre farther out: round an arch the picture is laid by the length it has there. */
  function bowAt(s: number, mid: number): number {
    let i = 0;
    while (i + 2 < all.length && (s > mid ? all[i + 1].s < s - 1e-5 : all[i + 1].s <= s + 1e-5)) i++;
    const [p, q] = [all[i], all[i + 1]];
    const base = q.s - p.s;
    if (base < 1e-6) return 0;
    const [u, v] = [mad3(p.p, p.X, 0.1), mad3(q.p, q.X, 0.1)];
    return clamp((Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]) / base - 1) / 0.1, -4, 8);
  }
}

const scaleTone = (a: Tone, b: Tone): Tone => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
const dirOf = (t: Track, i: number): V3 => norm3(sub3(t.at[(i + 1) % t.at.length], t.at[i]));

/** The line's points, with the length to each and how the profile lies there; long stretches cut by `step`. */
function stationsOf(t: Track, step?: number): Station[] {
  const n = t.at.length;
  const m = t.closed ? n : n - 1;
  const out: Station[] = [];
  let s = 0;
  const cos = Math.cos((t.soft * Math.PI) / 180);
  const corner = (i: number): Station => {
    const p = t.at[i % n];
    const [a, b] = t.closed ? [(i + m - 1) % m, i % m] : [Math.max(0, i - 1), Math.min(m - 1, i)];
    const [da, db] = [dirOf(t, a), dirOf(t, b)];
    const turn = dot3(da, db);
    const h = norm3(add3(da, db));
    const hd = dot3(h, da) || 1;
    // Each side's frame is slid along its own way onto the mitre: both give the same ring where the line lies in a plane.
    const slide = (v: V3, d: V3): V3 => mad3(v, d, -dot3(v, h) / (dot3(d, h) || hd));
    const X = a === b ? t.x[a] : mean(slide(t.x[a], da), slide(t.x[b], db));
    const Y = a === b ? t.y[a] : mean(slide(t.y[a], da), slide(t.y[b], db));
    const sharp = a !== b && turn < cos;
    const [xs, ys] = [norm3(add3(t.x[a], t.x[b])), norm3(add3(t.y[a], t.y[b]))];
    return sharp ? { s, p, X, Y, xa: t.x[a], ya: t.y[a], xb: t.x[b], yb: t.y[b], sharp } : { s, p, X, Y, xa: xs, ya: ys, xb: xs, yb: ys, sharp };
  };
  for (let i = 0; i <= m; i++) {
    out.push(corner(t.closed ? i % n : i));
    if (i === m) break;
    const [p, q] = [t.at[i], t.at[(i + 1) % n]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const cuts = step ? Math.ceil(l / step - 1e-6) : 1;
    for (let k = 1; k < cuts; k++) {
      const f = k / cuts;
      out.push({ s: s + l * f, p: [lerp(p[0], q[0], f), lerp(p[1], q[1], f), lerp(p[2], q[2], f)], X: t.x[i], Y: t.y[i], xa: t.x[i], ya: t.y[i], xb: t.x[i], yb: t.y[i], sharp: false });
    }
    s += l;
  }
  return out;
}
const mean = (a: V3, b: V3): V3 => mul3(add3(a, b), 0.5);

/** The line at `s`: one of its own points, or one between two. */
function stationAt(all: readonly Station[], s: number): Station {
  let i = 0;
  while (i + 2 < all.length && all[i + 1].s < s) i++;
  const [a, b] = [all[i], all[i + 1]];
  if (Math.abs(a.s - s) < 1e-6) return a;
  if (Math.abs(b.s - s) < 1e-6) return b;
  const f = (s - a.s) / (b.s - a.s);
  const m = (u: V3, v: V3): V3 => [lerp(u[0], v[0], f), lerp(u[1], v[1], f), lerp(u[2], v[2], f)];
  const [x, y] = [norm3(m(a.xb, b.xa)), norm3(m(a.yb, b.ya))];
  return { s, p: m(a.p, b.p), X: m(a.X, b.X), Y: m(a.Y, b.Y), xa: x, ya: y, xb: x, yb: y, sharp: false };
}

function jointsOf(stones: SweepOptions['stones'], total: number, b: number, r: () => number): number[] {
  if (!stones) return [];
  if (typeof stones !== 'number') return stones.filter((s) => s > b * 3 && s < total - b * 3);
  const n = Math.max(1, Math.round(total / stones));
  const out: number[] = [];
  for (let i = 1; i < n; i++) out.push((total / n) * (i + (r() - 0.5) * 0.34));
  return out;
}

/** What closes the profile at an end of its line: `way` 1 at the last, -1 at the first. */
function ending(out: Parts, slot: Slot, profile: Profile, lines: Lines, st: Station, how: End, way: 1 | -1, hand: number, tone: Tone, k: number, r: () => number): void {
  if (how === 'open') return;
  const sheet = out.sheet(slot);
  const [x, y] = way > 0 ? [st.xa, st.ya] : [st.xb, st.yb];
  const ahead = mul3(norm3(cross3(st.X, st.Y)), way * hand); // out of the end, along the line
  const at = (px: number, py: number, off = 0): V3 => mad3(add3(mad3(st.p, st.X, px * k), mul3(st.Y, py * k)), ahead, off);
  const ks = profile.knots;
  if (how === 'return' && !profile.closed) {
    // The moulding turns its corner and goes back into the wall: the same profile, seen from the side.
    const corners = (off: boolean): number[] => lines.corners.map((e) => {
      const p = off ? mad3(add3(st.p, mul3(st.Y, e.y * k)), ahead, e.x * k) : at(e.x, e.y, e.x * k);
      const n = add3(mul3(ahead, e.nx), mul3(y, e.ny));
      return sheet.corner(p, n, off ? 0 : e.x * k, e.s * k, tone, shadeOf(e.open));
    });
    // ...and the run itself is led on to the mitre.
    const lead = (far: boolean): number[] => lines.corners.map((e) => sheet.corner(at(e.x, e.y, far ? e.x * k : 0), add3(mul3(x, e.nx), mul3(y, e.ny)), far ? e.x * k : 0, e.s * k, tone, shadeOf(e.open)));
    const [m, w, l0, l1] = [corners(false), corners(true), lead(false), lead(true)];
    for (const [i, j] of lines.lines) {
      sheet.quad(l0[i], l0[j], l1[j], l1[i]);
      sheet.quad(m[i], m[j], w[j], w[i]);
    }
    return;
  }
  const ring = ks.map((q) => at(q.x, q.y));
  if (how === 'broken') {
    const mids: V2 = [ks.reduce((t, q) => t + q.x, 0) / ks.length, ks.reduce((t, q) => t + q.y, 0) / ks.length];
    const span = Math.max(...ks.map((q) => Math.hypot(q.x - mids[0], q.y - mids[1])));
    const seed = Math.floor(r() * 1e6);
    const rough = (q: V2): number => (noise2(q[0], q[1], seed, span * 0.9) - 0.5) * span * 1.1 + (noise2(q[0], q[1], seed + 5, span * 0.34) - 0.5) * span * 0.2;
    const jag = ks.map((q) => at(q.x, q.y, rough([q.x, q.y])));
    const inner = ks.map((q): V2 => [lerp(q.x, mids[0], 0.45), lerp(q.y, mids[1], 0.45)]);
    const jin = inner.map((q) => at(q[0], q[1], rough(q)));
    const heart = at(mids[0], mids[1], rough(mids) + span * 0.1);
    const n = ks.length;
    const m = profile.closed ? n : n - 1;
    const skin = (a: V3, b: V3, c: V3, e?: V3): void => {
      const f = norm3(cross3(sub3(b, a), sub3(c, a)));
      sheet.face(e ? [a, b, c, e] : [a, b, c], dot3(f, ahead) < 0 ? mul3(f, -1) : f, dim(tone, 0.82 + r() * 0.25));
    };
    const { corners, lines: ls } = lines;
    for (const [i, j] of ls) { // the skin led on to the break
      const [a, b] = [corners[i], corners[j]];
      const q = (e: typeof a, far: boolean): number => sheet.corner(far ? jag[e.k] : ring[e.k], add3(mul3(x, e.nx), mul3(y, e.ny)), 0, e.s * k, tone, shadeOf(e.open));
      sheet.quad(q(a, false), q(b, false), q(b, true), q(a, true));
    }
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % n;
      skin(jag[i], jag[j], jin[j]);
      skin(jag[i], jin[j], jin[i]);
      skin(jin[i], jin[j], heart);
    }
    if (!profile.closed) skin(jag[0], jin[0], jin[n - 1], jag[n - 1]);
    if (!profile.closed) skin(jin[0], heart, jin[n - 1]);
    return;
  }
  sheet.face(ring, ahead, tone, 0.95, [r() * 4, r() * 4]);
}

