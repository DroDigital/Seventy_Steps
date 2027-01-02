/**
 * What masons put over a room: barrels with their transverse ribs, groined and ribbed bays, domes with an eye, the half dome of an apse, corbelled courses, slabs on stone
 * beams, squinches in a corner. Every vault springs at `y` and is seen from beneath. A room is x across and z along, its middle the origin; walls that go up into a vault
 * are cut to it by the heads given back (`vaultHead`, `barrelHead`), so nothing gapes between them.
 */

import { arc } from './curve';
import {
  add3, clamp, cross3, dim, dot3, len3, lerp, mad3, mix3, mul3, noise2, norm3, Parts, PLAIN, stream, sub3,
  type Slot, type Tone, type V2, type V3,
} from './mesh';
import { moulding, pen, type MouldingName, type Profile } from './profile';
import { beam, block, lump } from './stone';
import { archTrack, ringTrack, runTrack, sweep, type End, type Track } from './sweep';

export type RibKind = 'square' | 'chamfer' | 'roll' | 'moulded';

/** A rib as its end shows it: x to its sides, its back at y = 0 against the web, hanging down. */
export function ribLine(kind: RibKind, wide: number, deep: number, close = true): Profile {
  const [a, up] = [wide / 2, 0.05];
  const mirror = (p: (s: 1 | -1) => V2[], mid: V2[] = []): Profile => {
    return { closed: false, knots: [...p(-1), ...mid, ...p(1).reverse()].map(([x, y]) => ({ x, y, soft: false })) };
  };
  if (kind === 'square') return mirror((s) => [[s * a, up], [s * a, -deep + 0.012], [s * (a - 0.012), -deep]]);
  if (kind === 'chamfer') return mirror((s) => [[s * a, up], [s * a, -deep * 0.42], [s * a * 0.42, -deep]]);
  const r = wide * (kind === 'roll' ? 0.32 : 0.24);
  const left = pen(-a, up, 3).to(-a, -deep * 0.34);
  if (kind === 'roll') left.to(-r, -deep * 0.52);
  else left.roll(-r * 1.02, -deep * 0.62, -wide * 0.09, close ? 4 : 2);
  const y0 = kind === 'roll' ? -deep * 0.52 : -deep * 0.62;
  const down = deep + y0;
  // the round beneath, more than half of a circle
  const c: V2 = [0, -deep + Math.max(r, down * 0.5)];
  const q = Math.max(r, down * 0.5);
  const from = Math.asin(clamp((y0 - c[1]) / q, -0.6, 0.9));
  const belly = arc(0, c[1], q, Math.PI - from, Math.PI * 2 + from, close ? 8 : 5);
  const knots = [...left.knots, ...belly.map(([x, y], i) => ({ x, y, soft: i > 0 && i < belly.length - 1 }))];
  const right = left.knots.map((k) => ({ x: -k.x, y: k.y, soft: k.soft })).reverse();
  return { closed: false, knots: [...knots, ...right] };
}

/** A line of a rib in an upright plane, `side` the way across it. The profile's y looks away from the room. */
export function ribTrack(at: readonly V3[], side: V3, soft = 30): Track {
  const ds = at.slice(1).map((p, i) => norm3(sub3(p, at[i])));
  const high = ds.reduce((b, _, i) => (at[i][1] + at[i + 1][1] > at[b][1] + at[b + 1][1] ? i : b), 0);
  const sign = cross3(side, ds[high])[1] >= 0 ? 1 : -1;
  return { at, x: ds.map(() => side), y: ds.map((d) => mul3(cross3(side, d), sign)), closed: false, soft };
}

/** From a springing to a crown `a` metres in and `h` up: metres in from the springing, and up. */
export function halfArch(a: number, h: number, pointed: boolean, n: number): V2[] {
  const out: V2[] = [];
  if (!pointed) {
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * (Math.PI / 2);
      out.push([a * (1 - Math.cos(t)), h * Math.sin(t)]);
    }
    return out;
  }
  const own = Math.max(h, a * 1.04); // a pointed arch lower than that is one pressed flat
  const r = (a * a + own * own) / (2 * a);
  const most = Math.acos((r - a) / r);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * most;
    out.push([r * (1 - Math.cos(t)), (r * Math.sin(t) * h) / own]);
  }
  return out;
}

export interface VaultOptions {
  wide: number;
  long: number;
  y: number; // where it springs
  rise: number; // to its crown
  bays?: readonly [across: number, along: number];
  pointed?: boolean;
  ribs?: boolean; // false: only the groins
  rib?: RibKind; // ('moulded')
  thick?: number; // a rib's breadth, as a share of what suits the span (1)
  ridge?: boolean; // ribs along the crowns
  boss?: number | false; // where the ribs meet, a knob so broad (0.42)
  domed?: number; // how far each cell swells, as a share of its breadth (0.035)
  side?: number; // the height of the arches at a bay's sides, as a share of its middle's (0.92 where ribbed, 1 where groined)
  wallRibs?: boolean; // (true where ribbed)
  slot?: Slot; // the ribs' ('trim')
  web?: Slot; // the cells' ('web')
  holes?: readonly { x: number; z: number; r: number }[]; // where it has fallen in
  close?: boolean; // the joints of its ribs are cut (true where it springs under 4 m: higher up no eye can tell)
  fine?: number;
  seed?: number;
  tone?: Tone;
}

const ribbed = (o: VaultOptions): boolean => o.ribs !== false;
const sideRise = (o: VaultOptions): number => o.rise * (o.side ?? (ribbed(o) ? 0.92 : 1));
const fineOf = (o: VaultOptions): number => o.fine ?? (Math.max(o.wide / (o.bays?.[0] ?? 1), o.long / (o.bays?.[1] ?? 1)) > 5 ? 10 : 8);

/** Bays of vaulting over a room. */
export function vault(o: VaultOptions): Parts {
  const out = new Parts();
  const [nx, nz] = o.bays ?? [1, 1];
  const [w, d] = [o.wide / nx, o.long / nz];
  const seed = o.seed ?? 1;
  const n = fineOf(o);
  const pointed = o.pointed ?? ribbed(o);
  const side = sideRise(o);
  const span = Math.min(w, d);
  const k = (o.thick ?? 1) * clamp(span / 6, 0.55, 2.4);
  const diagonal = Math.hypot(w, d) / 2;
  const [X, Z, D] = [halfArch(w / 2, side, pointed, n), halfArch(d / 2, side, pointed, n), halfArch(diagonal, o.rise, pointed, n)];
  const fallen = (p: V3): boolean => (o.holes ?? []).some((h) => Math.hypot(p[0] - h.x, p[2] - h.z) < h.r * (0.72 + noise2(p[0] * 1.7, p[2] * 1.7, seed + 77) * 0.62));
  const slot = o.slot ?? 'trim';
  const close = o.close ?? o.y < 4;
  let made = 0;
  /** A rib along a line; where the vault has fallen it breaks off and hangs. */
  const rib = (line: readonly V3[], across: V3, wide: number, deep: number, stones: number, kind: RibKind = o.rib ?? 'moulded'): void => {
    const runs: V3[][] = [];
    let run: V3[] = [];
    const whole: boolean[] = line.map((p) => !fallen(p));
    line.forEach((p, i) => {
      if (whole[i]) run.push(p);
      if ((!whole[i] || i === line.length - 1) && run.length) {
        runs.push(run);
        run = [];
      }
    });
    for (const r of runs) {
      if (r.length < 2) continue;
      const end = (p: V3): End => (p === line[0] || p === line[line.length - 1] ? 'open' : 'broken');
      sweep(out, ribLine(kind, wide * k, deep * k, close), ribTrack(r, across), { slot, stones: stones * Math.sqrt(k), joint: close ? undefined : 0, vary: close ? undefined : 0.14, seed: seed * 13 + made, wall: false, start: end(r[0]), end: end(r[r.length - 1]), tone: o.tone, proud: 0.003 });
    }
    made++;
  };
  const up = (h: number): number => o.y + h;
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const c: V2 = [-o.wide / 2 + w * (ix + 0.5), -o.long / 2 + d * (iz + 0.5)];
      const corner = (sx: number, sz: number): V2 => [c[0] + (sx * w) / 2, c[1] + (sz * d) / 2];
      // The line of a diagonal, and of an arch at a side, from a corner inward.
      const diag = (sx: number, sz: number): V3[] => D.map(([s, h]) => {
        const p = corner(sx, sz);
        const t = s / diagonal;
        return [lerp(p[0], c[0], t), up(h), lerp(p[1], c[1], t)];
      });
      const edgeX = (sx: number, sz: number): V3[] => X.map(([s, h]) => [corner(sx, sz)[0] - sx * s, up(h), corner(sx, sz)[1]]);
      const edgeZ = (sx: number, sz: number): V3[] => Z.map(([s, h]) => [corner(sx, sz)[0], up(h), corner(sx, sz)[1] - sz * s]);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          web(out, diag(sx, sz), edgeX(sx, sz), o, fallen, [c[0], c[1]], w);
          web(out, diag(sx, sz), edgeZ(sx, sz), o, fallen, [c[0], c[1]], d);
        }
      }
      if (!ribbed(o)) continue;
      for (const sx of [-1, 1] as const) {
        const line = [...diag(sx, -1), ...diag(-sx, 1).reverse().slice(1)];
        const way = norm3(sub3(line[line.length - 1], line[0]));
        rib(line, [-way[2], 0, way[0]], 0.24, 0.27, 0.42);
      }
      if (o.boss !== false && !fallen([c[0], up(o.rise), c[1]])) bossOf(out, [c[0], up(o.rise) - 0.27 * k * 0.55, c[1]], (o.boss ?? 0.42) * k, seed + ix * 7 + iz, slot, o.tone);
      if (o.ridge) {
        const at = (p: V3, q: V3): V3[] => [...Array(7).keys()].map((i) => {
          const t = i / 6;
          return mad3(mix3(p, q, t), [0, 1, 0], swell(o, len3(sub3(q, p)), t));
        });
        const top: V3 = [c[0], up(o.rise), c[1]];
        for (const s of [-1, 1]) {
          rib(at(top, [c[0] + (s * w) / 2, up(side), c[1]]), [0, 0, 1], 0.17, 0.17, 0.6);
          rib(at(top, [c[0], up(side), c[1] + (s * d) / 2]), [1, 0, 0], 0.17, 0.17, 0.6);
        }
      }
    }
  }
  if (!ribbed(o)) return out;
  const arch = (h: readonly V2[], a: number, at: (s: number, y: number) => V3): V3[] => [...h.map(([s, y]) => at(-a + s, up(y))), ...[...h].reverse().slice(1).map(([s, y]) => at(a - s, up(y)))];
  for (let iz = 0; iz <= nz; iz++) {
    const wall = iz === 0 || iz === nz;
    if (wall && o.wallRibs === false) continue;
    const z = -o.long / 2 + d * iz;
    for (let ix = 0; ix < nx; ix++) {
      const cx = -o.wide / 2 + w * (ix + 0.5);
      rib(arch(X, w / 2, (s, y) => [cx + s, y, z]), [0, 0, 1], wall ? 0.22 : 0.36, wall ? 0.2 : 0.32, 0.4);
    }
  }
  for (let ix = 0; ix <= nx; ix++) {
    const wall = ix === 0 || ix === nx;
    if (wall && o.wallRibs === false) continue;
    const x = -o.wide / 2 + w * ix;
    for (let iz = 0; iz < nz; iz++) {
      const cz = -o.long / 2 + d * (iz + 0.5);
      rib(arch(Z, d / 2, (s, y) => [x, y, cz + s]), [1, 0, 0], wall ? 0.22 : 0.36, wall ? 0.2 : 0.32, 0.4);
    }
  }
  return out;
}

const swell = (o: VaultOptions, wide: number, s: number): number => (o.domed ?? (ribbed(o) ? 0.035 : 0.0)) * wide * Math.sin(Math.PI * s);

/** Half of one cell: laid in courses from a diagonal to the arch at the side, each a little arched itself. */
function web(out: Parts, diag: readonly V3[], edge: readonly V3[], o: VaultOptions, fallen: (p: V3) => boolean, mid: V2, breadth: number): void {
  const sheet = out.sheet(o.web ?? 'web');
  const m = breadth > 5 ? 5 : 4;
  const tone = o.tone ?? PLAIN;
  const at: V3[][] = diag.map((p, i) => [...Array(m + 1).keys()].map((j) => {
    const s = j / m;
    const q = mix3(p, edge[i], s);
    return mad3(q, [0, 1, 0], swell(o, len3(sub3(edge[i], p)), s));
  }));
  const inward = (p: V3): V3 => [mid[0] - p[0], o.y - 2 - p[1], mid[1] - p[2]];
  const normal = (i: number, j: number): V3 => {
    const a = sub3(at[Math.min(at.length - 1, i + 1)][j], at[Math.max(0, i - 1)][j]);
    const ii = Math.max(1, i);
    const b = sub3(at[ii][Math.min(m, j + 1)], at[ii][Math.max(0, j - 1)]);
    const n = norm3(cross3(a, b));
    return dot3(n, inward(at[ii][j])) < 0 ? mul3(n, -1) : n;
  };
  let run = 0;
  const ids: number[][] = [];
  const norms: V3[][] = [];
  at.forEach((row, i) => {
    if (i) run += len3(sub3(row[m >> 1], at[i - 1][m >> 1]));
    const wide = len3(sub3(row[m], row[0]));
    norms.push(row.map((_, j) => normal(i, j)));
    ids.push(row.map((p, j) => sheet.corner(p, norms[i][j], (j / m - 0.5) * wide, run, tone, lerp(0.52, 1, clamp(i / (at.length * 0.55))) * (j === 0 || j === m ? 0.8 : 1))));
  });
  const gone = (i: number, j: number): boolean => fallen(mul3(add3(add3(at[i][j], at[i][j + 1]), add3(at[i + 1][j], at[i + 1][j + 1])), 0.25));
  const thick = 0.24;
  for (let i = 0; i + 1 < at.length; i++) {
    for (let j = 0; j < m; j++) {
      if (gone(i, j)) continue;
      sheet.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]);
      if (!o.holes) continue;
      // Where the next is gone, the thickness of the web shows, broken.
      const lip = (a: V3, b: V3, na: V3): void => {
        const out3 = mul3(na, -thick);
        const f = norm3(cross3(sub3(b, a), out3));
        const c = mix3(a, b, 0.5);
        const away = sub3(c, mix3(at[i][j], at[i + 1][j + 1], 0.5));
        out.sheet('core').face([a, b, add3(b, out3), add3(a, out3)], dot3(f, away) < 0 ? mul3(f, -1) : f, dim(tone, 0.8));
      };
      if (i + 2 < at.length && gone(i + 1, j)) lip(at[i + 1][j], at[i + 1][j + 1], norms[i + 1][j]);
      if (i > 0 && gone(i - 1, j)) lip(at[i][j], at[i][j + 1], norms[i][j]);
      if (j + 1 < m && gone(i, j + 1)) lip(at[i][j + 1], at[i + 1][j + 1], norms[i][j + 1]);
      if (j > 0 && gone(i, j - 1)) lip(at[i][j], at[i + 1][j], norms[i][j]);
    }
  }
}

/** The stone where ribs meet: a drum with a moulded edge, its face a low boss. */
function bossOf(out: Parts, at: V3, wide: number, seed: number, slot: Slot, tone?: Tone): void {
  const r = wide / 2;
  const n = 14;
  const k = r * 0.45;
  const p = pen(-r * 0.55, -r * 0.62, 3).to(0, -r * 0.55).ovolo(k * 0.7, -r * 0.3).to(k * 0.7, -r * 0.22).roll(k * 0.5, 0, k * 0.35, 5).to(k * 0.3, r * 0.5).done();
  sweep(out, p, ringTrack(r * 0.55, at[1], n, [at[0], at[2]]), { slot, seed, wall: false, tone });
}

/** Where a wall at the end (`x`: one that runs across) or the side (`z`) of a vaulted room meets it: its head over each metre along it from its middle, and where that turns. */
export function vaultHead(o: VaultOptions, along: 'x' | 'z'): { y1: (u: number) => number; kinks: number[] } {
  const n = o.bays?.[along === 'x' ? 0 : 1] ?? 1;
  const whole = along === 'x' ? o.wide : o.long;
  const w = whole / n;
  const half = halfArch(w / 2, sideRise(o), o.pointed ?? ribbed(o), fineOf(o));
  const kinks: number[] = [];
  for (let i = 0; i < n; i++) for (const [s] of half) kinks.push(-whole / 2 + w * i + s, -whole / 2 + w * (i + 1) - s);
  return {
    kinks,
    y1: (u) => {
      const s = ((((u + whole / 2) % w) + w) % w);
      const q = Math.min(s, w - s);
      return o.y + alongHalf(half, q);
    },
  };
}
function alongHalf(half: readonly V2[], s: number): number {
  for (let i = 0; i + 1 < half.length; i++) if (s <= half[i + 1][0] + 1e-9) return lerp(half[i][1], half[i + 1][1], clamp((s - half[i][0]) / Math.max(1e-9, half[i + 1][0] - half[i][0])));
  return half[half.length - 1][1];
}

export interface BarrelOptions {
  wide: number;
  long: number;
  y: number;
  rise: number;
  pointed?: boolean;
  ribs?: number; // transverse, evenly along it, one at each end besides
  rib?: RibKind;
  thick?: number;
  cornice?: MouldingName | null; // along its springing
  slot?: Slot;
  web?: Slot;
  holes?: VaultOptions['holes'];
  close?: boolean;
  seed?: number;
  tone?: Tone;
  fine?: number;
}

const barrelLine = (o: BarrelOptions): V2[] => {
  const half = halfArch(o.wide / 2, o.rise, !!o.pointed, o.fine ?? Math.max(8, Math.round(6 + o.wide * 0.5)));
  return [...half.map(([s, h]): V2 => [-o.wide / 2 + s, h]), ...[...half].reverse().slice(1).map(([s, h]): V2 => [o.wide / 2 - s, h])];
};

/** A barrel along z. For one across the room, turn it. */
export function barrel(o: BarrelOptions): Parts {
  const out = new Parts();
  const line = barrelLine(o);
  const seed = o.seed ?? 1;
  const n = Math.max(1, Math.round(o.long / 1.1));
  const sheet = out.sheet(o.web ?? 'web');
  const tone = o.tone ?? PLAIN;
  const fallen = (x: number, z: number): boolean => (o.holes ?? []).some((h) => Math.hypot(x - h.x, z - h.z) < h.r * (0.72 + noise2(x * 1.7, z * 1.7, seed + 77) * 0.62));
  const ds = line.slice(1).map((p, i) => norm3([p[0] - line[i][0], p[1] - line[i][1], 0]));
  const nor = line.map((_, i): V3 => {
    const [a, b] = [ds[Math.max(0, i - 1)], ds[Math.min(ds.length - 1, i)]];
    const m = norm3(add3(a, b));
    return [m[1], -m[0], 0];
  });
  const crease = o.pointed ? (line.length - 1) / 2 : -1;
  let run = 0;
  const ids: number[][][] = [];
  line.forEach((p, i) => {
    if (i) run += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]);
    const row = (nn: V3): number[] => [...Array(n + 1).keys()].map((j) => sheet.corner([p[0], o.y + p[1], lerp(-o.long / 2, o.long / 2, j / n)], nn, (o.long * j) / n, run, tone, lerp(0.7, 1, clamp(p[1] / (o.rise * 0.5)))));
    const flat = (d: V3): V3 => [d[1], -d[0], 0];
    ids.push(i === crease ? [row(flat(ds[i - 1])), row(flat(ds[i]))] : (() => { const r = row(nor[i]); return [r, r]; })());
  });
  const gone = (i: number, j: number): boolean => !!o.holes && fallen((line[i][0] + line[i + 1][0]) / 2, lerp(-o.long / 2, o.long / 2, (j + 0.5) / n));
  for (let i = 0; i + 1 < line.length; i++) {
    for (let j = 0; j < n; j++) {
      if (gone(i, j)) continue;
      sheet.quad(ids[i][1][j], ids[i][1][j + 1], ids[i + 1][0][j + 1], ids[i + 1][0][j]);
      if (!o.holes) continue;
      const at = (a: number, b: number): V3 => [line[a][0], o.y + line[a][1], lerp(-o.long / 2, o.long / 2, b / n)];
      const lip = (a: V3, b: V3, k: number, away: V3): void => {
        const up = mul3(nor[k], -0.3);
        const f = norm3(cross3(sub3(b, a), up));
        out.sheet('core').face([a, b, add3(b, up), add3(a, up)], dot3(f, away) < 0 ? mul3(f, -1) : f, dim(tone, 0.8));
      };
      if (i + 2 < line.length && gone(i + 1, j)) lip(at(i + 1, j), at(i + 1, j + 1), i + 1, ds[i]);
      if (i > 0 && gone(i - 1, j)) lip(at(i, j), at(i, j + 1), i, mul3(ds[i], -1));
      if (j + 1 < n && gone(i, j + 1)) lip(at(i, j + 1), at(i + 1, j + 1), i, [0, 0, 1]);
      if (j > 0 && gone(i, j - 1)) lip(at(i, j), at(i + 1, j), i, [0, 0, -1]);
    }
  }
  const slot = o.slot ?? 'trim';
  const k = (o.thick ?? 1) * clamp(o.wide / 6, 0.55, 2.6);
  if (o.ribs !== undefined) {
    for (let i = 0; i <= o.ribs + 1; i++) {
      const z = lerp(-o.long / 2, o.long / 2, i / (o.ribs + 1));
      const at = line.map((p): V3 => [p[0], o.y + p[1], z]);
      if (o.holes && at.some((p) => fallen(p[0], p[2]))) continue;
      sweep(out, ribLine(o.rib ?? 'chamfer', 0.42 * k, 0.26 * k, o.close ?? o.y < 4), ribTrack(at, [0, 0, 1]), { slot, joint: o.close ?? o.y < 4 ? undefined : 0, stones: 0.42 * Math.sqrt(k), seed: seed * 11 + i, wall: false, tone: o.tone });
    }
  }
  if (o.cornice) {
    const p = moulding(o.cornice);
    const high = Math.max(...p.knots.map((q) => q.y));
    for (const s of [-1, 1]) sweep(out, p, runTrack([[s * (o.wide / 2), -o.long / 2], [s * (o.wide / 2), o.long / 2]], o.y - high, false, s < 0 ? -1 : 1), { slot, stones: 1.1, seed: seed * 7 + s, tone: o.tone });
  }
  return out;
}

export function barrelHead(o: BarrelOptions): { y1: (u: number) => number; kinks: number[] } {
  const line = barrelLine(o);
  return {
    kinks: line.map((p) => p[0]),
    y1: (u) => {
      for (let i = 0; i + 1 < line.length; i++) if (u <= line[i + 1][0] + 1e-9) return o.y + lerp(line[i][1], line[i + 1][1], clamp((u - line[i][0]) / Math.max(1e-9, line[i + 1][0] - line[i][0])));
      return o.y;
    },
  };
}

export interface DomeOptions {
  outline: readonly V2[]; // its foot in plan (x, z), any outline one can see all of from its middle; in order round
  mid?: V2;
  y: number;
  rise: number;
  pointed?: boolean;
  eye?: number; // metres across the round opening at its crown
  ribs?: number; // how many climb it, evenly round (or one to a corner: -1)
  rib?: RibKind;
  courses?: boolean; // its rings of stone stand a finger's breadth apart in depth
  soft?: boolean; // round (true), or a cloister vault whose sides meet in groins
  open?: boolean; // the outline is not a ring: an apse's half dome
  slot?: Slot;
  web?: Slot;
  seed?: number;
  tone?: Tone;
  fine?: number;
}

/** A dome over any outline: round, eight-sided, an oval; or half of one, over an apse. */
export function dome(o: DomeOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const pts = o.outline;
  const m = pts.length;
  const closed = !o.open;
  const mid = o.mid ?? [pts.reduce((s, p) => s + p[0], 0) / m, pts.reduce((s, p) => s + p[1], 0) / m];
  const r = pts.reduce((s, p) => s + Math.hypot(p[0] - mid[0], p[1] - mid[1]), 0) / m;
  const eye = o.eye ? clamp(o.eye / 2 / r, 0, 0.9) : 0;
  const n = o.fine ?? clamp(Math.round(r * 1.6), 8, 18);
  const half = halfArch(1, 1, false, n * 4);
  const curve = o.pointed ? halfArch(1, 1, true, n * 4) : half;
  // Rings by equal steps along its curve, as far as the eye.
  const stops: V2[] = [];
  for (let i = 0; i <= n; i++) {
    const [s, h] = curve[Math.round((i / n) * n * 4)];
    if (1 - s < eye) {
      stops.push([1 - eye, alongHalf(curve, 1 - eye)]);
      break;
    }
    stops.push([s, h]);
  }
  const at = (s: number, h: number, i: number): V3 => [lerp(pts[i][0], mid[0], s), o.y + h * o.rise, lerp(pts[i][1], mid[1], s)];
  const sheet = out.sheet(o.web ?? 'web');
  const soft = o.soft !== false;
  const span = closed ? m : m - 1;
  const lit = (k: number, i: number, own: number): V3 => {
    const face = (a: number): V3 => {
      const [p, q] = [at(...stops[Math.max(0, k - 1)], a), at(...stops[Math.min(stops.length - 1, k + 1)], a)];
      const b = (a + 1) % m;
      const kk = Math.min(k, stops.length - 2);
      const f = norm3(cross3(sub3(at(...stops[kk], b), at(...stops[kk], a)), sub3(q, p)));
      return dot3(f, sub3([mid[0], o.y, mid[1]], p)) < 0 ? mul3(f, -1) : f;
    };
    if (!soft) return face(own);
    if (!closed && (i === 0 || i === m - 1)) return face(i === 0 ? 0 : m - 2);
    return norm3(add3(face((i + m - 1) % m), face(i % m)));
  };
  let run = 0;
  const step = 0.02;
  for (let k = 0; k + 1 < stops.length; k++) {
    const [a, b] = [stops[k], stops[k + 1]];
    const high = len3(sub3(at(...b, 0), at(...a, 0)));
    const tone = dim(o.tone ?? PLAIN, o.courses ? 0.93 + noise2(k * 3.7, 1, seed) * 0.14 : 1);
    const drop = o.courses && k % 2 ? step : 0; // every other ring a little lower
    let round = 0;
    for (let i = 0; i < span; i++) {
      const j = (i + 1) % m;
      const l = len3(sub3(at(0, 0, j), at(0, 0, i)));
      const put = (s: V2, q: number, kk: number, u: number, v: number): number => {
        const nn = lit(kk, q, i);
        return sheet.corner(mad3(at(...s, q), nn, drop), nn, u * (1 - s[0]), v, tone, lerp(0.66, 1, clamp(s[1] * 1.6)));
      };
      const [p0, p1, p2, p3] = [put(a, i, k, round, run), put(a, j, k, round + l, run), put(b, j, k + 1, round + l, run + high), put(b, i, k + 1, round, run + high)];
      sheet.quad(p0, p1, p2, p3);
      if (o.courses && k) { // the lip between two rings
        const [q0, q1] = [at(...a, i), at(...a, j)];
        const [n0, n1] = [lit(k, i, i), lit(k, j, i)];
        const f = norm3(sub3(at(...a, i), at(...b, i)));
        out.sheet(o.web ?? 'web').face([mad3(q0, n0, 0), mad3(q1, n1, 0), mad3(q1, n1, step), mad3(q0, n0, step)], drop ? f : mul3(f, -1), tone, 0.55);
      }
      round += l;
    }
    run += high;
  }
  const slot = o.slot ?? 'trim';
  if (o.ribs) {
    const count = o.ribs < 0 ? m : o.ribs;
    for (let q = 0; q < count; q++) {
      const i = o.open ? Math.round((q / Math.max(1, count - 1)) * (m - 1)) : Math.round((q / count) * m) % m;
      const line = stops.map((s) => at(s[0], s[1], i));
      if (line.length < 2) continue;
      const way = norm3([mid[0] - pts[i][0], 0, mid[1] - pts[i][1]]);
      const k = clamp(r / 4, 0.5, 2.2);
      sweep(out, ribLine(o.rib ?? 'moulded', 0.24 * k, 0.24 * k), ribTrack(line, [-way[2], 0, way[0]]), { slot, stones: 0.5 * k, seed: seed * 17 + q, wall: false, tone: o.tone, size: (_, t) => 1 - t * 0.25 });
    }
    if (!eye) bossOf(out, [mid[0], o.y + o.rise - 0.16 * clamp(r / 4, 0.5, 2.2), mid[1]], 0.6 * clamp(r / 4, 0.5, 2.2), seed + 3, slot, o.tone);
  }
  if (eye) {
    // The ring about the eye, and the thickness of the shell going up past it.
    const e = stops[stops.length - 1];
    const ring = pts.map((_, i): V2 => [at(...e, i)[0], at(...e, i)[2]]);
    const y = o.y + e[1] * o.rise;
    const way = area(ring) > 0 ? 1 : -1;
    const t = clamp(r * 0.11, 0.25, 0.9);
    sweep(out, pen(-0.14, -0.02).to(-0.14, -0.05).to(0.06, -0.05).to(0.06, 0.05).to(0, 0.08).to(0, t).done(), runTrack(ring, y, closed, way as 1 | -1, 40), { slot, stones: 0.6, seed: seed + 5, wall: false, tone: o.tone });
  }
  return out;
}

/** Twice the area of an outline in plan; over 0 where it goes round with its inside on its right hand (x right, z toward one). */
export const area = (p: readonly V2[]): number => p.reduce((s, a, i) => {
  const b = p[(i + 1) % p.length];
  return s + a[0] * b[1] - b[0] * a[1];
}, 0);

/** A ring of points in plan, in the order that has its inside on the right hand of the way round. */
export const circle = (r: number, n: number, from = 0): V2[] => [...Array(n).keys()].map((i): V2 => [Math.sin(from + (i / n) * Math.PI * 2) * r, -Math.cos(from + (i / n) * Math.PI * 2) * r]);

/** The roof of those who had no arch: every course a hand farther in than the one under it, and a slab at last. */
export function corbelled(o: { outline: readonly V2[]; mid?: V2; y: number; rise: number; course?: number; top?: number; block?: number; smooth?: boolean; slot?: Slot; seed?: number; tone?: Tone }): Parts {
  const out = new Parts();
  const pts = o.outline;
  const m = pts.length;
  const seed = o.seed ?? 1;
  const mid = o.mid ?? [pts.reduce((s, p) => s + p[0], 0) / m, pts.reduce((s, p) => s + p[1], 0) / m];
  const n = Math.max(2, Math.round(o.rise / (o.course ?? 0.42)));
  const top = o.top ?? 0.16;
  const high = o.rise / n;
  const way = area(pts) > 0 ? 1 : -1;
  const slot = o.slot ?? 'wall';
  const shut = (t: number): number => (1 - top) * (1 - Math.cos(t * Math.PI * 0.5)) ** 0.82; // slow at first, quick under the crown
  let last = 0;
  for (let i = 0; i < n; i++) {
    const s = shut((i + 1) / n);
    const ring = pts.map((p): V2 => [lerp(p[0], mid[0], s), lerp(p[1], mid[1], s)]);
    const back = Math.max(...pts.map((p) => Math.hypot(p[0] - mid[0], p[1] - mid[1]))) * (s - last) + 0.04;
    const y = o.y + i * high;
    const edge = o.smooth ? high * 0.7 : 0.02;
    sweep(out, pen(-back, 0).to(-Math.min(edge * 0.5, back * 0.6), 0).to(0, edge).to(0, high + 0.01).done(), runTrack(ring, y, true, way as 1 | -1, 24), { slot, stones: o.block ?? 0.9, seed: seed * 19 + i, wall: false, tone: o.tone, proud: 0.01, joint: 0.01, deep: 0.018, shade: () => lerp(0.62, 0.95, 1 - i / n) });
    last = s;
  }
  const ring = pts.map((p): V3 => [lerp(p[0], mid[0], shut(1) - 0.02), o.y + o.rise, lerp(p[1], mid[1], shut(1) - 0.02)]);
  out.sheet('trim').face(ring, [0, -1, 0], o.tone, 0.6);
  return out;
}

export interface SlabRoofOptions {
  wide: number;
  long: number;
  y: number; // the slabs' undersides
  beams?: number; // how many (by its length)
  beam?: V2; // a beam's breadth and height
  slab?: number; // a slab's breadth, about (1.1)
  thick?: number; // a slab's (0.3)
  slot?: Slot;
  seed?: number;
  tone?: Tone;
  corbels?: boolean; // stones in the walls under the beams' ends
}

/** Slabs laid from beam to beam, the beams from wall to wall across: Egypt's, and older. The slabs' undersides lie at `y`. */
export function slabRoof(o: SlabRoofOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 3);
  const n = o.beams ?? Math.max(1, Math.round(o.long / 3.6) - 1);
  const [bw, bh] = o.beam ?? [clamp(o.wide * 0.1, 0.5, 1.6), clamp(o.wide * 0.12, 0.6, 1.9)];
  const slot = o.slot ?? 'trim';
  const gap = o.long / (n + 1);
  for (let i = 1; i <= n; i++) {
    const z = -o.long / 2 + gap * i;
    block(out, [0, o.y - bh, z], [o.wide + 0.3, bh + 0.02, bw], { slot, seed: seed * 5 + i, bevel: 0.03, rough: 0.02, tone: o.tone, skip: ['+y', '-x', '+x'] });
    if (o.corbels) for (const s of [-1, 1]) corbel(out, [s * (o.wide / 2), o.y - bh, z], { wide: bw * 0.9, out: bw * 0.7, high: bh * 0.7, yaw: (-s * Math.PI) / 2, seed: seed + i * 3 + s, slot });
  }
  const t = o.thick ?? 0.3;
  for (let i = 0; i <= n; i++) {
    const [z0, z1] = [-o.long / 2 + gap * i - (i ? 0 : 0.1), -o.long / 2 + gap * (i + 1) + (i === n ? 0.1 : 0)];
    const m = Math.max(1, Math.round(o.wide / (o.slab ?? 1.1)));
    let x = -o.wide / 2 - 0.1;
    for (let j = 0; j < m; j++) {
      const end = j === m - 1 ? o.wide / 2 + 0.1 : -o.wide / 2 + (o.wide * (j + 1 + (r() - 0.5) * 0.24)) / m;
      block(out, [(x + end) / 2, o.y + (r() - 0.5) * 0.02, (z0 + z1) / 2], [end - x - 0.008, t, z1 - z0], { slot, seed: seed * 31 + i * 20 + j, bevel: 0.02, rough: 0.004, tone: o.tone, skip: ['+y'] });
      x = end;
    }
  }
  // Nothing is seen through the joints.
  out.sheet('core').face([[-o.wide / 2 - 0.2, o.y + 0.1, -o.long / 2 - 0.2], [o.wide / 2 + 0.2, o.y + 0.1, -o.long / 2 - 0.2], [o.wide / 2 + 0.2, o.y + 0.1, o.long / 2 + 0.2], [-o.wide / 2 - 0.2, o.y + 0.1, o.long / 2 + 0.2]], [0, -1, 0], [0.2, 0.2, 0.2]);
  return out;
}

export interface CorbelOptions {
  wide: number;
  out: number; // how far it stands out
  high: number;
  yaw?: number; // (0: it looks to +z)
  kind?: 'round' | 'stepped' | 'moulded'; // ('moulded')
  seed?: number;
  slot?: Slot;
  tone?: Tone;
}

/** A stone standing out of a wall to bear something: its head is at `at`, on the wall's face, and it looks to +z turned by `yaw`. */
export function corbel(out: Parts, at: V3, o: CorbelOptions): void {
  const own = new Parts();
  const slot = o.slot ?? 'trim';
  const kind = o.kind ?? 'moulded';
  const [d, h] = [o.out, o.high];
  // Its outline from the side: x out of the wall, y up.
  const p = kind === 'round' ? pen(0, -h, 6).ovolo(d, -h * 0.32).to(d, 0) : kind === 'stepped' ? pen(0, -h, 5).ovolo(d * 0.45, -h * 0.66).to(d * 0.45, -h * 0.6).ovolo(d, -h * 0.28).to(d, 0) : pen(0, -h, 4).roll(0.0, -h * 0.84, h * 0.07, 5).cove(d * 0.72, -h * 0.42).to(d * 0.72, -h * 0.36).roll(d * 0.82, -h * 0.24, h * 0.05, 4).to(d, -h * 0.24).to(d, 0);
  const line = p.knots;
  const sheet = own.sheet(slot);
  const r = stream((o.seed ?? 1) * 3);
  const tone = dim(o.tone ?? PLAIN, 0.92 + r() * 0.16);
  const a = o.wide / 2;
  let run = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [s, t] = [line[i], line[i + 1]];
    const l = Math.hypot(t.x - s.x, t.y - s.y);
    const n: V3 = [0, -(t.x - s.x) / l, (t.y - s.y) / l];
    const lit = (q: typeof s, other: number): V3 => {
      if (!q.soft) return n;
      const [u, v] = other < 0 ? [line[i - 1], s] : [t, line[i + 2]];
      const m = Math.hypot(v.x - u.x, v.y - u.y) || 1;
      return norm3(add3(n, [0, -(v.x - u.x) / m, (v.y - u.y) / m]));
    };
    const [ns, nt] = [lit(s, -1), lit(t, 1)];
    const k = (y: number): number => lerp(0.62, 1, clamp((y + h) / h));
    sheet.quad(sheet.corner([-a, s.y, s.x], ns, 0, run, tone, k(s.y)), sheet.corner([a, s.y, s.x], ns, o.wide, run, tone, k(s.y)), sheet.corner([a, t.y, t.x], nt, o.wide, run + l, tone, k(t.y)), sheet.corner([-a, t.y, t.x], nt, 0, run + l, tone, k(t.y)));
    run += l;
  }
  const sideways = line.map((q): V3 => [0, q.y, q.x]);
  for (const s of [-1, 1]) sheet.face([...sideways, [0, 0, 0] as V3].map((q): V3 => [s * a, q[1], q[2]]), [s, 0, 0], tone, 0.86, [r() * 4, r() * 4]);
  sheet.face([[-a, 0, 0], [a, 0, 0], [a, 0, d], [-a, 0, d]], [0, 1, 0], tone);
  out.add(own, { at, yaw: o.yaw ?? 0 });
}

/**
 * What turns a square's corner to bear a round or an eight-sided dome: arches across it, one before another, each a little wider. The corner is the origin, the walls go off to
 * +x and +z; it spans `size` along each of them, springs at `y`.
 */
export function squinch(o: { size: number; y: number; rings?: number; slot?: Slot; seed?: number; tone?: Tone }): Parts {
  const own = new Parts();
  const n = o.rings ?? 3;
  const slot = o.slot ?? 'trim';
  const seed = o.seed ?? 1;
  const deep = o.size / Math.SQRT2; // from the corner to the line across
  const step = deep / (n + 0.4);
  const rise = deep * 1.0;
  for (let i = 0; i < n; i++) {
    const z = step * (i + 1.4) - 0; // toward the room
    const a = z - step * 0.1;
    const line = arc(0, 0, a * 0.98, Math.PI, 0, 10 + i * 2);
    sweep(own, pen(step * 1.1, 0).to(0.02, 0).to(0, -0.02).to(0, -step - 0.03).done(), archTrack(line, z), { slot, stones: 0.34 + i * 0.05, seed: seed + i, tone: o.tone, wall: false });
  }
  // The little half cone left in the corner itself.
  own.sheet('core').face(arc(0, 0, step * 1.4, Math.PI, 0, 8).map((p): V3 => [p[0], p[1], step * 0.4]), [0, 0, 1], o.tone, 0.4);
  // What it carries: the face over the last arch, up to the springing of the dome.
  const out = new Parts();
  out.add(own, { at: [0, o.y, 0], yaw: Math.PI / 4 });
  const last = step * (n + 0.4);
  const a = last - step * 0.1 + step * 1.02;
  const top = rise + step * 1.0;
  const face = arc(0, 0, a, Math.PI, 0, 14).map((p): V3 => [p[0], p[1], last - 0.01]);
  const lid = new Parts();
  lid.sheet('wall').face([[-a, 0, last - 0.01], ...face, [a, 0, last - 0.01], [a, top + step, last - 0.01], [-a, top + step, last - 0.01]].filter((p, i, all) => !i || len3(sub3(p as V3, all[i - 1] as V3)) > 1e-5) as V3[], [0, 0, 1], o.tone, 0.9);
  out.add(lid, { at: [0, o.y, 0], yaw: Math.PI / 4 });
  return out;
}

/** What has come down out of a hole: the web's small stones, a voussoir or two of a rib. */
export function fallenVault(o: { r: number; seed?: number; slot?: Slot }): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 7);
  const n = Math.round(10 + o.r * o.r * 9);
  for (let i = 0; i < n; i++) {
    const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * o.r];
    const heap = Math.max(0, 1 - d / o.r) ** 1.4 * o.r * 0.34;
    const s = 0.1 + r() ** 2 * 0.24;
    lump(out, [Math.cos(a) * d, heap * r() - 0.03, Math.sin(a) * d], [s * 1.5, s, s * 1.2], seed * 60 + i, { slot: r() > 0.35 ? 'core' : 'trim' });
  }
  for (let i = 0; i < 2 + o.r; i++) {
    const [a, d] = [r() * Math.PI * 2, o.r * (0.35 + r() * 0.5)];
    const p: V3 = [Math.cos(a) * d, 0.13 + r() * 0.1, Math.sin(a) * d];
    const w = r() * Math.PI;
    beam(out, p, add3(p, [Math.cos(w) * 0.42, 0.06 * r(), Math.sin(w) * 0.42]), 0.24, 0.26, { slot: 'trim', seed: seed + i * 5, bevel: 0.05, rough: 0.02 });
  }
  return out;
}
