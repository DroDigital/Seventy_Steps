/**
 * Windows: the stone tracery of the plain Gothic kinds, leaded quarries and saddle bars, the loop of a castle, the oak casement, the sash of the eighteenth century, the
 * grate. Each stands in its opening as a doorway does (openings.ts) and gives back the holes to cut.
 */

import { arc, archLine, headLine, riseOf, springOf, type Head } from './curve';
import { clamp, dim, lerp, Parts, stream, type Slot, type Tone, type V2, type V3 } from './mesh';
import { opening, type Opening, type OpeningOptions } from './openings';
import { bar, moulding, rod } from './profile';
import { beam, block, loft, stone } from './stone';
import { archTrack, freeTrack, sweep } from './sweep';

export type Tracery = 'open' | 'lancet' | 'pair' | 'oculus' | 'plate' | 'three' | 'intersecting' | 'upright' | 'mullioned';
export type Glazing = 'none' | 'lattice' | 'panes';

export interface WindowOptions extends Omit<OpeningOptions, 'threshold' | 'steps' | 'tread' | 'tympanum' | 'foot'> {
  tracery?: Tracery;
  lights?: number; // how many it is parted in, where its kind leaves that open
  glass?: Glazing;
  broken?: number; // 0..1: the share of its panes that are gone
  bars?: 'saddle' | 'grate' | null; // iron across it: thin rods that hold the leads, or a cage against men
  transoms?: number;
}

/** A window in a wall: its sill stands `head.sill` over the floor. */
export function windowIn(o: WindowOptions): Opening {
  const seed = o.seed ?? 1;
  const head = { ...o.head, sill: o.head.sill ?? 1.2 };
  const w = opening({ rebate: 0.04, splay: 0.12, ...o, head, threshold: null, foot: 0.02 });
  const out = w.parts;
  const slot = o.slot ?? 'trim';
  const y = head.sill;
  const z = w.door - 0.1;
  const a = head.wide / 2;
  const [step, n] = [o.step ?? 0.26, o.orders ?? 1];
  // The sill: sloped to the weather, flat within, borne into the wall on both sides.
  const front: V3[] = [];
  const back: V3[] = [];
  const over = n * step * 0.6;
  for (let i = 0; i < 8; i++) {
    const s = i & 1 ? 1 : -1;
    front.push([s * (a + over), i & 2 ? (i & 4 ? y - 0.1 : y + 0.03) : y - 0.26, i & 4 ? 0.09 : z - 0.06]);
    const wide = a + (o.splay ?? 0.12) + 0.16;
    back.push([s * wide, i & 2 ? (i & 4 ? y + 0.026 : y - 0.012) : y - 0.2, i & 4 ? z - 0.05 : -o.thick - 0.05]);
  }
  stone(out, front, { slot, seed: seed + 801, bevel: 0.014, tone: o.tone });
  stone(out, back, { slot, seed: seed + 802, bevel: 0.014, tone: o.tone });
  const inner = { ...head, wide: head.wide + (o.rebate ?? 0.04) * 2, high: head.high + (o.rebate ?? 0.04) };
  const kind = o.tracery ?? 'open';
  if (kind !== 'open') out.add(tracery(inner, kind, { lights: o.lights, slot, seed: seed + 5, tone: o.tone, transoms: o.transoms }), { at: [0, 0, z] });
  const line = headLine(inner, 0.02, 10, 0);
  if (o.glass && o.glass !== 'none') out.add(glazing(line, { kind: o.glass, broken: o.broken ?? 0, seed: seed + 9 }), { at: [0, 0, z] });
  if (o.bars) out.add(ironAcross(inner, o.bars, seed), { at: [0, 0, o.bars === 'grate' ? Math.min(-0.16, z + 0.2) : z + 0.03] });
  return { ...w, door: z };
}

/** The loop an archer stands behind: a hand's breadth of slit without, a man's room within. */
export function loop(o: { sill: number; high?: number; thick: number; cross?: boolean; seed?: number; slot?: Slot }): Opening {
  const high = o.high ?? 1.5;
  const slot = o.slot ?? 'trim';
  const seed = o.seed ?? 1;
  const w = opening({ head: { kind: 'flat', wide: 0.09, high, sill: o.sill }, thick: o.thick, orders: 1, step: 0.2, recess: 0.24, rebate: 0, splay: 0.42, arris: 'chamfer', threshold: null, foot: 0.02, seed, slot, back: { orders: 1, arris: 'chamfer', step: 0.2, recess: 0.16 } });
  const out = w.parts;
  // The sloped sill, falling from the slit to the hall.
  const c: V3[] = [];
  for (let i = 0; i < 8; i++) c.push([(i & 1 ? 1 : -1) * (i & 4 ? 0.2 : 0.66), o.sill + (i & 2 ? (i & 4 ? 0.26 : 0.01) : -0.16), i & 4 ? -0.05 : -o.thick - 0.04]);
  stone(out, c, { slot, seed: seed + 60, bevel: 0.01 });
  if (o.cross) {
    const y = o.sill + high * 0.62;
    for (const s of [-1, 1]) block(out, [s * 0.24, y - 0.05, 0.018], [0.3, 0.1, 0.02], { slot: 'core', bevel: 0.004, tone: [0.12, 0.12, 0.12], seed: seed + 70 + s });
  }
  return w;
}

export interface TraceryOptions {
  lights?: number;
  slot?: Slot;
  seed?: number;
  tone?: Tone;
  transoms?: number;
}

interface Bar { wide: number; deep: number }
const MAIN: Bar = { wide: 0.13, deep: 0.2 };

/** The stone bars in a window's head and between its lights, in the plane z = 0. A lesser bar is thinner than what it springs from both ways, so no two faces lie in one plane. */
export function tracery(head: Head, kind: Tracery, o: TraceryOptions = {}): Parts {
  const out = new Parts();
  const slot = o.slot ?? 'trim';
  const seed = o.seed ?? 1;
  const [a, sill, spring, rise] = [head.wide / 2, head.sill ?? 0, springOf(head), riseOf(head)];
  const k = clamp(head.wide / 2.4, 0.75, 2.6); // a west window's mullions are thicker than a lancet's
  let made = 0;
  const run = (line: readonly V2[], b: Bar, closed = false, stones = 0.7): void => {
    const thin = 1 - (made % 7) * 0.012;
    const [w, d] = [b.wide * k, b.deep * k * thin];
    sweep(out, bar(w, d, Math.min(w, d) * 0.36), archTrack(line, 0, closed), { slot, seed: seed * 3 + made++, stones, joint: 0.004, deep: 0.006, proud: 0, tone: o.tone, wall: false });
  };
  const thinner = (b: Bar, f: number): Bar => ({ wide: b.wide * f, deep: b.deep * f });
  const inside = (x: number, y: number): boolean => insideHead(head, x, y);
  /** From the sill straight up to `to`, or till it meets the arch. */
  const mullion = (x: number, to: number, b = MAIN): void => run([[x, sill - 0.02], [x, to]], b);
  const light = (x: number, w: number, y: number, b: Bar, how: Head['kind'] = 'equilateral'): Head => {
    const h: Head = { kind: how, wide: w, high: y - sill + riseOf({ kind: how, wide: w, high: 99 }), sill };
    run(archLine(h, 0, 6).map(([px, py]): V2 => [px + x, py]), b);
    return h;
  };
  /** A ring with its foils, tangent where it is put. */
  const ring = (x: number, y: number, r: number, foils: number): void => {
    run(arc(x, y, r - (MAIN.wide * k) / 2.4, 0, Math.PI * 2, 20).slice(0, -1), thinner(MAIN, 0.84), true, 0.5);
    if (foils) run(foil(foils, r - MAIN.wide * k * 0.85).map(([px, py]): V2 => [px + x, py + y]), thinner(MAIN, 0.6), true, 0.5);
  };
  const crown = spring + rise;
  if (!['open', 'lancet', 'plate', 'intersecting'].includes(kind)) for (const s of [-1, 1]) mullion(s * (a + 0.015), spring + 0.02, thinner(MAIN, 0.96)); // what the lights' arches stand on against the jambs
  if (kind === 'lancet') {
    if (head.wide > 0.8) run(archLine({ ...head, wide: head.wide - 0.02 }, -0.05 * k, 8), thinner(MAIN, 0.6));
  } else if (kind === 'pair' || kind === 'oculus' || kind === 'plate') {
    const m = MAIN.wide * k;
    const w = a - m / 2 + m * 0.2;
    const x = a / 2 + m * 0.12;
    const drop = kind === 'pair' ? 0 : rise * 0.16;
    const y = spring - drop;
    // The circle that touches the great arch above and both the lesser ones below.
    const small = (a * a + rise * rise) / (2 * a); // the great arch's radius
    const [cx, sub] = [small - a, w]; // (an equilateral light is struck from its own feet)
    let [lo, hi] = [y, crown];
    let r = 0;
    for (let i = 0; i < 40; i++) {
      const c = (lo + hi) / 2;
      const [up, down] = [small - Math.hypot(cx, c - spring), Math.hypot(x + w / 2, c - y) - sub];
      r = Math.max(0.05, (up + down) / 2);
      if (up > down) lo = c;
      else hi = c;
    }
    const c = (lo + hi) / 2;
    if (kind === 'plate') {
      const holes: V2[][] = [];
      for (const s of [-1, 1]) holes.push(archLine({ kind: 'equilateral', wide: w - m, high: 99 }, 0, 6).map(([px, py]): V2 => [px + s * x, py - springOf({ kind: 'equilateral', wide: w - m, high: 99 }) + y]));
      holes.push(foil(4, r * 0.86).map(([px, py]): V2 => [px, py + c]));
      plate(out, head, y, holes, 0.15 * k, slot, seed, o.tone);
      mullion(0, y);
    } else {
      mullion(0, y + 0.01);
      for (const s of [-1, 1]) light(s * x, w, y, thinner(MAIN, 0.94));
      if (kind === 'oculus' && r > 0.12) ring(0, c, r, r > 0.6 ? 6 : r > 0.24 ? 4 : 0);
      else if (inside(0, y + w * 0.9)) run([[0, y + w * 0.62], [0, crown]], thinner(MAIN, 0.9));
    }
  } else if (kind === 'three') {
    // Three lancets, the middle one the taller, as at Salisbury and Whitby.
    const m = MAIN.wide * k;
    const w = (head.wide - 2 * m) / 3 + m;
    for (const x of [-w, w]) light(x, w, spring - rise * 0.1, thinner(MAIN, 0.94));
    light(0, w, Math.min(crown - w * 1.02, spring + rise * 0.24), thinner(MAIN, 0.97));
    for (const x of [-w / 2, w / 2]) mullion(x, spring + rise * 0.24);
  } else if (kind === 'intersecting') {
    // Every mullion forks into two curves of the great arch's own sweep (about 1300; the easiest drawn of all).
    const n = o.lights ?? Math.max(2, Math.round(head.wide / 0.75));
    const R = (a * a + rise * rise) / (2 * a);
    for (let i = 1; i < n; i++) {
      const x = -a + (head.wide * i) / n;
      mullion(x, spring + 0.01);
      for (const s of [-1, 1]) {
        const line: V2[] = [];
        for (let j = 0; j <= 14; j++) {
          const t = (j / 14) * (Math.PI / 2);
          const p: V2 = [x + s * (R - Math.cos(t) * R), spring + Math.sin(t) * R];
          if (j && !inside(p[0], p[1])) break;
          line.push(p);
        }
        if (line.length > 1) run(line, thinner(MAIN, s < 0 ? 0.95 : 0.92));
      }
    }
  } else if (kind === 'upright' || kind === 'mullioned') {
    const n = o.lights ?? Math.max(2, Math.round(head.wide / 0.6));
    for (let i = 1; i < n; i++) {
      const x = -a + (head.wide * i) / n;
      let top = crown;
      while (!inside(x, top) && top > spring) top -= 0.02;
      mullion(x, top + 0.03);
    }
    const rows = o.transoms ?? (kind === 'upright' ? 2 : head.high > 1.7 ? 1 : 0);
    for (let j = 1; j <= rows; j++) run([[-a - 0.02, lerp(sill, kind === 'upright' ? spring : crown, j / (rows + (kind === 'upright' ? 0 : 0.7)))], [a + 0.02, lerp(sill, kind === 'upright' ? spring : crown, j / (rows + (kind === 'upright' ? 0 : 0.7)))]], thinner(MAIN, 0.93));
    if (kind === 'upright') for (let i = 0; i < n; i++) light(-a + (head.wide * (i + 0.5)) / n, head.wide / n, spring - head.wide / n, thinner(MAIN, 0.7));
  }
  return out;
}

/** The outline of `n` lobes in a circle of radius r. */
export function foil(n: number, r: number, cuts = 5): V2[] {
  const out: V2[] = [];
  const half = Math.PI / n;
  const d = r / (1 + Math.sin(half) * 1.06); // the lobes' own middles, each lobe a little more than touching the next
  const q = r - d;
  const meet = Math.acos(clamp((d * Math.sin(half)) / q, -1, 1)); // where two lobes cross, on the line between them
  const swing = Math.PI / 2 + half - meet;
  for (let i = 0; i < n; i++) {
    const mid = (i / n) * Math.PI * 2 + Math.PI / 2;
    for (let j = 0; j < cuts; j++) {
      const t = lerp(-swing, swing, j / cuts);
      out.push([Math.cos(mid) * d + Math.cos(mid + t) * q, Math.sin(mid) * d + Math.sin(mid + t) * q]);
    }
  }
  return out;
}

/** The head of a window as one slab pierced through. */
function plate(out: Parts, head: Head, y: number, holes: readonly V2[][], deep: number, slot: Slot, seed: number, tone?: Tone): void {
  const top = archLine(head, 0.03, 10);
  const a = head.wide / 2 + 0.03;
  const under = holes.slice(0, 2).map((h) => [...h].reverse()); // the lights open below: their heads are part of the slab's own foot
  const outline: V2[] = [[-a, y], ...top.filter((p) => p[1] > y + 1e-4), [a, y], ...under[1], ...under[0]];
  const at = (z: number) => (p: V2): V3 => [p[0], p[1], z];
  const sheet = out.sheet(slot);
  const eye = holes[2];
  for (const s of [1, -1]) sheet.face(outline.map(at((s * deep) / 2)), [0, 0, s], tone, 0.95, [seed % 4, 0], null, [eye.map(at((s * deep) / 2))]);
  for (const [i, h] of holes.entries()) {
    const c: V2 = [h.reduce((t, p) => t + p[0], 0) / h.length, h.reduce((t, p) => t + p[1], 0) / h.length];
    loft(out, slot, h.map(at(deep / 2)), h.map(at(-deep / 2)), { closed: i === 2, facing: (p) => [c[0] - p[0], c[1] - p[1], 0], tone: dim(tone ?? [1, 1, 1], 0.86) });
  }
}

function insideHead(head: Head, x: number, y: number): boolean {
  return insideLine(headLine(head, 0, 12, 0), x, y);
}
function insideLine(line: readonly V2[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [p, q] = [line[i], line[j]];
    if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) hit = !hit;
  }
  return hit;
}

export interface GlazingOptions {
  kind: Exclude<Glazing, 'none'>;
  size?: V2; // a quarry's breadth and height (0.11 × 0.15; a pane 0.2 × 0.26)
  broken?: number;
  seed?: number;
}

/** Small panes in lead, each set a hair aslant of its fellows, so that a light runs over them one by one. The outline may run a little into the stone. */
export function glazing(line: readonly V2[], o: GlazingOptions): Parts {
  const out = new Parts();
  const r = stream((o.seed ?? 1) * 7);
  const diamond = o.kind === 'lattice';
  const [w, h] = o.size ?? (diamond ? [0.13, 0.19] : [0.2, 0.26]);
  const xs = line.map((p) => p[0]);
  const ys = line.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const glass = out.sheet('glass');
  const inside = (x: number, y: number): boolean => insideLine(line, x, y);
  const [ni, nj] = [Math.ceil((x1 - x0) / w) + 1, Math.ceil((y1 - y0) / h) + 1];
  const lost = (i: number, j: number): boolean => {
    if (!o.broken) return false;
    // A stone goes through several at once: what is gone lies together.
    const k = Math.sin(i * 0.9 + (o.seed ?? 1)) * Math.cos(j * 0.7 + (o.seed ?? 1) * 1.7) * 0.5 + 0.5;
    return k * 0.6 + r() * 0.4 < o.broken;
  };
  for (let j = 0; j <= nj * (diamond ? 2 : 1); j++) {
    for (let i = 0; i <= ni; i++) {
      const cx = x0 + (i + (diamond && j % 2 ? 0.5 : 0)) * w;
      const cy = y0 + j * h * (diamond ? 0.5 : 1);
      const c: V2[] = diamond ? [[cx, cy - h / 2], [cx + w / 2, cy], [cx, cy + h / 2], [cx - w / 2, cy]] : [[cx, cy], [cx + w, cy], [cx + w, cy + h], [cx, cy + h]];
      const m: V2 = [c.reduce((t, p) => t + p[0], 0) / 4, c.reduce((t, p) => t + p[1], 0) / 4];
      if (!inside(m[0], m[1]) && !c.some((p) => inside(p[0], p[1]))) continue;
      const [tx, ty] = [(r() - 0.5) * 0.05, (r() - 0.5) * 0.05];
      const at = (p: V2): V3 => [p[0], p[1], (p[0] - m[0]) * tx + (p[1] - m[1]) * ty];
      const n: V3 = [-tx, -ty, 1];
      const tone: Tone = [0.62 + r() * 0.2, 0.68 + r() * 0.2, 0.6 + r() * 0.2];
      const put = (pts: V2[]): void => {
        glass.face(pts.map(at), n, tone, 1, [r(), r()]);
        glass.face(pts.map(at), [tx, ty, -1], tone, 1, [r(), r()]);
      };
      if (!lost(i, j)) put(c);
      else for (let e = 0; e < 4; e++) if (r() < 0.4) { // a splinter still held in its lead
        const [p, q] = [c[e], c[(e + 1) % 4]];
        put([p, q, [lerp(lerp(p[0], q[0], 0.2 + r() * 0.6), m[0], 0.2 + r() * 0.5), lerp(lerp(p[1], q[1], 0.2 + r() * 0.6), m[1], 0.2 + r() * 0.5)]]);
      }
    }
  }
  // The leads, each drawn from stone to stone.
  const lead = (p: V2, q: V2): void => {
    const n = 48;
    let from = -1;
    for (let i = 0; i <= n; i++) {
      const at = (t: number): V2 => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
      const on = inside(...at(i / n));
      if (on && from < 0) from = i;
      if (from >= 0 && (!on || i === n)) {
        const [a, b] = [at(Math.max(0, from - 0.6) / n), at((i - (on ? 0 : 0.4)) / n)];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const l = Math.hypot(dx, dy) || 1;
        const s: V2 = [(-dy / l) * 0.0055, (dx / l) * 0.0055];
        const ring = (z: number): V3[] => [[a[0] + s[0], a[1] + s[1], z], [b[0] + s[0], b[1] + s[1], z], [b[0] - s[0], b[1] - s[1], z], [a[0] - s[0], a[1] - s[1], z]];
        out.sheet('lead').face(ring(0.006), [0, 0, 1], [0.5, 0.52, 0.55]);
        out.sheet('lead').face(ring(-0.006), [0, 0, -1], [0.5, 0.52, 0.55]);
        from = -1;
      }
    }
  };
  if (diamond) {
    const [dx, dy] = [x1 - x0 + w, y1 - y0 + h];
    const most = Math.ceil(dx / w + dy / h) + 1;
    for (let i = 0; i <= most; i++) {
      const c = i * w + w / 2; // x + y·(w / h) = c, and its mirror
      const slope = w / h;
      lead([x0 + c, y0], [x0 + c - dy * slope, y0 + dy]);
      lead([x0 + c - dy * slope, y0], [x0 + c, y0 + dy]);
    }
  } else {
    for (let i = 0; i <= ni; i++) lead([x0 + i * w, y0], [x0 + i * w, y1]);
    for (let j = 0; j <= nj; j++) lead([x0, y0 + j * h], [x1, y0 + j * h]);
  }
  return out;
}

/** Iron over a window: the thin rods the leads are tied to, or a cage of square bars, the uprights threaded through the flats. */
export function ironAcross(head: Head, kind: 'saddle' | 'grate', seed = 1): Parts {
  const out = new Parts();
  const line = headLine(head, 0.03, 12, 0);
  const [a, y0, y1] = [head.wide / 2, head.sill ?? 0, (head.sill ?? 0) + head.high];
  const r = stream(seed);
  const spanX = (y: number): number => {
    let x = a + 0.03;
    while (x > 0.02 && !insideLine(line, x, y)) x -= 0.02;
    return x + 0.03;
  };
  if (kind === 'saddle') {
    const n = Math.max(2, Math.round(head.high / 0.55));
    for (let i = 1; i < n; i++) {
      const y = lerp(y0, y1, i / n);
      const x = spanX(y);
      sweep(out, rod(0.009, 6), freeTrack([[-x, y, 0], [x, y, 0]]), { slot: 'iron' });
    }
    return out;
  }
  const n = Math.max(2, Math.round(head.wide / 0.16));
  for (let i = 1; i < n; i++) {
    const x = -a + (head.wide * i) / n;
    let top = y1;
    while (!insideLine(line, x, top) && top > y0) top -= 0.03;
    const bow = (r() - 0.5) * 0.02;
    sweep(out, bar(0.024, 0.024), freeTrack([[x, y0 - 0.04, 0], [x + bow, (y0 + top) / 2, bow], [x, top + 0.05, 0]], [0, 0, 1]), { slot: 'iron' });
  }
  const m = Math.max(1, Math.round(head.high / 0.5));
  for (let j = 1; j <= m; j++) {
    const y = lerp(y0, y1, (j - 0.4) / m);
    const x = spanX(y);
    sweep(out, bar(0.014, 0.05), freeTrack([[-x, y, 0], [x, y, 0]]), { slot: 'iron' });
  }
  return out;
}

export interface FrameOptions {
  wide: number;
  high: number;
  sill?: number; // over the floor
  thick?: number; // of the wall it stands in (0.2)
  over?: number; // panes across, and up each sash (3 and 2: six over six)
  up?: number;
  raised?: number; // 0..1: how far the lower sash stands open
  broken?: number;
  boarded?: boolean;
  seed?: number;
  inside?: boolean; // its casing within the room (true)
  tone?: Tone;
}

/** One pane of old glass, not quite flat. */
function pane(out: Parts, x0: number, x1: number, y0: number, y1: number, z: number, r: () => number, broken: number): void {
  const glass = out.sheet('glass');
  const [tx, ty] = [(r() - 0.5) * 0.02, (r() - 0.5) * 0.02];
  const m: V2 = [(x0 + x1) / 2, (y0 + y1) / 2];
  const put = (pts: V2[]): void => {
    const at = pts.map((p): V3 => [p[0], p[1], z + (p[0] - m[0]) * tx + (p[1] - m[1]) * ty]);
    glass.face(at, [-tx, -ty, 1], [0.7, 0.76, 0.72], 1, [r(), r()]);
    glass.face(at, [tx, ty, -1], [0.7, 0.76, 0.72], 1, [r(), r()]);
  };
  if (r() >= broken) return put([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  if (r() < 0.3) return;
  const c: V2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (let e = 0; e < 4; e++) {
    if (r() < 0.35) continue;
    const [p, q] = [c[e], c[(e + 1) % 4]];
    const t = 0.25 + r() * 0.5;
    const k = 0.3 + r() * 0.5;
    put([p, q, [lerp(lerp(p[0], q[0], t), m[0], k), lerp(lerp(p[1], q[1], t), m[1], k)]]);
  }
}

/**
 * The sash window of an eighteenth-century house, its plank frame, its thin bars, and the casing round it within and without. The wall is cut to `front` and `back`.
 * z = 0 is the wall's outer face.
 */
export function sash(o: FrameOptions): Opening {
  const out = new Parts();
  const { wide, high } = o;
  const seed = o.seed ?? 1;
  const r = stream(seed * 23);
  const [sill, thick, over, up] = [o.sill ?? 0.8, o.thick ?? 0.2, o.over ?? 3, o.up ?? 2];
  const a = wide / 2;
  const board = { slot: 'board' as const, tone: o.tone, bevel: 0.004, rough: 0.0015 };
  const z0 = 0.02;
  // The frame: a box through the wall.
  for (const s of [-1, 1]) block(out, [s * (a + 0.03), sill - 0.02, -thick / 2 + 0.01], [0.06, high + 0.06, thick + 0.05], { ...board, seed: seed + s });
  block(out, [0, sill + high, -thick / 2 + 0.01], [wide + 0.12, 0.06, thick + 0.05], { ...board, seed: seed + 3 });
  const c: V3[] = [];
  for (let i = 0; i < 8; i++) c.push([(i & 1 ? 1 : -1) * (a + 0.13), sill + (i & 2 ? (i & 4 ? -0.03 : 0) : -0.075), i & 4 ? 0.11 : -thick * 0.62]);
  stone(out, c, { ...board, seed: seed + 4, bevel: 0.006 });
  const half = high / 2 + 0.02;
  const stile = 0.045;
  const one = (y: number, z: number, k: number): void => {
    for (const s of [-1, 1]) block(out, [s * (a - stile / 2), y, z], [stile, half, 0.034], { ...board, seed: seed * 5 + k + s });
    for (const [j, h] of [[0, k ? 0.07 : 0.036], [1, k ? 0.036 : 0.05]] as const) block(out, [0, j ? y + half - h : y, z], [wide - stile * 2 + 0.004, h, 0.032], { ...board, seed: seed * 5 + 9 + k + j });
    const [x0, x1, y0, y1] = [-a + stile, a - stile, y + (k ? 0.07 : 0.036), y + half - (k ? 0.036 : 0.05)];
    for (let i = 1; i < over; i++) block(out, [lerp(x0, x1, i / over), y0 - 0.002, z], [0.02, y1 - y0 + 0.004, 0.026], { ...board, seed: seed * 7 + i + k });
    for (let j = 1; j < up; j++) block(out, [0, lerp(y0, y1, j / up) - 0.01, z], [x1 - x0 + 0.004, 0.02, 0.0245], { ...board, seed: seed * 7 + 20 + j + k });
    for (let i = 0; i < over; i++) for (let j = 0; j < up; j++) pane(out, lerp(x0, x1, i / over), lerp(x0, x1, (i + 1) / over), lerp(y0, y1, j / up), lerp(y0, y1, (j + 1) / up), z, r, o.broken ?? 0);
  };
  one(sill + high - half, -thick * 0.5 + 0.02, 0);
  one(sill + (o.raised ?? 0) * (high - half), -thick * 0.5 - 0.02, 1);
  // The casings: flat boards without, with a cap to shed the rain; moulded within.
  const casing = (z: number, n: 1 | -1, k: number): void => {
    for (const s of [-1, 1]) block(out, [s * (a + 0.105), sill - 0.03, z], [0.11, high + 0.09, 0.024], { ...board, seed: seed * 11 + k + s });
    block(out, [0, sill + high + 0.055, z + n * 0.002], [wide + 0.36, 0.12, 0.03], { ...board, seed: seed * 11 + 3 + k });
    sweep(out, moulding('cornice', 0.05, 0.05), { at: [[-(a + 0.18) * n, sill + high + 0.13, z + n * 0.012], [(a + 0.18) * n, sill + high + 0.13, z + n * 0.012]], x: [[0, 0, n]], y: [[0, 1, 0]], closed: false, soft: 20 }, { slot: 'board', start: 'return', end: 'return', tone: o.tone, seed: seed + 12 });
  };
  casing(z0 - 0.004, 1, 0);
  if (o.inside !== false) casing(-thick - 0.012, -1, 50);
  if (o.boarded) for (let i = 0; i < Math.max(3, Math.round(high / 0.34)); i++) {
    const y = sill + 0.12 + i * 0.34 + (r() - 0.5) * 0.08;
    const t = (r() - 0.5) * 0.14;
    beam(out, [-a - 0.14 - r() * 0.08, y - t, 0.055 + i * 0.002], [a + 0.14 + r() * 0.08, y + t, 0.055 + i * 0.002], 0.02, 0.17 + r() * 0.05, { slot: 'board', seed: seed * 13 + i, vary: 0.2, up: [0, 1, 0] });
  }
  const hole: V2[] = [[-a - 0.045, sill - 0.05], [-a - 0.045, sill + high + 0.045], [a + 0.045, sill + high + 0.045], [a + 0.045, sill - 0.05]];
  return { parts: out, front: hole, back: hole, door: -thick / 2, spring: sill + high };
}

/** The leaded casement of 1690: small diamonds in an oak frame, one light or a row of them, the nearest perhaps ajar. */
export function casement(o: FrameOptions & { lights?: number; ajar?: number }): Opening {
  const out = new Parts();
  const { wide, high } = o;
  const seed = o.seed ?? 1;
  const [sill, thick, n] = [o.sill ?? 1.1, o.thick ?? 0.2, o.lights ?? Math.max(1, Math.round(wide / 0.5))];
  const a = wide / 2;
  const oak = { slot: 'timber' as const, bevel: 0.008, rough: 0.003, tone: o.tone };
  for (const s of [-1, 1]) block(out, [s * (a + 0.04), sill - 0.05, -thick / 2 + 0.015], [0.09, high + 0.1, thick * 0.8], { ...oak, seed: seed + s });
  for (const [y, k] of [[sill - 0.09, 1.25], [sill + high - 0.002, 1]] as const) block(out, [0, y, -thick / 2 + 0.02], [wide + 0.2, 0.09, thick * 0.8 * k], { ...oak, seed: seed + 5 + k });
  for (let i = 1; i < n; i++) block(out, [-a + (wide * i) / n, sill - 0.01, -thick / 2 + 0.01], [0.06, high + 0.02, 0.09], { ...oak, seed: seed + 10 + i });
  for (let i = 0; i < n; i++) {
    const w = wide / n - (n > 1 ? 0.05 : 0.004);
    const leaf = new Parts();
    const line: V2[] = [[0.01, 0.01], [0.01, high - 0.01], [w - 0.01, high - 0.01], [w - 0.01, 0.01]];
    leaf.add(glazing(line, { kind: 'lattice', size: [0.105, 0.145], broken: o.broken ?? 0, seed: seed + i * 3 }));
    for (const [p, q] of [[[0.012, 0], [0.012, high]], [[w - 0.012, 0], [w - 0.012, high]], [[0, 0.012], [w, 0.012]], [[0, high - 0.012], [w, high - 0.012]]] as [V2, V2][]) beam(leaf, [p[0], p[1], 0], [q[0], q[1], 0], 0.016, 0.026, { slot: 'iron', bevel: 0.003, rough: 0 });
    out.add(leaf, { at: [-a + (wide * i) / n + (n > 1 ? 0.025 : 0.002), sill, -thick / 2], yaw: i === 0 ? -(o.ajar ?? 0) : 0 });
  }
  const hole: V2[] = [[-a - 0.06, sill - 0.07], [-a - 0.06, sill + high + 0.06], [a + 0.06, sill + high + 0.06], [a + 0.06, sill - 0.07]];
  return { parts: out, front: hole, back: hole, door: -thick / 2, spring: sill + high };
}

