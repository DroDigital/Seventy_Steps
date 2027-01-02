/**
 * The outlines of heads: what an arch's soffit is drawn on. A head is asked for by its clear breadth and height and by how far outside that the line is wanted (`off`): the
 * orders of an arch are struck from the same centres, so each is the same curve farther out. Points run from the left foot up, over, and down to the right foot, as (x, y)
 * with the middle of the threshold at the origin.
 */

import { lerp, noise2, type V2 } from './mesh';

export type HeadKind = 'flat' | 'round' | 'segment' | 'pointed' | 'lancet' | 'equilateral' | 'fourcentred' | 'ogee' | 'trapezoid' | 'corbelled' | 'slab' | 'broken' | 'horseshoe';

export interface Head {
  kind: HeadKind;
  wide: number; // clear, at the foot
  high: number; // clear, to the crown
  rise?: number; // from the springing to the crown, where the form leaves it open (a segment, a pointed arch, a corbelled one)
  lean?: number; // a trapezoid's: how much narrower it is at the head than at the foot, in all (0.18 of its breadth)
  sill?: number; // metres its foot stands over the origin
  seed?: number;
}

/** An arc's points, from angle a to b about a centre. */
export function arc(cx: number, cy: number, r: number, a: number, b: number, n: number): V2[] {
  const out: V2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = lerp(a, b, i / n);
    out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
  }
  return out;
}

const PI = Math.PI;

/** Where a head's arch leaves its jambs, metres over the origin. */
export function springOf(h: Head): number {
  return (h.sill ?? 0) + h.high - riseOf(h);
}

/** From the springing to the crown. */
export function riseOf(h: Head): number {
  const w = h.wide;
  const most = h.high * 0.92;
  switch (h.kind) {
    case 'round': return Math.min(most, w / 2);
    case 'horseshoe': return Math.min(most, w * 0.62);
    case 'segment': return Math.min(most, h.rise ?? w * 0.22);
    case 'pointed': return Math.min(most, h.rise ?? w * 0.78);
    case 'lancet': return Math.min(most, h.rise ?? w * 1.15);
    case 'equilateral': return Math.min(most, w * (Math.sqrt(3) / 2));
    case 'fourcentred': return Math.min(most, h.rise ?? w * 0.32);
    case 'ogee': return Math.min(most, h.rise ?? w * 0.95);
    case 'corbelled': return Math.min(most, h.rise ?? w * 1.1);
    default: return 0;
  }
}

/** The arch alone, from its left springing to its right, `off` metres outside its clear line; `n` stretches to each half. */
export function archLine(h: Head, off = 0, n = 10): V2[] {
  const [a, spring] = [h.wide / 2, springOf(h)];
  const rise = riseOf(h);
  const mirror = (left: V2[]): V2[] => [...left, ...left.slice(0, -1).reverse().map(([x, y]): V2 => [-x, y])];
  switch (h.kind) {
    case 'round': {
      if (rise < a - 1e-6) return segment(a, spring, rise, off, n);
      return mirror(arc(0, spring, a + off, PI, PI / 2, n));
    }
    case 'horseshoe': {
      const r = (a * a + rise ** 2) / (2 * rise);
      const cy = spring + rise - r;
      const start = Math.atan2(spring - cy, -a);
      return mirror(arc(0, cy, r + off, start < 0 ? start + 2 * PI : start, PI / 2, n));
    }
    case 'segment': return segment(a, spring, rise, off, n);
    case 'pointed':
    case 'lancet':
    case 'equilateral': {
      // Each half is struck from a centre on the springing line: at r - a to the other side of the middle.
      const r = (a * a + rise * rise) / (2 * a);
      const cx = r - a;
      const R = r + off;
      return mirror(arc(cx, spring, R, PI, PI - Math.acos(Math.min(1, cx / R)), n));
    }
    case 'fourcentred': {
      // A quick curve at the springing, r a sixth of the span, and a slow one to the point.
      const r1 = Math.min(rise * 0.72, a * 0.4);
      const c1: V2 = [-a + r1, spring];
      // The slow arc passes through the crown and touches the quick one where that has turned `t`.
      let [lo, hi] = [0.2, PI / 2 - 0.05];
      const centre = (t: number): { x: number; y: number; r: number } => {
        const d: V2 = [Math.cos(PI - t), Math.sin(PI - t)];
        const p: V2 = [c1[0] + d[0] * r1, c1[1] + d[1] * r1];
        // the centre lies on the line through c1 and p, as far from p as from the crown
        const q: V2 = [p[0] - 0, p[1] - (spring + rise)];
        const l = (q[0] * q[0] + q[1] * q[1]) / (2 * (q[0] * d[0] + q[1] * d[1]));
        return { x: p[0] - d[0] * l, y: p[1] - d[1] * l, r: l };
      };
      for (let i = 0; i < 40; i++) {
        const t = (lo + hi) / 2;
        const c = centre(t);
        const down = Math.atan2(spring + rise - c.y, -c.x); // the way from its centre to the crown
        if (c.r > 0 && down > PI * 0.36 && down < PI * 0.62) lo = t;
        else hi = t;
      }
      const t = Math.max(0.6, lo * 0.96);
      const c = centre(t);
      const left = arc(c1[0], c1[1], r1 + off, PI, PI - t, Math.max(3, Math.round(n * 0.45)));
      const top = Math.atan2(Math.sqrt(Math.max(0, (c.r + off) ** 2 - c.x * c.x)), -c.x);
      return mirror([...left.slice(0, -1), ...arc(c.x, c.y, c.r + off, PI - t, top, n)]);
    }
    case 'ogee': {
      const lower = arc(0, spring, a + off, PI, PI - 0.95, Math.ceil(n * 0.6));
      const end = lower[lower.length - 1];
      const top: V2 = [0, spring + rise + off * 1.6];
      const upper: V2[] = [];
      for (let i = 1; i <= Math.ceil(n * 0.6); i++) {
        const t = i / Math.ceil(n * 0.6);
        upper.push([lerp(end[0], top[0], t), end[1] + (top[1] - end[1]) * (0.55 * t + 0.45 * t * t * t)]);
      }
      return mirror([...lower, ...upper]);
    }
    case 'corbelled': {
      // Courses each a little farther in than the one under it.
      const k = Math.max(3, Math.round(rise / 0.34));
      const left: V2[] = [];
      const top = Math.max(0.12, a * 0.16);
      for (let i = 0; i < k; i++) {
        const x = lerp(a, top, (i + 0.35) / (k - 0.65));
        left.push([-x - off, spring + (rise * i) / k], [-x - off, spring + (rise * (i + 1)) / k]);
      }
      const crown = spring + rise + off;
      left[left.length - 1] = [left[left.length - 1][0], crown];
      return mirror([[-a - off, spring], ...left, [0, crown]]);
    }
    case 'trapezoid': {
      const top = a - (h.lean ?? h.wide * 0.18) / 2;
      const y = (h.sill ?? 0) + h.high;
      const l = Math.hypot(a - top, h.high);
      const slant = off * (l / h.high) - (off * (a - top)) / h.high; // where the leaning line, `off` out, meets the lintel's
      return [[-top - slant, y + off], [top + slant, y + off]];
    }
    default: return [[-a - off, spring + off], [a + off, spring + off]];
  }
}

function segment(a: number, spring: number, rise: number, off: number, n: number): V2[] {
  const r = (a * a + rise * rise) / (2 * rise);
  const cy = spring + rise - r;
  const t = Math.atan2(spring - cy, -a);
  const from = t < 0 ? t + 2 * PI : t;
  const left = arc(0, cy, r + off, from, PI / 2, n);
  return [...left, ...left.slice(0, -1).reverse().map(([x, y]): V2 => [-x, y])];
}

/** The head of the same form, `by` metres wider to each side and higher: what a passage opens to as it splays. */
export const widen = (h: Head, by: number): Head => (by ? { ...h, wide: h.wide + by * 2, high: h.high + by, rise: riseOf(h) * (1 + (by * 2) / h.wide), lean: h.kind === 'trapezoid' ? (h.lean ?? h.wide * 0.18) * (1 + by / h.high) : h.lean } : h);

/** The whole outline of an opening, feet and all; `foot` metres lower than its sill (a wall is cut a little under the threshold). */
export function headLine(h: Head, off = 0, n = 10, foot = 0): V2[] {
  const sill = (h.sill ?? 0) - foot;
  if (h.kind === 'trapezoid') {
    const top = archLine(h, off, n);
    const out = (h.lean ?? h.wide * 0.18) / 2 / h.high; // how much it widens to a metre down
    const x = top[1][0] + out * (top[1][1] - sill);
    return [[-x, sill], ...top, [x, sill]];
  }
  if (h.kind === 'broken') return ragged(h, off, sill);
  const top = archLine(h, off, n);
  const [l, q] = [top[0], top[top.length - 1]];
  // A segment's or a four-centred arch's line farther out does not begin over the jamb's: the skewback is cut to it.
  const x = h.wide / 2 + off;
  const pts: V2[] = [[-x, sill]];
  if (Math.abs(l[0] + x) > 1e-4) pts.push([-x, Math.min(l[1], springOf(h))]);
  return [...pts, ...top, ...(Math.abs(q[0] - x) > 1e-4 ? [[x, Math.min(q[1], springOf(h))] as V2] : []), [x, sill]];
}

/** A hole broken through a wall: no straight line in it, but its stones' edges. */
function ragged(h: Head, off: number, sill: number): V2[] {
  const [a, seed] = [h.wide / 2, h.seed ?? 3];
  const out: V2[] = [];
  const y0 = h.sill ?? 0;
  const n = Math.max(4, Math.round(h.high / 0.42));
  const bite = (i: number, k: number): number => noise2(i * 1.37, k * 9.1, seed, 1) * 0.42 + off;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const in0 = a * (t < 0.6 ? 1 : 1 - ((t - 0.6) / 0.4) ** 2 * 0.62);
    const y = y0 + h.high * t * 0.94;
    out.push([-in0 - bite(i, 1), i ? y : sill]);
    if (i < n) out.push([-in0 - bite(i, 1) + 0.02, y0 + h.high * ((i + 1) / n) * 0.94 - 0.03]);
  }
  const right: V2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const in0 = a * (t < 0.55 ? 1 : 1 - ((t - 0.55) / 0.45) ** 2 * 0.7);
    const y = y0 + h.high * t * 0.97;
    right.push([in0 + bite(i, 2), i ? y : sill]);
    if (i < n) right.push([in0 + bite(i, 2) - 0.02, y0 + h.high * ((i + 1) / n) * 0.97 - 0.03]);
  }
  // Its crown: the undersides of whatever stones still span it.
  const crown: V2[] = [];
  const m = Math.max(3, Math.round(h.wide / 0.45));
  const [from, to] = [out[out.length - 1], right[right.length - 1]];
  for (let i = 1; i < m; i++) {
    const x = lerp(from[0], to[0], (i + (noise2(i * 2.3, 4.4, seed, 1) - 0.5) * 0.5) / m);
    const y = y0 + h.high + off - (Math.abs(i / m - 0.45) * 0.5 - 0.14) * h.wide * 0.5 + (noise2(i * 3.7, 1.7, seed, 1) - 0.5) * 0.16;
    crown.push([x - 0.05, y], [x + 0.05, y + (noise2(i * 5.1, 8.7, seed, 1) - 0.5) * 0.2]);
  }
  return [...out, ...crown, ...right.reverse()];
}

/** The length of a line. */
export const lineLength = (p: readonly V2[]): number => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);

/** The point `s` metres along a line, and the way it goes there. */
export function alongLine(p: readonly V2[], s: number): { at: V2; d: V2 } {
  let left = s;
  for (let i = 0; i + 1 < p.length; i++) {
    const [dx, dy] = [p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]];
    const l = Math.hypot(dx, dy);
    if (left <= l || i + 2 === p.length) return { at: [p[i][0] + (dx * left) / l, p[i][1] + (dy * left) / l], d: [dx / l, dy / l] };
    left -= l;
  }
  return { at: p[0], d: [1, 0] };
}
