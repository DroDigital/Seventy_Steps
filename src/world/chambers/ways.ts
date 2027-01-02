/**
 * How a way goes through the solid between two chambers (2026-12-31, docs/CHAMBERS.md §2 `WayDef`). The hard part is that the two walls need not be parallel, nor straight:
 * a doorway from a round tower into a slanting hall, an arch four metres broad in a wall of many short sides, a hole gnawed into a cave.
 *
 * **One straight passage, cut by both walls.** A way has an axis: the line through `at` along which one walks. Each wall says which way it faces where the axis leaves it (its
 * *facing*: square to the line between the places half the opening's breadth to either side, so that a wall of short sides faces as the curve does, not as the one short side
 * that happens to be there; a true corner ends that measure). The axis halves the difference between the two facings, so that a way between parallel walls is square to
 * both, and between walls askew leans the least from each. The passage's sides, its **jambs**, are parallel to the axis, half the breadth to either side; each runs until it
 * meets the wall's line. So the plan of the passage, its **throat**, is bounded by the jambs and by the *walls' own lines* across the two openings, however many
 * sides those have: the floors of chamber, passage and chamber meet edge to edge with no gap and no overlap, and so do the walls' faces and the jambs.
 *
 * Its floor is flat at the sill and its head is as high over the sill all the way, whatever the two chambers' floors do. A way to the open air goes through the wall's outer
 * thickness and ends square.
 *
 * A **hatch** goes down through a floor: its throat is a well, drawn in the upper chamber's frame. Pure: no Three.js.
 */

import type { XZ } from '../../core/geom';
import { CHAMBER, type HeadForm } from '../../data/chambers';
import { inside, nearestOn, wayOut, wound, type Poly } from './outline';
import type { Mouth } from './types';

/** A passage found, but for its heights. */
export interface Passage {
  wide: number;
  x: number;
  z: number;
  out: XZ;
  long: number;
  throat: Poly;
  jambs: readonly [readonly [XZ, XZ], readonly [XZ, XZ]];
  mouths: readonly [Omit<Mouth, 'way' | 'room'>, Omit<Mouth, 'way' | 'room'> | null];
}

const unit = (x: number, z: number): XZ => {
  const l = Math.hypot(x, z) || 1;
  return { x: x / l, z: z / l };
};
const DEEP = 5; // metres that the wall's line may stand forward or back within an opening: a star's point does
const SHARP = Math.cos((35 * Math.PI) / 180); // two sides that turn more than this are a corner, not a curve

/** The place `far` metres along a wall from a place on it (clockwise, or against it if `far` is under 0), stopping at a true corner. */
function along(p: Poly, edge: number, s: number, far: number): XZ {
  const n = p.length;
  const by = far < 0 ? -1 : 1;
  let [i, left] = [edge, Math.abs(far)];
  let at = s;
  for (let guard = 0; guard <= n; guard++) {
    const [a, b] = [p[i]!, p[(i + 1) % n]!];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    const room = by > 0 ? l - at : at;
    const t = at + by * Math.min(room, left);
    if (room >= left) return { x: a.x + ((b.x - a.x) * t) / l, z: a.z + ((b.z - a.z) * t) / l };
    left -= room;
    const j = (i + by + n) % n;
    const [m, o] = [wayOut(p, i), wayOut(p, j)];
    if (m.x * o.x + m.z * o.z < SHARP) return by > 0 ? b : a;
    i = j;
    const next = p[(i + 1) % n]!;
    at = by > 0 ? 0 : Math.hypot(next.x - p[i]!.x, next.z - p[i]!.z);
  }
  return p[i]!;
}

/** Which way a wall faces (out of its chamber) about the place on it nearest to `at`, over a breadth of `wide`. */
export function facing(p: Poly, at: XZ, wide: number): XZ {
  const on = nearestOn(p, at.x, at.z);
  if (on.d > 0.05 && !inside(p, at.x, at.z)) { // at the very point of a corner (a star's, a prow's) it faces as the corner points
    const edge = p[(on.edge + 1) % p.length]!;
    const s = Math.hypot(on.x - p[on.edge]!.x, on.z - p[on.edge]!.z);
    const turn = s < 0.02 ? on.edge : Math.hypot(on.x - edge.x, on.z - edge.z) < 0.02 ? (on.edge + 1) % p.length : -1;
    if (turn >= 0) {
      const [m, o] = [wayOut(p, (turn + p.length - 1) % p.length), wayOut(p, turn)];
      if (m.x * o.x + m.z * o.z < SHARP) return unit(m.x + o.x, m.z + o.z);
    }
  }
  const [a, b] = [along(p, on.edge, on.s, -wide / 2), along(p, on.edge, on.s, wide / 2)];
  return Math.hypot(b.x - a.x, b.z - a.z) < 1e-6 ? wayOut(p, on.edge) : unit(b.z - a.z, a.x - b.x);
}

/** Where the line through `from` along `out` leaves the polygon, nearest to `near` metres along it. */
function leaves(p: Poly, from: XZ, out: XZ, near: number): { edge: number; s: number; x: number; z: number; t: number } | null {
  let best: { edge: number; s: number; x: number; z: number; t: number } | null = null;
  for (let i = 0; i < p.length; i++) {
    const [a, b] = [p[i]!, p[(i + 1) % p.length]!];
    const [ex, ez] = [b.x - a.x, b.z - a.z];
    const k = out.x * ez - out.z * ex; // how squarely the line goes out through this side, times its length
    const l = Math.hypot(ex, ez);
    if (k < 0.2 * l) continue;
    const t = ((a.x - from.x) * ez - (a.z - from.z) * ex) / k;
    const s = ((a.x - from.x) * out.z - (a.z - from.z) * out.x) / k;
    if (s < -1e-9 || s > 1 + 1e-9) continue;
    if (!best || Math.abs(t - near) < Math.abs(best.t - near)) best = { edge: i, s: Math.min(1, Math.max(0, s)) * l, x: from.x + out.x * t, z: from.z + out.z * t, t };
  }
  return best;
}

/** One opening: the wall's line between the two places where the passage's sides leave the chamber. Null where they do not, or the wall turns a corner between them. */
function mouth(p: Poly, at: XZ, out: XZ, half: number, near: number): (Omit<Mouth, 'way' | 'room'> & { t: number; tl: number; tr: number }) | null {
  const right = { x: -out.z, z: out.x };
  const l = leaves(p, { x: at.x - right.x * half, z: at.z - right.z * half }, out, near);
  const r = leaves(p, { x: at.x + right.x * half, z: at.z + right.z * half }, out, near);
  if (!l || !r) return null;
  const line: XZ[] = [{ x: l.x, z: l.z }];
  const n = p.length;
  if (l.edge !== r.edge || l.s > r.s) {
    for (let i = l.edge, guard = 0; guard < n; guard++) {
      i = (i + 1) % n;
      const q = p[i]!;
      const side = (q.x - at.x) * right.x + (q.z - at.z) * right.z;
      if (Math.abs(side) > half + 0.02) return null; // the wall leaves the opening: it goes round a corner, or the other way about
      if (Math.abs((q.x - at.x) * out.x + (q.z - at.z) * out.z - (l.t + r.t) / 2) > DEEP) return null; // the opening is as broad as a whole arm of the chamber, and the line goes round that
      if (Math.hypot(q.x - line[line.length - 1]!.x, q.z - line[line.length - 1]!.z) > 1e-6) line.push({ x: q.x, z: q.z });
      if (i === r.edge) break;
    }
  }
  if (Math.hypot(r.x - line[line.length - 1]!.x, r.z - line[line.length - 1]!.z) > 1e-6) line.push({ x: r.x, z: r.z });
  const { t: tl, ...left } = l;
  const { t: tr, ...to } = r;
  const middle = leaves(p, at, out, (tl + tr) / 2);
  const t = middle?.t ?? (tl + tr) / 2;
  return { left, right: to, line, out, x: at.x + out.x * t, z: at.z + out.z * t, t, tl, tr };
}

/** The middle of the wall two outlines share: of the longest stretch along which two sides face one another nearest. */
export function sharedWall(a: Poly, b: Poly): XZ {
  let best: { at: XZ; worth: number } | null = null;
  for (let i = 0; i < a.length; i++) {
    const [p, q] = [a[i]!, a[(i + 1) % a.length]!];
    const m = wayOut(a, i);
    const d = unit(q.x - p.x, q.z - p.z);
    const l = Math.hypot(q.x - p.x, q.z - p.z);
    for (let j = 0; j < b.length; j++) {
      const o = wayOut(b, j);
      if (m.x * o.x + m.z * o.z > -0.75) continue;
      const [r, s] = [b[j]!, b[(j + 1) % b.length]!];
      const [t0, t1] = [(r.x - p.x) * d.x + (r.z - p.z) * d.z, (s.x - p.x) * d.x + (s.z - p.z) * d.z];
      const [from, to] = [Math.max(0, Math.min(t0, t1)), Math.min(l, Math.max(t0, t1))];
      if (to - from < 0.05) continue;
      const t = (from + to) / 2;
      const x = { x: p.x + d.x * t, z: p.z + d.z * t };
      const far = (r.x - x.x) * m.x + (r.z - x.z) * m.z;
      if (far < -0.01 || far > CHAMBER.way.longest) continue;
      const worth = Math.min(to - from, 4) - far * 2;
      if (!best || worth > best.worth) best = { at: { x: x.x + (m.x * far) / 2, z: x.z + (m.z * far) / 2 }, worth };
    }
  }
  if (best) return best.at;
  let near = { d: Infinity, x: 0, z: 0 };
  for (const [p, q] of [[a, b], [b, a]] as const) {
    for (const c of p) {
      const on = nearestOn(q, c.x, c.z);
      if (on.d < near.d) near = { d: on.d, x: (c.x + on.x) / 2, z: (c.z + on.z) / 2 };
    }
  }
  return near;
}

const SLIDE = 1.5; // metres along the wall that a way may be moved to fit it

/**
 * The passage of a way between two outlines, or out of one; or in words why there is none. A way drawn a little too near a corner is moved along the wall until it fits, by as little as does:
 * whoever drew it meant a doorway at that end of the wall, not half of one. Where the wall is not broad enough for it at all (the gnawed end of a burrow), it is as broad as the wall lets it be.
 */
export function passage(a: Poly, b: Poly | null, at: XZ, wide: number, outer: number): Passage | string {
  const first = through(a, b, at, wide, outer);
  if (typeof first !== 'string') return first;
  const mine = facing(a, at, wide);
  for (let by = 0.1; by <= SLIDE + 1e-6; by += 0.1) {
    for (const s of [by, -by]) {
      const p = through(a, b, { x: at.x - mine.z * s, z: at.z + mine.x * s }, wide, outer);
      if (typeof p !== 'string') return p;
    }
  }
  for (let w = wide - 0.1; w >= Math.max(CHAMBER.way.leastWide, wide * 0.6); w -= 0.1) {
    const p = through(a, b, at, w, outer);
    if (typeof p !== 'string') return p;
  }
  return first;
}

function through(a: Poly, b: Poly | null, at: XZ, wide: number, outer: number): Passage | string {
  const half = wide / 2;
  const mine = facing(a, at, wide);
  const theirs = b ? facing(b, at, wide) : null;
  const lean = Math.cos((CHAMBER.way.skew * Math.PI) / 180);
  // (each wall may lie `skew` askew to the way, so the two may lie twice that askew to one another)
  if (theirs && -(mine.x * theirs.x + mine.z * theirs.z) < Math.cos((2 * CHAMBER.way.skew * Math.PI) / 180)) return 'the two walls do not face one another there';
  const out = theirs ? unit(mine.x - theirs.x, mine.z - theirs.z) : mine;
  if (out.x * mine.x + out.z * mine.z < lean) return `the walls there lie more than ${CHAMBER.way.skew} degrees askew to the way`;
  const onA = nearestOn(a, at.x, at.z);
  const ma = mouth(a, at, out, half, (onA.x - at.x) * out.x + (onA.z - at.z) * out.z);
  if (!ma) return `an opening ${wide} m broad does not fit in the first one's wall there: it would go round a corner`;
  const right = { x: -out.z, z: out.x };
  const [pl, pr] = [{ x: at.x - right.x * half, z: at.z - right.z * half }, { x: at.x + right.x * half, z: at.z + right.z * half }];
  if (!b) {
    const end = Math.max(0, Math.max(ma.tl, ma.tr, ma.t) + outer);
    const [el, er] = [{ x: pl.x + out.x * end, z: pl.z + out.z * end }, { x: pr.x + out.x * end, z: pr.z + out.z * end }];
    return {
      wide, x: at.x + (out.x * (ma.t + end)) / 2, z: at.z + (out.z * (ma.t + end)) / 2, out, long: end - ma.t,
      throat: wound([...ma.line, er, el]),
      jambs: [[ma.line[0]!, el], [ma.line[ma.line.length - 1]!, er]],
      mouths: [ma, null],
    };
  }
  const back = { x: -out.x, z: -out.z };
  const onB = nearestOn(b, at.x, at.z);
  const mb = mouth(b, at, back, half, (onB.x - at.x) * back.x + (onB.z - at.z) * back.z);
  if (!mb) return `an opening ${wide} m broad does not fit in the second one's wall there: it would go round a corner`;
  const [bl, br] = [mb.line[mb.line.length - 1]!, mb.line[0]!]; // (b's wall runs the other way: its `left` is on the way's right hand)
  const long = -mb.t - ma.t;
  if (-mb.tr < ma.tl - 1e-6 || -mb.tl < ma.tr - 1e-6 || long < -1e-6) return 'the two chambers lie in one another there';
  return {
    wide, x: at.x + (out.x * (ma.t - mb.t)) / 2, z: at.z + (out.z * (ma.t - mb.t)) / 2, out, long,
    throat: wound([...ma.line, ...mb.line]),
    jambs: [[ma.line[0]!, bl], [ma.line[ma.line.length - 1]!, br]],
    mouths: [ma, mb],
  };
}

/**
 * Half the breadth of an opening `up` metres over its sill: its jambs' to where its head springs, and then the head's curve. A pointed head is struck from the two springings, a round one is a
 * half circle, both pressed flat where the opening is too low for them; a trapezoid leans in from its foot by three tenths.
 */
export function halfAt(head: HeadForm, wide: number, high: number, up: number): number {
  const w = wide / 2;
  if (head === 'trapezoid') return w * (1 - (0.3 * Math.min(1, Math.max(0, up / high))));
  const rise = riseOf(head, wide, high);
  if (rise <= 0 || up <= high - rise) return w;
  const p = Math.min(1, (up - (high - rise)) / rise);
  if (head === 'pointed') return w * Math.max(0, Math.sqrt(Math.max(0, 4 - 3 * p * p)) - 1);
  return w * Math.sqrt(1 - p * p);
}

/** How far a head's crown is over its springing. */
export const riseOf = (head: HeadForm, wide: number, high: number): number =>
  head === 'round' ? Math.min(wide / 2, high * 0.6) : head === 'pointed' ? Math.min(wide * 0.866, high * 0.6) : head === 'segment' ? Math.min(wide * 0.18, high * 0.3) : 0;

/** Whether a place on the sheet lies on or near either of two walls, so that a way can be put there. */
export function farFromWalls(a: Poly, b: Poly | null, at: XZ): number {
  if (b) {
    const [p, q] = [nearestOn(a, at.x, at.z), nearestOn(b, at.x, at.z)];
    const solid = !inside(a, at.x, at.z) && !inside(b, at.x, at.z);
    return solid ? 0 : Math.min(p.d, q.d);
  }
  return inside(a, at.x, at.z) ? nearestOn(a, at.x, at.z).d : Math.max(0, nearestOn(a, at.x, at.z).d - CHAMBER.outer - 0.5);
}
