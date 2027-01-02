/**
 * Where the things of a chamber stand (2026-12-31, docs/CHAMBERS.md §2 `Put`): one place for one thing, or many by a rule: in a row, in a ring, scattered within an outline, along a wall. The
 * drawing builds each model where it is told here, the validator asks whether it stands on a floor and clear of the ways, the map draws it. The same plan always gives the same places: a scatter's are
 * drawn from its seed and its outline. Pure.
 */

import type { XZ } from '../../core/geom';
import { createRng } from '../../core/rng';
import type { OnWall, Put, UV } from '../../data/chambers';
import { runsOn } from './features';
import { boxOf, inside, nearestOn, toWorld, wayOut, yawIn, type Poly } from './outline';
import { floorsIn, highest } from './surfaces';
import type { ChamberLayout, WayLayout } from './types';

export interface PutPlace {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/**
 * Where a thing drawn at a place of a chamber stands. In a cave, whose rock comes in from the line its author drew by a hand here and an arm there, what was set against that line is moved in until its
 * middle is `clear` of the rock; everything of a cave is placed by this, its foes and its finds too.
 */
export function placed(c: ChamberLayout, at: UV, clear = 0.15): XZ {
  const p = toWorld(c.frame, at[0], at[1]);
  if (c.def.shape.kind !== 'cave') return p;
  for (let k = 0; k < 3; k++) { // (more than once, for a place in a corner)
    const on = nearestOn(c.outline, p.x, p.z);
    const out = !inside(c.outline, p.x, p.z);
    if (!out && on.d >= clear) break;
    if (on.d > 1.5) break; // (that is no matter of the rock's: the validator says it)
    const o = wayOut(c.outline, on.edge);
    [p.x, p.z] = [on.x - o.x * (clear + 0.01), on.z - o.z * (clear + 0.01)];
  }
  return p;
}

/** The floor a thing stands on where its plan does not say: the highest not over a step above the chamber's own. */
export function floorFor(c: ChamberLayout, x: number, z: number): number {
  const f = highest(floorsIn(c, x, z), c.floor);
  return Number.isNaN(f) ? c.floor : f;
}

/** Places within an outline, each as far from the others as may be: the best of a handful of throws each time. */
function scattered(line: Poly, n: number, seed: number): { x: number; z: number; turn: number }[] {
  const rng = createRng((seed + 1) * 7919 + Math.round(line.length * 31 + line[0]!.x * 97 + line[0]!.z * 53));
  const b = boxOf(line);
  const out: { x: number; z: number; turn: number }[] = [];
  for (let i = 0; i < n; i++) {
    let best: { x: number; z: number } | null = null;
    let far = -1;
    for (let k = 0; k < 24; k++) {
      const p = { x: b.x0 + (b.x1 - b.x0) * rng(), z: b.z0 + (b.z1 - b.z0) * rng() };
      if (!inside(line, p.x, p.z)) continue;
      const d = Math.min(nearestOn(line, p.x, p.z).d * 2, ...out.map((o) => Math.hypot(o.x - p.x, o.z - p.z)), 50);
      if (d > far) [best, far] = [p, d];
    }
    const turn = rng() * 360;
    if (best) out.push({ ...best, turn });
  }
  return out;
}

/** Places along a wall, their backs to it, `gap` metres apart or `n` of them, out of the ways' mouths. */
function alongWall(c: ChamberLayout, ways: readonly WayLayout[], on: OnWall, gap: number | undefined, n: number | undefined, off: number): PutPlace[] {
  const runs = runsOn(c, on);
  const lengthOf = (r: (typeof runs)[number]): number => r.parts.reduce((m, p) => m + p.s1 - p.s0, 0);
  const all = runs.reduce((m, r) => m + lengthOf(r), 0);
  const out: PutPlace[] = [];
  for (const r of runs) {
    const long = lengthOf(r);
    const many = n !== undefined ? Math.round((n * long) / all) : Math.max(1, Math.floor(long / (gap ?? 2)));
    for (let i = 0; i < many; i++) {
      let left = ((i + 0.5) * long) / many;
      for (const p of r.parts) {
        if (left > p.s1 - p.s0) {
          left -= p.s1 - p.s0;
          continue;
        }
        const [a, b, o] = [c.outline[p.edge]!, c.outline[(p.edge + 1) % c.outline.length]!, wayOut(c.outline, p.edge)];
        const long1 = Math.hypot(b.x - a.x, b.z - a.z);
        const s = (p.s0 + left) / long1;
        const [x, z] = [a.x + (b.x - a.x) * s - o.x * off, a.z + (b.z - a.z) * s - o.z * off];
        const before = c.mouths.some((m) => ways[m.way]!.walked && Math.hypot(m.x - x, m.z - z) < ways[m.way]!.wide / 2 + 0.5);
        if (!before) out.push({ x, y: 0, z, yaw: Math.atan2(-o.x, -o.z) });
        break;
      }
    }
  }
  return out;
}

/** Where a put's things stand, in the world. */
export function placesOf(c: ChamberLayout, ways: readonly WayLayout[], p: Put): PutPlace[] {
  const one = (at: UV, face: number): PutPlace => ({ ...placed(c, at), y: 0, yaw: yawIn(c.frame, face) });
  let out: PutPlace[];
  if ('at' in p) out = [one(p.at, p.face ?? 0)];
  else if ('row' in p) {
    const [a, b] = p.row;
    out = Array.from({ length: p.n }, (_, i) => {
      const t = p.n > 1 ? i / (p.n - 1) : 0.5;
      return one([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p.face ?? 0);
    });
  } else if ('ring' in p) {
    const sweep = p.sweep ?? 360;
    const whole = Math.abs(sweep) >= 360;
    out = Array.from({ length: p.n }, (_, i) => {
      const deg = (p.from ?? 0) + (sweep * i) / (whole ? p.n : Math.max(1, p.n - 1));
      const t = (deg * Math.PI) / 180;
      return one([p.ring[0] + p.r * Math.sin(t), p.ring[1] + p.r * Math.cos(t)], p.face ?? deg + 180);
    });
  } else if ('scatter' in p) {
    const line = p.scatter.map((q) => toWorld(c.frame, q[0], q[1]));
    out = scattered(line, p.n, p.seed ?? 0).map((q) => ({ x: q.x, y: 0, z: q.z, yaw: yawIn(c.frame, p.face ?? q.turn) }));
  } else out = alongWall(c, ways, p.wall, p.gap, p.n, p.off ?? 0.3).map((q) => (p.face === undefined ? q : { ...q, yaw: q.yaw - (p.face * Math.PI) / 180 }));
  for (const q of out) q.y = p.y === undefined ? floorFor(c, q.x, q.z) : c.base + p.y;
  return out;
}
