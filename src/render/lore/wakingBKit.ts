/**
 * What the WakingB places' builders share (2026-12-12; the Starry Wisdom church, Akeley's farmhouse, the Elder Things' city, the Great
 * Race's archives): small solids with their colours (a box, a drum, a tapered block, a wedge), and a pen that draws in a room's own
 * frame (`u` to the right of the way through it, `y` over its floor, `v` along it) and hands the geometry to the room's groups in the
 * world's frame, a moving piece with its pivot and axis carried along. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { LightKind } from '../../data/tuning';
import type { HallOut } from '../hallWalls';
import { tint, worldUv } from '../meshKit';
import { moving, type Move } from '../motion';
import type { Rgb } from '../palette';
import type { Piece, PropMat } from '../propShapes';
import { baysOf, cornersOf, roomStyle } from '../../world/roomStyle';
import { soft } from '../roomLedger';
import type { RoomCtx } from '../roomOwn';
import { doorsOn, type Side } from '../roomWalls';
import { freeOn, type Run } from '../wallRuns';
import { openSides } from './wakingARoom';

export type Geo = THREE.BufferGeometry;
export type Group = keyof HallOut;

/** A box, its foot's middle at (x, y, z). */
export const bx = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): Geo => tint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c);
/** An upright drum or cone (radius `r0` at its foot, `r1` at its top), its foot's middle at (x, y, z). */
export const dr = (r0: number, r1: number, h: number, x: number, y: number, z: number, c: Rgb, sides = 10): Geo =>
  tint(new THREE.CylinderGeometry(r1, r0, h, sides).translate(x, y + h / 2, z), c);
/** A ball squashed upright by `sq`, its middle at (x, y, z). */
export const ball = (r: number, x: number, y: number, z: number, c: Rgb, sq = 1, detail = 1): Geo => tint(new THREE.IcosahedronGeometry(r, detail).scale(1, sq, 1).translate(x, y, z), c);
/** A block that tapers from (wB, dB) at its foot to (wT, dT) at its top, the top slid by (sx, sz); flat faces. */
export function taper(wB: number, dB: number, wT: number, dT: number, h: number, x: number, y: number, z: number, c: Rgb, sx = 0, sz = 0): Geo {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const up = p.getY(i) > 0;
    p.setXYZ(i, p.getX(i) * (up ? wT : wB) + (up ? sx : 0), (p.getY(i) + 0.5) * h, p.getZ(i) * (up ? dT : dB) + (up ? sz : 0));
  }
  g.computeVertexNormals();
  return tint(g.translate(x, y, z), c);
}
/** A rod from `a` to `b`, `r` thick (square in section when `sides` is 4). */
export function rod(a: readonly [number, number, number], b: readonly [number, number, number], r: number, c: Rgb, sides = 5): Geo {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r, r, d.length(), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  return tint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c);
}
/** A solid turned about the upright from [radius, height] points. */
export const turned = (points: readonly (readonly [number, number])[], sides: number, c: Rgb, x = 0, y = 0, z = 0): Geo =>
  tint(new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(Math.max(r, 0.0001), h)), sides).translate(x, y, z), c);
/** A geometry turned about the upright and moved. */
export const set = (g: Geo, x: number, y: number, z: number, turn = 0): Geo => g.rotateY(turn).translate(x, y, z);
/** Several geometries as one. */
export const one = (parts: readonly Geo[]): Geo => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
/** A number in [0, 1) from two (a stable scatter for a builder with no stream of its own). */
export const hsh = (a: number, b: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const mul = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

const O = { x: 0, z: 0 };

/** A set piece's parts by material, what moves kept apart (their textures laid by where each face is, so none is stretched). */
export class Parts {
  private still: Partial<Record<PropMat, Geo[]>> = {};
  private extra: Piece[] = [];
  add(mat: PropMat, ...g: Geo[]): this {
    (this.still[mat] ??= []).push(...g);
    return this;
  }
  /** A part that moves of itself: a piece of its own. */
  move(mat: PropMat, g: Geo | readonly Geo[], m: Move): this {
    this.extra.push({ mat, geo: moving(worldUv(Array.isArray(g) ? one(g) : (g as Geo), O), m) });
    return this;
  }
  light(kind: LightKind, x: number, y: number, z: number, o: Partial<Piece> = {}): this {
    this.extra.push({ mat: 'glow', light: kind, at: [x, y, z], ...o });
    return this;
  }
  done(): Piece[] {
    const out: Piece[] = [];
    for (const [mat, geos] of Object.entries(this.still) as [PropMat, Geo[]][]) if (geos.length) out.push({ mat, geo: worldUv(one(geos), O) });
    return [...out, ...this.extra];
  }
}

/** A set piece's pieces scaled to its prop's size: what moves keeps its pivot, a light its place. */
export function fit(pieces: Piece[], sx: number, sy: number, sz: number): Piece[] {
  if (Math.abs(sx - 1) + Math.abs(sy - 1) + Math.abs(sz - 1) < 1e-6) return pieces;
  for (const p of pieces) {
    if (p.at) p.at = [p.at[0] * sx, p.at[1] * sy, p.at[2] * sz];
    if (!p.geo) continue;
    p.geo.scale(sx, sy, sz);
    const pv = p.geo.getAttribute('aPivot');
    if (pv) for (let i = 0; i < pv.count; i++) pv.setXYZ(i, pv.getX(i) * sx, pv.getY(i) * sy, pv.getZ(i) * sz);
  }
  return pieces;
}

/** A room's pen: draws in the room's own frame. */
export interface Pen {
  x: RoomCtx;
  inner: number; // metres from the middle to each wall's face
  h: number; // floor to roof
  yaw: number;
  /** Geometry in the room's frame (x = u, y over the floor, z = v) into a group. */
  put(group: Group, ...g: Geo[]): void;
  /** The same, moving: `m`'s pivot and axis are in the room's frame too. */
  move(group: Group, g: Geo | readonly Geo[], m: Move): void;
  /** A geometry built in a wall's frame (x along the wall, y up, z out of its face into the room) stood on the wall `side` at `s` along it, `d` out from its face, `y` over the floor: returned in the room's frame. */
  onWall(side: Side, g: Geo, s: number, d?: number, y?: number): Geo;
  /** The point of the room `d` out from the wall `side` at `s` along it. */
  wallAt(side: Side, s: number, d?: number): [u: number, v: number];
  /** Whether `s` along a wall is clear of its doorways, the room's torches and its set's pieces for `half` metres to either side. */
  free(side: Side, s: number, half: number): boolean;
  /** Where along a wall things `width` wide stand or hang between `lo` and `hi` metres over the floor, `gap` between two: as many as its free stretches take, each stretch's spread evenly in it. */
  places(side: Side, width: number, lo: number, hi: number, gap: number): number[];
  /** A wall's free stretches between two heights, each cut into bays of about `width` from end to end (none under `least` of it). */
  bays(side: Side, width: number, lo: number, hi: number, least?: number): { s: number; w: number }[];
  /** Whether nothing the room is set with stands against that stretch of the wall (its doorways not asked). */
  clear(side: Side, s: number, half: number): boolean;
  light(kind: LightKind, u: number, y: number, v: number, o?: Parameters<RoomCtx['light']>[4]): void;
}

const TURN: Record<Side, number> = { 'v-': 0, 'v+': Math.PI, 'u+': -Math.PI / 2, 'u-': Math.PI / 2 };

export function pen(x: RoomCtx): Pen {
  const [o, f] = [x.at(0, 0), x.at(0, 1)];
  const yaw = Math.atan2(f.x - o.x, f.z - o.z);
  const inner = x.r.def.kind === 'corridor' ? 2 : x.half - 0.5; // (a corridor is a lane four metres wide: only its crossing is sure to be open)
  const world = (g: Geo): Geo => g.rotateY(yaw).translate(o.x, x.floor, o.z);
  const wallAt = (side: Side, s: number, d = 0): [number, number] => {
    const k = side.endsWith('+') ? 1 : -1;
    return side[0] === 'u' ? [k * (inner - d), s] : [s, k * (inner - d)];
  };
  const plan = x.r.def.kind === 'hall' ? roomStyle(x.d, x.r) : null;
  const bays = plan ? [...cornersOf(plan, x.r, []), ...baysOf(plan, x.r)] : [];
  const open = openSides(x);
  /** Whether solid stone stands where a thing would hang: a buttress or a filled corner, or a corridor's arm that is walled off (2026-12-22: a window hung in the stone). */
  const stoneAt = (side: Side, s: number, half: number): boolean => {
    if (x.r.def.kind === 'corridor' && Math.abs(s) > 2) return !open.has(side[0] === 'u' ? (s > 0 ? 'v+' : 'v-') : s > 0 ? 'u+' : 'u-');
    return bays.some(([u0, u1, v0, v1]) => {
      const [across, a, b] = side === 'u+' ? [u1, v0, v1] : side === 'u-' ? [-u0, v0, v1] : side === 'v+' ? [v1, u0, u1] : [-v0, u0, u1];
      return across > inner && s + half + 0.35 > a && s - half - 0.35 < b;
    });
  };
  const clear = (side: Side, s: number, half: number): boolean => {
    const [u, v] = wallAt(side, s, 0.5);
    const p = x.at(u, v);
    return x.avoid.every((a) => Math.hypot(a.x - p.x, a.z - p.z) > a.r + half + 0.2);
  };
  const free = (side: Side, s: number, half: number): boolean => !doorsOn(x.d, x.r, side).some((at) => Math.abs(at - s) < 1.6 + half + 0.4) && !stoneAt(side, s, half) && clear(side, s, half);
  /** The free stretches of a wall: a hall's as render/wallRuns.ts reads them, a corridor's walked along, as its arms are open or walled off. */
  const runs = (side: Side, lo: number, hi: number): Run[] => {
    if (x.r.def.kind !== 'corridor') return freeOn(x, side, lo, hi, 0.2);
    const out: Run[] = [];
    const end = x.half - 0.7;
    for (let s = -end; s <= end; s += 0.1) {
      if (!free(side, s, 0.05)) continue;
      const last = out[out.length - 1];
      if (last && s - last[1] < 0.15) last[1] = s;
      else out.push([s, s]);
    }
    return out;
  };
  return {
    x, inner, yaw, h: x.top - x.floor,
    put: (group, ...g) => void x.out[group].push(...g.map(world)),
    move(group, g, m) {
      const geo = world(Array.isArray(g) ? one(g) : (g as Geo));
      const yields = geo.userData.soft as boolean | undefined;
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      const [px, py, pz] = m.pivot;
      const a = m.axis ?? [0, 1, 0];
      const swung = moving(geo, { ...m, pivot: [px * c + pz * s + o.x, py + x.floor, -px * s + pz * c + o.z], axis: [a[0] * c + a[2] * s, a[1], -a[0] * s + a[2] * c] });
      x.out[group].push(yields ? soft(swung) : swung);
    },
    wallAt,
    onWall(side, g, s, d = 0, y = 0) {
      const [u, v] = wallAt(side, s, d);
      return g.rotateY(TURN[side]).translate(u, y, v);
    },
    free,
    places: (side, width, lo, hi, gap) => runs(side, lo, hi).flatMap(([a, b]) => {
      const n = Math.floor((b - a + gap) / (width + gap));
      return Array.from({ length: n }, (_, k) => a + ((b - a) / n) * (k + 0.5));
    }),
    bays: (side, width, lo, hi, least = 0.7) => runs(side, lo, hi).flatMap(([a, b]) => {
      const n = Math.max(1, Math.round((b - a) / width));
      const w = (b - a) / n;
      return w < width * least ? [] : Array.from({ length: n }, (_, k) => ({ s: a + w * (k + 0.5), w }));
    }),
    clear,
    light(kind, u, y, v, opt) {
      const p = x.at(u, v);
      x.light(kind, p.x, x.floor + y, p.z, opt);
    },
  };
}

const WEB: Rgb = [0.46, 0.46, 0.48];

/** A ragged veil of cobweb hung from (u, top, v), `w` wide across `turn`, `len` long at its longest, stirring in the draught. */
export function veil(p: Pen, u: number, v: number, top: number, w: number, len: number, turn: number, seed: number, c: Rgb = WEB): void {
  const n = Math.max(3, Math.round(w / 0.22));
  const parts: Geo[] = [];
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const l = len * (0.35 + 0.65 * Math.sin(t * Math.PI) * (0.6 + 0.4 * hsh(seed, k)));
    parts.push(bx(w / n + 0.01, l, 0.012, (t - 0.5) * w, -l, (k % 2) * 0.02, mul(c, 0.75 + 0.4 * hsh(k, seed)))); // (strip over strip, no two that meet in one plane)
  }
  const g = set(one(parts), u, top, v, turn);
  p.move('cloth', soft(g), { pivot: [u, top, v], axis: [Math.cos(turn), 0, -Math.sin(turn)], swing: 0.05 + 0.04 * hsh(seed, 9), rate: 0.5 + 0.4 * hsh(seed, 3), phase: seed * 1.7 });
}

/** A rope of cobweb (or a cable) sagging from `a` to `b`, swinging about the line between its ends. */
export function sag(p: Pen, group: Group, a: readonly [number, number, number], b: readonly [number, number, number], drop: number, r: number, c: Rgb, seed: number, swing = 0.07): void {
  const n = 7;
  const pt = (t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  const parts: Geo[] = [];
  for (let k = 0; k < n; k++) parts.push(rod(pt(k / n), pt((k + 1) / n), r, c, 4));
  if (swing <= 0) return void p.put(group, one(parts));
  p.move(group, parts, { pivot: [a[0], a[1], a[2]], axis: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], swing, rate: 0.45 + 0.35 * hsh(seed, 5), phase: seed * 2.3 });
}

/** Cobwebs for a whole room: veils under the roof along its walls and in its corners, as many as `n`. */
export function cobwebs(p: Pen, n: number, low = 3.3): void {
  if (p.x.open) return;
  const rng = p.x.rng;
  for (let k = 0; k < n; k++) {
    const side = (['u+', 'u-', 'v+', 'v-'] as const)[k % 4];
    const s = (rng() * 2 - 1) * (p.inner - 0.8);
    const [u, v] = p.wallAt(side, s, 0.25 + rng() * 0.9);
    const len = Math.min(0.7 + rng() * 1.9, p.h - low);
    veil(p, u, v, p.h - 0.02, 0.8 + rng() * 1.4, len, (side[0] === 'u' ? Math.PI / 2 : 0) + (rng() - 0.5) * 0.7, k * 7.3 + s);
  }
  for (const [cu, cv] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) { // a sheet across each corner
    const d = 0.9 + rng() * 0.8;
    veil(p, cu * (p.inner - d / 2), cv * (p.inner - d / 2), p.h - 0.02, d * 1.5, Math.min(1.2 + rng() * 1.4, p.h - low), (cu * cv > 0 ? -1 : 1) * (Math.PI / 4), cu * 3 + cv * 5 + n);
  }
}
