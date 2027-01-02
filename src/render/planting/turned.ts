/**
 * Round things for a planted realm's plants (2027-01-01; docs/FLORA.md, "Planting a realm"): caps, goblets, pipes, fans, mounds, whatever is a surface and not a leaf. A surface is given as a place for each
 * (u, v); its normals are its own, so it takes the moon as a round thing does, and its picture lies on it as it is told to. Beside sprout.ts, which has the strips and the cards. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { RGB, Sheet } from './brush';
import { cross, plus, unit, type Sprout } from './sprout';

export interface Skin {
  readonly cell: string;
  /** Where (u, v) of the surface lies in its cell (0..1 both ways): by itself as it is. */
  readonly map?: (u: number, v: number) => readonly [number, number];
  readonly light?: (u: number, v: number) => number;
  readonly tint?: RGB;
  /** How far it leans with the plant, over what its height gives it (1: as a leaf would). */
  readonly flex?: number;
  /** What goes as one and is not bent in itself (a globe of a string): how high it hangs. */
  readonly whole?: number;
  /** How far it swings by itself, from the first of its v to the last, and the phase of it. */
  readonly bough?: readonly [number, number];
  readonly phase?: number;
  /** How far a point of it flutters by itself; what that is in a strange land is told at the top of shaders/ways.ts (a skin that is struck, a stem that breath goes up). */
  readonly flutter?: number | ((u: number, v: number) => number);
  /** How far its normals are drawn up, toward the sky's light. */
  readonly up?: number;
  readonly heart?: number;
}

const FLEX = 0.13; // (sprout.ts)
const EPS = 0.02;

/** Lays a surface of `nu` by `nv` faces: `at` is its place at (u, v), 0..1 both ways. It faces the way cross(along u, along v) looks. */
export function skinned(b: Sprout, sheet: Sheet, nu: number, nv: number, at: (u: number, v: number) => V3, o: Skin): void {
  const cell = sheet.cells[o.cell];
  if (!cell) throw new Error(`no cell ${o.cell}`);
  const first = b.count;
  const inset = 0.75;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [u, v] = [i / nu, j / nv];
    const p = at(u, v);
    const [q, w] = [Math.min(1 - EPS, Math.max(EPS, u)), Math.min(1 - EPS, Math.max(EPS, v))];
    const n = unit(cross(plus(at(q + EPS, w), at(q - EPS, w), -1), plus(at(q, w + EPS), at(q, w - EPS), -1)));
    const m = unit({ x: n.x, y: n.y + (o.up ?? 0.25), z: n.z });
    const [cu, cv] = o.map ? o.map(u, v) : [u, v];
    const k = o.light ? o.light(u, v) : 1;
    const c = o.tint ?? [1, 1, 1];
    b.place.push(p.x, p.y, p.z);
    b.normal.push(m.x, m.y, m.z);
    b.uv.push((cell.x + inset + cu * (cell.w - 2 * inset)) / sheet.w, (cell.y + inset + cv * (cell.h - 2 * inset)) / sheet.h);
    b.tint.push(c[0] * k, c[1] * k, c[2] * k, o.heart ?? 0);
    b.wind.push(o.bough ? o.bough[0] + (o.bough[1] - o.bough[0]) * v : 0, typeof o.flutter === 'function' ? o.flutter(u, v) : (o.flutter ?? 0), o.phase ?? 0, FLEX * (o.flex ?? 1) * Math.abs(o.whole ?? p.y) ** 1.35);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = first + j * (nu + 1) + i;
    b.index.push(a, a + 1, a + nu + 1, a + nu + 1, a + 1, a + nu + 2);
  }
}

/** A point of a thing that is turned: how far out, how high. */
export type Ring = readonly [out: number, up: number];

export interface Turned extends Skin {
  /** The way it stands (straight up). */
  readonly axis?: V3;
  /** What its breadth is there, of what it is given as: `a` the way round (0..1), `v` along it. */
  readonly wave?: (a: number, v: number) => number;
  /** Its picture is the thing seen from above (or beneath): the cell's middle on its axis, its rim on the cell's; `along`: laid over it as a cloth would be, by the length of its side. */
  readonly disc?: boolean | 'along';
  /** Only this much of the round, from this bearing (0..1). */
  readonly arc?: readonly [from: number, to: number];
}

/**
 * Turns `rings` about an axis through `at`, in `sides` faces. Told from the foot up (and a cap from its rim to its crown) it faces outward; an underside, from the stalk to the rim, faces down; an inside,
 * from its rim down, faces in.
 */
export function turned(b: Sprout, sheet: Sheet, at: V3, rings: readonly Ring[], sides: number, o: Turned): void {
  const up = unit(o.axis ?? { x: 0, y: 1, z: 0 });
  const side = unit(Math.abs(up.y) > 0.999 ? { x: 1, y: 0, z: 0 } : cross({ x: 0, y: 1, z: 0 }, up));
  const ahead = cross(side, up);
  const last = rings.length - 1;
  const wide = Math.max(...rings.map((r) => r[0]));
  const [a0, a1] = o.arc ?? [0, 1];
  const lengths = rings.map((_, k) => rings.slice(k).reduce((sum, r, n, of) => (n ? sum + Math.hypot(r[0] - of[n - 1]![0], r[1] - of[n - 1]![1]) : 0), 0)); // (from each ring on to the crown)
  const spread = (v: number): number => {
    const k = Math.min(last - 1, Math.floor(v * last));
    return (lengths[k]! + (lengths[k + 1]! - lengths[k]!) * (v * last - k)) / lengths[0]!;
  };
  const ring = (v: number): Ring => {
    const t = v * last;
    const k = Math.min(last - 1, Math.floor(t));
    const [p, q] = [rings[k]!, rings[k + 1]!];
    return [p[0] + (q[0] - p[0]) * (t - k), p[1] + (q[1] - p[1]) * (t - k)];
  };
  skinned(b, sheet, sides, last, (u, v) => {
    const [out, high] = ring(v);
    const a = a0 + (a1 - a0) * u;
    const r = out * (o.wave ? o.wave(a, v) : 1);
    return plus(plus(plus(at, up, high), side, Math.sin(a * Math.PI * 2) * r), ahead, Math.cos(a * Math.PI * 2) * r);
  }, {
    ...o,
    map: o.disc ? (u, v) => {
      const [r, a] = [(o.disc === 'along' ? spread(v) : ring(v)[0] / wide) * 0.5, (a0 + (a1 - a0) * u) * Math.PI * 2];
      return [0.5 + Math.sin(a) * r, 0.5 + Math.cos(a) * r];
    } : o.map,
  });
}
