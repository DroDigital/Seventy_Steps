/**
 * What the LairsB places are built with (2026-12-12; render/lore/roomsLairsB.ts and shapesLairsB.ts): closed solids made in a frame of
 * their own (x across, y up, z along) and, for a room's own builder, a `Loc` that carries them into the world from the room's frame
 * (`u` to the right of the way through it, metres over its floor, `v` along it) with whatever motion they have (render/motion.ts).
 * Every solid here is closed and wound outward (a box, a cylinder, a lathe, a ball), so none is seen from behind. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tint } from '../meshKit';
import { carryMove, moving, type Move } from '../motion';
import type { Rgb } from '../palette';
import type { RoomCtx } from '../roomOwn';
import type { HallOut } from '../hallWalls';
import { DIRS } from '../../world/worldMap';

export type Geo = THREE.BufferGeometry;
export type V3 = readonly [number, number, number];

export const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const mul = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];

export const IRON: Rgb = [0.22, 0.22, 0.25];
export const ROPE: Rgb = [0.46, 0.4, 0.3];
export const OAK: Rgb = [0.3, 0.23, 0.17];
export const PINE: Rgb = [0.46, 0.38, 0.28];
export const PAPER: Rgb = [0.84, 0.8, 0.68];
export const GOLD: Rgb = [0.86, 0.66, 0.24];
export const BRASS: Rgb = [0.62, 0.5, 0.26];
export const LEAD: Rgb = [0.4, 0.41, 0.44];
export const WAX: Rgb = [0.86, 0.82, 0.7];
export const SOOT: Rgb = [0.07, 0.065, 0.06];
export const BONE: Rgb = [0.78, 0.74, 0.64];
export const MARBLE: Rgb = [0.9, 0.89, 0.86];
export const CANDLE: Rgb = [1, 0.8, 0.46];

/** A box, its middle at (x, y, z), turned about the upright by `ry` (then tipped by `rx`, `rz` about its own middle). */
export function bx(w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb, ry = 0, rx = 0, rz = 0): Geo {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  return tint(g.translate(x, y, z), c);
}

/** An upright cylinder (a cone's frustum, `top` its upper radius), its foot at `y`. */
export const cy = (r: number, top: number, h: number, x: number, y: number, z: number, c: Rgb, seg = 10): Geo =>
  tint(new THREE.CylinderGeometry(Math.max(top, 0.004), Math.max(r, 0.004), h, seg).translate(x, y + h / 2, z), c);

/** A ball (flattened or drawn out by `sy`), its middle at (x, y, z). */
export const ball = (r: number, x: number, y: number, z: number, c: Rgb, sy = 1, detail = 1): Geo =>
  tint(new THREE.IcosahedronGeometry(r, detail).scale(1, sy, 1).translate(x, y, z), c);

/** A beam from `a` to `b`, `w` wide and `t` thick. */
export function bar(a: V3, b: V3, w: number, t: number, c: Rgb): Geo {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length() || 0.001;
  const g = new THREE.BoxGeometry(w, len, t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return tint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c);
}

/** A round rod from `a` to `b` (`r1`: its radius at `b`). */
export function rod(a: V3, b: V3, r: number, c: Rgb, seg = 6, r1 = r): Geo {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length() || 0.001;
  const g = new THREE.CylinderGeometry(Math.max(r1, 0.004), Math.max(r, 0.004), len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return tint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c);
}

/** A solid turned about the upright through (x, z) from [radius, height] points, foot to top; it is closed with points on the axis. */
export function turned(points: readonly (readonly [number, number])[], x: number, y: number, z: number, c: Rgb, seg = 12): Geo {
  const pts = [[0.001, points[0]![1]] as const, ...points, [0.001, points[points.length - 1]![1]] as const];
  return tint(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(r, 0.001), h)), seg).translate(x, y, z), c);
}

/** A ring lying flat (a hoop, a wheel's rim), its middle at (x, y, z). */
export const hoop = (r: number, t: number, x: number, y: number, z: number, c: Rgb, seg = 20): Geo =>
  tint(new THREE.TorusGeometry(r, t, 6, seg).rotateX(Math.PI / 2).translate(x, y, z), c);

/** An arch's stones in the plane across z: from (-half, y0) up over to (half, y0), `rise` high, `t` thick, `deep` along z. */
export function arch(half: number, y0: number, rise: number, t: number, deep: number, x: number, z: number, c: Rgb, n = 9, ry = 0): Geo[] {
  const out: Geo[] = [];
  for (let k = 0; k < n; k++) {
    const [a0, a1] = [Math.PI - (k / n) * Math.PI, Math.PI - ((k + 1) / n) * Math.PI];
    const [p, q] = [[Math.cos(a0) * half, y0 + Math.sin(a0) * rise], [Math.cos(a1) * half, y0 + Math.sin(a1) * rise]];
    const g = bar([p[0]!, p[1]!, 0], [q[0]!, q[1]!, 0], t, deep + (k % 2 ? 0 : 0.012), k % 2 ? c : mul(c, 0.9)); // (each other stone a little proud: at their joints they cross)
    if (ry) g.rotateY(ry);
    out.push(g.translate(x, 0, z));
  }
  return out;
}

/** Many solids as one (each made non-indexed first, so any may be merged with any). */
export const fuse = (parts: readonly Geo[]): Geo => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

/** A room's frame: geometry built with `u` as x, metres over the floor as y and `v` as z is carried to where the room is. */
export interface Loc {
  x: RoomCtx;
  out: HallOut;
  h: number; // metres from the floor to the underside of the roof
  half: number;
  /** Puts still geometry, made in the room's frame, into a group. */
  add(group: keyof HallOut, ...geos: Geo[]): void;
  /** Puts geometry that moves as one body (its `move` in the room's frame) into a group, a piece of its own. */
  sway(group: keyof HallOut, move: Move, ...geos: Geo[]): void;
  /** A fire or a flame at a point of the room's frame (2026-12-23: in a kit that keeps few torches it burns too, and mends no mind there: a kitchen's hearth
   *  was laid and never burned); a light of any other kind is left to its glowing geometry, or to a light of the room's set (data/roomSets.ts, hallSetsLairs.ts). */
  light(kind: Parameters<RoomCtx['light']>[0], u: number, y: number, v: number, o?: Parameters<RoomCtx['light']>[4]): void;
  /** Whether a spot of the floor is clear of the room's torches and its set's pieces by `r` metres. */
  clear(u: number, v: number, r: number): boolean;
}

/**
 * What a room's own builder puts in each group is drawn as relief (data the ray audit reads as standing off what it is on, tests/rayAudit.ts):
 * the kit's stone, timber and light each have a relief group of the same look, and most of what is built here hangs on or against a wall,
 * within a hand of it, where a face of the plain group would fight the wall's once the PS1's snapping moves them.
 */
const RELIEF: Partial<Record<keyof HallOut, keyof HallOut>> = { wall: 'trim', wood: 'beam', glow: 'shine' };
const relief = (g: keyof HallOut): keyof HallOut => RELIEF[g] ?? g;

export function locOf(x: RoomCtx): Loc {
  const [o, n] = [x.at(0, 0), x.at(0, 1)];
  const yaw = Math.atan2(n.x - o.x, n.z - o.z);
  const carry = (g: Geo): Geo => (g.index ? g.toNonIndexed() : g).rotateY(yaw).translate(o.x, x.floor, o.z);
  return {
    x, out: x.out, h: x.top - x.floor, half: x.half,
    add: (group, ...geos) => void x.out[relief(group)].push(...geos.map(carry)),
    sway(group, move, ...geos) {
      if (!geos.length) return;
      const g = carry(moving(fuse(geos), move));
      carryMove(g, yaw, o.x, x.floor, o.z);
      x.out[relief(group)].push(g);
    },
    light(kind, u, y, v, opt) {
      if (kind !== 'fire' && kind !== 'lamp') return;
      const p = x.at(u, v);
      x.light(kind, p.x, x.floor + y, p.z, { ...(kind === 'fire' && x.kit.flames >= 0.3 ? {} : { mendsSanity: false }), ...opt });
    },
    clear(u, v, r) {
      const p = x.at(u, v);
      return x.avoid.every((a) => Math.hypot(a.x - p.x, a.z - p.z) > a.r + r);
    },
  };
}

/** A chain or a rope hanging from (x, top, z) down `len`: a thin strand with a few links' knots on it. */
export function strand(x: number, top: number, z: number, len: number, c: Rgb, w = 0.03, knots = 0): Geo[] {
  const out: Geo[] = [bx(w, len, w, x, top - len / 2, z, c)];
  for (let k = 0; k < knots; k++) out.push(bx(w * 2.4, w * 1.6, w * 2.4, x, top - ((k + 0.5) / knots) * len, z, mul(c, k % 2 ? 1.2 : 0.85)));
  return out;
}

/** A bottle standing with its foot at (x, y, z), `s` times a wine bottle's size: its glass, its cork. */
export function bottle(x: number, y: number, z: number, s: number, c: Rgb): Geo[] {
  return [
    turned([[0.085 * s, 0], [0.1 * s, 0.03 * s], [0.1 * s, 0.2 * s], [0.04 * s, 0.29 * s], [0.035 * s, 0.38 * s], [0.045 * s, 0.39 * s]], x, y, z, c, 9),
    cy(0.03 * s, 0.03 * s, 0.035 * s, x, y + 0.385 * s, z, [0.5, 0.4, 0.28], 6),
  ];
}

/** A sheet of paper lying or pinned: a thin leaf at (x, y, z), turned by `ry`, tipped by `rx`. */
export const leaf = (w: number, h: number, x: number, y: number, z: number, c: Rgb, ry = 0, rx = 0, rz = 0): Geo => bx(w, h, 0.012, x, y, z, c, ry, rx, rz);

/** Which of a room's four sides have a way through them (a doorway or a window): a corridor's lanes run to those. */
export function ways(x: RoomCtx): Record<Side, boolean> {
  const [o, n, m] = [x.at(0, 0), x.at(0, 1), x.at(1, 0)];
  const [v, u] = [{ x: n.x - o.x, z: n.z - o.z }, { x: m.x - o.x, z: m.z - o.z }];
  const out: Record<Side, boolean> = { far: false, entry: false, right: false, left: false };
  for (const dir of [...x.r.doors, ...x.r.windows]) {
    const d = DIRS[dir];
    const [dv, du] = [d.x * v.x + d.z * v.z, d.x * u.x + d.z * u.z];
    if (dv > 0.5) out.far = true;
    else if (dv < -0.5) out.entry = true;
    else if (du > 0.5) out.right = true;
    else if (du < -0.5) out.left = true;
  }
  return out;
}

export type Side = 'far' | 'entry' | 'right' | 'left';

/**
 * A wall's own frame carried into the room's: geometry built with x along the wall, y up and +z out from its face into the room is
 * stood on the wall `side`, whose face is `dist` metres from the room's middle (a turn about the upright: nothing is mirrored).
 */
export function face(side: Side, dist: number): { g(geo: Geo): Geo; p(x: number, y: number, z: number): [number, number, number] } {
  const yaw = side === 'far' ? Math.PI : side === 'entry' ? 0 : side === 'right' ? -Math.PI / 2 : Math.PI / 2;
  const [tx, tz] = side === 'far' ? [0, dist] : side === 'entry' ? [0, -dist] : side === 'right' ? [dist, 0] : [-dist, 0];
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return {
    g: (geo) => geo.rotateY(yaw).translate(tx, 0, tz),
    p: (x, y, z) => [x * c + z * s + tx, y, -x * s + z * c + tz],
  };
}

/** The dark within an arch, as a panel a few centimetres deep: upright to the spring, then stepped in under the curve (in a wall's frame, about x = 0). */
export function archFill(hw: number, spring: number, rise: number, z: number, c: Rgb, n = 7): Geo[] {
  const out: Geo[] = [bx(hw * 2, spring, 0.04, 0, spring / 2, z, c)];
  for (let k = 0; k < n; k++) {
    const [t0, t1] = [k / n, (k + 1) / n];
    const w = hw * Math.sqrt(Math.max(0, 1 - ((t0 + t1) / 2) ** 2));
    out.push(bx(w * 2, rise * (t1 - t0) + 0.002, 0.04, 0, spring + rise * (t0 + t1) / 2, z, c));
  }
  return out;
}

/** Each closed end of a corridor's cross (a lane that runs to no doorway), dressed by `what`; its face is 2 m from the room's middle. */
export function ends(x: RoomCtx, what: (side: Side, k: number) => void): void {
  const open = ways(x);
  let k = 0;
  for (const side of ['far', 'entry', 'right', 'left'] as const) if (!open[side]) what(side, k++);
}

/** A point of the world in a room's frame: [u, v]. */
export function toRoom(x: RoomCtx, wx: number, wz: number): [number, number] {
  const [o, n, m] = [x.at(0, 0), x.at(0, 1), x.at(1, 0)];
  const [dx, dz] = [wx - o.x, wz - o.z];
  return [dx * (m.x - o.x) + dz * (m.z - o.z), dx * (n.x - o.x) + dz * (n.z - o.z)];
}

/** Where along a hall's wall `side` (as `face(side, …)` counts it, x along the wall) its doorways are. */
export function doorsOn(x: RoomCtx, side: Side): number[] {
  const out: number[] = [];
  for (const d of [...x.d.doors, ...x.d.windows]) {
    if (d.a !== x.r && d.b !== x.r) continue;
    const [u, v] = toRoom(x, d.x, d.z);
    const near = x.half - 1.5;
    if (side === 'far' && v > near) out.push(-u);
    else if (side === 'entry' && v < -near) out.push(u);
    else if (side === 'right' && u > near) out.push(v);
    else if (side === 'left' && u < -near) out.push(-v);
  }
  return out;
}

/** Whether a stretch of a hall's wall, `a` to `b` along it, keeps `gap` metres clear of its doorways. */
export const wallFree = (x: RoomCtx, side: Side, a: number, b: number, gap = 2.2): boolean =>
  doorsOn(x, side).every((d) => d < Math.min(a, b) - gap || d > Math.max(a, b) + gap);

/**
 * The walls along a corridor's open lanes (its cross is 4 m wide, its lanes' walls 2 m from the middle): each as the wall's frame and the
 * stretch along it, `x0` to `x1`, that the lane's wall runs.
 */
export function laneWalls(x: RoomCtx): { side: Side; x0: number; x1: number; lane: Side }[] {
  const open = ways(x);
  const out: { side: Side; x0: number; x1: number; lane: Side }[] = [];
  const h = x.half;
  if (open.far) out.push({ side: 'right', x0: 2.2, x1: h - 0.2, lane: 'far' }, { side: 'left', x0: -h + 0.2, x1: -2.2, lane: 'far' });
  if (open.entry) out.push({ side: 'right', x0: -h + 0.2, x1: -2.2, lane: 'entry' }, { side: 'left', x0: 2.2, x1: h - 0.2, lane: 'entry' });
  if (open.right) out.push({ side: 'far', x0: -h + 0.2, x1: -2.2, lane: 'right' }, { side: 'entry', x0: 2.2, x1: h - 0.2, lane: 'right' });
  if (open.left) out.push({ side: 'far', x0: 2.2, x1: h - 0.2, lane: 'left' }, { side: 'entry', x0: -h + 0.2, x1: -2.2, lane: 'left' });
  return out;
}

/** A plank, board or batten across a wall's frame, from (x0, y0) to (x1, y1), standing `z` out from it. */
export const plank = (x0: number, y0: number, x1: number, y1: number, z: number, w: number, c: Rgb, t = 0.04): Geo => bar([x0, y0, z], [x1, y1, z], w, t, c);

/**
 * A shelf's books as runs (in a wall's frame: along x from `x0` to `x1`, standing on `y`, their spines at depth `z`, `d` deep, at most `h`
 * tall): a few volumes bound alike stood together, a gap, one leaning on the next. Runs, not single books, so a library costs little.
 */
export function bookRuns(x0: number, x1: number, y: number, z: number, d: number, h: number, seed: number): Geo[] {
  const out: Geo[] = [];
  let s = seed * 9301 + 49297;
  const rnd = (): number => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let x = x0; x < x1 - 0.08;) {
    const run = Math.min(0.22 + rnd() * 0.42, x1 - x);
    if (run < 0.08) break;
    const bh = h * (0.68 + rnd() * 0.3);
    const c = mix([0.34, 0.12, 0.1], mix([0.12, 0.16, 0.12], [0.3, 0.24, 0.14], rnd()), rnd());
    if (rnd() < 0.15) out.push(bx(0.05, bh, d, x + 0.04, y + bh / 2 * Math.cos(0.3), z, c, 0, 0, -0.3)); // one leaning
    else out.push(bx(run - 0.015, bh, d, x + run / 2, y + bh / 2, z, c));
    x += run + (rnd() < 0.2 ? 0.06 : 0.008);
  }
  return out;
}
