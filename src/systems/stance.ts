/**
 * Where a colossus with a model lets another body stand (2026-12-07): it is struck only where its parts are (hurtParts.ts), so a
 * body is kept out of its legs, not off its whole breadth. Its shins and feet, posed as they stand now (the same pose a blade
 * meets), are walls of their own thickness from the ground to the other body's height; between and under them the ground is
 * free, and the investigator may walk in under the body. Only the shove between two bodies reads this (movement.ts): the
 * world's walls, the arena's bounds, a blow's origin, the dread of its presence and the picture still take its whole radius,
 * and two colossi still keep their radii apart. One who strikes at it turns to the nearest of its parts, not to its middle, which
 * between its legs is empty air (`strikeAt`).
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { STANCE, ZONES } from '../data/bossTuning';
import { SOLID } from '../data/solidTuning';
import type { HurtShape } from '../data/hurt/shape';
import type { Game } from './components';
import { nearestPart, partsNow, shapeOf } from './hurtParts';

/** The parts a body stands on (legs, feet, grounded forepaws, and the arched tendrils Mother Hydra stands on, 2026-12-20): what keeps another out from under a colossus. */
const LEG = /^(shin|foot|paw|stalk)/;
const legs = new WeakMap<HurtShape, number[]>();

/** Its legs' capsules, by their place in its shape. */
export function legsOf(s: HurtShape): number[] {
  let l = legs.get(s);
  if (!l) legs.set(s, (l = [...s.part].flatMap((p, i) => (LEG.test(s.parts[p]) ? [i] : []))));
  return l;
}

/** Whether a body is a colossus that keeps others off its legs only (one tall enough for zones, with a model's shape and legs). */
export function hasStance(g: Game, e: Entity): boolean {
  const b = g.ecs.c.body.get(e);
  const s = shapeOf(b);
  return !!s && !!b!.assembly && b!.height >= ZONES.height && legsOf(s).length > 0;
}

/**
 * How far, and which way across the ground, a body of `radius` and `height` standing at `at` must move to be clear of the
 * colossus's legs: the sum of its pushes out of each leg it stands in (null: clear). One right on a leg's line goes away from the
 * colossus's middle.
 */
export function stancePush(g: Game, e: Entity, at: { x: number; y: number; z: number }, radius: number, height: number): { x: number; z: number } | null {
  const s = shapeOf(g.ecs.c.body.get(e));
  const p = partsNow(g, e);
  const mid = g.ecs.c.transform.get(e)?.pos;
  if (!s || !p || !mid) return null;
  const caps = p.caps;
  let px = 0;
  let pz = 0;
  for (const i of legsOf(s)) { // (every leg of every colossus, several times a frame: no array is made for one the body is clear of)
    const o = i * 7;
    const r = caps[o + 6];
    let ax = caps[o];
    let az = caps[o + 2];
    let bx = caps[o + 3];
    let bz = caps[o + 5];
    const ay = caps[o + 1];
    const by = caps[o + 4];
    const lo = at.y - r; // the part of the leg beside the body, its ends' spheres counted
    const hi = at.y + height + r;
    if (Math.max(ay, by) < lo || Math.min(ay, by) > hi) continue;
    if (Math.abs(by - ay) > 1e-6) { // cut to that height
      const t0 = (lo - ay) / (by - ay);
      const t1 = (hi - ay) / (by - ay);
      const u = Math.max(0, Math.min(t0, t1));
      const v = Math.min(1, Math.max(t0, t1));
      const wx = bx - ax;
      const wz = bz - az;
      bx = ax + wx * v;
      bz = az + wz * v;
      ax += wx * u;
      az += wz * u;
    }
    const dx = bx - ax;
    const dz = bz - az;
    const span = dx * dx + dz * dz;
    const t = span > 1e-9 ? Math.min(1, Math.max(0, ((at.x + px - ax) * dx + (at.z + pz - az) * dz) / span)) : 0;
    const nx = at.x + px - ax - dx * t;
    const nz = at.z + pz - az - dz * t;
    const near = r + radius;
    if (nx * nx + nz * nz > near * near * (1 + 1e-9)) continue; // clear of it
    const d = Math.hypot(nx, nz);
    const push = near - d;
    if (push <= 1e-6) continue;
    const [ux, uz] = d > 1e-6 ? [nx / d, nz / d] : away(at.x + px - mid.x, at.z + pz - mid.z);
    px += ux * push;
    pz += uz * push;
  }
  return px || pz ? { x: px, z: pz } : null;
}

const away = (x: number, z: number): [number, number] => {
  const d = Math.hypot(x, z);
  return d > 1e-6 ? [x / d, z / d] : [1, 0];
};

/**
 * Where one standing at `from` turns to strike a body, and how far its skin is: a colossus with a model at the nearest of its parts
 * to a blade swung at his waist (STANCE.blade), and how far that blade's line is from its skin (a lock or a blade's assist that turned him to its middle, standing among its
 * legs, faced him at nothing), and so a horror of which a part stands well nearer him than its middle does (2026-12-31: its tail, a wing, an arm laid on the
 * ground, which hold him off now: solid.ts); any other body at its place, its skin its radius off.
 */
export function strikeAt(g: Game, e: Entity, from: { x: number; y: number; z: number }): { x: number; z: number; gap: number } | null {
  const at = g.ecs.c.transform.get(e)?.pos;
  if (!at) return null;
  const b = g.ecs.c.body.get(e);
  const gap = Math.hypot(at.x - from.x, at.z - from.z) - (b?.radius ?? 0);
  const stands = hasStance(g, e);
  const part = stands || b?.solid ? nearestPart(g, e, { x: from.x, y: from.y + STANCE.blade, z: from.z }) : null;
  if (part && (stands || part.gap < gap - SOLID.aim)) return { x: part.x, z: part.z, gap: part.gap };
  return { x: at.x, z: at.z, gap: part ? Math.min(gap, part.gap) : gap };
}
