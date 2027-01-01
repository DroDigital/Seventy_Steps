/**
 * Static collision (spec §1: no physics engine): box, turned-box and vertical-cylinder colliders over a
 * heightfield, inside a walkable area (the arena's circle, or the open world's land). The open world
 * hands out only the colliders near a query (its chunk index). Kinematic capsule push-out and ray
 * casts. Pure.
 */

import { clamp, segmentBox, segmentCylinder, type V3 } from '../core/geom';
import { STOREY } from '../data/storeyTuning';
import type { HeightFn } from './heightfield';
import type { Tiers } from './storeys';

/** Of the places whose floors lie over floors (2026-12-31, docs/CHAMBERS.md §3): how a solid that a body stands on, climbs or looks over differs from a wall. */
interface Storeyed {
  deck?: boolean; // its top is a floor (storeys.ts): feet within a step of it go up onto it, and are not stopped by its edge
  sheer?: boolean; // it stops bodies, not eyes, shots or the lens: a rail's balusters, a window's bars
  edge?: boolean; // the unseen stop of an open edge: it holds a foe that stands at its height, and nothing else. The investigator goes over it and comes down on the floor beneath; a look, a shot and a falling thing go through it
  under?: boolean; // the thickness of a deck or a stair: a ray meets it, and a head that comes under it, but not feet that are climbing on to it (any that are not UNDER beneath it)
}

export interface BoxCollider extends Storeyed {
  kind: 'box';
  min: V3;
  max: V3;
  lightPass?: boolean; // a coarse movement proxy for an open lantern cage or a window's bars, not an opaque light blocker
  stands?: boolean; // it only stands in its place, as a pillar, a statue or a tree does, and parts it from no other, as a wall does: a light beyond it still shows (render/lightSight.ts)
  fall?: boolean; // a drop: the investigator falls through; everyone else is still pushed out
  low?: boolean; // knee-high: a mount goes over it (2026-12-23), a body on foot does not
}

export interface CylinderCollider extends Storeyed {
  kind: 'cylinder';
  x: number;
  z: number;
  radius: number;
  y0: number;
  y1: number;
  lightPass?: boolean;
  stands?: boolean;
  fall?: boolean;
  low?: boolean;
  slim?: boolean; // a porch's post or a portico's column: the lens looks past it and is not pulled in by it (systems/camera.ts; 2026-12-28)
}

/** A box turned about the vertical axis: walls, fences and houses at any angle. */
export interface OrientedBoxCollider extends Storeyed {
  kind: 'obox';
  x: number; // centre
  z: number;
  hx: number; // half extents along its own x and z
  hz: number;
  yaw: number; // radians, yaw 0 faces +z like everything else
  y0: number;
  y1: number;
  lightPass?: boolean;
  stands?: boolean;
  fall?: boolean;
  low?: boolean;
  side?: boolean; // it stops only what comes at it from the front (its own +z): the side of a stair or a deck, which must not hold those who stand on that
}

export type Collider = BoxCollider | CylinderCollider | OrientedBoxCollider;

/** A point in an oriented box's own frame (its axes aligned with x and z). */
export function toBoxFrame(c: OrientedBoxCollider, x: number, z: number): { x: number; z: number } {
  const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const [dx, dz] = [x - c.x, z - c.z];
  return { x: dx * k - dz * s, z: dx * s + dz * k };
}

/** Metres from a point to a collider's edge in the xz plane (0 on or in it): what a candle or a piece asks to stand clear of, truer than a circle about a wide piece. */
export function colliderGap(c: Collider, x: number, z: number): number {
  if (c.kind === 'cylinder') return Math.max(0, Math.hypot(x - c.x, z - c.z) - c.radius);
  if (c.kind === 'box') return Math.hypot(Math.max(c.min.x - x, 0, x - c.max.x), Math.max(c.min.z - z, 0, z - c.max.z));
  const q = toBoxFrame(c, x, z);
  return Math.hypot(Math.max(Math.abs(q.x) - c.hx, 0), Math.max(Math.abs(q.z) - c.hz, 0));
}

/** Whether a point is inside a collider. */
export function inCollider(c: Collider, p: V3): boolean {
  const [y0, y1] = c.kind === 'box' ? [c.min.y, c.max.y] : [c.y0, c.y1];
  return p.y >= y0 && p.y <= y1 && colliderGap(c, p.x, p.z) === 0;
}

/** Whether two colliders are one solid, whoever holds which copy of it. */
export function sameCollider(a: Collider, b: Collider): boolean {
  if (a === b) return true;
  if (a.kind === 'box') return b.kind === 'box' && (['x', 'y', 'z'] as const).every((k) => a.min[k] === b.min[k] && a.max[k] === b.max[k]);
  return a.kind === b.kind && a.x === b.x && a.z === b.z && a.y0 === b.y0 && a.y1 === b.y1;
}

/** The xz rectangle around a collider, for bucketing. */
export function colliderBounds(c: Collider): { x0: number; z0: number; x1: number; z1: number } {
  if (c.kind === 'box') return { x0: c.min.x, z0: c.min.z, x1: c.max.x, z1: c.max.z };
  const r = c.kind === 'cylinder' ? c.radius : Math.hypot(c.hx, c.hz);
  return { x0: c.x - r, z0: c.z - r, x1: c.x + r, z1: c.z + r };
}

export interface CollisionWorld {
  colliders: Collider[]; // checked everywhere
  off: Set<Collider>; // out of the world for now: hidden-layer geometry that is not shown
  ground: HeightFn;
  tiers?: Tiers; // where floors lie over floors, and how (storeys.ts); absent in a world that has one everywhere
  /** More colliders near the xz rectangle (the open world's chunks); absent in the arena. */
  near?: (x0: number, z0: number, x1: number, z1: number) => readonly Collider[];
  /** Keeps a capsule of radius `r` on walkable ground. */
  contain(pos: V3, r: number): void;
}

/** The arena's rule: inside a circle around the origin. */
export function containRadius(radius: number): CollisionWorld['contain'] {
  return (pos, r) => {
    const d = Math.hypot(pos.x, pos.z);
    const max = radius - r;
    if (d <= max) return;
    pos.x *= max / d;
    pos.z *= max / d;
  };
}

/** Pushes a circle (centre `pos`, radius `r`) out of an xz rectangle; through its nearest side if the centre is inside. */
export function pushOutOfRect(pos: V3, r: number, x0: number, z0: number, x1: number, z1: number): void {
  if (pos.x < x0 - r || pos.x > x1 + r || pos.z < z0 - r || pos.z > z1 + r) return;
  const dx = pos.x - clamp(pos.x, x0, x1);
  const dz = pos.z - clamp(pos.z, z0, z1);
  const d = Math.hypot(dx, dz);
  if (d >= r) return;
  if (d > 1e-6) {
    pos.x += (dx / d) * (r - d);
    pos.z += (dz / d) * (r - d);
    return;
  }
  const exits = [pos.x - x0, x1 - pos.x, pos.z - z0, z1 - pos.z];
  const i = exits.indexOf(Math.min(...exits));
  if (i === 0) pos.x = x0 - r;
  else if (i === 1) pos.x = x1 + r;
  else if (i === 2) pos.z = z0 - r;
  else pos.z = z1 + r;
}

const NONE: readonly Collider[] = [];

const GROUND_STEPS = 12;
const UNDER = 1; // metres: nearer than this under a deck's underside a body is on its way up on to it, and is not held (its low corner is closed: world/chambers/solids.ts)
const EDGE = 0.5; // metres: feet lower than this under an open edge's stop are not on its floor

/** The floor under a point that must not be taken up a step, as feet are: a lens, a ray, a thing in the air. Where the ground has one height, that. */
export const floorUnder = (w: Pick<CollisionWorld, 'ground'>, x: number, z: number, y: number): number => w.ground(x, z, y - STOREY.step);

function pushOut(w: CollisionWorld, list: readonly Collider[], pos: V3, r: number, h: number, openEdge: boolean, over: boolean): void {
  for (const c of list) {
    if (over && c.low) continue;
    if (c.deck || c.edge || c.under) {
      const [y0, y1] = c.kind === 'box' ? [c.min.y, c.max.y] : [c.y0, c.y1];
      if (c.edge && (openEdge || pos.y < y0 - EDGE)) continue;
      if (c.deck && pos.y >= y1 - STOREY.step) continue; // (a tread, or a dais: it is stepped onto)
      if (c.under && pos.y > y0 - UNDER) continue;
    }
    if (c.kind === 'box') {
      if (pos.x < c.min.x - r || pos.x > c.max.x + r || pos.z < c.min.z - r || pos.z > c.max.z + r) continue;
      if (pos.y + h <= c.min.y || pos.y >= c.max.y || w.off.has(c) || (openEdge && c.fall)) continue;
      pushOutOfRect(pos, r, c.min.x, c.min.z, c.max.x, c.max.z);
    } else if (c.kind === 'obox') {
      if (pos.y + h <= c.y0 || pos.y >= c.y1) continue;
      // The sum of the half extents covers every yaw. Test against the current position,
      // including any displacement from earlier solids in this same pass.
      const reach = c.hx + c.hz + r;
      if (Math.abs(pos.x - c.x) > reach || Math.abs(pos.z - c.z) > reach) continue;
      if (w.off.has(c) || (openEdge && c.fall)) continue;
      const l = toBoxFrame(c, pos.x, pos.z);
      if (c.side && l.z <= c.hz) continue;
      const q = { x: l.x, y: 0, z: l.z };
      pushOutOfRect(q, r, -c.hx, -c.hz, c.hx, c.hz);
      if (q.x === l.x && q.z === l.z) continue;
      const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
      pos.x = c.x + q.x * k + q.z * s;
      pos.z = c.z - q.x * s + q.z * k;
    } else {
      if (pos.y + h <= c.y0 || pos.y >= c.y1) continue;
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const min = r + c.radius;
      if (Math.abs(dx) >= min || Math.abs(dz) >= min || w.off.has(c) || (openEdge && c.fall)) continue;
      const d = Math.hypot(dx, dz);
      if (d >= min) continue;
      if (d > 1e-6) {
        pos.x = c.x + (dx / d) * min;
        pos.z = c.z + (dz / d) * min;
      } else {
        pos.x = c.x + min;
      }
    }
  }
}

/**
 * Pushes a standing capsule (feet at `pos`, radius `r`, height `h`) out of every collider and back onto
 * walkable ground. `openEdge` is the investigator in the open world: pits, bridge gaps, the shore and the
 * land's edge are walked onto, and the fall system takes them over there (a well has a wall, which stops them). `over` is a mount, which knee-high things do not stop.
 */
export function resolveCapsule(w: CollisionWorld, pos: V3, r: number, h: number, openEdge = false, over = false): void {
  pushOut(w, w.colliders, pos, r, h, openEdge, over);
  pushOut(w, w.near?.(pos.x - r, pos.z - r, pos.x + r, pos.z + r) ?? NONE, pos, r, h, openEdge, over);
  if (!openEdge) w.contain(pos, r);
}

function boxHit(from: V3, d: V3, min: V3, max: V3, padding: number): number {
  const hit = segmentBox(from, d, min, max, padding);
  if (padding <= 0 || hit !== 0) return hit;
  const x = from.x - clamp(from.x, min.x, max.x);
  const y = from.y - clamp(from.y, min.y, max.y);
  const z = from.z - clamp(from.z, min.z, max.z);
  if (x === 0 && y === 0 && z === 0) return hit;
  // From within the padding, allow a cast that cannot move closer to the solid box.
  return x * d.x + y * d.y + z * d.z >= 0 ? Infinity : hit;
}

/** How far along `d` from `from` the first of `list` is met, 0 to 1, each grown by `padding`; `t` if none is met before it. */
export function firstHit(w: CollisionWorld, list: readonly Collider[], from: V3, d: V3, t: number, accept?: (c: Collider) => boolean, padding = 0): number {
  const x0 = Math.min(from.x, from.x + d.x), x1 = Math.max(from.x, from.x + d.x);
  const z0 = Math.min(from.z, from.z + d.z), z1 = Math.max(from.z, from.z + d.z);
  for (const c of list) {
    if (c.edge || c.sheer || w.off.has(c) || (accept && !accept(c))) continue; // (an open edge is air to all but a foe's feet, a rail to all but a body)
    // In a turned box padding grows both local axes, so allow it twice.
    if (c.kind === 'box') {
      if (x1 < c.min.x - padding || x0 > c.max.x + padding || z1 < c.min.z - padding || z0 > c.max.z + padding) continue;
    } else {
      const reach = c.kind === 'cylinder' ? c.radius + padding : c.hx + c.hz + 2 * padding;
      if (x1 < c.x - reach || x0 > c.x + reach || z1 < c.z - reach || z0 > c.z + reach) continue;
    }
    let hit: number;
    if (c.kind === 'box') hit = boxHit(from, d, c.min, c.max, padding);
    else if (c.kind === 'cylinder') hit = segmentCylinder(from, d, c.x, c.z, c.radius + padding, c.y0 - padding, c.y1 + padding, d.y > 0 && from.y < c.y0 && !!w.tiers?.at(c.x, c.z)); // (what hangs in the places that were before 2026-12-31 lets a look up into it, as it did)
    else {
      const o = toBoxFrame(c, from.x, from.z);
      const e = toBoxFrame(c, from.x + d.x, from.z + d.z);
      hit = boxHit({ x: o.x, y: from.y, z: o.z }, { x: e.x - o.x, y: d.y, z: e.z - o.z }, { x: -c.hx, y: c.y0, z: -c.hz }, { x: c.hx, y: c.y1, z: c.hz }, padding);
    }
    if (hit < t) t = hit;
  }
  return t;
}

/** Fraction along from → to where the first obstacle starts, or 1 when clear. Padding expands solid colliders for the camera. */
export function raycast(w: CollisionWorld, from: V3, to: V3, accept?: (c: Collider) => boolean, padding = 0): number {
  return meets(w, from, to, false, accept, padding);
}

/** The same for what flies there and is seen and heard to end: `raycast` tells the ground only to the last twelfth of the way before it, which ends a revolver's ball up to two metres short. */
export const landsAt = (w: CollisionWorld, from: V3, to: V3): number => meets(w, from, to, true);

function meets(w: CollisionWorld, from: V3, to: V3, exact: boolean, accept?: (c: Collider) => boolean, padding = 0): number {
  const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  let t = firstHit(w, w.colliders, from, d, 1, accept, padding);
  const near = w.near?.(Math.min(from.x, to.x) - padding, Math.min(from.z, to.z) - padding, Math.max(from.x, to.x) + padding, Math.max(from.z, to.z) + padding);
  if (near) t = firstHit(w, near, from, d, t, accept, padding);
  if (w.tiers?.near(Math.min(from.x, to.x), Math.min(from.z, to.z), Math.max(from.x, to.x), Math.max(from.z, to.z))) return meetsFloor(w, from, d, t, exact);
  const under = (s: number): boolean => from.y + d.y * s < w.ground(from.x + d.x * s, from.z + d.z * s, from.y + d.y * s);
  for (let i = 1; i <= GROUND_STEPS; i++) {
    if (!under((i / GROUND_STEPS) * t)) continue;
    let [over, below] = [((i - 1) / GROUND_STEPS) * t, (i / GROUND_STEPS) * t];
    for (let k = 0; exact && k < 10; k++) {
      const middle = (over + below) / 2;
      if (under(middle)) below = middle;
      else over = middle;
    }
    return over;
  }
  return t;
}

/**
 * How far a ray goes before it passes a floor, where floors lie over floors: there the ground has no one height that a ray is over or under, so each
 * piece of the way is asked whether a floor lies between its two ends, going down through one or up. (The land outside such a place is a floor like the others.)
 */
function meetsFloor(w: CollisionWorld, from: V3, d: V3, t: number, exact: boolean): number {
  const steps = Math.max(GROUND_STEPS, Math.ceil((Math.hypot(d.x, d.y, d.z) * t) / STOREY.sample));
  const at = (s: number): V3 => ({ x: from.x + d.x * s, y: from.y + d.y * s, z: from.z + d.z * s });
  const through = (a: V3, b: V3): boolean => {
    if (floorUnder(w, b.x, b.z, Math.max(a.y, b.y + STOREY.step)) > b.y) return true; // down onto one, or into a slope that rises
    return b.y > a.y && floorUnder(w, a.x, a.z, b.y) > a.y; // up through one
  };
  let was = at(0);
  for (let i = 1; i <= steps; i++) {
    const now = at((i / steps) * t);
    if (through(was, now)) {
      let [over, below] = [((i - 1) / steps) * t, (i / steps) * t];
      for (let k = 0; exact && k < 10; k++) {
        const middle = (over + below) / 2;
        if (through(was, at(middle))) below = middle;
        else over = middle;
      }
      return over;
    }
    was = now;
  }
  return t;
}

export const hasLineOfSight = (w: CollisionWorld, from: V3, to: V3): boolean => raycast(w, from, to) >= 1;
