/**
 * What the WakingA rooms' own builders share (2026-12-12; render/lore/wakingA*.ts): geometry is made in the ROOM's frame (x metres to
 * the right of the way through it, y metres over its floor, z metres along it from its middle: the far wall at +half, the way in at
 * -half) and `lay` turns it into the world and pushes it into one of the room's groups; a moving geometry (render/motion.ts) keeps its
 * pivot and axis as it is laid. Every helper returns a closed, tinted solid (the materials draw front faces only). Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { LightKind } from '../../data/tuning';
import type { HallOut } from '../hallWalls';
import { tint } from '../meshKit';
import { carryMove, isMoving, moving, type Move } from '../motion';
import type { Rgb } from '../palette';
import type { RoomCtx } from '../roomOwn';

export type G = THREE.BufferGeometry;
export type Group = keyof HallOut;
export type P3 = readonly [number, number, number];

const flat = (g: G): G => (g.index ? g.toNonIndexed() : g);

/** One geometry of several (none of them moving). */
export const fuse = (parts: readonly G[]): G => mergeGeometries(parts.map(flat));

/** The room's frame in the world: the turn about the upright and the place of its middle on the floor. */
export function frameOf(x: RoomCtx): { yaw: number; ox: number; oz: number } {
  const [o, u] = [x.at(0, 0), x.at(1, 0)];
  return { yaw: Math.atan2(-(u.z - o.z), u.x - o.x), ox: o.x, oz: o.z };
}

/** Lays geometry made in the room's frame into group `group` of the room, in the world. */
export function lay(x: RoomCtx, group: Group, ...geos: readonly G[]): void {
  const f = frameOf(x);
  for (const g of geos) {
    g.rotateY(f.yaw).translate(f.ox, x.floor, f.oz);
    if (isMoving(g)) carryMove(g, f.yaw, f.ox, x.floor, f.oz);
    x.out[group].push(g);
  }
}

/** A light at a point of the room's frame. */
export function lightAt(x: RoomCtx, kind: LightKind, u: number, y: number, v: number, o: Parameters<RoomCtx['light']>[4] = {}): void {
  const p = x.at(u, v);
  x.light(kind, p.x, x.floor + y, p.z, o);
}

/** A box, its foot's middle at (x, y, z). */
export const bx = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): G => tint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c);

/** Many flat rectangles gathered straight into one geometry (no geometry made and merged for each: a wall of books is thousands). */
export class Quads {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly uv: number[] = [];
  private readonly c: number[] = [];
  /** The rectangle with corner `o` and edges `a` and `b`, seen from the side `a` x `b` points to. */
  quad(o: P3, a: P3, b: P3, col: Rgb): void {
    const nx = a[1] * b[2] - a[2] * b[1], ny = a[2] * b[0] - a[0] * b[2], nz = a[0] * b[1] - a[1] * b[0];
    const l = Math.hypot(nx, ny, nz) || 1;
    const q = [o, [o[0] + a[0], o[1] + a[1], o[2] + a[2]], [o[0] + a[0] + b[0], o[1] + a[1] + b[1], o[2] + a[2] + b[2]], [o[0] + b[0], o[1] + b[1], o[2] + b[2]]] as const;
    const t = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(q[i]![0], q[i]![1], q[i]![2]);
      this.n.push(nx / l, ny / l, nz / l);
      this.uv.push(t[i]![0], t[i]![1]);
      this.c.push(col[0], col[1], col[2]);
    }
  }
  get empty(): boolean { return this.p.length === 0; }
  geo(): G {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}

/** A book standing on a shelf against a wall (+z out of it), as a box's foot at (x, y, z): only what is seen of it, its spine and its top. */
export function spine(q: Quads, w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): void {
  q.quad([x - w / 2, y, z + d / 2], [w, 0, 0], [0, h, 0], c);
  q.quad([x - w / 2, y + h, z + d / 2], [w, 0, 0], [0, 0, -d], [c[0] * 0.8 + 0.08, c[1] * 0.8 + 0.07, c[2] * 0.8 + 0.05]);
  q.quad([x - w / 2, y + h, z + d / 2], [0, 0, -d], [w, 0, 0], [c[0] * 0.3, c[1] * 0.3, c[2] * 0.3]); // (2026-12-14: its top from below too, dark: a gallery's eye looks up between the books, tests/dungeonView)
}

/** A box turned about the upright by `yaw` (radians), its foot's middle at (x, y, z). */
export const bxTurned = (w: number, h: number, d: number, x: number, y: number, z: number, yaw: number, c: Rgb): G => tint(new THREE.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y + h / 2, z), c);

/** An upright cylinder or cone (`r1` its top), its foot at (x, y, z). */
export const cy = (r0: number, r1: number, h: number, seg: number, x: number, y: number, z: number, c: Rgb): G => tint(new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), c);

/** A ball squashed upright by `sy`, its middle at (x, y, z). */
export const ball = (r: number, x: number, y: number, z: number, c: Rgb, sy = 1, detail = 0): G => tint(new THREE.IcosahedronGeometry(r, detail).scale(1, sy, 1).translate(x, y, z), c);

/** A bar of square section `t` from `a` to `b`. */
export function bar(a: P3, b: P3, t: number, c: Rgb, t2 = t): G {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length() || 1e-3;
  const g = new THREE.BoxGeometry(t, len, t2);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return tint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c);
}

/** A round rod from `a` to `b`, `r0` at `a` and `r1` at `b`. */
export function rod(a: P3, b: P3, r0: number, r1: number, seg: number, c: Rgb): G {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length() || 1e-3;
  const g = new THREE.CylinderGeometry(r1, r0, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return tint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c);
}

/** A chain hung straight down from (x, top, z), `len` long: links turned a quarter by turns, as one geometry. */
export function chain(x: number, top: number, z: number, len: number, c: Rgb, link = 0.16): G {
  const parts: G[] = [];
  for (let k = 0, y = top; y > top - len + 0.01; y -= link, k++) parts.push(tint(new THREE.BoxGeometry(k % 2 ? 0.09 : 0.035, link + 0.02, k % 2 ? 0.035 : 0.09).translate(x, y - link / 2, z), c));
  return fuse(parts);
}

/** A solid turned about the upright from [radius, height] points (foot to top, both ends on the axis), stood at (x, y, z). */
export const turned = (points: readonly (readonly [number, number])[], seg: number, x: number, y: number, z: number, c: Rgb): G =>
  tint(new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), seg).translate(x, y, z), c);

/** A flat prism from an outline (x, z) on the floor plane, from `y0` to `y1`, counter-clockwise seen from above. */
export function prism(outline: readonly (readonly [number, number])[], y0: number, y1: number, c: Rgb): G {
  const shape = new THREE.Shape(outline.map(([px, pz]) => new THREE.Vector2(px, -pz)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  return tint(g.rotateX(-Math.PI / 2).translate(0, y0, 0), c);
}

/** Turns a geometry about a point by Euler angles (x, then y, then z). */
export function turn(g: G, about: P3, rx: number, ry: number, rz: number): G {
  g.translate(-about[0], -about[1], -about[2]);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  return g.translate(about[0], about[1], about[2]);
}

/** Vertex colours run from `lo` at height `y0` to `hi` at `y1` (a thing darker at its foot, or lit at its tip). */
export function fade(g: G, y0: number, y1: number, lo: Rgb, hi: Rgb): G {
  const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')];
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) - y0) / (y1 - y0 || 1)));
    col.setXYZ(i, lo[0] + (hi[0] - lo[0]) * t, lo[1] + (hi[1] - lo[1]) * t, lo[2] + (hi[2] - lo[2]) * t);
  }
  return g;
}

/** Pushes each point of a geometry by a little noise of its own place, so a cut form is rough (points that coincide move together: no seam opens). */
export function rough(g: G, amount: number, salt = 0): G {
  const pos = g.getAttribute('position');
  const h = (a: number, b: number, c: number, k: number): number => {
    const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + k * 4.581 + salt) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  for (let i = 0; i < pos.count; i++) {
    const [px, py, pz] = [Math.round(pos.getX(i) * 500) / 500, Math.round(pos.getY(i) * 500) / 500, Math.round(pos.getZ(i) * 500) / 500];
    pos.setXYZ(i, pos.getX(i) + h(px, py, pz, 1) * amount, pos.getY(i) + h(px, py, pz, 2) * amount * 0.6, pos.getZ(i) + h(px, py, pz, 3) * amount);
  }
  g.computeVertexNormals();
  return g;
}

/** A geometry given a motion (render/motion.ts), the pivot in the room's frame. */
export const moved = (g: G, m: Move): G => moving(flat(g), m);

/** A number in 0..1 from two numbers and a salt (the same every time). */
export const hash = (a: number, b: number, salt = 0): number => {
  const s = Math.sin(a * 127.1 + b * 311.7 + salt * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Whether (u, v) of the room is clear of its torches and its set's pieces by `gap` metres. */
export function clear(x: RoomCtx, u: number, v: number, gap: number): boolean {
  const p = x.at(u, v);
  return x.avoid.every((a) => Math.hypot(a.x - p.x, a.z - p.z) > a.r + gap);
}

export const IRON: Rgb = [0.22, 0.22, 0.25];
export const RUST: Rgb = [0.34, 0.22, 0.16];
export const BONE: Rgb = [0.8, 0.76, 0.66];
export const SOOT: Rgb = [0.07, 0.065, 0.06];
export const CHALK: Rgb = [0.86, 0.85, 0.8];
export const TIMBER: Rgb = [0.3, 0.24, 0.19];
export const OAK: Rgb = [0.42, 0.31, 0.2];
export const BRASS: Rgb = [0.72, 0.56, 0.24];
export const PAPER: Rgb = [0.84, 0.8, 0.68];
