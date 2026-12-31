/**
 * The mason's and joiner's templates: the outline of a moulding as it is cut, seen from its end. x stands out of the wall (or of the arris it is cut on), y goes up it;
 * a profile runs from where it leaves the wall at its foot to where it meets it again at its head, so its face is on the right hand of its line. A curve knows it is one:
 * its points share their light, and where two members meet there is a sharp edge, as the chisel leaves it.
 *
 * The forms are the common ones of the books (Gibbs 1728, Langley 1740, Bloxam, Parker, Viollet-le-Duc), at the sizes they had; every one can be asked for in another.
 */

import { clamp, lerp, smooth, type V2 } from './mesh';

export interface Knot {
  x: number;
  y: number;
  soft: boolean; // the light runs over it: a point within a curve
}
export interface Profile {
  knots: readonly Knot[];
  closed: boolean; // seen all round: a shaft, a handrail, a rib that hangs free
}

/** Draws a profile member by member. */
export class Pen {
  readonly knots: Knot[] = [];
  private readonly fine: number;

  constructor(x: number, y: number, fine = 5) {
    this.knots.push({ x, y, soft: false });
    this.fine = fine;
  }

  private get last(): Knot {
    return this.knots[this.knots.length - 1];
  }

  /** A flat member (a fillet, a fascia, a chamfer) to a point. */
  to(x: number, y: number): this {
    this.knots.push({ x, y, soft: false });
    return this;
  }

  /** ...by so much. */
  by(dx: number, dy: number): this {
    return this.to(this.last.x + dx, this.last.y + dy);
  }

  /** The quarter of an ellipse to a point. `hollow`: it is bitten out (a cavetto); else it swells (an ovolo). */
  quarter(x: number, y: number, hollow: boolean, n = this.fine): this {
    const { x: x0, y: y0 } = this.last;
    // A quarter is flat at one end and upright at the other: which, says whether the matter lies in or outside it. The face is on the right of the line.
    const right = (x - x0) * (y - y0) >= 0;
    const upFirst = right === hollow; // starts along y
    for (let i = 1; i <= n; i++) {
      const a = (i / n) * (Math.PI / 2);
      const [s, c] = [Math.sin(a), 1 - Math.cos(a)];
      this.knots.push({ x: lerp(x0, x, upFirst ? c : s), y: lerp(y0, y, upFirst ? s : c), soft: i < n });
    }
    return this;
  }

  cove(x: number, y: number): this {
    return this.quarter(x, y, true);
  }

  ovolo(x: number, y: number): this {
    return this.quarter(x, y, false);
  }

  /** A double curve to a point: hollow first and swelling after (a cyma recta), or the other way (a cyma reversa). */
  ogee(x: number, y: number, hollowFirst = true): this {
    const { x: x0, y: y0 } = this.last;
    const [mx, my] = [(x0 + x) / 2, (y0 + y) / 2];
    this.quarter(mx, my, hollowFirst, Math.max(3, this.fine - 1));
    this.last.soft = true;
    return this.quarter(x, y, !hollowFirst, Math.max(3, this.fine - 1));
  }

  /** The round of a roll or a torus from here to a point, its belly to the right, standing out `out` (half of a circle where that is half the way). */
  roll(x: number, y: number, out?: number, n = this.fine * 2 - 2): this {
    const { x: x0, y: y0 } = this.last;
    const [dx, dy] = [x - x0, y - y0];
    const l = Math.hypot(dx, dy);
    const [nx, ny] = [dy / l, -dx / l];
    const b = out ?? l / 2;
    for (let i = 1; i <= n; i++) {
      const a = Math.PI * (i / n);
      const t = (1 - Math.cos(a)) / 2;
      const o = Math.sin(a) * b;
      this.knots.push({ x: x0 + dx * t + nx * o, y: y0 + dy * t + ny * o, soft: i < n });
    }
    return this;
  }

  /** The hollow between two members, deeper than it is open (a scotia, a casement). */
  scotia(x: number, y: number, deep: number): this {
    return this.roll(x, y, -deep);
  }

  done(closed = false): Profile {
    return { knots: this.knots, closed };
  }
}

export const pen = (x: number, y: number, fine?: number): Pen => new Pen(x, y, fine);

/** A profile at another size, or stretched. */
export const scaled = (p: Profile, kx: number, ky = kx): Profile => ({ closed: p.closed, knots: p.knots.map((k) => ({ x: k.x * kx, y: k.y * ky, soft: k.soft })) });
export const shifted = (p: Profile, dx: number, dy: number): Profile => ({ closed: p.closed, knots: p.knots.map((k) => ({ x: k.x + dx, y: k.y + dy, soft: k.soft })) });
export const highOf = (p: Profile): number => Math.max(...p.knots.map((k) => k.y)) - Math.min(...p.knots.map((k) => k.y));
export const deepOf = (p: Profile): number => Math.max(...p.knots.map((k) => k.x));

/**
 * The mouldings, each with its own true size: how high it is (metres), and its form at that size. All of them leave the wall and come back to it at x = 0; what stands on
 * the floor begins there.
 */
export const MOULDINGS = {
  /** The base of a wall, its head sloped to throw the damp off: a mason's plinth. */
  plinth: () => pen(0, 0).to(0.14, 0).to(0.14, 0.62).to(0.0, 0.8),
  /** ...of two stages with a roll between them. */
  plinthDouble: () => pen(0, 0).to(0.26, 0).to(0.26, 0.5).to(0.17, 0.62).to(0.15, 0.62).to(0.15, 0.98).roll(0.13, 1.08, 0.05).to(0.09, 1.1).cove(0.0, 1.24),
  /** The foot of a tower: leaning back from the ground. */
  batter: () => pen(0, 0).to(0.55, 0).to(0.12, 1.75).roll(0.12, 1.91, 0.09).to(0, 1.98),
  /** An Attic base's mouldings, for a wall. */
  base: () => pen(0, 0).to(0.13, 0).to(0.13, 0.12).roll(0.11, 0.24, 0.06).to(0.085, 0.24).to(0.085, 0.262).scotia(0.055, 0.34, 0.03).to(0.055, 0.362).roll(0.045, 0.43, 0.035).to(0.0, 0.43),
  /** A band about a tower, its upper side sloped, its underside cut in to drop the rain. */
  string: () => pen(0, 0).cove(0.07, 0.07).to(0.1, 0.07).to(0.1, 0.12).to(0, 0.2),
  /** ...of a church: a roll and a fillet over a hollow. */
  stringGothic: () => pen(0, 0).cove(0.06, 0.055).roll(0.105, 0.115, 0.045).to(0.105, 0.13).to(0, 0.225),
  /** ...of a Norman house: square above, chamfered beneath. */
  stringNorman: () => pen(0, 0).to(0.09, 0.09).to(0.09, 0.17).to(0, 0.17),
  /** Over an arch, to keep the rain from it. (y outward from the arch, x out of the wall.) */
  hood: () => pen(0, 0).cove(0.07, 0.06).roll(0.12, 0.1, 0.028).to(0.12, 0.115).to(0, 0.17),
  hoodNorman: () => pen(0, 0).to(0.08, 0.08).to(0.08, 0.15).to(0, 0.15),
  /** Under a roof or a vault: a hollow and its fillets. */
  cornice: () => pen(0, 0).to(0.025, 0).to(0.025, 0.04).cove(0.16, 0.18).to(0.18, 0.18).to(0.18, 0.25).to(0, 0.25),
  /** ...a room's, of plaster, in the taste of 1730. */
  corniceRich: () =>
    pen(0, 0, 6).roll(0, 0.03, 0.018).to(0.012, 0.03).to(0.012, 0.075).ogee(0.05, 0.125, false).to(0.06, 0.125).to(0.06, 0.15).to(0.1, 0.15).to(0.1, 0.205).ovolo(0.125, 0.235).to(0.25, 0.235).to(0.25, 0.3).to(0.262, 0.3)
      .ogee(0.335, 0.375).to(0.345, 0.375).to(0.345, 0.4).to(0, 0.4),
  /** ...a great stone one, for what giants or princes built. */
  corniceGreat: () =>
    pen(0, 0, 6).to(0.05, 0).to(0.05, 0.08).ogee(0.17, 0.26, false).to(0.2, 0.26).to(0.2, 0.42).ovolo(0.3, 0.52).to(0.62, 0.52).to(0.62, 0.74).to(0.65, 0.74).ogee(0.86, 0.98).to(0.88, 0.98).to(0.88, 1.06).to(0, 1.12),
  skirting: () => pen(0, 0).to(0.022, 0).to(0.022, 0.16).ogee(0.004, 0.205).to(0, 0.205),
  skirtingPlain: () => pen(0, 0).to(0.025, 0).to(0.025, 0.15).to(0.016, 0.162).to(0, 0.162),
  /** A chair rail, at 0.85 m or so. */
  dado: () => pen(0, 0).ogee(0.022, 0.03, false).to(0.034, 0.03).roll(0.034, 0.058, 0.012).to(0.02, 0.06).cove(0.006, 0.085).to(0, 0.085),
  picture: () => pen(0, 0).ovolo(0.014, 0.014).to(0.014, 0.03).cove(0.026, 0.042).roll(0.012, 0.062, 0.008).to(0, 0.062),
  /** Where a pier's or a pilaster's shaft ends and an arch springs. */
  impost: () => pen(0, 0).roll(0, 0.045, 0.024).to(0.012, 0.05).cove(0.11, 0.17).to(0.13, 0.17).to(0.13, 0.27).to(0, 0.27),
  imposta: () => pen(0, 0).to(0.1, 0.1).to(0.1, 0.22).to(0, 0.22), // (the Norman: a slab chamfered beneath)
  /** The stone along the top of a low wall, a little over it on both sides, is `COPING` below. */
  astragal: () => pen(0, 0).roll(0, 0.05, 0.03),
  chamfer: () => pen(0.06, 0).to(0, 0.06),
} satisfies Record<string, () => Pen>;
export type MouldingName = keyof typeof MOULDINGS;

const cut = new Map<string, Profile>();
/** A moulding by its name, `high` metres high where that is not its own size (`out`: how far it stands out, else in proportion). */
export function moulding(name: MouldingName, high?: number, out?: number): Profile {
  const key = `${name}:${high ?? ''}:${out ?? ''}`;
  let p = cut.get(key);
  if (!p) {
    p = MOULDINGS[name]().done();
    if (high !== undefined || out !== undefined) {
      const ky = high === undefined ? 1 : high / highOf(p);
      p = scaled(p, out === undefined ? ky : out / deepOf(p), ky);
    }
    cut.set(key, p);
  }
  return p;
}

// --- profiles seen all round (x to the side, y up) ---

/** A bar with its arrises taken off, its middle at the origin. */
export function bar(w: number, h: number, chamfer = 0): Profile {
  const [a, b, c] = [w / 2, h / 2, Math.min(chamfer, w / 2.01, h / 2.01)];
  const p = pen(a, -b + c).to(a, b - c);
  if (c > 0) p.to(a - c, b);
  p.to(-a + c, b);
  if (c > 0) p.to(-a, b - c);
  p.to(-a, -b + c);
  if (c > 0) p.to(-a + c, -b);
  p.to(a - c, -b);
  return p.done(true);
}

/** A round, of `n` sides. */
export function rod(r: number, n = 12, ry = r): Profile {
  return { closed: true, knots: [...Array(n).keys()].map((i) => ({ x: Math.cos((i / n) * Math.PI * 2) * r, y: Math.sin((i / n) * Math.PI * 2) * ry, soft: true })) };
}

/** A stair's handrail as it was turned about 1740: rounded above for the palm, a bead and a hollow each side, flat below. Its top is at y = 0. */
export function handrail(k = 1): Profile {
  const side = pen(0.024, -0.062, 4).to(0.024, -0.052).cove(0.018, -0.044).to(0.03, -0.04).roll(0.031, -0.018, 0.006).ovolo(0, 0).knots;
  const right = side.map((p, i) => ({ ...p, soft: p.soft || i === side.length - 1 }));
  const left = side.slice(0, -1).reverse().map((p) => ({ x: -p.x, y: p.y, soft: p.soft }));
  return scaled({ closed: true, knots: [...right, ...left] }, k);
}

/** The stone over a parapet or a low wall `w` broad: sloped to both sides, dripping past its faces. */
export function coping(w: number, high = 0.22, over = 0.06): Profile {
  const a = w / 2 + over;
  return pen(w / 2 - 0.01, 0).to(w / 2 - 0.01, 0.0).to(a - 0.03, 0.0).to(a, 0.03).to(a, high * 0.42).to(0, high).to(-a, high * 0.42).to(-a, 0.03).to(-a + 0.03, 0).done(true);
}
/** ...with a roll along its top, as over a battlement. */
export function copingRoll(w: number, high = 0.26, over = 0.07): Profile {
  const a = w / 2 + over;
  const half = pen(a - 0.05, 0).to(a, 0.05).to(a, 0.1).to(0.055, high - 0.06).knots;
  const top = pen(0.055, high - 0.06).roll(-0.055, high - 0.06, 0.06).knots.slice(1);
  return { closed: true, knots: [...half, ...top, ...half.slice(0, -1).reverse().map((k) => ({ ...k, x: -k.x }))] };
}

// --- how a profile is read by the sweep ---

export interface Corner {
  x: number;
  y: number;
  nx: number;
  ny: number;
  s: number; // metres along the profile
  open: number; // 0..1: how much of the room it sees: a hollow is dark
  k: number; // which knot it is
}
/** A profile's corners, a pair to each of its lines. */
export interface Lines {
  corners: readonly Corner[];
  lines: readonly (readonly [number, number])[];
  out: readonly V2[]; // at each knot, the way out of the stone (mitred), for cutting it smaller or larger
  length: number;
}

const read = new WeakMap<Profile, Map<string, Lines>>();

/** `wall`: matter lies behind x = 0; `floor`: and under y = 0. */
export function linesOf(p: Profile, wall = !p.closed, floor = false): Lines {
  const key = `${wall}${floor}`;
  let by = read.get(p);
  if (!by) read.set(p, (by = new Map()));
  let l = by.get(key);
  if (!l) by.set(key, (l = readLines(p, wall, floor)));
  return l;
}

function readLines(p: Profile, wall: boolean, floor: boolean): Lines {
  const { knots, closed } = p;
  const n = knots.length;
  const m = closed ? n : n - 1;
  const normal: V2[] = [];
  const len: number[] = [];
  for (let i = 0; i < m; i++) {
    const [a, b] = [knots[i], knots[(i + 1) % n]];
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    len.push(l);
    normal.push(l > 1e-9 ? [(b.y - a.y) / l, -(b.x - a.x) / l] : normal[i - 1] ?? [1, 0]);
  }
  const at = (i: number): V2 => normal[((i % m) + m) % m];
  const out: V2[] = knots.map((_, i) => {
    if (!closed && (i === 0 || i === n - 1)) return [0, 0]; // (where it meets the wall it stays)
    const [a, b] = [at(i - 1), at(i)];
    const d = 1 + a[0] * b[0] + a[1] * b[1];
    const k = 1 / Math.max(0.35, d);
    return [(a[0] + b[0]) * k, (a[1] + b[1]) * k];
  });
  const corners: Corner[] = [];
  const lines: [number, number][] = [];
  let s = 0;
  const soft = (i: number): V2 => {
    const [a, b] = [at(i - 1), at(i)];
    const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1;
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
  };
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % n;
    if (len[i] > 1e-9) {
      const na = knots[i].soft ? soft(i) : at(i);
      const nb = knots[j].soft ? soft(j) : at(i);
      const joined = knots[i].soft && lines.length && corners[corners.length - 1].k === i;
      const a = joined ? corners.length - 1 : corners.push({ x: knots[i].x, y: knots[i].y, nx: na[0], ny: na[1], s, open: 1, k: i }) - 1;
      const b = corners.push({ x: knots[j].x, y: knots[j].y, nx: nb[0], ny: nb[1], s: s + len[i], open: 1, k: j }) - 1;
      lines.push([a, b]);
    }
    s += len[i];
  }
  for (const c of corners) c.open = seen(c, knots, closed, wall, floor);
  return { corners, lines, out, length: s };
}

const REACH = 0.6; // metres: what is farther off takes no light from a hollow
/** How much of the half circle before a point of the profile is open, the straight ahead counted most. */
function seen(c: Corner, knots: readonly Knot[], closed: boolean, wall: boolean, floor: boolean): number {
  const n = knots.length;
  const m = closed ? n : n - 1;
  const base = Math.atan2(c.ny, c.nx);
  const [px, py] = [c.x + c.nx * 1e-4, c.y + c.ny * 1e-4];
  let [sum, all] = [0, 0];
  for (let k = -4; k <= 4; k++) {
    const a = base + (k / 4.6) * (Math.PI / 2);
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const w = Math.cos((k / 4.6) * (Math.PI / 2));
    let t = REACH;
    if (wall && dx < -1e-6) t = Math.min(t, Math.max(0, px) / -dx);
    if (floor && dy < -1e-6) t = Math.min(t, Math.max(0, py) / -dy);
    for (let i = 0; i < m && t > 0; i++) {
      const [q, r] = [knots[i], knots[(i + 1) % n]];
      const [ex, ey] = [r.x - q.x, r.y - q.y];
      const det = dx * ey - dy * ex;
      if (det > -1e-12) continue; // (only a face turned to it stops it)
      const [fx, fy] = [q.x - px, q.y - py];
      const h = (fx * ey - fy * ex) / det;
      const g = (fx * dy - fy * dx) / det;
      if (h > 1e-5 && h < t && g >= 0 && g <= 1) t = h;
    }
    sum += w * clamp(t / REACH) ** 0.5;
    all += w;
  }
  return sum / all;
}

/** From how open a corner is to what is left of its colour. */
export const shadeOf = (open: number): number => lerp(0.4, 1, smooth(0.05, 0.9, open));

/** The area inside a closed profile, or between an open one and the wall (over 0 when it is drawn the right way round). */
export function areaOf(p: Profile): number {
  let a = 0;
  p.knots.forEach((k, i) => {
    const j = p.knots[(i + 1) % p.knots.length];
    a += k.x * j.y - j.x * k.y;
  });
  return a / 2;
}
