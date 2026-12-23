/**
 * What the builders of the seven lairs of package LairsA share (2026-12-12; render/lore/lairsA*.ts): small tinted forms (a box, a drum,
 * a ball, a tube between two points, a ring, a hung chain), a set piece's pieces gathered by material, and a room's own frame for a
 * room builder: `loc(x)` gives `add` (geometry built in the room's frame, `u` right, `y` over its floor, `v` along the way through it)
 * and `to(side)` (the same, in a frame whose +z looks at one of its four sides, so a thing on a wall is built once, facing -z at
 * z = `inner`). What moves (render/motion.ts) keeps its pivot through every turn. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { LightKind } from '../../data/tuning';
import { DIRS } from '../../world/worldMap';
import type { HallOut } from '../hallWalls';
import type { Lamp } from '../lampForms';
import { box, tint } from '../meshKit';
import { carryMove, isMoving, moving, type Move } from '../motion';
import type { Rgb } from '../palette';
import type { Piece, PropMat } from '../propShapes';
import { soft } from '../roomLedger';
import type { RoomCtx } from '../roomOwn';
import { mayHang, standsOn } from '../wallRuns';
import type { LightSpot } from '../worldLights';

export type G = THREE.BufferGeometry;
export type V3 = readonly [number, number, number];
export type Side = 'far' | 'entry' | 'right' | 'left';
export const SIDES: readonly Side[] = ['far', 'right', 'entry', 'left'];

export const IRON: Rgb = [0.25, 0.24, 0.26];
export const RUST: Rgb = [0.42, 0.27, 0.2];
export const BRASS: Rgb = [0.66, 0.52, 0.26];
export const GILT: Rgb = [0.84, 0.66, 0.26];
export const OAK: Rgb = [0.36, 0.27, 0.19];
export const MAHOGANY: Rgb = [0.34, 0.16, 0.12];
export const BONE: Rgb = [0.8, 0.76, 0.64];
export const SOOT: Rgb = [0.1, 0.1, 0.11];
export const ICE: Rgb = [0.72, 0.86, 0.94];
export const NITRE: Rgb = [0.84, 0.86, 0.8];
export const k = (c: Rgb, s: number): Rgb => [c[0] * s, c[1] * s, c[2] * s];
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A draw in 0..1 from a seed and a count: the same thing is the same each time it is built. */
export const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

export const merged = (parts: readonly G[]): G => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

/** A box, its middle at (x, y, z). */
export const bx = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): G => box(w, h, d, x, y, z, c);
/** A drum standing on `y`: `r0` at its foot, `r1` at its top. */
export const cy = (r0: number, r1: number, h: number, x: number, y: number, z: number, c: Rgb, seg = 10): G => tint(new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), c);
/** A drum lying along x (its middle at (x, y, z)) or along z. */
export const lying = (r: number, len: number, x: number, y: number, z: number, c: Rgb, along: 'x' | 'z' = 'x', seg = 10): G => {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  return tint((along === 'x' ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2)).translate(x, y, z), c);
};
/** A ball, or a ball squashed. */
export const sp = (r: number, x: number, y: number, z: number, c: Rgb, sx = 1, sy = 1, sz = 1, seg = 8): G => tint(new THREE.SphereGeometry(r, seg, Math.max(5, seg - 2)).scale(sx, sy, sz).translate(x, y, z), c);
/** A cone standing on `y`. */
export const cone = (r: number, h: number, x: number, y: number, z: number, c: Rgb, seg = 8): G => tint(new THREE.ConeGeometry(r, h, seg).translate(x, y + h / 2, z), c);
/** A cone hanging from `y` (an icicle, a stalactite). */
export const spike = (r: number, h: number, x: number, y: number, z: number, c: Rgb, seg = 5): G => tint(new THREE.ConeGeometry(r, h, seg).rotateX(Math.PI).translate(x, y - h / 2, z), c);
/** A rod from `a` to `b`. */
export function tube(a: V3, b: V3, r: number, c: Rgb, seg = 6, r1 = r): G {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length() || 1e-3;
  const g = new THREE.CylinderGeometry(r1, r, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return tint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c);
}
/** A ring of radius `R`, its tube `r` thick, about the axis named. */
export const ring = (R: number, r: number, x: number, y: number, z: number, c: Rgb, axis: 'x' | 'y' | 'z' = 'y', seg = 20, arc = Math.PI * 2): G => {
  const g = new THREE.TorusGeometry(R, r, 6, seg, arc);
  if (axis === 'y') g.rotateX(Math.PI / 2);
  if (axis === 'x') g.rotateY(Math.PI / 2);
  return tint(g.translate(x, y, z), c);
};
/** A flat disc facing up (or down) at `y`. */
export const disc = (r: number, x: number, y: number, z: number, c: Rgb, up = true, seg = 16, sx = 1, sz = 1): G => tint(new THREE.CircleGeometry(r, seg).rotateX(up ? -Math.PI / 2 : Math.PI / 2).scale(sx, 1, sz).translate(x, y, z), c);
/** A thing turned about the upright through (x, z). */
export const turned = (g: G, a: number, x = 0, z = 0): G => g.translate(-x, 0, -z).rotateY(a).translate(x, 0, z);
/** A lathe of (radius, height) points about the upright through (x, z), its foot at `y`. */
export const lathe = (pts: readonly (readonly [number, number])[], x: number, y: number, z: number, c: Rgb, seg = 12): G => tint(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(r, 1e-4), h)), seg).translate(x, y, z), c);
/** A chain hung from `top`, `len` long: links enough to read as one. */
export function chain(x: number, top: number, z: number, len: number, c: Rgb = IRON, w = 0.035): G {
  const n = Math.max(1, Math.round(len / 0.22));
  const links: G[] = [];
  for (let i = 0; i < n; i++) links.push(bx(i % 2 ? w : w * 2.2, len / n + 0.01, i % 2 ? w * 2.2 : w, x, top - (i + 0.5) * (len / n), z, c));
  return merged(links);
}

/** A set piece's pieces, by material; what is empty is left out. */
export function gather(groups: Partial<Record<PropMat, G[]>>, extra: Piece[] = []): Piece[] {
  const out: Piece[] = [];
  for (const [mat, geos] of Object.entries(groups) as [PropMat, G[]][]) if (geos.length) out.push({ mat, geo: merged(geos) });
  return [...out, ...extra];
}
/** A piece of a set piece that moves. */
export const mover = (mat: PropMat, geos: readonly G[], m: Move): Piece => ({ mat, geo: moving(merged(geos), m) });
/** A light with no geometry at a point of a set piece's frame. */
export const lit = (kind: LightKind, x: number, y: number, z: number, flame?: number): Piece => ({ mat: 'glow', light: kind, at: [x, y, z], ...(flame !== undefined && { flame }) });

type Group = keyof HallOut;
const TURN: Record<Side, number> = { far: 0, right: Math.PI / 2, entry: Math.PI, left: -Math.PI / 2 };

export interface Frame {
  (group: Group, ...geos: G[]): void;
  /** A geometry of the frame given a motion about a pivot of the frame. */
  mov(group: Group, m: Move, ...geos: G[]): void;
  light(kind: LightKind, x: number, y: number, z: number, o?: Partial<Omit<LightSpot, 'x' | 'y' | 'z' | 'kind'>>): void;
  /** A lamp hung from a point of the frame, or stood on it (render/lampForms.ts), its flame and its light with it, going by `m` where it swings. */
  hang(l: Lamp, x: number, y: number, z: number, m?: Move, o?: Partial<LightSpot>): void;
  /** Whether a torch of the room hangs within `gap` of a place of the frame. */
  torch(x: number, z: number, gap: number): boolean;
}

export interface Loc {
  x: RoomCtx;
  H: number; // floor to roof
  half: number; // centre to the cell's edge
  inner: number; // centre to a hall's wall face
  wide: boolean;
  seed: number;
  open: Readonly<Record<Side, boolean>>; // which sides have a doorway (a corridor's lane runs to those)
  add: Frame; // the room's own frame: x right, y over the floor, z along the way through it
  to(side: Side): Frame; // a frame whose +z looks at that side
}

/** A room builder's frame. */
export function loc(x: RoomCtx): Loc {
  const a = DIRS[x.r.axis];
  const yaw = Math.atan2(a.x, a.z);
  const o = x.at(0, 0);
  const sideOf = (d: { x: number; z: number }): Side => (d.x * a.x + d.z * a.z > 0.5 ? 'far' : d.x * a.x + d.z * a.z < -0.5 ? 'entry' : d.x * a.z - d.z * a.x > 0 ? 'right' : 'left');
  const has = new Set([...x.r.doors, ...x.r.windows].map((d) => sideOf(DIRS[d])));
  const frame = (turn: number): Frame => {
    const place = (g: G): G => {
      if (turn) g.rotateY(turn);
      g.rotateY(yaw).translate(o.x, x.floor, o.z);
      if (isMoving(g)) {
        if (turn) carryMove(g, turn, 0, 0, 0);
        carryMove(g, yaw, o.x, x.floor, o.z);
      }
      return g;
    };
    const f = ((group: Group, ...geos: G[]) => { for (const g of geos) x.out[group].push(place(g.index ? g.toNonIndexed() : g)); }) as Frame;
    f.mov = (group, m, ...geos) => { const g = place(moving(merged(geos), m)); x.out[group].push(geos.some((q) => q.userData.soft) ? soft(g) : g); };
    f.light = (kind, lx, ly, lz, opt) => {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const p = x.at(lx * c + lz * s, -lx * s + lz * c);
      x.light(kind, p.x, x.floor + ly, p.z, opt);
    };
    f.hang = (l, lx, ly, lz, m, o) => x.hang(l, [lx, ly, lz], m, turn, o);
    f.torch = (lx, lz, gap) => {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const p = x.at(lx * c + lz * s, -lx * s + lz * c);
      return x.avoid.some((a) => !a.prop && Math.hypot(a.x - p.x, a.z - p.z) < gap);
    };
    return f;
  };
  return {
    x, H: x.top - x.floor, half: x.half, inner: x.half - 0.5, wide: x.r.size === 3, seed: x.r.index * 7.31 + x.half,
    open: { far: has.has('far'), entry: has.has('entry'), right: has.has('right'), left: has.has('left') },
    add: frame(0), to: (side) => frame(TURN[side]),
  };
}

/** The arms of a corridor's lane that run to a doorway, and those walled off two metres from its middle. */
export const arms = (L: Loc): { open: Side[]; shut: Side[] } => ({ open: SIDES.filter((s) => L.open[s]), shut: SIDES.filter((s) => !L.open[s]) });

/** A wall of a corridor's lane beside one of its open arms: the frame that looks at it (its face at z = 2), and the stretch of it, `a` to `b` along x. */
export interface LaneWall { F: Frame; a: number; b: number; arm: Side }
/** The lane's walls beside its open arms, two to an arm, from a hand past the crossing to a hand short of the doorway. */
export function laneWalls(L: Loc, from = 2.3, to = L.half - 0.4): LaneWall[] {
  const out: LaneWall[] = [];
  const span = (F: Frame, sgn: number, arm: Side): void => void out.push({ F, a: sgn > 0 ? from : -to, b: sgn > 0 ? to : -from, arm });
  for (const arm of SIDES) {
    if (!L.open[arm]) continue;
    if (arm === 'far') { span(L.to('right'), -1, arm); span(L.to('left'), 1, arm); }
    if (arm === 'entry') { span(L.to('right'), 1, arm); span(L.to('left'), -1, arm); }
    if (arm === 'right') { span(L.to('far'), 1, arm); span(L.to('entry'), -1, arm); }
    if (arm === 'left') { span(L.to('far'), -1, arm); span(L.to('entry'), 1, arm); }
  }
  return out;
}
/** The lane's blind ends, where an arm is walled off: the frame that looks at each (its face at z = 2, from x = -2 to 2). */
export const laneEnds = (L: Loc): { F: Frame; side: Side }[] => SIDES.filter((s) => !L.open[s]).map((side) => ({ F: L.to(side), side }));
/** A stair's floor at `v` (along it), over the room's floor (its higher end): 0 at the top, down to -|rise| at its foot. */
export const stairAt = (L: Loc, v: number): number => {
  const rise = L.x.r.rise ?? 0;
  const h = L.half;
  return rise * (v + h) / (2 * h) - Math.max(0, rise);
};

/** Every stretch of wall a room has, as a frame looking at it, its face's distance `z`, and its run `a` to `b` along x: a corridor's lane walls and blind ends, a hall's four walls with their doorways left out, a stair's two sides. */
export interface Span { F: Frame; z: number; a: number; b: number; side: Side }
export function spans(L: Loc): Span[] {
  const kind = L.x.r.def.kind;
  if (kind === 'corridor') return [...laneWalls(L).map((w) => ({ F: w.F, z: 2, a: w.a, b: w.b, side: w.arm })), ...laneEnds(L).map((e) => ({ F: e.F, z: 2, a: -1.8, b: 1.8, side: e.side }))];
  if (kind === 'stair') return (['right', 'left'] as const).map((side) => ({ F: L.to(side), z: 3, a: -L.half + 0.5, b: L.half - 0.5, side }));
  const e = L.inner - 0.5;
  const door = 2.2;
  return SIDES.flatMap((side) => (L.open[side] ? [{ F: L.to(side), z: L.inner, a: -e, b: -door, side }, { F: L.to(side), z: L.inner, a: door, b: e, side }] : [{ F: L.to(side), z: L.inner, a: -e, b: e, side }]));
}

/** Each side as the walls' own runs name it (wallRuns.ts), and which way the frame that looks at it runs along that. */
const WALL: Record<Side, readonly ['u+' | 'u-' | 'v+' | 'v-', 1 | -1]> = { far: ['v+', 1], right: ['u+', -1], entry: ['v-', -1], left: ['u-', 1] };
/** Whether a thing `w` wide may hang at `at` (x of the frame that looks at the wall) between `lo` and `hi` metres over the floor. */
export const hangsAt = (x: RoomCtx, side: Side, at: number, w: number, lo: number, hi: number): boolean => mayHang(x, WALL[side][0], at * WALL[side][1], w, lo, hi);
/** How high the set's pieces that stand at a wall reach, from `a` to `b` along it (x of the frame that looks at it). */
export const stoodOver = (x: RoomCtx, side: Side, a: number, b: number): number => (WALL[side][1] > 0 ? standsOn(x, WALL[side][0], a, b) : standsOn(x, WALL[side][0], -b, -a));
