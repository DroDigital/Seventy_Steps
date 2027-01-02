/**
 * The carpenter's and the joiner's: posts and beams with their arrises taken off and the cut stopped short of the ends, ceilings of summer beam, joists and boards, framed walls with plaster
 * between, wainscot, plaster fallen from its laths, and the props a mine stands on. What is in a wall is drawn as an opening is: its face z = 0, its foot y = 0, its middle the origin.
 */

import { add3, clamp, cross3, dim, lerp, mad3, mul3, noise2, norm3, Parts, stream, sub3, len3, type Slot, type Tone, type V2, type V3 } from './mesh';
import { moulding, pen, type MouldingName } from './profile';
import { beam, block, loft, lump, stone } from './stone';
import { freeTrack, runTrack, sweep } from './sweep';
import { wall } from './wall';

export interface ChamferOptions {
  chamfer?: number; // (a seventh of its breadth)
  stop?: number; // metres from each end where the cut begins (0.3); 0: it runs through
  which?: 'all' | 'under'; // a ceiling beam's two lower arrises, or all four
  slot?: Slot;
  seed?: number;
  tone?: Tone;
  up?: V3;
  sag?: number; // metres its middle hangs (0)
  ends?: boolean; // its two ends are drawn (true)
}

/** A hewn timber from a to b, its arrises cut off between two stops (the lamb's tongue of every framed house), hanging a little in its middle. */
export function hewn(out: Parts, a: V3, b: V3, w: number, h: number, o: ChamferOptions = {}): void {
  const slot = o.slot ?? 'timber';
  const sheet = out.sheet(slot);
  const long = len3(sub3(b, a));
  const d = norm3(sub3(b, a));
  const up = o.up ?? [0, 1, 0];
  let x = cross3(up, d);
  if (len3(x) < 1e-3) x = cross3([0, 0, 1], d);
  x = norm3(x);
  const y = cross3(d, x);
  const r = stream((o.seed ?? 1) * 19 + 5);
  const k = 0.9 + r() * 0.2;
  const tone: Tone = dim(o.tone ?? [1, 1, 1], k);
  const c = o.chamfer ?? Math.min(w, h) / 7;
  const stop = Math.min(o.stop ?? 0.3, long * 0.2);
  const tongue = Math.min(0.09, long * 0.05);
  const rows: [s: number, cut: number][] = stop > 0 ? [[0, 0], [stop, 0], [stop + tongue * 0.45, c * 0.72], [stop + tongue, c]] : [[0, c]];
  const middle = Math.max(1, Math.round((long - 2 * (stop + tongue)) / 1.4));
  for (let i = 1; i < middle; i++) rows.push([lerp(stop + tongue, long - stop - tongue, i / middle), c]);
  rows.push(...(stop > 0 ? ([[long - stop - tongue, c], [long - stop - tongue * 0.45, c * 0.72], [long - stop, 0], [long, 0]] as [number, number][]) : ([[long, c]] as [number, number][])));
  const jitter = rows.map((): V2 => [(r() - 0.5) * 0.006, (r() - 0.5) * 0.006]);
  const off: V2 = [r() * 4, r() * 4];
  // Eight corners round, two to each arris.
  const ring = (cut: number): V2[] => {
    const [e, f] = [w / 2, h / 2];
    const t = o.which === 'under' ? 0 : cut;
    return [[e, -f + cut], [e, f - t], [e - t, f], [-e + t, f], [-e, f - t], [-e, -f + cut], [-e + cut, -f], [e - cut, -f]];
  };
  const normals: V2[] = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]];
  const at = (i: number, j: number): V3 => {
    const [s, cut] = rows[i];
    const p = ring(cut)[j % 8];
    const t = s / long;
    return mad3(add3(add3(mad3(a, d, s), mul3(x, p[0] + jitter[i][0])), mul3(y, p[1] + jitter[i][1])), up, -(o.sag ?? 0) * 4 * t * (1 - t));
  };
  for (let j = 0; j < 8; j++) {
    const n = add3(mul3(x, normals[j][0]), mul3(y, normals[j][1]));
    const u0 = j * 0.5 + off[0];
    let last: [number, number] | null = null;
    for (let i = 0; i < rows.length; i++) {
      const [p, q] = [at(i, j), at(i, j + 1)];
      const wide = len3(sub3(q, p));
      const ids: [number, number] = [sheet.corner(p, n, u0 - wide / 2, rows[i][0] + off[1], tone), sheet.corner(q, n, u0 + wide / 2, rows[i][0] + off[1], tone)];
      if (last) sheet.quad(last[0], last[1], ids[1], ids[0]);
      last = ids;
    }
  }
  if (o.ends === false) return;
  for (const [i, s] of [[0, -1], [rows.length - 1, 1]] as const) sheet.face([...Array(8).keys()].map((j) => at(i, j)).filter((p, j, all) => len3(sub3(p, all[(j + 1) % 8])) > 1e-5), mul3(d, s), dim(tone, 0.9), 1, off);
}

export interface PostOptions {
  high: number;
  w: number;
  d?: number; // (w)
  flare?: number; // metres broader at its head, toward +z (the gunstock post)
  stop?: number; // where its chamfers end (0.35)
  seed?: number;
  slot?: Slot;
  tone?: Tone;
  pad?: boolean; // on a stone
  lean?: number; // metres its head stands to the side
}

/** An upright: squared, its arrises off between stops; `flare` metres broader at its head on the side of +z, to bear two beams at once (the gunstock post of New England); on a pad of stone if asked. */
export function post(o: PostOptions): Parts {
  const out = new Parts();
  const d = o.d ?? o.w;
  const y0 = o.pad ? 0.14 : -0.03;
  if (o.pad) block(out, [0, -0.05, 0], [o.w * 1.7, 0.2, d * 1.7], { slot: 'trim', seed: (o.seed ?? 1) + 3, bevel: 0.03, rough: 0.012, tone: o.tone });
  const lean = o.lean ?? 0;
  if (!o.flare) hewn(out, [0, y0, 0], [lean, o.high, 0], o.w, d, { seed: o.seed, slot: o.slot, tone: o.tone, stop: o.stop ?? 0.35, up: [0, 0, 1] });
  else {
    const c: V3[] = [];
    for (let i = 0; i < 8; i++) c.push([(i & 1 ? 0.5 : -0.5) * o.w + (i & 2 ? lean : 0), i & 2 ? o.high : y0, i & 4 ? d / 2 + (i & 2 ? o.flare : 0) : -d / 2]);
    stone(out, c, { slot: o.slot ?? 'timber', seed: o.seed, tone: o.tone, long: 1, bevel: 0.022, rough: 0.003 });
  }
  return out;
}

/** A curved or a straight brace from a post's side up to a beam: `reach` along the beam, `drop` down the post. The corner they make is the origin, the beam goes to +x, the plane is z = 0. */
export function brace(out: Parts, at: V3, along: V3, reach: number, drop: number, o: { w?: number; h?: number; curve?: number; seed?: number; slot?: Slot; tone?: Tone } = {}): void {
  const [w, h] = [o.w ?? 0.09, o.h ?? 0.16];
  const a: V3 = [at[0], at[1] - drop, at[2]];
  const b = mad3(at, along, reach);
  const n = o.curve ? 7 : 1;
  const d = norm3(sub3(b, a));
  const in2 = norm3(cross3(cross3(d, sub3(at, a)), d)); // toward the corner
  const pts = [...Array(n + 1).keys()].map((i): V3 => mad3([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), lerp(a[2], b[2], i / n)], in2, (o.curve ?? 0) * 4 * (i / n) * (1 - i / n)));
  const side = norm3(cross3(along, [0, 1, 0]));
  sweep(out, { closed: true, knots: [[w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]].map(([x, y]) => ({ x, y, soft: false })) }, freeTrack(pts, () => cross3(side, d), false, 40), { slot: o.slot ?? 'timber', seed: o.seed, tone: o.tone });
}

export interface BoardsOptions {
  wide: number; // x
  long: number; // z; the boards run along z
  board?: number; // about how broad each is (0.26)
  thick?: number; // (0.032)
  gap?: number; // (0.005)
  seed?: number;
  tone?: Tone;
  under?: boolean; // their undersides are seen (true)
  lengths?: number; // metres to a butt (4.2)
  gone?: (x: number, z: number) => boolean; // where boards are broken away
  slot?: Slot;
}

/** Wide boards laid side by side, each its own breadth and colour, cupped a little, butted here and there. Their heads lie at y = 0. */
export function boards(o: BoardsOptions): Parts {
  const out = new Parts();
  const r = stream((o.seed ?? 1) * 71);
  const [t, gap] = [o.thick ?? 0.032, o.gap ?? 0.005];
  const each = o.board ?? 0.26;
  const n = Math.max(1, Math.round(o.wide / each));
  let x = -o.wide / 2;
  for (let i = 0; i < n; i++) {
    const end = i === n - 1 ? o.wide / 2 : x + (o.wide / n) * (0.8 + r() * 0.4) * ((o.wide / 2 - x) / ((n - i) * (o.wide / n)));
    const far = o.lengths ?? 4.2;
    const cuts = [-o.long / 2];
    let z = -o.long / 2 + far * (0.35 + r() * 0.65);
    while (z < o.long / 2 - 0.5) {
      cuts.push(z);
      z += far * (0.75 + r() * 0.5);
    }
    cuts.push(o.long / 2);
    for (let k = 0; k + 1 < cuts.length; k++) {
      const spans: [number, number][] = [];
      if (!o.gone) spans.push([cuts[k], cuts[k + 1]]);
      else {
        const m = Math.max(1, Math.round((cuts[k + 1] - cuts[k]) / 0.22));
        const at = (q: number): number => lerp(cuts[k], cuts[k + 1], q / m);
        let from = -1;
        for (let q = 0; q <= m; q++) {
          const open = q === m || o.gone((x + end) / 2, at(q + 0.5));
          if (!open && from < 0) from = q;
          if (open && from >= 0) {
            spans.push([at(from), at(q) - (q < m ? r() * 0.12 : 0)]);
            from = -1;
          }
        }
      }
      for (const [a, b] of spans) {
        if (b - a < 0.1) continue;
        const dy = (r() - 0.5) * 0.006;
        block(out, [(x + end) / 2, -t + dy, (a + b) / 2], [end - x - gap, t, b - a - 0.003], { slot: o.slot ?? 'board', seed: (o.seed ?? 1) * 37 + i * 7 + k, bevel: 0, rough: 0.0012, vary: 0.13, tone: o.tone, skip: o.under === false ? ['-y'] : [], long: 2 });
      }
    }
    x = end;
  }
  return out;
}

export interface CeilingOptions {
  wide: number; // x
  long: number; // z
  y: number; // the underside of its boards
  summer?: boolean | number; // a great beam along z under the joists' ends; or how many of them (true)
  every?: number; // metres from joist to joist (0.52), or from beam to beam where there are no joists
  joists?: boolean; // (true) small timbers along x let into the summer; false: only beams across, at `every` (2.4)
  beam?: V2; // the great timber's breadth and height
  joist?: V2;
  boards?: boolean;
  corbels?: boolean; // stones in the wall under the great timbers' ends
  gone?: BoardsOptions['gone'];
  seed?: number;
  tone?: Tone;
  worn?: number; // how far it hangs and how much is off its square
}

/** A wooden floor seen from beneath: a summer beam, its joists, the boards over them. */
export function ceiling(o: CeilingOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 29);
  const small = o.joists !== false;
  const many = o.summer === false ? 0 : typeof o.summer === 'number' ? o.summer : Math.max(1, Math.round(o.wide / 4.6) - (o.wide < 3 ? 1 : 0));
  const [bw, bh] = o.beam ?? [clamp(o.wide * 0.055, 0.24, 0.42), clamp(o.wide * 0.055, 0.26, 0.46)];
  const [jw, jh] = o.joist ?? [0.085, 0.115];
  const sag = 0.02 + (o.worn ?? 0.3) * 0.06;
  if (small) {
    for (let i = 0; i < many; i++) {
      const x = -o.wide / 2 + (o.wide * (i + 1)) / (many + 1);
      hewn(out, [x, o.y - bh / 2, -o.long / 2 - 0.1], [x, o.y - bh / 2, o.long / 2 + 0.1], bw, bh, { which: 'under', stop: 0.5, chamfer: bw * 0.2, seed: seed + i, tone: o.tone, sag, ends: false });
      if (o.corbels) for (const s of [-1, 1]) block(out, [x, o.y - bh - 0.24, (s * o.long) / 2], [bw * 1.1, 0.26, 0.5], { slot: 'trim', seed: seed + i * 3 + s, bevel: 0.04, tone: o.tone });
    }
    const n = Math.max(1, Math.round(o.long / (o.every ?? 0.52)));
    for (let k = 1; k < n; k++) {
      const z = -o.long / 2 + (o.long * k) / n + (r() - 0.5) * 0.04;
      for (let i = 0; i <= many; i++) {
        const [a, b] = [-o.wide / 2 + (o.wide * i) / (many + 1) + (i ? bw * 0.3 : -0.06), -o.wide / 2 + (o.wide * (i + 1)) / (many + 1) - (i < many ? bw * 0.3 : -0.06)];
        const low = sag * 4 * (k / n) * (1 - k / n);
        beam(out, [a, o.y - jh / 2 - (i ? low : 0), z], [b, o.y - jh / 2 - (i < many ? low : 0), z + (r() - 0.5) * 0.03], jw, jh, { seed: seed * 41 + k * 5 + i, bevel: 0.009, rough: 0.004, tone: o.tone, skip: ['-z', '+z', '+y'] });
      }
    }
  } else {
    const n = Math.max(1, Math.round(o.long / (o.every ?? 2.4)));
    for (let k = 1; k < n; k++) {
      const z = -o.long / 2 + (o.long * k) / n;
      hewn(out, [-o.wide / 2 - 0.1, o.y - bh / 2, z], [o.wide / 2 + 0.1, o.y - bh / 2, z], bw, bh, { which: 'under', stop: 0.45, seed: seed + k, tone: o.tone, sag: sag * 0.7, ends: false });
      if (o.corbels) for (const s of [-1, 1]) {
        const c: V3[] = [];
        for (let i = 0; i < 8; i++) c.push([s * (o.wide / 2 - (i & 1 ? (i & 2 ? 0.34 : 0.1) : -0.1)), o.y - bh - (i & 2 ? 0 : 0.34), z + (i & 4 ? 0.5 : -0.5) * bw * 1.05]);
        stone(out, c, { slot: 'trim', seed: seed + k * 3 + s, bevel: 0.03, rough: 0.008, tone: o.tone });
      }
    }
  }
  if (o.boards !== false) {
    const lay = boards({ wide: o.wide + 0.1, long: o.long + 0.1, seed: seed + 5, tone: dim(o.tone ?? [1, 1, 1], 0.9), gone: o.gone });
    out.add(lay, { at: [0, o.y + 0.032, 0] });
  }
  return out;
}

export interface FrameWallOptions {
  wide: number;
  high: number;
  post?: number; // about how far its posts stand apart (1.5)
  rails?: readonly number[]; // heights of the rails between sill and plate ([high / 2])
  braces?: boolean; // (true) in the outer panels
  size?: number; // a timber's breadth (0.19)
  proud?: number; // how far the wood stands before the plaster (0.022)
  infill?: Slot | null; // ('plaster')
  holes?: readonly (readonly V2[])[]; // openings through it: a door's, a window's. Posts beside them are the joiner's own affair
  skew?: number; // how far it has settled: metres its head has gone to the side (0)
  seed?: number;
  tone?: Tone;
}

/** A framed wall: sill, posts, rails, braces, plate; and between them plaster on its laths, drawn back a finger. */
export function frameWall(o: FrameWallOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 13);
  const s = o.size ?? 0.19;
  const p = o.proud ?? 0.022;
  const a = o.wide / 2;
  const inHole = (x: number, y: number): boolean => (o.holes ?? []).some((h) => x > Math.min(...h.map((q) => q[0])) - s * 0.3 && x < Math.max(...h.map((q) => q[0])) + s * 0.3 && y > Math.min(...h.map((q) => q[1])) && y < Math.max(...h.map((q) => q[1])));
  const piece = (q: V2, t: V2, w: number, i: number): void => {
    const d: V2 = [t[0] - q[0], t[1] - q[1]];
    const n = Math.max(1, Math.round(Math.hypot(...d) / 0.25));
    // cut where an opening goes through it
    let from: number | null = null;
    for (let k = 0; k <= n; k++) {
      const m = (k + 0.5) / n;
      const open = k === n || inHole(q[0] + d[0] * m, q[1] + d[1] * m);
      if (!open && from === null) from = k;
      if (open && from !== null) {
        const [u, v] = [from / n, k / n];
        beam(out, [q[0] + d[0] * u, q[1] + d[1] * u, p - 0.06], [q[0] + d[0] * v, q[1] + d[1] * v, p - 0.06], w * (0.93 + r() * 0.14), 0.12, { up: [0, 0, 1], seed: seed * 23 + i * 7 + k, bevel: 0.009, rough: 0.005, tone: o.tone, skip: ['-y'] });
        from = null;
      }
    }
  };
  const n = Math.max(1, Math.round(o.wide / (o.post ?? 1.5)));
  const xs = [...Array(n + 1).keys()].map((i) => -a + s / 2 + ((o.wide - s) * i) / n + (i && i < n ? (r() - 0.5) * 0.12 : 0));
  const rails = o.rails ?? [o.high / 2];
  piece([-a, s * 0.55], [a, s * 0.55], s * 1.1, 1);
  piece([-a, o.high - s * 0.55], [a, o.high - s * 0.55], s * 1.1, 2);
  xs.forEach((x, i) => piece([x, s * 1.05], [x + (r() - 0.5) * 0.02, o.high - s * 1.05], i === 0 || i === n ? s * 1.15 : s, 10 + i));
  rails.forEach((y, k) => xs.slice(0, -1).forEach((x, i) => piece([x + s * 0.45, y + (r() - 0.5) * 0.02], [xs[i + 1] - s * 0.45, y + (r() - 0.5) * 0.02], s * 0.82, 40 + k * 20 + i)));
  if (o.braces !== false && n > 1) {
    const top = Math.max(0, ...rails.filter((y) => y < o.high * 0.7));
    for (const k of [0, n - 1]) {
      const [l, q] = k === 0 ? [xs[0] + s * 0.4, xs[1] - s * 0.4] : [xs[n] - s * 0.4, xs[n - 1] + s * 0.4];
      const drop = Math.min(o.high - top - s * 1.5, Math.abs(q - l) * 1.3);
      piece([l, o.high - s * 1.05 - drop], [lerp(l, q, 0.96), o.high - s * 1.05], s * 0.75, 90 + k);
    }
  }
  if (o.infill !== null) wall(out, { x0: -a, x1: a, y1: o.high, slot: o.infill ?? 'plaster', holes: o.holes, cell: 1, tone: o.tone });
  if (o.skew) out.bend(([x, y, z]) => [x + (o.skew! * y) / o.high, y, z]);
  return out;
}

export interface WainscotOptions {
  wide: number;
  high: number;
  panel?: number; // a panel's breadth (0.62)
  rows?: readonly number[]; // shares of its height from the foot up
  slot?: Slot; // ('board')
  cap?: MouldingName | null; // ('dado')
  skirting?: MouldingName | null; // ('skirting')
  raised?: boolean; // bevelled fields, as in 1740 (true); false: flat ones between small mouldings, as in 1650
  seed?: number;
  tone?: Tone;
}

/** Panelling along a wall: stiles and rails, and in each frame a panel, raised with a bevel (1740) or flat between small mouldings (1650). `rows` are shares of its height from the foot up. */
export function wainscot(o: WainscotOptions): Parts {
  const out = new Parts();
  const slot = o.slot ?? 'board';
  const seed = o.seed ?? 1;
  const t = 0.028; // the frame's face before the wall
  const w = 0.095;
  const foot = o.skirting === null ? 0 : 0.16;
  const n = Math.max(1, Math.round((o.wide - w) / (o.panel ?? 0.62)));
  const rows = o.rows ?? (o.high > 1.6 ? [0.36, 0.64] : [1]);
  const inner = o.high - foot - w;
  const put = (x0: number, x1: number, y0: number, y1: number, z: number, i: number): void => block(out, [(x0 + x1) / 2, y0, z / 2 - 0.01], [x1 - x0, y1 - y0, z + 0.02], { slot, seed: seed * 31 + i, bevel: 0.0035, rough: 0.0004, vary: 0.05, tone: o.tone, skip: ['-z'], long: x1 - x0 > y1 - y0 ? 0 : 1 });
  const a = o.wide / 2;
  for (let i = 0; i <= n; i++) {
    const x = -a + w / 2 + ((o.wide - w) * i) / n;
    put(x - w / 2, x + w / 2, foot * 0.9, o.high, t, i);
  }
  let y = foot * 0.9;
  put(-a, a, y, y + w, t - 0.0015, 50);
  y += w;
  rows.forEach((share, k) => {
    const top = y + (inner * share) - w * (k === rows.length - 1 ? 0.4 : 1);
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [-a + w + ((o.wide - w) * i) / n, -a + ((o.wide - w) * (i + 1)) / n];
      panelIn(out, x0, x1, y, top, slot, t, o.raised !== false, seed * 7 + k * 40 + i, o.tone);
    }
    const last = k === rows.length - 1;
    put(-a, a, top, last ? o.high : top + w, t - 0.0015, 60 + k);
    y = top + w;
  });
  const line: V2[] = [[-a, t], [a, t]];
  if (o.skirting !== null) {
    block(out, [0, -0.02, t / 2 - 0.01], [o.wide, foot + 0.02, t + 0.02], { slot, seed: seed + 90, bevel: 0, rough: 0, vary: 0.04, tone: o.tone, skip: ['-z', '-y'] });
    sweep(out, moulding(o.skirting ?? 'skirting'), runTrack(line, 0), { slot, seed: seed + 91, tone: o.tone, start: 'flat', end: 'flat' });
  }
  if (o.cap !== null) sweep(out, moulding(o.cap ?? 'dado'), runTrack([[-a, t - 0.004], [a, t - 0.004]], o.high - 0.055), { slot, seed: seed + 92, tone: o.tone, start: 'return', end: 'return' });
  return out;
}

/** One panel in its frame: a small moulding round it, a bevel, a field. */
export function panelIn(out: Parts, x0: number, x1: number, y0: number, y1: number, slot: Slot, t: number, raised: boolean, seed: number, tone?: Tone): void {
  const r = stream(seed);
  const c = dim(tone ?? [1, 1, 1], 0.94 + r() * 0.12);
  const ring = (by: number, z: number): V3[] => [[x0 + by, y0 + by, z], [x1 - by, y0 + by, z], [x1 - by, y1 - by, z], [x0 + by, y1 - by, z]];
  const m = Math.min(x1 - x0, y1 - y0);
  const steps: [number, number][] = raised ? [[0, t], [0.008, t - 0.003], [0.014, 0.006], [0.02, 0.004], [Math.min(0.07, m * 0.22), 0.02]] : [[0, t], [0.006, t - 0.002], [0.016, 0.012], [0.018, 0.006]];
  const off: V2 = [r() * 4, r() * 4];
  const sheet = out.sheet(slot);
  for (let k = 0; k + 1 < steps.length; k++) {
    const [a, b] = [ring(...steps[k]), ring(...steps[k + 1])];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const n = norm3(cross3(sub3(a[j], a[i]), sub3(b[i], a[i])));
      sheet.face([a[i], a[j], b[j], b[i]], n[2] < 0 ? mul3(n, -1) : n, c, k === 1 ? 0.6 : k === 2 ? 0.7 : 1, off, i % 2 ? [0, 1, 0] : [1, 0, 0]);
    }
  }
  sheet.face(ring(...steps[steps.length - 1]), [0, 0, 1], c, 1, off, [0, 1, 0]);
}

export interface FallenPlasterOptions {
  wide: number;
  high: number;
  spots: readonly { x: number; y: number; r: number }[]; // where it has fallen
  holes?: readonly (readonly V2[])[];
  thick?: number; // (0.018)
  stud?: number; // metres from stud to stud (0.42)
  slot?: Slot; // ('plaster')
  seed?: number;
  tone?: Tone;
  through?: boolean; // nothing closes it behind the laths: one looks between them into what lies beyond
}

/** A plastered wall from which some has fallen: a ragged lip, the laths behind it on their studs, and the dark between them; its crumbs at the foot. */
export function fallenPlaster(o: FallenPlasterOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 47);
  const t = o.thick ?? 0.018;
  const slot = o.slot ?? 'plaster';
  const ragged = o.spots.map((s, i) => [...Array(22).keys()].map((k): V2 => {
    const a = ((k + (r() - 0.5) * 0.5) / 22) * Math.PI * 2;
    const q = s.r * (0.42 + noise2(Math.cos(a) * 1.6 + i * 9, Math.sin(a) * 1.6, seed + i, 0.8) * 0.95 + (r() - 0.5) * 0.2);
    return [clamp(s.x + Math.cos(a) * q * 1.15, -o.wide / 2 + 0.03, o.wide / 2 - 0.03), clamp(s.y + Math.sin(a) * q * 0.9, 0.02, o.high - 0.02)];
  }));
  wall(out, { x0: -o.wide / 2, x1: o.wide / 2, y1: o.high, holes: [...(o.holes ?? []), ...ragged], slot, tone: o.tone });
  ragged.forEach((line, i) => {
    const s = o.spots[i];
    loft(out, slot, line.map(([x, y]): V3 => [x, y, 0]), line.map(([x, y]): V3 => [x, y, -t - 0.004]), { closed: true, flat: true, facing: (p) => [s.x - p[0], s.y - p[1], 0], tone: dim(o.tone ?? [1, 1, 1], 0.72) });
    const [x0, x1] = [Math.min(...line.map((p) => p[0])) - 0.04, Math.max(...line.map((p) => p[0])) + 0.04];
    const [y0, y1] = [Math.min(...line.map((p) => p[1])) - 0.02, Math.max(...line.map((p) => p[1])) + 0.02];
    // riven laths, a finger apart, one or two sprung or gone
    for (let y = y0; y < y1; y += 0.043) {
      if (r() < 0.07) continue;
      const loose = r() < 0.08;
      const [a, b] = [x0, loose ? lerp(x0, x1, 0.4 + r() * 0.4) : x1];
      beam(out, [a, y, -t - 0.006], [b, y + (r() - 0.5) * 0.008 - (loose ? 0.05 : 0), -t - 0.006 + (loose ? 0.05 : 0)], 0.007, 0.031, { slot: 'board', seed: seed * 91 + Math.round(y * 200), bevel: 0, rough: 0.002, vary: 0.2, tone: dim(o.tone ?? [1, 1, 1], 0.78) });
    }
    if (o.through) return;
    const back = -t - 0.1;
    for (let x = Math.ceil(x0 / (o.stud ?? 0.42)) * (o.stud ?? 0.42); x < x1; x += o.stud ?? 0.42) block(out, [x, y0, back / 2 - 0.02], [0.08, y1 - y0, 0.09], { slot: 'timber', seed: seed + Math.round(x * 50), bevel: 0, tone: dim(o.tone ?? [1, 1, 1], 0.5) });
    out.sheet('core').face([[x0, y0, back], [x1, y0, back], [x1, y1, back], [x0, y1, back]], [0, 0, 1], [0.13, 0.12, 0.11]);
    for (let k = 0; k < 5 + s.r * 10; k++) lump(out, [clamp(s.x + (r() - 0.5) * s.r * 2.2, -o.wide / 2, o.wide / 2), -0.01, 0.04 + r() * 0.35], [0.03 + r() * 0.09, 0.015 + r() * 0.02, 0.03 + r() * 0.07], seed * 7 + k + i * 50, { slot, tone: o.tone });
  });
  return out;
}

export interface PropSetOptions {
  wide: number; // clear, between the props' feet
  high: number; // clear
  log?: number; // how thick its logs are (0.2)
  lagging?: boolean; // boards behind and over (true)
  long?: number; // metres the lagging runs toward -z (1.5)
  lean?: number; // metres the props lean in (0.14)
  seed?: number;
  tone?: Tone;
}

/** A set of a mine's timbers: two props leaning in, a cap notched over them, wedges, and the lagging boards behind and over them for `long` metres toward -z. Its middle stands on the origin. */
export function propSet(o: PropSetOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 83);
  const w = o.log ?? 0.2;
  const lean = o.lean ?? 0.14;
  const a = o.wide / 2 - w * 0.55;
  const long = o.long ?? 1.5;
  const round = (p: V3, q: V3, k: number, i: number): void => {
    const n = 5;
    const pts = [...Array(n + 1).keys()].map((j): V3 => add3([lerp(p[0], q[0], j / n), lerp(p[1], q[1], j / n), lerp(p[2], q[2], j / n)], j && j < n ? [(r() - 0.5) * 0.03, (r() - 0.5) * 0.02, (r() - 0.5) * 0.03] : [0, 0, 0]));
    sweep(out, { closed: true, knots: [...Array(9).keys()].map((j) => ({ x: Math.cos((j / 9) * Math.PI * 2) * (w / 2) * (0.9 + noise2(j, i, seed) * 0.2), y: Math.sin((j / 9) * Math.PI * 2) * (w / 2) * (0.9 + noise2(j, i + 7, seed) * 0.2), soft: true })) }, freeTrack(pts, Math.abs(q[1] - p[1]) > Math.abs(q[0] - p[0]) ? [0, 0, 1] : [0, 1, 0], false, 50), { slot: 'timber', seed: seed + i, tone: o.tone, size: (_, t) => k * (1 - t * 0.12), start: 'flat', end: 'flat' });
  };
  const top = o.high - w * 0.9;
  for (const s of [-1, 1]) round([s * a, -0.05, (r() - 0.5) * 0.08], [s * (a - lean), top + 0.02, (r() - 0.5) * 0.06], 1, 2 + s);
  round([-o.wide / 2 + lean * 0.4, o.high - w * 0.45, 0], [o.wide / 2 - lean * 0.4, o.high - w * 0.45 - r() * 0.05, 0], 1.05, 5);
  for (const s of [-1, 1]) block(out, [s * (a - lean) + s * 0.03, top - 0.03, w * 0.35], [0.13, 0.05, 0.1], { slot: 'board', seed: seed + 9 + s, bevel: 0.004, rough: 0.01 });
  if (o.lagging === false) return out;
  const plank = (p: V3, q: V3, up: V3, i: number): void => beam(out, p, q, 0.17 + r() * 0.07, 0.03, { up, slot: 'board', seed: seed * 5 + i, bevel: 0.004, rough: 0.008, vary: 0.18, tone: o.tone });
  const m = Math.round((o.wide - lean * 2) / 0.24);
  for (let i = 0; i < m; i++) if (r() > 0.1) plank([lerp(-a + lean, a - lean, (i + 0.5) / m), o.high + 0.02, 0.1], [lerp(-a + lean, a - lean, (i + 0.5) / m) + (r() - 0.5) * 0.06, o.high + 0.02 + (r() - 0.5) * 0.05, -long - 0.1], [0, 1, 0], i);
  const k = Math.round(top / 0.27);
  for (const s of [-1, 1]) for (let i = 0; i < k; i++) {
    if (r() < 0.14) continue;
    const y = (top * (i + 0.6)) / k;
    const x = s * (lerp(a, a - lean, y / top) + w * 0.5 + 0.02);
    plank([x, y, 0.1], [x + (r() - 0.5) * 0.04, y + (r() - 0.5) * 0.08, -long - 0.1], [s, 0, 0], 40 + i + s * 20);
  }
  return out;
}

/** A level's whole length of them: sets every so many metres toward -z from the origin. */
export function mineway(o: PropSetOptions & { length: number; every?: number }): Parts {
  const out = new Parts();
  const n = Math.max(1, Math.round(o.length / (o.every ?? 1.5)));
  for (let i = 0; i <= n; i++) out.add(propSet({ ...o, long: o.length / n, lagging: i < n && o.lagging !== false, seed: (o.seed ?? 1) * 11 + i }), { at: [0, 0, (-o.length * i) / n] });
  return out;
}

/** Two timbers let into each other, and the pegs that hold them. */
export function pegs(out: Parts, at: V3, n: V3, gap = 0.07, tone?: Tone): void {
  const side: V3 = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : norm3(cross3([0, 1, 0], n));
  for (const s of [-1, 1]) {
    const p = add3(mad3(at, side, s * gap * 0.5), [0, s * gap * 0.35, 0]);
    sweep(out, pen(0.011, -0.011).to(0.011, 0.011).to(-0.011, 0.011).to(-0.011, -0.011).done(true), freeTrack([p, mad3(p, n, 0.022)], Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), { slot: 'timber', end: 'flat', tone: dim(tone ?? [1, 1, 1], 0.8) });
  }
}
