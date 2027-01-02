/**
 * What is solid in a laid dungeon of chambers (2026-12-31, docs/CHAMBERS.md §3): walls with their openings, passages, decks and stairs, rails, pillars and roofs, as the colliders the game has
 * (world/colliders.ts), each with a word for what it is and whose, for the drawing, the audits and the map.
 *
 * **Faces, and the solid behind them.** Nearly everything here is a *face*: a stretch of line on the plan with air on its right hand and solid on its left, between two heights. A wall's side is
 * one, cut at every opening into the stretches beside it, under it and over it; so is a passage's jamb, the side of a dais, the wall of a sunk floor. `behind` puts a turned box half a metre thick
 * on the solid side of each. Where the solid is thinner than that, because another face comes in on the same solid (two arms of a bent room with a thin wall between, a jamb that
 * meets its wall at a sharp angle), the box is cut into pieces, each only as thick as there is solid behind the whole of it. So no box ever stands out of the stone into the air,
 * whatever the angles, and no wall is without one. At a true corner of a room the two boxes are drawn on past it until their backs meet.
 *
 * **What feet climb on to.** Bodies are pushed out of any solid between their feet and their head, and have no step of their own: the ground lifts them. So whatever a foot
 * may go up by itself must not be solid to it. The last step under a sill, the thickness of a deck and the treads of a stair are `under` (a ray meets them, a head from beneath meets them, feet on
 * their way up do not), and the sides of decks and stairs are `side` (they stop who walks into them, never who stands on what they are the side of). An open edge has an
 * unseen stop just outside it, `edge`, which holds a foe on its floor and lets the investigator go over.
 *
 * **A stair** is cut along its climb into slabs half a metre long. **A spiral** is cut into wedges, each a box across its tread; the winding over one's head is further than a head is high. Beneath
 * the foot of either, where there is no room for a body, it is closed: its sides go down to the floor there, and an end stands across it where it opens.
 *
 * **Floors with holes, and vaults,** are laid over with strips: narrow where the outline runs askew to them, broad where it is square. A vault's strips are cut again across, each piece as low as
 * the vault is anywhere over it. Pure: no Three.js.
 */

import type { XZ } from '../../core/geom';
import { CHAMBER, RAILS } from '../../data/chambers';
import type { Collider, CollisionWorld, OrientedBoxCollider } from '../colliders';
import { colliderBounds } from '../colliders';
import type { DungeonLayout } from '../dungeonKit';
import { frameIn, inset, inside, linesOf, toFrame, toWorld, without, type Frame, type Poly, type Region } from './outline';
import { slopeOf } from './roofs';
import { floorAt, floorsIn, highest, inThroat, liftStops, roofAt } from './surfaces';
import type { ChamberLayout, Chambers, DeckEdge, Surface, WayLayout } from './types';
import { halfAt, riseOf } from './ways';
import { standsOut } from './features';

export type SolidWhat = 'wall' | 'lintel' | 'sill' | 'jamb' | 'head' | 'bars' | 'parapet' | 'deck' | 'stair' | 'face' | 'rail' | 'stop' | 'newel' | 'column' | 'mass' | 'relief' | 'roof' | 'fall';

export interface SolidPart {
  what: SolidWhat;
  room: number; // whose it is (a way's: the chamber it opens from)
  way?: number;
  deck?: number;
  collider: Collider;
}

/** A solid that comes and goes: a hidden way's wall, a barred door, a lift's gate at one of its stops. */
export interface Shutter {
  what: 'hidden' | 'shortcut' | 'leaf' | 'gate';
  room: number;
  way?: number;
  lift?: string;
  stop?: number; // the height of the stop it stands at
  collider: OrientedBoxCollider;
}

export interface Solids {
  parts: SolidPart[];
  shutters: Shutter[];
}

/** A stretch of the plan with air on its right hand and solid on its left, between two heights. */
interface Face {
  a: XZ;
  b: XZ;
  y0: number;
  y1: number;
}

const THICK = CHAMBER.wall;
const HAIR = 0.02; // metres a side is kept under the floor it is the side of

/** A box whose middle is at (x, z), its front (+z of its own) looking along (fx, fz). */
const box = (x: number, z: number, hx: number, hz: number, fx: number, fz: number, y0: number, y1: number, more: Partial<OrientedBoxCollider> = {}): OrientedBoxCollider => ({ kind: 'obox', x, z, hx, hz, yaw: Math.atan2(fx, fz), y0, y1, ...more });

/** How thick the solid is behind a stretch of a face, `s0` to `s1` along it, as far as other faces come into it; at most `most`. */
interface Shallow {
  s0: number;
  d0: number;
  s1: number;
  d1: number;
}

function shallows(f: Face, from: number, to: number, most: number, others: readonly Face[]): Shallow[] {
  const long = Math.hypot(f.b.x - f.a.x, f.b.z - f.a.z);
  const [dx, dz] = [(f.b.x - f.a.x) / long, (f.b.z - f.a.z) / long];
  const out: Shallow[] = [];
  for (const o of others) {
    if (o === f || o.y0 >= f.y1 - 0.01 || o.y1 <= f.y0 + 0.01) continue;
    let [s0, d0] = [(o.a.x - f.a.x) * dx + (o.a.z - f.a.z) * dz, (o.a.x - f.a.x) * dz - (o.a.z - f.a.z) * dx];
    let [s1, d1] = [(o.b.x - f.a.x) * dx + (o.b.z - f.a.z) * dz, (o.b.x - f.a.x) * dz - (o.b.z - f.a.z) * dx];
    if (Math.max(d0, d1) <= 1e-4 || Math.min(d0, d1) >= most || Math.max(s0, s1) <= from || Math.min(s0, s1) >= to) continue;
    if (s0 > s1) [s0, d0, s1, d1] = [s1, d1, s0, d0];
    const cut = (lo: number, hi: number, p0: number, q0: number, p1: number, q1: number): [number, number, number, number] | null => { // clip (p, q) to lo <= p <= hi
      if (p0 > p1) [p0, q0, p1, q1] = [p1, q1, p0, q0];
      if (p1 < lo || p0 > hi) return null;
      const at = (p: number): number => (p1 - p0 < 1e-9 ? q0 : q0 + ((q1 - q0) * (p - p0)) / (p1 - p0));
      const [a, b] = [Math.max(lo, p0), Math.min(hi, p1)];
      return [a, at(a), b, at(b)];
    };
    const deep = cut(0, most, d0, s0, d1, s1); // the part of it that is behind this face, and no deeper than is asked
    if (!deep) continue;
    const wide = cut(from, to, deep[1], deep[0], deep[3], deep[2]);
    if (wide) out.push({ s0: wide[0], d0: wide[1], s1: wide[2], d1: wide[3] });
  }
  return out;
}

/** Boxes on the solid side of a face, nowhere thicker than the solid is; `ends` how far they go on past its two ends. */
function behind(f: Face, most: number, others: readonly Face[], ends: readonly [number, number] = [0, 0], more: Partial<OrientedBoxCollider> = {}): OrientedBoxCollider[] {
  const long = Math.hypot(f.b.x - f.a.x, f.b.z - f.a.z);
  if (long < 1e-3 || f.y1 - f.y0 < 1e-3) return [];
  const [dx, dz] = [(f.b.x - f.a.x) / long, (f.b.z - f.a.z) / long];
  const [from, to] = [-ends[0], long + ends[1]];
  const thin = shallows(f, from, to, most, others);
  const out: OrientedBoxCollider[] = [];
  const put = (s0: number, s1: number, t: number): void => {
    const [s, d] = [(s0 + s1) / 2, t / 2];
    out.push(box(f.a.x + dx * s + dz * d, f.a.z + dz * s - dx * d, (s1 - s0) / 2, d, -dz, dx, f.y0, f.y1, more));
  };
  const lay = (s0: number, s1: number): void => {
    let [least, last] = [most, 0];
    for (const t of thin) {
      const [p, q] = [Math.max(s0, t.s0), Math.min(s1, t.s1)];
      if (q <= p + 1e-6 && !(t.s1 - t.s0 < 1e-6 && t.s0 > s0 && t.s0 < s1)) continue;
      const at = (s: number): number => (t.s1 - t.s0 < 1e-9 ? Math.min(t.d0, t.d1) : t.d0 + ((t.d1 - t.d0) * (s - t.s0)) / (t.s1 - t.s0));
      least = Math.min(least, at(p), at(q));
      last = Math.max(last, Math.min(most, Math.max(at(p), at(q))) + (q - p < s1 - s0 - 1e-6 ? most : 0));
    }
    if (least >= most - 1e-6 || s1 - s0 <= 0.12 || last - least < 0.04) return put(s0, s1, Math.max(0.03, Math.min(most, least)));
    lay(s0, (s0 + s1) / 2);
    lay((s0 + s1) / 2, s1);
  };
  lay(from, to);
  return out;
}

/** How far a wall's box goes on past a true corner of the room, for its back to meet the next one's. */
function past(p: Poly, corner: number, thick: number): number {
  const n = p.length;
  const [a, b, c] = [p[(corner + n - 1) % n]!, p[corner]!, p[(corner + 1) % n]!];
  const [ux, uz, vx, vz] = [b.x - a.x, b.z - a.z, c.x - b.x, c.z - b.z];
  const turn = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz); // clockwise over 0: a corner of the room
  return turn > 0 ? thick * Math.min(3, Math.tan(turn / 2)) : 0;
}

/** Strips laid over a region in a frame, none standing out of it by more than `out` metres sideways, each at the most `wide` by `long`. */
export function strips(region: readonly Region[], f: Frame, wide: number, long: number, out: number): { u: number; v: number; hu: number; hv: number }[] {
  const done: { u: number; v: number; hu: number; hv: number }[] = [];
  for (const r of region) {
    const lines = [r.outer, ...r.holes].map((p) => p.map((q) => toFrame(f, q.x, q.z)));
    const vs = lines[0]!.map((p) => p[1]);
    const corners = [...new Set(lines.flat().map((p) => Math.round(p[1] * 1e4) / 1e4))].sort((a, b) => a - b);
    const crossings = (v: number): number[] => {
      const us: number[] = [];
      for (const p of lines) for (let i = 0; i < p.length; i++) {
        const [a, b] = [p[i]!, p[(i + 1) % p.length]!];
        if (a[1] > v !== b[1] > v) us.push(a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]));
      }
      return us.sort((a, b) => a - b);
    };
    const lay = (v0: number, v1: number): void => {
      if (v1 - v0 < 1e-3) return;
      const e = Math.min(1e-4, (v1 - v0) / 10);
      const [low, mid, top] = [crossings(v0 + e), crossings((v0 + v1) / 2), crossings(v1 - e)];
      const same = low.length === top.length && low.length === mid.length;
      const off = same ? Math.max(0, ...low.map((u, i) => Math.abs(u - top[i]!) / 2)) : Infinity;
      if (v1 - v0 > wide || (off > out && v1 - v0 > 0.1)) {
        const n = v1 - v0 > wide ? Math.ceil((v1 - v0) / wide) : 2;
        for (let i = 0; i < n; i++) lay(v0 + ((v1 - v0) * i) / n, v0 + ((v1 - v0) * (i + 1)) / n);
        return;
      }
      for (let i = 0; i + 1 < mid.length; i += 2) {
        const [u0, u1] = [mid[i]!, mid[i + 1]!];
        const n = Math.max(1, Math.ceil((u1 - u0) / long));
        for (let k = 0; k < n; k++) done.push({ u: u0 + ((u1 - u0) * (k + 0.5)) / n, v: (v0 + v1) / 2, hu: (u1 - u0) / (2 * n), hv: (v1 - v0) / 2 });
      }
    };
    const [v0, v1] = [Math.min(...vs), Math.max(...vs)];
    const cuts = [v0, ...corners.filter((v) => v > v0 + 1e-3 && v < v1 - 1e-3), v1];
    let at = cuts[0]!;
    for (const v of cuts.slice(1)) { // (a round wall's corners lie close: strips no finer than a tenth of a metre are cut there)
      if (v - at < 0.1 && v !== v1) continue;
      lay(at, v);
      at = v;
    }
  }
  return done;
}

/** A frame along the longest side of a region: its strips lie true to it. */
function alongLongest(r: readonly Region[], f: Frame): Frame {
  let best = { l: 0, dx: f.cos, dz: f.sin };
  for (const q of r) q.outer.forEach((a, i) => {
    const b = q.outer[(i + 1) % q.outer.length]!;
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    if (l > best.l + 1e-6) best = { l, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l };
  });
  return { x: f.x, z: f.z, cos: best.dx, sin: best.dz };
}

/** What every part of a chamber's solids is made with. */
interface Making {
  d: DungeonLayout;
  q: Chambers;
  c: ChamberLayout;
  parts: SolidPart[];
}

/** The stretches of one side of a chamber's wall, each with the heights at which it is open. */
function wallPieces(m: Making, edge: number): { s0: number; s1: number; open: { y0: number; y1: number; way: number }[] }[] {
  const { c, q } = m;
  const [a, b] = [c.outline[edge]!, c.outline[(edge + 1) % c.outline.length]!];
  const long = Math.hypot(b.x - a.x, b.z - a.z);
  const cuts: { s0: number; s1: number; way: number }[] = [];
  for (const o of c.mouths) {
    const n = c.outline.length;
    if (o.left.edge === o.right.edge && o.left.s <= o.right.s) {
      if (o.left.edge === edge) cuts.push({ s0: o.left.s, s1: o.right.s, way: o.way });
      continue;
    }
    for (let i = o.left.edge, guard = 0; guard <= n; guard++, i = (i + 1) % n) {
      if (i === edge) cuts.push({ s0: guard ? 0 : o.left.s, s1: i === o.right.edge ? o.right.s : long, way: o.way });
      if (i === o.right.edge && guard) break;
    }
  }
  const at = [0, long, ...cuts.flatMap((k) => [k.s0, k.s1])].sort((p, q2) => p - q2);
  const out: ReturnType<typeof wallPieces> = [];
  for (let i = 1; i < at.length; i++) {
    const [s0, s1] = [at[i - 1]!, at[i]!];
    if (s1 - s0 < 1e-4) continue;
    const open = cuts.filter((k) => k.s0 < s1 - 1e-5 && k.s1 > s0 + 1e-5).map((k) => ({ y0: q.ways[k.way]!.sill, y1: q.ways[k.way]!.sill + q.ways[k.way]!.high, way: k.way })).sort((p, r) => p.y0 - r.y0);
    out.push({ s0, s1, open });
  }
  return out;
}

/** The faces of a chamber's walls and of its ways' jambs: what the solid behind any of them is measured by. */
function facesOf(m: Making): { walls: (Face & { edge: number; what: SolidWhat; way?: number; first: boolean; last: boolean })[]; jambs: (Face & { way: number })[] } {
  const { c, q } = m;
  const walls: ReturnType<typeof facesOf>['walls'] = [];
  const n = c.outline.length;
  for (let edge = 0; edge < n; edge++) {
    const [a, b] = [c.outline[edge]!, c.outline[(edge + 1) % n]!];
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    if (long < 1e-4) continue;
    const [dx, dz] = [(b.x - a.x) / long, (b.z - a.z) / long];
    const at = (s: number): XZ => ({ x: a.x + dx * s, z: a.z + dz * s });
    for (const p of wallPieces(m, edge)) {
      const [pa, pb] = [at(p.s0), at(p.s1)];
      let foot = c.floor;
      let top = -Infinity;
      for (let i = 0; i <= 4; i++) {
        const w = at(p.s0 + ((p.s1 - p.s0) * i) / 4);
        const [x, z] = [w.x - dz * 0.03, w.z + dx * 0.03];
        top = Math.max(top, c.open ? c.top : roofAt(c, x, z));
        for (const h of c.pits) if (h.region.some((r) => inside(r.outer, w.x - dz * 0.2, w.z + dx * 0.2))) foot = Math.min(foot, h.floor);
      }
      if (!Number.isFinite(top)) top = c.top;
      const [y0, y1] = [foot - 0.4, top + (c.open ? 0 : 0.35)];
      const ends = { first: p.s0 < 1e-4, last: p.s1 > long - 1e-4 };
      let from = y0;
      for (const o of p.open) {
        if (o.y0 > from) walls.push({ a: pa, b: pb, y0: from, y1: Math.min(o.y0, y1), edge, what: 'sill', way: o.way, ...ends });
        from = Math.max(from, o.y1);
      }
      if (from < y1) walls.push({ a: pa, b: pb, y0: from, y1, edge, what: p.open.length ? 'lintel' : 'wall', ...(p.open.length && { way: p.open[p.open.length - 1]!.way }), ...ends });
    }
  }
  const jambs = c.mouths.flatMap((o) => {
    const w = q.ways[o.way]!;
    const [[la, lb], [ra, rb]] = w.jambs;
    const y = { y0: w.sill - 0.4, y1: w.sill + w.high + 0.05, way: w.index };
    return [{ a: la, b: lb, ...y }, { a: rb, b: ra, ...y }];
  });
  return { walls, jambs };
}

function walls(m: Making): void {
  const { c, q } = m;
  const { walls: faces, jambs } = facesOf(m);
  const others: Face[] = [...faces, ...jambs];
  for (const f of faces) {
    const ends = [f.first ? past(c.outline, f.edge, THICK) : 0, f.last ? past(c.outline, (f.edge + 1) % c.outline.length, THICK) : 0] as const;
    const way = f.way === undefined ? {} : { way: f.way };
    if (f.what !== 'sill') {
      for (const k of behind(f, THICK, others, ends)) m.parts.push({ what: f.what, room: c.index, ...way, collider: k });
      continue;
    }
    const w = q.ways[f.way!]!;
    const mid = { x: (f.a.x + f.b.x) / 2, z: (f.a.z + f.b.z) / 2 };
    const [ox, oz] = [f.b.z - f.a.z, f.a.x - f.b.x].map((v) => v / (Math.hypot(f.b.x - f.a.x, f.b.z - f.a.z) || 1)) as [number, number];
    const [x, z] = [mid.x - ox * 0.15, mid.z - oz * 0.15];
    const before = highest(floorsIn(c, x, z), w.sill);
    const stepped = w.walked && (liftStops(c, x, z, w.sill) || (!Number.isNaN(before) && Math.abs(w.sill - before) <= CHAMBER.step + 1e-6)); // (before a lift's stop its gate holds whoever comes while the car is away)
    const top = stepped ? f.y1 - CHAMBER.step - 0.01 : f.y1 - HAIR;
    if (top > f.y0) for (const k of behind({ ...f, y1: top }, THICK, others, ends)) m.parts.push({ what: 'sill', room: c.index, ...way, collider: k });
    if (stepped) for (const k of behind({ ...f, y0: Math.max(f.y0, top), y1: f.y1 - 0.005 }, THICK, others, ends, { under: true })) m.parts.push({ what: 'sill', room: c.index, ...way, collider: k });
    else if (w.walked) m.parts.push({ what: 'stop', room: c.index, ...way, collider: stopAt(f.a, f.b, w.sill, w.sill, true) }); // a mouth with no floor before it holds the foes within the way
  }
}

/** The unseen stop of an open edge: just outside it, its front to its floor, which lies on the right hand of a → b (`left`: on the left). */
function stopAt(a: XZ, b: XZ, ya: number, yb: number, left = false): OrientedBoxCollider {
  const long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const by = left ? -1 : 1;
  const [ix, iz] = [(-(b.z - a.z) / long) * by, ((b.x - a.x) / long) * by]; // toward the floor
  const t = CHAMBER.edge.thick / 2;
  return box((a.x + b.x) / 2 - ix * t, (a.z + b.z) / 2 - iz * t, long / 2, t, ix, iz, Math.min(ya, yb) - 0.05, Math.max(ya, yb) + CHAMBER.edge.high, { edge: true, side: true });
}

/** A passage: its two sides, its head with what its curve takes out of the corners, and whatever keeps a body out of it. */
function wayParts(m: { d: DungeonLayout; q: Chambers; parts: SolidPart[]; shutters: Shutter[] }, w: WayLayout, faces: readonly Face[]): void {
  const { a, b } = w;
  const put = (what: SolidWhat, collider: OrientedBoxCollider): void => void m.parts.push({ what, room: a.index, way: w.index, collider });
  if (w.kind === 'hatch') return hatch(m, w);
  const right = { x: -w.out.z, z: w.out.x };
  const half = w.wide / 2;
  const [[la, lb], [ra, rb]] = w.jambs;
  const y1 = w.sill + w.high;
  const feet = w.walked ? 0 : 0.4;
  for (const f of [{ a: la, b: lb }, { a: rb, b: ra }]) for (const k of behind({ ...f, y0: w.sill - 0.4 - feet, y1: y1 + 0.05 }, THICK, faces)) put('jamb', k);
  const t = (p: XZ): number => (p.x - w.x) * w.out.x + (p.z - w.z) * w.out.z;
  const [from, to] = [Math.max(t(la), t(ra)), Math.min(t(lb), t(rb))]; // the whole breadth of it, clear of both chambers
  const long = Math.max(0.1, to - from);
  const mid = (from + to) / 2;
  const at = (s: number, u: number): XZ => ({ x: w.x + w.out.x * s + right.x * u, z: w.z + w.out.z * s + right.z * u });
  put('head', box(at(mid, 0).x, at(mid, 0).z, half + 0.1, long / 2, w.out.x, w.out.z, y1, y1 + 0.4));
  const rise = w.head === 'trapezoid' ? w.high : riseOf(w.head, w.wide, w.high);
  const cuts = rise > 0 ? Math.max(3, Math.min(10, Math.ceil(rise / 0.3))) : 0;
  for (let i = 0; i < cuts; i++) { // (never lower than the curve is: a head in the air is not struck by the stone beside it)
    const [h0, h1] = [w.high - rise + (rise * i) / cuts, w.high - rise + (rise * (i + 1)) / cuts];
    const open = halfAt(w.head, w.wide, w.high, h0);
    if (half - open < 0.03) continue;
    for (const by of [-1, 1]) {
      const p = at(mid, (by * (half + open)) / 2);
      put('head', box(p.x, p.z, (half - open) / 2, long / 2, w.out.x, w.out.z, w.sill + h0, w.sill + h1));
    }
  }
  if (!w.walked) {
    const o = at(mid, 0);
    let bars = w.sill;
    if (w.kind === 'balcony') { // the breast wall it is seen over, a rail's height over the floor one stands on
      const m0 = w.mouths[0];
      const f = floorAt(m.d, m0.x - m0.out.x * 0.3, m0.z - m0.out.z * 0.3, w.sill);
      bars = Math.min(y1 - 0.3, Math.max(w.sill, (f ?? w.sill) + 1.05));
      if (bars > w.sill + 0.02) put('parapet', box(o.x, o.z, half, Math.min(0.2, long / 2), w.out.x, w.out.z, w.sill, bars));
    }
    put('bars', box(o.x, o.z, half, 0.1, w.out.x, w.out.z, bars, y1, { sheer: true, lightPass: true }));
    return;
  }
  const seal = w.def.hidden ? 'hidden' : w.kind === 'shortcut' ? 'shortcut' : w.def.leaf ? 'leaf' : null;
  if (seal) m.shutters.push({ what: seal, room: a.index, way: w.index, collider: box(at(mid, 0).x, at(mid, 0).z, half, Math.min(0.15, long / 2), w.out.x, w.out.z, w.sill - 0.1, y1) });
  if (w.drop > 0 && b) {
    const k = w.mouths[1]!.line; // (b's wall runs with b on its right: the way's floor is on the left)
    for (let i = 1; i < k.length; i++) put('stop', stopAt(k[i - 1]!, k[i]!, w.sill, w.sill, true));
  }
}

/** The well of a hatch, from the floor it is cut in to the roof it comes through. */
function hatch(m: { parts: SolidPart[]; shutters: Shutter[] }, w: WayLayout): void {
  const p = w.throat;
  for (let i = 0; i < p.length; i++) {
    const [a, b] = [p[i]!, p[(i + 1) % p.length]!];
    for (const k of behind({ a, b, y0: w.sill - w.long, y1: w.sill - HAIR }, 0.4, [], [0.4, 0.4])) m.parts.push({ what: 'jamb', room: w.a.index, way: w.index, collider: k });
  }
  const seal = w.def.hidden ? 'hidden' : w.def.leaf ? 'leaf' : null;
  const f = w.a.chamber!.frame;
  if (seal) m.shutters.push({ what: seal, room: w.a.index, way: w.index, collider: box(w.x, w.z, w.wide / 2, (w.def.long ?? w.wide) / 2, f.sin, -f.cos, w.sill - 0.2, w.sill - HAIR) });
}

/** An edge of a deck, a stair or a pit: its rail, its stop, and the side beneath it. `down(e)` is where its solid side ends, below. */
function edgeParts(m: Making, edges: readonly DeckEdge[], deck: number, others: readonly Face[], down: (e: DeckEdge) => number): void {
  const { c, parts } = m;
  for (const e of edges) {
    if ((e.is === 'wall' || e.is === 'join') && e.drop <= CHAMBER.step) continue;
    const long = Math.hypot(e.b.x - e.a.x, e.b.z - e.a.z);
    if (long < 1e-3) continue;
    const [dx, dz] = [(e.b.x - e.a.x) / long, (e.b.z - e.a.z) / long];
    const n = Math.abs(e.yb - e.ya) < 0.02 ? 1 : Math.max(1, Math.ceil(long / 0.5));
    for (let i = 0; i < n; i++) { // (a slope's rail goes up by pieces)
      const [s0, s1] = [(long * i) / n, (long * (i + 1)) / n];
      const [a, b] = [{ x: e.a.x + dx * s0, z: e.a.z + dz * s0 }, { x: e.a.x + dx * s1, z: e.a.z + dz * s1 }];
      const [ya, yb] = [e.ya + ((e.yb - e.ya) * i) / n, e.ya + ((e.yb - e.ya) * (i + 1)) / n];
      const low = Math.min(ya, yb);
      if (e.is === 'rail') {
        const r = RAILS[e.rail!];
        const t = r.thick / 2;
        parts.push({ what: 'rail', room: c.index, deck, collider: box((a.x + b.x) / 2 - dz * t, (a.z + b.z) / 2 + dx * t, (s1 - s0) / 2, t, dz, -dx, low - 0.02, Math.max(ya, yb) + r.high, r.solid ? {} : { sheer: true, lightPass: true }) });
      } else if (e.is === 'open') parts.push({ what: 'stop', room: c.index, deck, collider: stopAt(a, b, ya, yb) });
      const foot = down({ ...e, a, b, ya, yb });
      if (e.drop > CHAMBER.step && low - HAIR - foot > 0.02) for (const k of behind({ a: b, b: a, y0: foot, y1: low - HAIR }, 0.25, others, [0, 0], { side: true })) parts.push({ what: 'face', room: c.index, deck, collider: k });
    }
  }
}

/** The edges of a flat deck as faces of its solid, for how thick it is behind any of them. */
const asFaces = (s: Surface): Face[] => s.region.flatMap((r) => [r.outer, ...r.holes.map((h) => [...h].reverse())]).flatMap((p) => p.map((a, i): Face => ({ a: p[(i + 1) % p.length]!, b: a, y0: s.y0 - 50, y1: s.y0 })));

function deckParts(m: Making): void {
  const { c, parts } = m;
  for (const k of c.decks) {
    const s = k.surface;
    if (!s) continue;
    const put = (what: SolidWhat, collider: Collider): void => void parts.push({ what, room: c.index, deck: k.index, collider });
    if (s.climb) {
      const { x, z, dx, dz, long } = s.climb;
      const wide = (k.def as { wide: number }).wide / 2;
      const n = Math.max(1, Math.ceil(long / 0.5));
      for (let i = 0; i < n; i++) {
        const [t0, t1] = [(long * i) / n, (long * (i + 1)) / n];
        const [ya, yb] = [s.y0 + ((s.y1 - s.y0) * t0) / long, s.y0 + ((s.y1 - s.y0) * t1) / long];
        const t = (t0 + t1) / 2;
        const shut = t <= (s.closed ?? 0);
        put('stair', box(x + dx * t, z + dz * t, wide, long / n / 2, dx, dz, shut ? s.solid! : ya - s.thick, (ya + yb) / 2 - HAIR, { under: true }));
      }
      const end = Math.min(long, s.closed ?? 0); // (closed to its very head, it has its back to the hollow under the landing)
      if (end > 0) endFace(m, k.index, { x: x + dx * end, z: z + dz * end }, dx, dz, wide, s.solid!, end < long - 0.05 ? s.y0 + ((s.y1 - s.y0) * end) / long - s.thick : s.y1 - CHAMBER.step - HAIR);
      edgeParts(m, k.edges, k.index, [], (e) => {
        const t = ((e.a.x + e.b.x) / 2 - x) * dx + ((e.a.z + e.b.z) / 2 - z) * dz;
        return t <= (s.closed ?? 0) ? s.solid! : Math.min(e.ya, e.yb) - s.thick;
      });
      continue;
    }
    if (s.spiral) {
      const p = s.spiral;
      const whole = Math.abs(p.sweep);
      const by = Math.sign(p.sweep);
      const n = Math.max(2, Math.ceil(whole / 0.27));
      const [rm, hr] = [(p.r0 + p.r1) / 2, (p.r1 - p.r0) / 2];
      const place = (r: number, t: number): XZ => ({ x: p.x + r * Math.sin(p.from + by * t), z: p.z - r * Math.cos(p.from + by * t) });
      for (let i = 0; i < n; i++) {
        const [t0, t1] = [(whole * i) / n, (whole * (i + 1)) / n];
        const t = (t0 + t1) / 2;
        const o = place(rm, t);
        const [ya, yb] = [s.y0 + ((s.y1 - s.y0) * t0) / whole, s.y0 + ((s.y1 - s.y0) * t1) / whole];
        const shut = t <= (s.closed ?? 0);
        put('stair', box(o.x, o.z, p.r1 * Math.tan((t1 - t0) / 2), hr, (o.x - p.x) / rm, (o.z - p.z) / rm, shut ? s.solid! : ya - s.thick, (ya + yb) / 2 - HAIR, { under: true }));
      }
      const d = k.def as { r0: number; core?: 'newel' | 'open' };
      if (p.r0 > 0.01 && d.core !== 'open' && p.r0 < 0.7) put('newel', { kind: 'cylinder', x: p.x, z: p.z, radius: p.r0, y0: s.y0 - 0.02, y1: s.y1 + 1 });
      const end = Math.min(whole, s.closed ?? 0);
      if (end > 0 && (end < whole - 0.02 || whole < 2 * Math.PI - 0.6)) { // (a whole turn of it that is closed has its end over its own foot)
        const o = place(rm, end);
        const a = p.from + by * end;
        endFace(m, k.index, o, Math.cos(a) * by, Math.sin(a) * by, hr, s.solid!, end < whole - 0.02 ? s.y0 + ((s.y1 - s.y0) * end) / whole - s.thick : s.y1 - CHAMBER.step - HAIR);
      }
      const shut = Math.max(0, s.closed ?? 0);
      const full = (y: number): boolean => shut > 0 && (s.y1 - s.y0 < 0.02 ? shut >= whole - 0.02 : y <= s.y0 + ((s.y1 - s.y0) * shut) / whole);
      edgeParts(m, k.edges, k.index, [], (e) => (full(Math.min(e.ya, e.yb)) ? s.solid! : Math.min(e.ya, e.yb) - s.thick));
      continue;
    }
    const f = alongLongest(s.region, c.frame);
    for (const q of strips(s.region, f, 2.5, 12, 0.12)) {
      const o = toWorld(f, q.u, q.v);
      put('deck', box(o.x, o.z, q.hu, q.hv, f.sin, -f.cos, s.solid ?? s.y0 - s.thick, s.y0 - HAIR, { under: true }));
    }
    edgeParts(m, k.edges, k.index, asFaces(s), () => s.solid ?? s.y0 - s.thick);
  }
}

/** The end across the closed foot of a stair, looking out under its slab. */
function endFace(m: Making, deck: number, o: XZ, dx: number, dz: number, half: number, y0: number, y1: number): void {
  if (y1 - y0 < 0.05) return;
  m.parts.push({ what: 'face', room: m.c.index, deck, collider: box(o.x - dx * 0.1, o.z - dz * 0.1, half, 0.1, dx, dz, y0, y1, { side: true }) });
}

/** The pits: the walls of a sunk floor, its rails, and the fall of a chasm. */
function pitParts(m: Making): void {
  const { c, parts } = m;
  for (const p of c.pits) {
    if (!p.region.length) continue;
    const solid: Face[] = p.region.flatMap((r) => r.outer.map((a, i): Face => ({ a, b: r.outer[(i + 1) % r.outer.length]!, y0: p.floor, y1: c.floor })));
    edgeParts(m, p.edges, -1, solid, () => p.floor - 0.4);
    if (p.def.kind !== 'chasm') continue;
    const ledges = c.surfaces.filter((s) => (s.kind === 'deck' || s.kind === 'flight') && s.y0 < c.floor - 0.6).flatMap((s) => linesOf(s.region));
    const open = without(linesOf(p.region), ledges);
    const f = alongLongest(open, c.frame);
    for (const q of strips(open, f, 3, 20, 0.2)) {
      const o = toWorld(f, q.u, q.v);
      parts.push({ what: 'fall', room: c.index, collider: box(o.x, o.z, q.hu, q.hv, f.sin, -f.cos, p.floor - 0.5, c.floor - 0.55, { fall: true }) });
    }
  }
}

const CORNERS = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

/** What stands in the chamber, and its roof. */
function standing(m: Making): void {
  const { c, parts } = m;
  for (const k of c.columns) parts.push({ what: 'column', room: c.index, collider: { kind: 'cylinder', x: k.x, z: k.z, radius: k.r, y0: k.y0 - 0.02, y1: k.y1, stands: true } });
  for (const s of c.masses) {
    const n = s.outline.length;
    const faces = s.outline.map((a, i): Face => ({ a: s.outline[(i + 1) % n]!, b: a, y0: s.y0 - 0.02, y1: s.y1 }));
    if (n === 4) {
      const [p, q, r] = [s.outline[0]!, s.outline[1]!, s.outline[2]!];
      const [w, l] = [Math.hypot(q.x - p.x, q.z - p.z), Math.hypot(r.x - q.x, r.z - q.z)];
      if (Math.abs((q.x - p.x) * (r.x - q.x) + (q.z - p.z) * (r.z - q.z)) < 1e-6 * w * l) {
        parts.push({ what: 'mass', room: c.index, collider: box((p.x + r.x) / 2, (p.z + r.z) / 2, w / 2, l / 2, (q.z - p.z) / w, (p.x - q.x) / w, s.y0 - 0.02, s.y1) });
        continue;
      }
    }
    for (const f of faces) for (const k of behind(f, THICK, faces)) parts.push({ what: 'mass', room: c.index, collider: k });
  }
  for (const f of c.features) {
    if (!standsOut(f)) continue;
    const [fx, fz] = [Math.sin(f.yaw), Math.cos(f.yaw)];
    parts.push({ what: 'relief', room: c.index, collider: box(f.x + (fx * f.deep) / 2, f.z + (fz * f.deep) / 2, f.wide / 2, f.deep / 2, fx, fz, f.y0, f.y1) });
  }
  if (c.open) return;
  const holes = c.hatches.filter((h) => h.up).map((h) => h.hole);
  const over = without([c.outline], [...holes, ...c.lunettes.map((k) => inset(k.plan, 0.06)[0]?.outer ?? k.plan)]);
  // (a roof that slopes one way is laid in strips across its slope, narrow enough that none hangs a hand below it; one that curves both ways in squares)
  const slope = slopeOf(c.def);
  const f = slope === 'u' ? frameIn(c.frame, [0, 0], 90) : c.frame;
  const curved = !slope && 'rise' in (c.def.roof ?? {});
  const [wide, long] = slope ? [0.45, c.def.roof?.kind === 'follow' && c.def.roof.rise ? 1.5 : 12] : curved ? (c.def.high < 2.6 ? [0.8, 0.8] : [1.5, 1.5]) : [6, 12];
  for (const q of strips(over, f, wide, long, c.lunettes.length ? 0.1 : 0.35)) {
    const o = toWorld(f, q.u, q.v);
    let [low, high] = [Infinity, -Infinity];
    for (const [s, t] of CORNERS) { // (every roof here is lowest at the edge of a piece of it)
      const p = toWorld(f, q.u + q.hu * s, q.v + q.hv * t);
      const h = roofAt(c, p.x, p.z) - c.floor;
      low = Math.min(low, h);
      high = Math.max(high, Number.isFinite(h) ? h : -Infinity);
    }
    if (!Number.isFinite(low)) continue; // (a dome's eye)
    parts.push({ what: 'roof', room: c.index, collider: box(o.x, o.z, q.hu + 0.05, q.hv + 0.05, f.sin, -f.cos, c.floor + low, c.floor + Math.max(low, high) + 0.4) });
  }
  for (const k of c.lunettes) {
    const w = m.q.ways[k.way]!;
    for (const q of strips([{ outer: k.plan, holes: [] }], c.frame, 6, 12, 0.1)) {
      const o = toWorld(c.frame, q.u, q.v);
      parts.push({ what: 'roof', room: c.index, collider: box(o.x, o.z, q.hu, q.hv, c.frame.sin, -c.frame.cos, w.sill + w.high, w.sill + w.high + 0.4) });
    }
  }
}

/** Everything solid of a laid dungeon of chambers. */
export function solidsOf(d: DungeonLayout): Solids {
  const q = d.chambers!;
  const parts: SolidPart[] = [];
  const shutters: Shutter[] = [];
  const all: Face[][] = q.list.map((c) => {
    const m: Making = { d, q, c, parts };
    walls(m);
    deckParts(m);
    pitParts(m);
    standing(m);
    for (const l of c.lifts) for (const y of new Set(l.stops)) gates(q, c, l, y, shutters);
    return facesOf(m).walls;
  });
  for (const w of q.ways) wayParts({ d, q, parts, shutters }, w, [...all[w.a.index]!, ...(w.b ? all[w.b.index]! : [])]);
  return { parts, shutters };
}

/** A lift's gates at one of its stops: across each side of its car beyond which there is a floor to step on to. */
function gates(q: Chambers, c: ChamberLayout, l: ChamberLayout['lifts'][number], y: number, out: Shutter[]): void {
  l.floor.forEach((a, i) => {
    const b = l.floor[(i + 1) % l.floor.length]!;
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    if (long < 0.05) return;
    const [nx, nz] = [(b.z - a.z) / long, (a.x - b.x) / long];
    const level = [0.25, 0.5, 0.75].some((s) => [0.1, 0.45].some((o) => {
      const [x, z] = [a.x + (b.x - a.x) * s + nx * o, a.z + (b.z - a.z) * s + nz * o];
      return floorsIn(c, x, z).some((f) => Math.abs(f - y) <= CHAMBER.step) || c.mouths.some((k) => Math.abs(q.ways[k.way]!.sill - y) <= CHAMBER.step && inThroat(q.ways[k.way]!, x, z));
    }));
    if (level) out.push({ what: 'gate', room: c.index, lift: l.id, stop: y, collider: box((a.x + b.x) / 2, (a.z + b.z) / 2, long / 2, 0.05, nx, nz, y, y + 2.2, { sheer: true, lightPass: true }) });
  });
}

/** A world to stand in made of a layout's solids alone, as a test or a tool walks it: its ground the layout's floors, its colliders found by squares. `shut`: with every door shut. */
export function worldOf(d: DungeonLayout, s: Solids, shut = false): CollisionWorld {
  const size = 4;
  const cells = new Map<number, Collider[]>();
  const key = (i: number, j: number): number => (i + 4096) * 8192 + (j + 4096);
  const all = [...s.parts.map((p) => p.collider), ...(shut ? s.shutters.map((p) => p.collider) : [])];
  const order = new Map(all.map((c, i) => [c, i]));
  for (const c of all) {
    const b = colliderBounds(c);
    for (let i = Math.floor(b.x0 / size); i <= Math.floor(b.x1 / size); i++) for (let j = Math.floor(b.z0 / size); j <= Math.floor(b.z1 / size); j++) {
      const k = key(i, j);
      const at = cells.get(k);
      if (at) at.push(c);
      else cells.set(k, [c]);
    }
  }
  return {
    colliders: [],
    off: new Set(),
    ground: ((x: number, z: number, y = d.base) => floorAt(d, x, z, y) ?? -1e3) as CollisionWorld['ground'],
    near(x0, z0, x1, z1) {
      const [i0, j0, i1, j1] = [Math.floor(x0 / size), Math.floor(z0 / size), Math.floor(x1 / size), Math.floor(z1 / size)];
      if (i0 === i1 && j0 === j1) return cells.get(key(i0, j0)) ?? [];
      const some = new Set<Collider>();
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const c of cells.get(key(i, j)) ?? []) some.add(c);
      return [...some].sort((p, q) => order.get(p)! - order.get(q)!);
    },
    contain: () => undefined,
  };
}
