/**
 * What the gates' frames are built of (round 104, asked: "make all the frames of the portals in the game look way better and more
 * themed into the environment/region they are leading"; made anew 2026-12-24: "make every portal look significantly better"; docs/PORTALS.md). They were a few boxes and
 * plain columns each. Now: single dressed stones, every one a little out of true with its edges worn (`stone`), the wedges of an arch (`archStones`), a moulding of any section run
 * along any line (`moulding`), cut plates (`plate`), turned and lobed shafts (`turned`), living tubes, for roots, horns, serpents and tentacles (`tube`), standing stones and boulders (`menhir`,
 * `boulder`), crystals (`crystal`), and marks cut into whatever face they are on (`carve`, which finds the face by a ray, so no glyph hangs before its stone).
 * All are built about the opening (gateOpenings.ts), which faces +z and -z alike at z 0. Pure but for the geometry it makes.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';
import { hull } from './bodyKit';
import { skin } from './growths';
import { tint } from './meshKit';
import { moving, type Move } from './motion';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import type { Outline } from './portalOutline';
import type { TextureKind } from './textures';
import { trueUv } from './trueUv';

/** What every frame keeps clear for the walk through it: half its breadth and its height (each has its own opening past that: gateOpenings.ts). */
export const OPENING = { half: 1.65, height: 3.8 } as const;

export type V3 = readonly [number, number, number];
export type P = readonly [number, number];
export type Geo = THREE.BufferGeometry;

/** A frame's geometry by texture, and how much each glows of itself (the stone: a little, so it reads in the dark; a glyph, a fungus, an eye: `wake`, faint from afar, waking and pulsing as the investigator comes near: GLYPH_WAKE); `move`: it turns, swings or floats (render/motion.ts). */
export interface FramePiece {
  texture: TextureKind;
  emissive: number;
  wake: number;
  move: boolean;
  geo: Geo;
}

const MOTION = ['aPivot', 'aAxis', 'aMove', 'aBob'];

/** Collects a frame's shapes by texture and glow. */
export class Frame {
  private groups = new Map<string, { texture: TextureKind; emissive: number; wake: number; move: boolean; geos: Geo[] }>();

  add(texture: TextureKind, geo: Geo | readonly Geo[], { emissive = 0.08, wake = 0, move }: { emissive?: number; wake?: number; move?: Move } = {}): this {
    const key = `${texture}:${emissive}:${wake}:${!!move}`;
    const g = this.groups.get(key) ?? { texture, emissive, wake, move: !!move, geos: [] };
    for (const one of Array.isArray(geo) ? (geo as Geo[]) : [geo as Geo]) {
      const flat = clean(one.index ? one.toNonIndexed() : one);
      g.geos.push(move ? moving(flat, move) : flat);
    }
    this.groups.set(key, g);
    return this;
  }

  /** The glowing parts (glyphs, eyes, fungus): drawn with the frame's own light, waking as the investigator nears (2026-12-14). */
  glow(geo: Geo | readonly Geo[], move?: Move): this {
    return this.add('hewn', geo, { emissive: 0.55, wake: 1, move });
  }

  pieces(): FramePiece[] {
    return [...this.groups.values()].map(({ geos, ...g }) => ({ ...g, geo: trueUv(mergeGeometries(geos), g.texture === 'wood' ? 1 : undefined) }));
  }
}

/** The attributes every merged shape shares (position, normal, uv, colour). */
function clean(g: Geo): Geo {
  for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', ...MOTION].includes(name)) g.deleteAttribute(name);
  if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
  return g;
}

/** A run of numbers, the same every time: `r()` 0..1, `r(a, b)` between them. */
export function dice(seed: number): (a?: number, b?: number) => number {
  let k = 0;
  return (a = 0, b = 1) => a + (b - a) * hash2(k++, 977, seed);
}
/** A colour a little lighter or darker; and one between two. */
export const shade = scaleRgb;
export const mix = mixRgb;
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Both sides of the opening, and both faces. */
export const SIDES = [1, -1] as const;

// ---- stone -------------------------------------------------------------------------------------------------------

export interface Dress {
  seed?: number;
  wear?: number; // metres its corners are out of true
  edge?: number; // metres its edges are worn off
  turn?: number; // radians, about z, through its middle
  yaw?: number; // radians, about the upright
}

/** One dressed stone (or a timber): a block centred at (x, y, z), no corner quite true, every edge worn, its tone a little its own. */
export function stone(w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb, { seed = Math.round(x * 97 + y * 31 + z * 13), wear = 0.03, edge = 0.03, turn = 0, yaw = 0 }: Dress = {}): Geo {
  const r = dice(seed + 5000);
  const corners = Array.from({ length: 8 }, (_, i): [number, number, number] => [
    ((i & 1 ? 1 : -1) * w) / 2 + r(-wear, wear), ((i & 2 ? 1 : -1) * h) / 2 + r(-wear, wear), ((i & 4 ? 1 : -1) * d) / 2 + r(-wear, wear)]);
  const g = hull(corners, shade(c, r(0.88, 1.12)), Math.min(edge * r(0.6, 1.5), Math.min(w, h, d) * 0.3));
  return g.rotateY(yaw).rotateZ(turn).translate(x, y, z);
}

/** A block from `y0` to `y1`. */
export const upright = (w: number, d: number, x: number, y0: number, y1: number, z: number, c: Rgb, o?: Dress): Geo => stone(w, y1 - y0, d, x, (y0 + y1) / 2, z, c, o);

/** Points along a line: `at(s, out)`, `s` 0..1 of its length, `out` metres off it to the right of its run (outward, for a line run anticlockwise about the opening). */
export function along(line: Outline): { length: number; at(s: number, out?: number): P; turn(s: number): number } {
  const runs = [0];
  for (let i = 1; i < line.length; i++) runs.push(runs[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  const length = runs[runs.length - 1]!;
  const seg = (s: number): [number, number] => {
    const d = Math.min(length, Math.max(0, s * length));
    let i = 1;
    while (i < line.length - 1 && runs[i]! < d) i++;
    return [i, (d - runs[i - 1]!) / (runs[i]! - runs[i - 1]! || 1)];
  };
  const dir = (i: number): P => {
    const [a, b] = [line[i - 1]!, line[i]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const heading = (s: number): P => { // (eased over the corners, so what is laid off the line does not jump)
    const [i, t] = seg(s);
    const d = dir(i);
    const n = t > 0.5 ? (i + 1 < line.length ? dir(i + 1) : d) : i > 1 ? dir(i - 1) : d;
    const k = Math.abs(t - 0.5);
    const [x, y] = [d[0] * (1 - k) + n[0] * k, d[1] * (1 - k) + n[1] * k];
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  };
  return {
    length,
    at(s, out = 0) {
      const [i, t] = seg(s);
      const [a, b, h] = [line[i - 1]!, line[i]!, heading(s)];
      return [a[0] + (b[0] - a[0]) * t + h[1] * out, a[1] + (b[1] - a[1]) * t - h[0] * out];
    },
    turn(s) {
      const h = heading(s);
      return Math.atan2(h[1], h[0]);
    },
  };
}

/** The wedges of an arch: `n` stones along `line` (run anticlockwise about the opening), `thick` outward of it and `depth` through; the middle one, `key`, stands out further. */
export function archStones(line: Outline, n: number, thick: number, depth: number, z: number, c: Rgb, { seed = 1, wear = 0.02, edge = 0.03, key = 0, joint = 0.012, deep = 0 }: Dress & { key?: number; joint?: number; deep?: number } = {}): Geo[] {
  const [r, a] = [dice(seed + 9000), along(line)];
  const j = joint / a.length;
  return Array.from({ length: n }, (_, k) => {
    const mid = key > 0 && k === (n - 1) / 2;
    const t = thick * r(0.95, 1.06) + (mid ? key : 0);
    const d = (depth * r(0.94, 1.04) + (mid ? key * 0.6 + deep : 0)) / 2;
    const [s0, s1] = [k / n + j, (k + 1) / n - j];
    const [i0, i1, o0, o1] = [a.at(s0), a.at(s1), a.at(s0, t), a.at(s1, t)];
    const w = (): number => r(-wear, wear);
    const corners = [i0, i1, o0, o1].flatMap((p, q) => [-1, 1].map((s): { q: number; s: number; v: [number, number, number] } => ({ q, s, v: [p[0] + (q > 1 ? w() : 0), p[1] + (q > 1 ? w() : 0), z + s * d + w()] })));
    const order = Array.from({ length: 8 }, (_, i) => corners.find((e) => e.q === (i & 3) && (e.s > 0) === !!(i & 4))!.v);
    return hull(order, shade(c, r(0.88, 1.12)), edge * r(0.6, 1.4));
  });
}

/**
 * A moulding: the section (points [metres outward of the line, metres through it]) run along `line`, its corners mitred, its ends closed. Smooth along a curve, with a hard corner where the line turns by
 * more than half a right angle; its own edges hard.
 */
export function moulding(line: Outline, section: readonly P[], c: Rgb, closed = false): Geo {
  let area = 0;
  for (let i = 0; i < section.length; i++) {
    const [p, q] = [section[i]!, section[(i + 1) % section.length]!];
    area += p[0] * q[1] - q[0] * p[1];
  }
  const sec = area > 0 ? section : [...section].reverse();
  const n = line.length;
  const dirs = Array.from({ length: closed ? n : n - 1 }, (_, i): P => {
    const [a, b] = [line[i]!, line[(i + 1) % n]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  const stops = Array.from({ length: closed ? n + 1 : n }, (_, k) => { // at each point: the way out of the line there, drawn out by the mitre
    const i = k % n;
    const [d0, d1] = [dirs[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!, dirs[closed ? i : Math.min(n - 2, i)]!];
    const [nx, ny] = [d0[1] + d1[1], -d0[0] - d1[0]];
    const l = Math.hypot(nx, ny) || 1;
    const cos = Math.max(0.35, (nx * d0[1] - ny * d0[0]) / l);
    return { p: line[i]!, o: [nx / l / cos, ny / l / cos] as P, hard: d0[0] * d1[0] + d0[1] * d1[1] < 0.72 };
  });
  const at = (k: number, q: P): [number, number, number] => [stops[k]!.p[0] + stops[k]!.o[0] * q[0], stops[k]!.p[1] + stops[k]!.o[1] * q[0], q[1]];
  const parts: Geo[] = [];
  const put = (pos: number[], uv: number[], index: number[]): void => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    parts.push(g.toNonIndexed());
  };
  const runs = [0];
  for (let k = 1; k < stops.length; k++) runs.push(runs[k - 1]! + Math.hypot(stops[k]!.p[0] - stops[k - 1]!.p[0], stops[k]!.p[1] - stops[k - 1]!.p[1]));
  let round = 0;
  for (let j = 0; j < sec.length; j++) {
    const [q0, q1] = [sec[j]!, sec[(j + 1) % sec.length]!];
    const wide = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
    for (let from = 0; from < stops.length - 1; ) {
      let to = from + 1;
      while (to < stops.length - 1 && !stops[to]!.hard) to++;
      const [pos, uv, index]: [number[], number[], number[]] = [[], [], []];
      for (let k = from; k <= to; k++) {
        pos.push(...at(k, q0), ...at(k, q1));
        uv.push(runs[k]! / 2, round / 2, runs[k]! / 2, (round + wide) / 2);
        if (k < to) {
          const i = (k - from) * 2;
          index.push(i, i + 2, i + 3, i, i + 3, i + 1);
        }
      }
      put(pos, uv, index);
      from = to;
    }
    round += wide;
  }
  if (!closed) {
    const faces = THREE.ShapeUtils.triangulateShape(sec.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const [k, turned] of [[0, false], [stops.length - 1, true]] as const) {
      put(sec.flatMap((q) => at(k, q)), sec.flatMap((q) => [q[0] / 2, q[1] / 2]), faces.flatMap((f) => (turned ? [f[0]!, f[2]!, f[1]!] : [f[0]!, f[1]!, f[2]!])));
    }
  }
  return tint(mergeGeometries(parts), c);
}

/** A roll of `sides` about [out, z], for a moulding's section. */
export const roll = (out: number, z: number, r: number, sides = 8): P[] => Array.from({ length: sides }, (_, k): P => [out + Math.cos((k / sides) * Math.PI * 2) * r, z + Math.sin((k / sides) * Math.PI * 2) * r]);
/** A section and the same on the far face. */
export const mirrored = (s: readonly P[]): P[] => s.map(([o, z]): P => [o, -z]);

/** A flat shape (points in the opening's plane, with holes) cut `depth` thick about z, its edges bevelled. */
export function plate(outline: Outline, depth: number, z: number, c: Rgb, { bevel = 0.025, holes = [] }: { bevel?: number; holes?: readonly Outline[] } = {}): Geo {
  const pts = (o: Outline): THREE.Vector2[] => o.map(([x, y]) => new THREE.Vector2(x, y));
  const s = new THREE.Shape(pts(outline));
  for (const h of holes) s.holes.push(new THREE.Path(pts(h)));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 1 });
  return tint(g.translate(0, 0, z - depth / 2 + bevel), c);
}

// ---- turned, drawn and grown ---------------------------------------------------------------------------------------

/** The UVs of a skin by metres: about it, and along it. */
function metred(g: Geo, rings: number, sides: number, girth: (j: number) => number, run: (j: number) => number): Geo {
  const uv = g.getAttribute('uv');
  let mean = 0;
  for (let j = 0; j < rings; j++) mean += girth(j) / rings;
  for (let j = 0; j < rings; j++) for (let i = 0; i <= sides; i++) uv.setXY(j * (sides + 1) + i, ((i / sides) * mean) / 2, run(j) / 2);
  return g;
}

/** A turned shaft, foot to head, by its profile [radius, height], its corners kept crisp; `lobes` gives its section (1 round). Stands at (x, z). */
export function turned(profile: readonly P[], x: number, z: number, c: Rgb | ((y: number, a: number) => Rgb), { sides = 14, lobes }: { sides?: number; lobes?: (a: number, y: number) => number } = {}): Geo {
  const pts: P[] = [[0, profile[0]![1]]];
  for (let i = 0; i < profile.length; i++) {
    const [p, a, b] = [profile[i]!, i > 0 ? profile[i - 1]! : ([0, profile[0]![1]] as P), i + 1 < profile.length ? profile[i + 1]! : ([0, profile[i]![1]] as P)];
    const [la, lb] = [Math.hypot(a[0] - p[0], a[1] - p[1]), Math.hypot(b[0] - p[0], b[1] - p[1])];
    const cos = la && lb ? ((p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])) / la / lb : 1;
    if (cos > 0.9) pts.push(p);
    else for (const [q, l] of [[a, la], [b, lb]] as const) pts.push([p[0] + ((q[0] - p[0]) * Math.min(0.01, l * 0.3)) / l, p[1] + ((q[1] - p[1]) * Math.min(0.01, l * 0.3)) / l]);
  }
  pts.push([0, profile[profile.length - 1]![1]]);
  let run = 0;
  const runs = pts.map((p, i) => (run += i ? Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1]) : 0));
  const hue = typeof c === 'function' ? c : (): Rgb => c;
  const g = skin(pts.length, sides, (j, a) => {
    const [r, y] = pts[j]!;
    const k = r * (lobes ? lobes(a, y) : 1);
    return [x + Math.cos(a) * k, y, z + Math.sin(a) * k];
  }, (j, a) => hue(pts[j]![1], a));
  return metred(g, pts.length, sides, (j) => pts[j]![0] * Math.PI * 2, (j) => runs[j]!);
}

export interface Tube {
  sides?: number;
  step?: number; // metres between its rings
  c: Rgb | ((t: number, a: number) => Rgb);
  /** The section about its line: 1 round. `a` 0 is toward the outside of the first bend's plane. */
  skin?: (t: number, a: number) => number;
  flat?: number; // how much thinner it is one way than the other (1 round)
  up?: V3; // the way `a` 0 faces at its start
}

/** A living tube through `points`, as thick at `t` (0..1 of its length) as `radius` says, closed at both ends. */
export function tube(points: readonly V3[], radius: number | ((t: number) => number), { sides = 9, step = 0.12, c, skin: skinOf, flat = 1, up }: Tube): Geo {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  curve.arcLengthDivisions = 60 * points.length;
  const length = curve.getLength();
  const n = Math.max(3, Math.round(length / step));
  const r = typeof radius === 'number' ? (): number => radius : radius;
  const hue = typeof c === 'function' ? c : (): Rgb => c;
  const line = Array.from({ length: n + 1 }, (_, i) => curve.getPointAt(i / n));
  const ways = Array.from({ length: n + 1 }, (_, i) => curve.getTangentAt(i / n));
  let u = up ? new THREE.Vector3(...up) : new THREE.Vector3(0, 0, 1);
  if (Math.abs(u.dot(ways[0]!)) > 0.95) u = new THREE.Vector3(1, 0, 0);
  const frames = ways.map((w) => { // (carried along with the least twist)
    u = u.clone().addScaledVector(w, -u.dot(w)).normalize();
    return { u, v: u.clone().cross(w).normalize() };
  });
  const g = skin(n + 3, sides, (j, a) => {
    const i = Math.min(n, Math.max(0, j - 1));
    const [p, f, t] = [line[i]!, frames[i]!, i / n];
    if (j === 0 || j === n + 2) return [p.x, p.y, p.z];
    const k = Math.max(0.002, r(t)) * (skinOf ? skinOf(t, a) : 1);
    const [cu, cv] = [Math.cos(a) * k, Math.sin(a) * k * flat];
    return [p.x + f.u.x * cu + f.v.x * cv, p.y + f.u.y * cu + f.v.y * cv, p.z + f.u.z * cu + f.v.z * cv];
  }, (j, a) => hue(Math.min(n, Math.max(0, j - 1)) / n, a));
  return metred(g, n + 3, sides, (j) => r(Math.min(n, Math.max(0, j - 1)) / n) * Math.PI * 2, (j) => (Math.min(n + 1, j) / n) * length);
}

/** Bark: ridges that run along and wander, and swellings. */
export const barky = (seed: number, deep = 0.16): ((t: number, a: number) => number) => (t, a) => 1 + deep * (fbm(a * 1.9 + 3, t * 9, seed, 3) - 0.5) * 2 + deep * 0.5 * Math.sin(a * 5 + t * 14 + seed);

/** A standing stone: from `y0` to `y1` about (x, z), its half breadth and half depth by height (0..1), its section squared, its faces weathered in broad planes. */
export function menhir(x: number, z: number, y0: number, y1: number, half: (t: number) => P, c: Rgb, { seed = 1, weather = 0.1, square = 5, turn = 0, sides = 28, rows = 16, moss }: { seed?: number; weather?: number; square?: number; turn?: number; sides?: number; rows?: number; moss?: Rgb } = {}): Geo {
  const e = 2 / square;
  const at = (j: number, a: number): V3 => {
    const inset = j === 0 || j === rows + 2 ? 0 : j === rows + 1 ? 0.72 : 1;
    const t = Math.min(1, Math.max(0, (j - 1) / (rows - 1)));
    const [hw, hd] = half(t);
    const [cs, sn] = [Math.cos(a), Math.sin(a)];
    const n = 1 + weather * 2 * (fbm(cs * 1.3 + 7 + t * 1.1, sn * 1.3 + t * 3.1, seed, 3) - 0.5) + weather * 0.7 * (fbm(cs * 4 + 9, sn * 4 + t * 9, seed + 3, 2) - 0.5);
    const y = y0 + (y1 - y0) * t + (j > rows ? 0.05 * (y1 - y0) ** 0.5 : 0) + (t > 0.9 ? weather * 1.4 * (fbm(cs + 4, sn + 2, seed + 7, 2) - 0.5) : 0);
    return [Math.sign(cs) * Math.abs(cs) ** e * hw * n * inset, y, Math.sign(sn) * Math.abs(sn) ** e * hd * n * inset];
  };
  const g = skin(rows + 3, sides, at, (j, a) => {
    const t = (j - 1) / (rows - 1);
    const k = 0.82 + 0.36 * fbm(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + t * 5, seed + 11, 3);
    return moss ? mixRgb(shade(c, k), moss, smooth(0.52, 0.72, fbm(Math.cos(a) * 3, Math.sin(a) * 3 + t * 4, seed + 17, 3) + (j > rows - 1 ? 0.3 : 0) + (t < 0.12 ? 0.2 : 0))) : shade(c, k);
  });
  metred(g, rows + 3, sides, (j) => { const [w, d] = half(Math.min(1, Math.max(0, (j - 1) / (rows - 1)))); return (w + d) * 3.6; }, (j) => ((j ? j - 1 : -0.4) / (rows - 1)) * (y1 - y0));
  return g.rotateZ(turn).translate(x, 0, z);
}

/** A boulder, a drift, a lump: a ball `rx`, `ry`, `rz` drawn out of round. */
export function boulder(rx: number, ry: number, rz: number, x: number, y: number, z: number, c: Rgb, { seed = Math.round(x * 71 + y * 13 + z * 29), rough = 0.25, detail = 3, top, faceted = false }: { seed?: number; rough?: number; detail?: number; top?: Rgb; faceted?: boolean } = {}): Geo {
  const rows = 4 + detail * 2;
  const sides = 8 + detail * 3;
  const g = skin(rows + 1, sides, (j, a) => {
    const b = -Math.PI / 2 + (j / rows) * Math.PI;
    const [cx, cy, cz] = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
    const pole = j === 0 || j === rows;
    const k = 1 + rough * 2 * (fbm((pole ? 0 : cx) * 1.4 + 5 + cy, (pole ? 0 : cz) * 1.4 + cy * 1.7, seed, 3) - 0.5);
    return [x + cx * rx * k, y + cy * ry * k, z + cz * rz * k];
  }, (j, a) => {
    const up = Math.sin(-Math.PI / 2 + (j / rows) * Math.PI);
    const tone = shade(c, 0.86 + 0.28 * fbm(Math.cos(a) * 2 + 3, Math.sin(a) * 2 + up * 2, seed + 5, 2));
    return top ? mixRgb(tone, top, smooth(0.25, 0.7, up)) : tone;
  });
  metred(g, rows + 1, sides, () => (rx + rz) * Math.PI, (j) => (j / rows) * Math.PI * ry);
  if (!faceted) return g;
  const f = g.toNonIndexed();
  f.computeVertexNormals();
  return f;
}

/** A crystal from `base` toward `tip`: `sides` faces, a point cut askew. */
export function crystal(base: V3, tip: V3, r: number, c: Rgb, { sides = 6, seed = 1, blunt = 0.74, pale }: { sides?: number; seed?: number; blunt?: number; pale?: Rgb } = {}): Geo {
  const d = dice(seed + 3000);
  const dir = new THREE.Vector3(tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]);
  const len = dir.length();
  const turn = d(0, 6.28);
  const [foot, neck] = [Array.from({ length: sides }, () => d(0.72, 0.95)), Array.from({ length: sides }, () => d(-0.08, 0.08))];
  const off: P = [d(-0.3, 0.3) * r, d(-0.3, 0.3) * r];
  const pos: number[] = [];
  const at = (k: number, up: boolean): [number, number, number] => {
    const i = k % sides;
    const a = turn + (i / sides) * Math.PI * 2;
    const q = r * (up ? 1 : foot[i]!);
    return [Math.cos(a) * q, up ? len * (blunt + neck[i]!) : 0, Math.sin(a) * q];
  };
  for (let k = 0; k < sides; k++) {
    const [a, b, e, f] = [at(k, false), at(k + 1, false), at(k + 1, true), at(k, true)];
    pos.push(...a, ...f, ...e, ...a, ...e, ...b, ...f, off[0], len, off[1], ...e, 0, 0, 0, ...a, ...b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const [uv, col] = [new Float32Array((pos.length / 3) * 2), new Float32Array(pos.length)];
  const chord = 2 * r * Math.sin(Math.PI / sides);
  const round = [0, 0, 1, 0, 1, 1, 0, 0.5, 1]; // where round its side each of a side's nine corners is
  for (let i = 0; i < pos.length / 3; i++) {
    const up = pos[i * 3 + 1]! / len;
    const n = i % 12;
    uv.set(n < 9 ? [((Math.floor(i / 12) + round[n]!) * chord) / 2, (up * len) / 2] : [pos[i * 3]! / 2, pos[i * 3 + 2]! / 2], i * 2);
    col.set(pale ? mixRgb(c, pale, up ** 1.5) : shade(c, 0.75 + 0.45 * up), i * 3);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.computeVertexNormals();
  return g.translate(...base);
}

/** A ball, smooth. */
export const orb = (r: number, x: number, y: number, z: number, c: Rgb, fine = 2): Geo => tint(new THREE.SphereGeometry(r, 8 + fine * 5, 6 + fine * 4).translate(x, y, z), c);

/** An icicle, a fang, a thorn, from `base` to `tip`. */
export const thorn = (base: V3, tip: V3, r: number, c: Rgb, sides = 6, bend: V3 = [0, 0, 0]): Geo =>
  tube([base, [(base[0] + tip[0]) / 2 + bend[0], (base[1] + tip[1]) / 2 + bend[1], (base[2] + tip[2]) / 2 + bend[2]], tip], (t) => r * (1 - t) ** 0.8, { sides, step: Math.max(0.05, Math.hypot(tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]) / 6), c });

// ---- marks ---------------------------------------------------------------------------------------------------------

/** How far out toward `side` the faces of `on` stand at (x, y): what a mark there is cut in; null where there is none. */
export function faceAt(on: readonly Geo[], x: number, y: number, side: 1 | -1): number | null {
  let best: number | null = null;
  for (const g of on) {
    const [p, index] = [g.getAttribute('position'), g.getIndex()];
    const n = index ? index.count : p.count;
    for (let i = 0; i < n; i += 3) {
      const [a, b, c] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
      const [ax, ay, bx, by, cx, cy] = [p.getX(a), p.getY(a), p.getX(b), p.getY(b), p.getX(c), p.getY(c)];
      if ((ax < x && bx < x && cx < x) || (ax > x && bx > x && cx > x) || (ay < y && by < y && cy < y) || (ay > y && by > y && cy > y)) continue;
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d;
      const v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
      if (u < -1e-4 || v < -1e-4 || u + v > 1 + 1e-4) continue;
      const z = p.getZ(a) * u + p.getZ(b) * v + p.getZ(c) * (1 - u - v);
      if (best === null || z * side > best * side) best = z;
    }
  }
  return best;
}

/** Strokes (each a run of points in the opening's plane) cut into the faces of `on`, on one side or both: a rounded line `w` metres wide that lies in the face wherever the face is; a stroke off the edge of the stone ends there. */
export function carve(on: readonly Geo[], strokes: readonly (readonly P[])[], w: number, c: Rgb, { faces = SIDES, lift = 0.004 }: { faces?: readonly (1 | -1)[]; lift?: number } = {}): Geo[] {
  const out: Geo[] = [];
  for (const side of faces) for (const s of strokes) {
    const run: V3[] = [];
    const end = (): void => {
      if (run.length > 1) out.push(tube([...run], w / 2, { sides: 6, step: 0.05, c, up: [0, 0, side], skin: (_, a) => 1 - 0.55 * Math.abs(Math.cos(a)) }));
      run.length = 0;
    };
    for (let i = 0; i + 1 < s.length; i++) {
      const [a, b] = [s[i]!, s[i + 1]!];
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.06));
      for (let k = i ? 1 : 0; k <= n; k++) {
        const [x, y] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
        const z = faceAt(on, x, y, side);
        const last = run[run.length - 1];
        if (z === null || (last && Math.abs(last[2] - z) > 0.12)) end();
        if (z !== null) run.push([x, y, z + side * lift]);
      }
    }
    end();
  }
  return out;
}

/** A round boss, an eye, a dot, set in the face of `on` at (x, y). */
export const studs = (on: readonly Geo[], at: readonly (readonly [x: number, y: number, r: number])[], c: Rgb, { faces = SIDES, flat = 0.6 }: { faces?: readonly (1 | -1)[]; flat?: number } = {}): Geo[] =>
  faces.flatMap((side) => at.flatMap(([x, y, r]) => {
    const z = faceAt(on, x, y, side);
    return z === null ? [] : [tint(new THREE.SphereGeometry(r, 10, 7).scale(1, 1, flat).translate(x, y, z), c)];
  }));

/** A circle (or an arc of one), as a stroke. */
export const circle = (x: number, y: number, r: number, from = 0, to = Math.PI * 2, n = 28): P[] => Array.from({ length: n + 1 }, (_, k): P => [x + Math.cos(from + ((to - from) * k) / n) * r, y + Math.sin(from + ((to - from) * k) / n) * r]);
/** A spiral out from (x, y). */
export const spiral = (x: number, y: number, r: number, turns: number, from = 0): P[] => {
  const n = Math.max(8, Math.round(Math.abs(turns) * 18));
  return Array.from({ length: n + 1 }, (_, k): P => [x + Math.cos(from + (k / n) * turns * Math.PI * 2) * r * (0.08 + (0.92 * k) / n), y + Math.sin(from + (k / n) * turns * Math.PI * 2) * r * (0.08 + (0.92 * k) / n)]);
};
/** Letters laid along a line: each a set of strokes in a box one wide and one high, set at `s0`..`s1` of the line, `size` high, `out` metres off it. */
export function script(line: Outline, letters: readonly (readonly (readonly P[])[])[], count: number, size: number, out: number, { s0 = 0, s1 = 1, wide = 0.8, seed = 1 } = {}): P[][] {
  const [a, r] = [along(line), dice(seed + 100)];
  return Array.from({ length: count }, (_, k) => {
    const s = s0 + ((s1 - s0) * (k + 0.5)) / count;
    const glyph = letters[Math.floor(r() * letters.length) % letters.length]!;
    return glyph.map((stroke) => stroke.map(([x, y]): P => a.at(s - ((x - 0.5) * size * wide) / a.length, out + y * size))); // (read clockwise over the arch, its head outward)
  }).flat();
}
