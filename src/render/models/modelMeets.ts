/**
 * Where a blow meets a body: the nearest of its shapes to the path the blow took, and the side of that part it came from. Asked by what draws its wounds and its
 * blood (modelGore.ts), and by what has the living body answer them (livingBodies.ts: in the step the blow lands in, whatever the rate of the picture).
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import type { Game, Transform } from '../../systems/components';
import type { Blow } from './modelBlows';
import type { CreatureModel } from './modelFormat';
import { gleamOf } from './modelGleam';
import { partNear, type PartHit } from './modelParts';
import type { HurtSide } from './modelPlayer';

type Point = readonly [x: number, y: number, z: number];

/** The part a light is in, which is metal, and no blow meets; -1 for a body with none. */
export const litPart = (model: CreatureModel): number => gleamOf(model)?.part ?? -1;

/** Where a blow meets what there is of the body: the nearest of its shapes to the blow's path. `shapes`: what is left of them, by part (modelSever.ts). */
export function meets(model: CreatureModel, mats: Float32Array, scale: number, blow: Blow, shapes?: readonly (readonly (readonly number[])[])[]): PartHit | null {
  const lit = litPart(model);
  let hit: PartHit | null = null;
  for (let i = 0; i < blow.points.length; i += 3) {
    const near = partNear(model, mats, scale, blow.points[i], blow.points[i + 1], blow.points[i + 2], (p) => p !== lit && model.parts[p].name !== 'rags', shapes);
    if (near && (!hit || near.gap < hit.gap)) hit = near;
  }
  return hit;
}

/** The side of the struck part a blow came from: the place on its skin there, and the way that faces. */
export function facing(blow: Blow, hit: PartHit): { at: Point; out: Point } {
  const along = blow.ax * hit.ux + blow.az * hit.uz;
  const [x, y, z] = [blow.ax - hit.ux * along, -hit.uy * along, blow.az - hit.uz * along]; // the way it came, across the part
  const across = Math.hypot(x, y, z);
  const out: Point = across > 0.2 ? [x / across, y / across, z / across] : [blow.ax, 0, blow.az];
  return { at: [hit.nx + out[0] * hit.r, hit.ny + out[1] * hit.r, hit.nz + out[2] * hit.r], out };
}

/** The side of a body at `t` that one at `a` strikes it from. */
export function sideFrom(t: Transform, a: Transform): HurtSide {
  const [dx, dz] = [a.pos.x - t.pos.x, a.pos.z - t.pos.z];
  const [ahead, right] = [Math.sin(t.yaw) * dx + Math.cos(t.yaw) * dz, -Math.cos(t.yaw) * dx + Math.sin(t.yaw) * dz];
  if (Math.abs(ahead) >= Math.abs(right)) return ahead >= 0 ? 'front' : 'back';
  return right >= 0 ? 'right' : 'left';
}

const SINGES = 1.6; // metres from where a bolt of fire burst within which it was `id` it burst on
/** Fire that lands on a body at `at` chars it there: `last`, what struck `id` last, is that bolt's own blow (its Hit comes just before), and is no crushing one. */
export function chars(g: Game, id: Entity, last: Blow | undefined, at: V3): void {
  const t = g.ecs.c.transform.get(id);
  if (!t || !last || Math.hypot(t.pos.x - at.x, t.pos.z - at.z) >= SINGES) return;
  last.kind = 'burn';
  last.points = [at.x, at.y, at.z];
}
