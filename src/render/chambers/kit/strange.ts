/**
 * What no men built: walls of huge close-fitted blocks whose joints follow no course, doorways whose every line leans by a few degrees and no two alike, five-pointed plans and the carved
 * bands of a people that wrote in groups of dots, octagonal flags, rooms cut out of one stone, friezes. Strange by size, proportion and joint alone.
 */

import { add3, clamp, cross3, dim, lerp, mul3, norm3, Parts, PLAIN, stream, sub3, type Slot, type Tone, type V2, type V3 } from './mesh';
import { pen } from './profile';
import { loft, stone } from './stone';
import { archTrack, runTrack, sweep } from './sweep';
import { area } from './vaults';

/** An opening through fitted blocks: so broad at its foot, so broad at its `head` if it narrows; or `line`, any four corners (left foot, left head, right head, right foot), as `wrongPortal` gives them. */
export type Gate = { x?: number; sill?: number; wide: number; high: number; head?: number } | { line: readonly V2[] };
interface Cut { lo: number; hi: number; x: (y: number, side: -1 | 1) => number }
function cutOf(g: Gate): Cut {
  const a = 'line' in g ? g.line : ((x = g.x ?? 0, y = g.sill ?? 0, h = (g.head ?? g.wide) / 2): V2[] => [[x - g.wide / 2, y], [x - h, y + g.high], [x + h, y + g.high], [x + g.wide / 2, y]])();
  const [lo, hi] = [Math.max(a[0][1], a[3][1]), Math.min(a[1][1], a[2][1])];
  return { lo, hi, x: (y, side) => { const [p, q] = side < 0 ? [a[0], a[1]] : [a[3], a[2]]; return lerp(p[0], q[0], clamp((y - p[1]) / (q[1] - p[1]))); } };
}

export interface CyclopeanOptions {
  x0: number;
  x1: number;
  y0?: number;
  y1: number;
  size?: number; // a block's breadth, about (2.2)
  course?: number; // its height (size * 0.62)
  wild?: number; // 0..1: how little its joints keep a level (0.7)
  gates?: readonly Gate[]; // openings through it, under lintels of one block
  thick?: number; // how deep those go (1.2)
  finish?: 'pillow' | 'sheer'; // blocks that swell between their joints, as at Sacsayhuaman; or cut flat with joints like a hair ('pillow')
  beds?: 'stepped' | 'arched'; // joints that step, no two alike; or as the Great Race laid them: each block's head a low arch, the course over it hollowed to fit ('stepped')
  proud?: number; // how unevenly their faces stand (0.05)
  slot?: Slot;
  seed?: number;
  tone?: Tone;
}

/**
 * A wall of fitted blocks: its face about z = 0. Each bed steps up and down where the stones over and under it meet, so that every block is cut to its neighbours and no joint runs on. No gap:
 * neighbours share their edges at the bottom of the joint.
 */
export function cyclopean(o: CyclopeanOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 137);
  const size = o.size ?? 2.2;
  const course = o.course ?? size * 0.62;
  const y0 = o.y0 ?? 0;
  const sheer = o.finish === 'sheer';
  const arched = o.beds === 'arched';
  const gates = (o.gates ?? []).map(cutOf);
  const within = (g: Cut, x: number, y: number, more = 0): boolean => x > g.x(y, -1) - more && x < g.x(y, 1) + more;
  // The beds' mean heights: the nearest is moved to each lintel and each sill.
  const rows = Math.max(2, Math.round((o.y1 - y0) / course));
  const beds = [...Array(rows + 1).keys()].map((j) => y0 + ((o.y1 - y0) * j) / rows + (j && j < rows && !arched ? (r() - 0.5) * course * 0.3 : 0));
  const pinned = new Set<number>([0, rows]);
  for (const y of gates.flatMap((g) => [g.hi, g.lo])) {
    if (y <= y0 + 0.01) continue;
    let best = -1;
    beds.forEach((b, j) => {
      if (j && j < rows && !pinned.has(j) && (best < 0 || Math.abs(b - y) < Math.abs(beds[best] - y))) best = j;
    });
    if (best > 0) {
      beds[best] = y;
      pinned.add(best);
    }
  }
  beds.sort((a, b) => a - b);
  const on = (j: number, y: number): boolean => Math.abs(beds[j] - y) < 1e-6;
  // The upright joints of each row: [x at its bed, x at the bed over it].
  interface Joint { lo: number; hi: number }
  const joints: Joint[][] = [];
  for (let j = 0; j < rows; j++) {
    const mid = (beds[j] + beds[j + 1]) / 2;
    const row: Joint[] = [{ lo: o.x0, hi: o.x0 }];
    const fixed: Joint[] = [];
    const lintels: [number, number][] = [];
    gates.forEach((g) => {
      if (mid > g.lo && mid < g.hi) for (const s of [-1, 1] as const) fixed.push({ lo: g.x(beds[j], s), hi: g.x(beds[j + 1], s) });
      else if (on(j, g.hi)) {
        const q = size * (0.34 + r() * 0.2);
        const [a, b] = [g.x(g.hi, -1) - q, g.x(g.hi, 1) + q];
        lintels.push([a, b]);
        fixed.push({ lo: a, hi: a + q * (r() - 0.3) * 0.5 }, { lo: b, hi: b - q * (r() - 0.3) * 0.5 });
      }
    });
    fixed.sort((a, b) => a.lo - b.lo);
    const stops = [...fixed, { lo: o.x1, hi: o.x1 }];
    let last = row[0];
    for (const stop of stops) {
      const span = stop.lo - last.lo;
      const c = (last.lo + stop.lo) / 2;
      const whole = lintels.some(([p, q]) => c > p && c < q) || gates.some((g) => mid > g.lo && mid < g.hi && within(g, c, mid));
      const m = whole ? 1 : Math.max(1, Math.round(span / (size * (arched ? 1 : 0.7 + r() * 0.75))));
      const shift = j % 2 ? 0.5 : 0;
      if (arched && !whole) {
        // Each upright joint stands on the crown of the arch under it.
        for (let i = 1; i < m + (shift ? 1 : 0); i++) {
          const x = last.lo + (span * (i - shift)) / m;
          row.push({ lo: x, hi: x });
        }
      } else {
        for (let i = 1; i < m; i++) {
          const x = last.lo + (span * clamp((i + (shift - 0.25) * 0.5 + (r() - 0.5) * 0.75) / m, 0.16 / m, 1 - 0.16 / m));
          row.push({ lo: x, hi: x + (r() - 0.5) * course * 0.62 * (o.wild ?? 0.7) });
        }
      }
      row.push(stop);
      last = stop;
    }
    joints.push(row);
  }
  // Each bed as a line, stepping where a joint meets it from over or under.
  const wild = (o.wild ?? 0.7) * course * 0.48;
  const lines: V2[][] = beds.map((y, j) => {
    const keeps = (x: number): boolean => gates.some((g) => (on(j, g.hi) || on(j, g.lo)) && within(g, x, y, size * 0.6));
    if (j === 0 || j === rows) return [[o.x0, y], [o.x1, y]];
    if (arched) return joints[j - 1].slice(0, -1).flatMap((q, i, all): V2[] => {
      const [a, b] = [q.hi, joints[j - 1][i + 1].hi];
      const up = keeps(a) || keeps(b) || keeps((a + b) / 2) ? 0 : Math.min((b - a) * 0.14, course * 0.28);
      const n = up > 0.02 ? 7 : 1;
      return [...Array(n + (i === all.length - 1 ? 1 : 0)).keys()].map((k): V2 => [lerp(a, b, k / n), y + up * (1 - ((2 * k) / n - 1) ** 2)]);
    });
    const xs = [...joints[j].map((q) => q.lo), ...joints[j - 1].map((q) => q.hi)].sort((a, b) => a - b);
    const line: V2[] = [];
    let level = 0;
    xs.forEach((x, i) => {
      const wall0 = i === 0 || i === xs.length - 1;
      const gate = gates.some((g) => y > g.lo + 0.01 && y < g.hi - 0.01 && (Math.abs(x - g.x(y, -1)) < 0.02 || Math.abs(x - g.x(y, 1)) < 0.02));
      const room = Math.min(i ? x - xs[i - 1] : 9, i + 1 < xs.length ? xs[i + 1] - x : 9);
      const next = keeps(x) || keeps(xs[Math.min(xs.length - 1, i + 1)]) ? 0 : (r() - 0.5) * 2 * wild;
      if (wall0 || gate || room < 0.3) line.push([x, y + level]);
      else {
        // a step: a slanting bit of bed beside the joint, never a notch too fine to cut
        const w = Math.min(0.16, room * 0.3);
        line.push([x, y + level], [x + w, y + next]);
        level = next;
      }
    });
    return line.filter((p, i, all) => i === 0 || p[0] - all[i - 1][0] > 1e-4);
  });
  const bedAt = (j: number, x: number): number => {
    const l = lines[j];
    for (let i = 0; i + 1 < l.length; i++) if (x >= l[i][0] - 1e-6 && x <= l[i + 1][0] + 1e-6) return lerp(l[i][1], l[i + 1][1], clamp((x - l[i][0]) / (l[i + 1][0] - l[i][0])));
    return l[l.length - 1][1];
  };
  const deep = sheer ? 0.03 : 0.075;
  const slot = o.slot ?? 'wall';
  for (let j = 0; j < rows; j++) for (let i = 0; i + 1 < joints[j].length; i++) {
    const [a, b] = [joints[j][i], joints[j][i + 1]];
    const mid = (beds[j] + beds[j + 1]) / 2;
    const c = (a.lo + b.lo) / 2;
    if (gates.some((g) => mid > g.lo && mid < g.hi && within(g, c, mid))) continue;
    const low = lines[j].filter((p) => p[0] > a.lo + 1e-4 && p[0] < b.lo - 1e-4);
    const top = lines[j + 1].filter((p) => p[0] > a.hi + 1e-4 && p[0] < b.hi - 1e-4);
    const poly: V2[] = [[a.lo, bedAt(j, a.lo)], ...low, [b.lo, bedAt(j, b.lo)], [b.hi, bedAt(j + 1, b.hi)], ...[...top].reverse(), [a.hi, bedAt(j + 1, a.hi)]];
    fitted(out, poly, { slot, deep, seed: seed * 53 + j * 31 + i, sheer, proud: o.proud ?? 0.05, tone: o.tone });
  }
  // Within each gate: its sides, its head, its sill, as deep as the wall, of the same few blocks.
  for (const g of gates) {
    const ring: V2[] = [[g.x(g.hi, -1), g.hi], [g.x(g.lo, -1), g.lo], [g.x(g.lo, 1), g.lo], [g.x(g.hi, 1), g.hi]];
    const t = o.thick ?? 1.2;
    const edges = g.lo > y0 + 0.01 ? [0, 1, 2, 3] : [0, 2, 3];
    for (const e of edges) {
      const [p, q] = [ring[e], ring[(e + 1) % 4]];
      const m = e === 1 || e === 3 ? 1 : Math.max(1, Math.round((g.hi - g.lo) / course));
      const cuts = Math.max(1, Math.round(t / (size * 0.9)));
      // round by left head, left foot, right foot, right head: the open way is on the left hand
      const inward = norm3([p[1] - q[1], q[0] - p[0], 0]);
      for (let u = 0; u < m; u++) for (let v = 0; v < cuts; v++) {
        const at = (s: number, z: number): V3 => [lerp(p[0], q[0], s), lerp(p[1], q[1], s), z];
        const [z0, z1] = [-deep - ((t - deep) * v) / cuts, -deep - ((t - deep) * (v + 1)) / cuts];
        const f = [at(u / m, z0), at((u + 1) / m, z0), at((u + 1) / m, z1), at(u / m, z1)];
        out.sheet(slot).face(f, inward, dim(o.tone ?? PLAIN, 0.84 + r() * 0.1), (w) => (w[2] < -t + 0.01 ? 0.7 : 1));
      }
    }
  }
  return out;
}

/** One block by its outline on the wall: its edge at the bottom of the joint, its arris, its face a little out and a little askew. */
function fitted(out: Parts, poly: V2[], o: { slot: Slot; deep: number; seed: number; sheer: boolean; proud: number; tone?: Tone }): void {
  const r = stream(o.seed * 7 + 3);
  const pts = poly.filter((p, i) => Math.hypot(p[0] - poly[(i + 1) % poly.length][0], p[1] - poly[(i + 1) % poly.length][1]) > 0.02);
  const n = pts.length;
  if (n < 3) return;
  const len = pts.map((p, i) => Math.hypot(pts[(i + 1) % n][0] - p[0], pts[(i + 1) % n][1] - p[1]));
  const dir = pts.map((p, i): V2 => [(pts[(i + 1) % n][0] - p[0]) / len[i], (pts[(i + 1) % n][1] - p[1]) / len[i]]);
  const inset = (d: number): V2[] => pts.map((p, i) => {
    const k = (i + n - 1) % n;
    const [e, f] = [dir[k], dir[i]];
    const q = Math.min(d, Math.min(len[k], len[i]) * 0.42);
    const m: V2 = [-e[1] - f[1], e[0] + f[0]];
    const l = Math.hypot(...m);
    if (l < 0.2) return [p[0] - e[1] * q, p[1] + e[0] * q];
    const s = Math.min(1.5, 2 / (l * l)) ;
    return [p[0] + m[0] * s * q, p[1] + m[1] * s * q];
  });
  const c: V2 = [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n];
  const [tx, ty, z] = [(r() - 0.5) * o.proud * 0.5, (r() - 0.5) * o.proud * 0.5, r() * o.proud];
  const face = (p: V2, k: number): V3 => [p[0], p[1], k * (z + tx * (p[0] - c[0]) + ty * (p[1] - c[1]))];
  const sheet = out.sheet(o.slot);
  const tone = dim(o.tone ?? PLAIN, 0.88 + r() * 0.22);
  const off: V2 = [r() * 8, r() * 8];
  if (o.sheer) {
    const [a, b] = [pts.map((p): V3 => [p[0], p[1], -o.deep]), inset(0.02).map((p) => face(p, 1))]; // (no finer: at the game's resolution a hair's breadth breaks into dashes)
    for (let i = 0; i < n; i++) {
      const m: V3 = norm3([dir[i][1], -dir[i][0], 0.35]);
      const q = (i + 1) % n;
      sheet.face([a[i], a[q], b[q], b[i]], m, tone, 0.4);
    }
    sheet.face(b, [0, 0, 1], tone, 1, off);
    return;
  }
  const w = clamp(Math.sqrt(Math.abs(area(pts))) * 0.13, 0.08, 0.2);
  const rings: V3[][] = [pts.map((p): V3 => [p[0], p[1], -o.deep]), inset(w * 0.24).map((p): V3 => add3(face(p, 0.7), [0, 0, -o.deep * 0.42])), inset(w * 0.62).map((p) => add3(face(p, 0.95), [0, 0, -o.deep * 0.1])), inset(w * 1.15).map((p) => face(p, 1))];
  const lean = [0.25, 1.0, 3.2, 1e3];
  const shade = [0.42, 0.74, 0.95, 1];
  const ids = rings.map((ring, k) => ring.map((p, i) => {
    const e = dir[(i + n - 1) % n];
    const m: V2 = [(e[1] + dir[i][1]) / 2, -(e[0] + dir[i][0]) / 2];
    return sheet.corner(p, norm3([m[0], m[1], lean[k]]), p[0] + off[0], p[1] + off[1], tone, shade[k]);
  }));
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    sheet.quad(ids[k][i], ids[k][j], ids[k + 1][j], ids[k + 1][i]);
  }
  sheet.face(rings[3], [0, 0, 1], tone, 1, off);
}

export interface WrongPortalOptions {
  wide: number; // clear, at its foot
  high: number; // clear
  frames?: number; // (4)
  wrong?: number; // how wrong: 1 a few degrees
  step?: number; // a frame's breadth
  deep?: number; // how far each lies behind the last (0.42)
  leaf?: boolean; // shut by one slab, set askew
  slot?: Slot;
  seed?: number;
  tone?: Tone;
  band?: BandKind | null; // carved on its outermost frame (null: none)
}

/**
 * A portal of nested frames, each cut from single stones and each leaning its own few degrees, so that no two of its lines agree and the eye cannot say whether it stands or lies. Its
 * face z = 0. `front` is the hole to leave in the wall, `inner` the way through (x, y). `leaf`: it is shut by one slab, set askew.
 */
export function wrongPortal(o: WrongPortalOptions): { parts: Parts; front: V2[]; inner: V2[] } {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 211);
  const k = ((o.wrong ?? 1) * Math.PI) / 180;
  const n = o.frames ?? 4;
  const step = o.step ?? o.wide * 0.085;
  const deep = o.deep ?? 0.42;
  const slot = o.slot ?? 'trim';
  /** The four corners of frame i: lintel and jambs each turned by a few degrees of their own. */
  const quad = (i: number): V2[] => {
    const [a, h] = [o.wide / 2 + (n - i) * step, o.high + (n - i) * step * 1.15];
    const [l, q, t] = [(r() * 5 - 1) * k, (r() * 5 - 1.5) * k, (r() - 0.5) * 7 * k];
    const top = (x: number): number => h + Math.tan(t) * x;
    const left = -a + Math.tan(l) * h;
    const right = a - Math.tan(q) * h;
    return [[-a, -0.3], [left, top(left)], [right, top(right)], [a, -0.3]];
  };
  const quads = [...Array(n + 1).keys()].map(quad);
  // none may cross the one before it
  for (let i = 1; i <= n; i++) quads[i] = quads[i].map((p, j): V2 => [j < 2 ? Math.max(p[0], quads[i - 1][j][0] + step * 0.45) : Math.min(p[0], quads[i - 1][j][0] - step * 0.45), j === 1 || j === 2 ? Math.min(p[1], quads[i - 1][j][1] - step * 0.5) : p[1]]);
  const tone = o.tone ?? PLAIN;
  for (let i = 0; i < n; i++) {
    const [A, B] = [quads[i], quads[i + 1]];
    const [z, back] = [-i * deep + (i ? 0 : 0.06), -(i + 1) * deep];
    const c = 0.035;
    // Three stones: two jambs and a lintel over them. The outermost laps over the wall's edge, each other goes on behind the one before it.
    const lap = (p: V2): V2 => [p[0] + Math.sign(p[0]) * 0.1, p[1] > 1 ? p[1] + 0.1 : p[1]];
    const faces: V2[][] = [[lap(A[0]), B[0], B[1], lap(A[1])], [B[3], lap(A[3]), lap(A[2]), B[2]], [lap(A[1]), B[1], B[2], lap(A[2])]];
    faces.forEach((f, q) => {
      const mid: V2 = [(f[0][0] + f[1][0] + f[2][0] + f[3][0]) / 4, (f[0][1] + f[1][1] + f[2][1] + f[3][1]) / 4];
      const shrunk = f.map((p): V2 => [p[0] + Math.sign(mid[0] - p[0]) * c * 0.25, p[1] + Math.sign(mid[1] - p[1]) * c * 0.25]);
      const s: V3[] = [shrunk[0], shrunk[1], shrunk[3], shrunk[2]].flatMap((p): V3[] => [[p[0], p[1], back - 0.02], [p[0], p[1], z + (r() - 0.5) * 0.03]]);
      // corners: x by bit 0, y by bit 1, z by bit 2
      stone(out, [s[0], s[2], s[4], s[6], s[1], s[3], s[5], s[7]], { slot, seed: seed * 3 + i * 7 + q, bevel: c, rough: 0.008, tone: dim(tone, 0.94 + r() * 0.1), long: q === 2 ? 0 : 1 });
      // the joint's dark
      out.sheet('core').face(f.map((p): V3 => [p[0], p[1], z - 0.09]), [0, 0, 1], [0.2, 0.2, 0.2]);
    });
  }
  if (o.band !== null && o.wide > 2) {
    const [A, B] = [quads[0], quads[1]];
    const long = Math.hypot(A[2][0] - A[1][0], A[2][1] - A[1][1]) * 0.86;
    const h = Math.min(Math.abs(A[1][1] - B[1][1]), Math.abs(A[2][1] - B[2][1])) * 0.62;
    if (h > 0.16) out.add(band({ wide: long, high: h, kind: o.band ?? 'dots', seed, slot, tone: o.tone }), { at: [(A[1][0] + A[2][0]) / 2, (A[1][1] + B[1][1] + A[2][1] + B[2][1]) / 4 - h / 2, 0.075], roll: Math.atan2(A[2][1] - A[1][1], A[2][0] - A[1][0]) });
  }
  const inner = quads[n];
  if (o.leaf) {
    const z = -n * deep + 0.12;
    const s = inner.map((p): V2 => [p[0] * 1.03, p[1] > 1 ? p[1] * 1.01 : p[1] - 0.05]);
    stone(out, [[s[0][0], s[0][1], z - 0.5], [s[3][0], s[3][1], z - 0.5], [s[1][0], s[1][1], z - 0.56], [s[2][0], s[2][1], z - 0.4], [s[0][0], s[0][1], z], [s[3][0], s[3][1], z + 0.05], [s[1][0], s[1][1], z - 0.12], [s[2][0], s[2][1], z + 0.02]], { slot, seed: seed + 77, bevel: 0.03, rough: 0.01, tone: dim(tone, 0.9), long: 1 });
  }
  return { parts: out, front: quads[0], inner };
}

/** A star in plan with `n` blunt points: the plan of the Old Ones' halls. For walls, floors and domes alike; counted as `circle` is. */
export function starLine(r: number, inner = 0.62, n = 5, blunt = 0.24, from = 0): V2[] {
  const at = (a: number, q: number): V2 => [Math.sin(a) * q, -Math.cos(a) * q];
  const w = (Math.PI * 2) / n;
  return [...Array(n).keys()].flatMap((i): V2[] => [at(from + i * w - w * blunt * 0.5, r), at(from + i * w + w * blunt * 0.5, r), at(from + (i + 0.5) * w, r * inner)]);
}

export type BandKind = 'dots' | 'star' | 'arabesque' | 'fret' | 'scale' | 'curves' | 'plain';

/**
 * A carved band, its foot y = 0, its face z = 0, sunk between two fillets. `dots`: cartouches with groups of dots in patterns of five, the Old Ones' hand; `star`: their five-rayed
 * figures; `cell`: metres to a piece, for one that is to be wound about a tower (0.5). `arabesque`: lines woven at fifths of a turn; `curves`: the Great Race's curved writing; `fret` and `scale`: K'n-yan's, stepped keys and the overlapping plates of Yig.
 */
export function band(o: { wide: number; high: number; kind: BandKind; seed?: number; slot?: Slot; tone?: Tone; deep?: number; cell?: number }): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 307);
  const slot = o.slot ?? 'trim';
  const d = o.deep ?? Math.min(0.06, o.high * 0.09);
  const edge = o.high * 0.1;
  const a = o.wide / 2;
  const tone = o.tone ?? PLAIN;
  const sheet = out.sheet(slot);
  const [lo, hi] = [edge, o.high - edge];
  const h = hi - lo;
  // fillets, the sunk ground between them
  const pieces = o.cell ? Math.max(1, Math.ceil(o.wide / o.cell)) : 1;
  const xs = [...Array(pieces + 1).keys()].map((i) => -a + (o.wide * i) / pieces);
  for (const [y0, y1] of [[0, lo], [hi, o.high]]) sweep(out, pen(-0.02, y0).to(d * 0.35, y0).to(d * 0.35, y1).to(-0.02, y1).done(), runTrack(xs.map((x): V2 => [x, 0]), 0), { slot, tone, seed, start: 'flat', end: 'flat' });
  for (let i = 0; i < pieces; i++) sheet.face([[xs[i], lo, 0.001], [xs[i + 1], lo, 0.001], [xs[i + 1], hi, 0.001], [xs[i], hi, 0.001]], [0, 0, 1], dim(tone, 0.72));
  /** No stretch longer than what may be bent. */
  const cutUp = (pts: readonly V2[], closed: boolean): V2[] => (o.cell ? pts.flatMap((p, i): V2[] => {
    if (!closed && i === pts.length - 1) return [p];
    const q = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.ceil(Math.abs(q[0] - p[0]) / (o.cell! * 0.7)));
    return [...Array(n).keys()].map((k): V2 => [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]);
  }) : [...pts]);
  const rib = (pts: readonly V2[], w: number, closed = false, z = d): void => {
    const p = pen(w / 2, 0, 3).to(w / 2, z * 0.5).cove(w * 0.28, z).to(-w * 0.28, z).cove(-w / 2, z * 0.5).to(-w / 2, 0).done();
    sweep(out, { closed: false, knots: p.knots }, archTrack(cutUp(pts, closed), 0, closed, 50), { slot, tone, wall: false, seed });
  };
  const dot = (x: number, y: number, q: number): void => {
    const m = 7;
    const ring = (k: number, z: number): V3[] => [...Array(m).keys()].map((i): V3 => [x + Math.cos((i / m) * Math.PI * 2) * q * k, y + Math.sin((i / m) * Math.PI * 2) * q * k, z]);
    loft(out, slot, ring(1, 0), ring(0.72, Math.min(d, q) * 0.75), { closed: true, facing: (p) => [p[0] - x, p[1] - y, q * 0.6], tone });
    sheet.face(ring(0.72, Math.min(d, q) * 0.75), [0, 0, 1], tone);
  };
  const mid = (lo + hi) / 2;
  if (o.kind === 'dots') {
    let x = -a + h * 0.15;
    while (x < a - h * 0.9) {
      const w = h * (0.9 + r() * 1.1);
      if (x + w > a - h * 0.05) break;
      const [c, q, s] = [x + w / 2, w / 2 - h * 0.07, h * 0.43];
      const k = h * 0.16;
      rib([[c - q + k, mid - s], [c + q - k, mid - s], [c + q, mid - s + k], [c + q, mid + s - k], [c + q - k, mid + s], [c - q + k, mid + s], [c - q, mid + s - k], [c - q, mid - s + k]], h * 0.07, true, d * 0.8);
      const groups = Math.max(1, Math.round(w / (h * 0.62)));
      for (let g = 0; g < groups; g++) {
        const gx = c - q + (2 * q * (g + 0.5)) / groups;
        const turn = r() * 6;
        for (let i = 0; i < 5; i++) if (r() > 0.22) dot(gx + Math.sin(turn + i * 1.2566) * h * 0.2, mid + Math.cos(turn + i * 1.2566) * h * 0.24, h * (0.045 + r() * 0.03));
        if (r() > 0.4) dot(gx, mid, h * 0.07);
      }
      x += w + h * 0.1;
    }
  } else if (o.kind === 'star') {
    const n = Math.max(1, Math.round(o.wide / (h * 1.15)));
    for (let i = 0; i < n; i++) {
      const c = -a + (o.wide * (i + 0.5)) / n;
      for (let k = 0; k < 5; k++) {
        const t = k * 1.2566;
        const at = (q: number, u: number): V2 => [c + Math.sin(t + u) * q * h, mid + Math.cos(t + u) * q * h];
        // one ray: a ridge with two slopes
        const [p, l, e, m2] = [at(0.46, 0), at(0.17, 0.628), at(0.17, -0.628), [c, mid] as V2];
        const up = (q: V2, z: number): V3 => [q[0], q[1], z];
        for (const s of [l, e]) {
          const f = [up(m2, d * 1.1), up(s, 0), up(p, 0.002)];
          const nn = norm3(cross3(sub3(f[1], f[0]), sub3(f[2], f[0])));
          sheet.face(f, nn[2] < 0 ? mul3(nn, -1) : nn, tone);
        }
      }
      if (i) for (const y of [-0.3, 0, 0.3]) dot(-a + (o.wide * i) / n, mid + y * h, h * 0.045);
    }
  } else if (o.kind === 'arabesque') {
    const n = Math.max(1, Math.round(o.wide / h));
    const step = o.wide / n;
    for (const [s, q] of [[1, 0], [-1, 0], [1, 0.5]] as const) rib([...Array(n * 10 + 1).keys()].map((i): V2 => [-a + (i * step) / 10, mid + Math.sin((i / 10 + q) * Math.PI * 1.2) * h * 0.38 * s]), h * 0.06);
    for (let i = 0; i < n; i++) dot(-a + (i + 0.5) * step, mid, h * 0.08);
  } else if (o.kind === 'curves') {
    let x = -a + h * 0.3;
    while (x < a - h * 0.55) {
      const q = h * (0.2 + r() * 0.14);
      const [t0, t1] = [r() * 6, 2.6 + r() * 2.2];
      const s = r() < 0.5 ? 1 : -1;
      rib([...Array(9).keys()].map((i): V2 => { const u = i / 8; const k = q * (1 - u * 0.62); return [x + Math.cos(t0 + s * u * t1 * 1.5) * k, mid + Math.sin(t0 + s * u * t1 * 1.5) * k * 1.3]; }), h * 0.075);
      if (r() < 0.5) rib([[x - q, lo + h * 0.1], [x, lo + h * 0.06], [x + q, lo + h * 0.12]], h * 0.06);
      if (r() < 0.5) dot(x + q * 0.8, hi - h * 0.14, h * 0.05);
      x += q * 2 + h * (0.1 + r() * 0.1);
    }
  } else if (o.kind === 'fret') {
    const n = Math.max(1, Math.round(o.wide / (h * 1.3)));
    const w = o.wide / n;
    for (let i = 0; i < n; i++) {
      const x = -a + i * w;
      const key: V2[] = [[0.02, 0.1], [0.9, 0.1], [0.9, 0.86], [0.26, 0.86], [0.26, 0.38], [0.64, 0.38], [0.64, 0.62], [0.44, 0.62]];
      rib((i % 2 ? key.map(([u, v]): V2 => [1 - u, v]).reverse() : key).map(([u, v]): V2 => [x + u * w, lo + v * h]), h * 0.11);
    }
  } else if (o.kind === 'scale') {
    const rows = 3;
    const q = h / (rows + 0.4);
    const n = Math.round(o.wide / (q * 1.25));
    const w = o.wide / n;
    for (let j = 0; j < rows; j++) for (let i = 0; i < n + (j % 2); i++) {
      const x = -a + (i + (j % 2 ? 0 : 0.5)) * w;
      const top = hi - j * q;
      const line = [...Array(6).keys()].map((k): V2 => { const t = Math.PI * (k / 5); return [clamp(x - Math.cos(t) * w * 0.52, -a, a), top - q * 0.55 - Math.sin(t) * q * 0.75]; });
      const z = d * (0.35 + 0.18 * (rows - j));
      const up = [[clamp(x - w * 0.5, -a, a), top, z * 0.35], [clamp(x + w * 0.5, -a, a), top, z * 0.35]] as V3[];
      sheet.face([up[0], ...line.map(([p, s]): V3 => [p, s, z]), up[1]], norm3([0, 0.25, 1]), dim(tone, 0.92 + r() * 0.14));
      loft(out, slot, line.map(([p, s]): V3 => [p, s, z]), line.map(([p, s]): V3 => [p, s, 0]), { facing: (p) => [p[0] - x, p[1] - top, 0], tone: dim(tone, 0.6) });
    }
  }
  return out;
}

/** Octagonal flags with a small square in each corner, as in the Great Race's city; or hexagons, or great squares. Their heads at y = 0; x across, z along; `worn` sinks the middle of the way. */
export function flags(o: { wide: number; long: number; kind?: 'octagon' | 'hexagon' | 'square'; size?: number; joint?: number; worn?: number; seed?: number; slot?: Slot; tone?: Tone; gone?: (x: number, z: number) => boolean }): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const kind = o.kind ?? 'octagon';
  const s = o.size ?? 1.6;
  const j = o.joint ?? 0.014;
  const [nx, nz] = [Math.max(1, Math.round(o.wide / s)), Math.max(1, Math.round(o.long / (kind === 'hexagon' ? s * 0.866 : s)))];
  const [w, l] = [o.wide / nx, o.long / nz];
  const r = stream(seed * 17);
  const [A, B] = [o.wide / 2, o.long / 2];
  const flag = (poly: V2[]): void => {
    const cut = poly.map((p): V2 => [clamp(p[0], -A, A), clamp(p[1], -B, B)]).filter((p, i, all) => Math.hypot(p[0] - all[(i + 1) % all.length][0], p[1] - all[(i + 1) % all.length][1]) > 0.01);
    const c: V2 = [cut.reduce((q, p) => q + p[0], 0) / cut.length, cut.reduce((q, p) => q + p[1], 0) / cut.length];
    if (cut.length < 3 || Math.abs(area(cut)) < 0.01 || o.gone?.(c[0], c[1])) return;
    const sink = (o.worn ?? 0.3) * 0.03 * Math.exp(-((c[0] / (o.wide * 0.2)) ** 2)) + r() * 0.006;
    const [tx, tz] = [(r() - 0.5) * 0.006, (r() - 0.5) * 0.006];
    const tone = dim(o.tone ?? PLAIN, 0.9 + r() * 0.2);
    const at = (q: number, y: number): V3[] => cut.map(([x, z]): V3 => { const e = Math.hypot(x - c[0], z - c[1]); const m = (e - q) / e; return [c[0] + (x - c[0]) * m, y - sink + (x - c[0]) * tx + (z - c[1]) * tz, c[1] + (z - c[1]) * m]; });
    const [top, low] = [at(j * 1.9 + 0.012, 0), at(j * 0.5, -0.02)];
    const off: V2 = [r() * 6, r() * 6];
    out.sheet(o.slot ?? 'floor').face(top, [0, 1, 0], tone, 1, off);
    loft(out, o.slot ?? 'floor', top, low, { closed: true, facing: (p) => [p[0] - c[0], 0.02, p[2] - c[1]], tone: dim(tone, 0.55) });
  };
  for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) {
    const [x, z] = [-A + i * w, -B + k * l];
    if (kind === 'square') flag([[x, z], [x + w, z], [x + w, z + l], [x, z + l]].map(([p, q]): V2 => [p - (k % 2 ? w / 2 : 0), q]));
    else if (kind === 'hexagon') {
      const c = x + (k % 2 ? w / 2 : 0);
      flag([0, 1, 2, 3, 4, 5].map((m): V2 => [c + Math.sin((m / 6) * Math.PI * 2) * w * 0.5774, z + Math.cos((m / 6) * Math.PI * 2) * l * 0.6667]));
    } else {
      const e = 0.2929;
      flag([[x + w * e, z], [x + w * (1 - e), z], [x + w, z + l * e], [x + w, z + l * (1 - e)], [x + w * (1 - e), z + l], [x + w * e, z + l], [x, z + l * (1 - e)], [x, z + l * e]]);
      flag([[x - w * e, z], [x, z - l * e], [x + w * e, z], [x, z + l * e]]);
    }
  }
  out.sheet('core').face([[-A, -0.03, B], [A, -0.03, B], [A, -0.03, -B], [-A, -0.03, -B]], [0, 1, 0], [0.22, 0.21, 0.2]);
  return out;
}

/** Rounds the corners of an outline by r metres. */
export function rounded(line: readonly V2[], r: number, n = 6): V2[] {
  return line.flatMap((p, i): V2[] => {
    const [a, b] = [line[(i + line.length - 1) % line.length], line[(i + 1) % line.length]];
    const [u, v] = [norm3([a[0] - p[0], a[1] - p[1], 0]), norm3([b[0] - p[0], b[1] - p[1], 0])];
    const q = Math.min(r, Math.hypot(a[0] - p[0], a[1] - p[1]) * 0.45, Math.hypot(b[0] - p[0], b[1] - p[1]) * 0.45);
    return [...Array(n + 1).keys()].map((k): V2 => {
      const t = k / n;
      const [s, m, e] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      return [s * (p[0] + u[0] * q) + m * p[0] + e * (p[0] + v[0] * q), s * (p[1] + u[1] * q) + m * p[1] + e * (p[1] + v[1] * q)];
    });
  });
}

/** A room cut out of one stone: its walls run into its roof through a hollow with no joint anywhere. `line` in plan (either way round); its floor is yours. */
export function onepiece(o: { line: readonly V2[]; high: number; foot?: number; cove?: number; lean?: number; roof?: boolean; slot?: Slot; seed?: number; tone?: Tone }): Parts {
  const out = new Parts();
  const slot = o.slot ?? 'trim';
  const line = area(o.line) > 0 ? [...o.line] : [...o.line].reverse();
  const f = o.foot ?? 0.1;
  const l = o.lean ?? 0;
  // The hollow may be no broader than its corners are round, or it would cross itself there.
  const way = line.map((p, i): V3 => norm3([line[(i + 1) % line.length][0] - p[0], line[(i + 1) % line.length][1] - p[1], 0]));
  const turn = way.map((d, i) => { const e = way[(i + line.length - 1) % line.length]; return Math.tan(Math.atan2(e[0] * d[1] - e[1] * d[0], e[0] * d[0] + e[1] * d[1]) / 2); });
  const most = line.reduce((s, p, i) => { const q = line[(i + 1) % line.length]; const k = turn[i] + turn[(i + 1) % line.length]; return k > 1e-3 ? Math.min(s, Math.hypot(q[0] - p[0], q[1] - p[1]) / k) : s; }, Infinity);
  const c = Math.max(0.05, Math.min(o.cove ?? Math.min(1.2, o.high * 0.3), most * 0.96 - l));
  const p = pen(f, 0, 7).cove(0, f).to(l * 0.5, (o.high - c) * 0.5).to(l, o.high - c).cove(l + c, o.high).done();
  const knots = [...p.knots];
  // the hollow over the wall must curve away from it, not over it: laid by hand
  const k = knots.findIndex((q) => q.y >= o.high - c - 1e-6);
  const curve = [...Array(9).keys()].map((i) => { const a = (i / 8) * Math.PI * 0.5; return { x: l + c * (1 - Math.cos(a)), y: o.high - c + c * Math.sin(a), soft: true }; });
  sweep(out, { closed: false, knots: [...knots.slice(0, k), ...curve] }, runTrack(line, 0, true, 1, 50), { slot, seed: o.seed, tone: o.tone, wall: false });
  if (o.roof !== false) {
    const inner = runTrack(line, 0, true, 1);
    const ring = line.map((q, i): V3 => {
      const [x0, x1] = [inner.x[(i + line.length - 1) % line.length], inner.x[i % inner.x.length]];
      const m = add3(x0, x1);
      const s = (l + c) / Math.max(0.3, (1 + x0[0] * x1[0] + x0[2] * x1[2]));
      return [q[0] + m[0] * s, o.high, q[1] + m[2] * s];
    });
    out.sheet(slot).face(ring, [0, -1, 0], o.tone);
  }
  return out;
}

/** Turns what stands upright into what does not quite: it leans, twists as it rises, and its level lines tip, all by a few degrees. */
export const askew = (parts: Parts, o: { lean?: V2; twist?: number; tip?: number; high: number }): Parts => parts.bend(([x, y, z]) => {
  const t = y / o.high;
  const a = ((o.twist ?? 0) * Math.PI * t) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [x * c + z * s + (o.lean?.[0] ?? 0) * t, y + Math.tan(((o.tip ?? 0) * Math.PI) / 180) * x * t, -x * s + z * c + (o.lean?.[1] ?? 0) * t];
});

/** A monolith set on end: four faces, each tapering its own way. */
export function monolith(o: { high: number; wide: number; deep?: number; taper?: number; lean?: V2; seed?: number; slot?: Slot; tone?: Tone }): Parts {
  const out = new Parts();
  const r = stream((o.seed ?? 1) * 11);
  const d = o.deep ?? o.wide * 0.7;
  const k = o.taper ?? 0.72;
  const c: V3[] = [];
  for (let i = 0; i < 8; i++) {
    const t = i & 2 ? k * (0.92 + r() * 0.16) : 1;
    c.push([(i & 1 ? 0.5 : -0.5) * o.wide * t + (i & 2 ? (o.lean?.[0] ?? 0) : 0), i & 2 ? o.high * (0.95 + r() * 0.08) : -0.1, (i & 4 ? 0.5 : -0.5) * d * t + (i & 2 ? (o.lean?.[1] ?? 0) : 0)]);
  }
  stone(out, c, { slot: o.slot ?? 'trim', seed: o.seed, bevel: 0.05, rough: 0.015, tone: o.tone, long: 1 });
  return out;
}
