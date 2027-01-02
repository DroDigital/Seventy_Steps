/**
 * Where each person does what they do (round 39): where they rose by their sign, a little turned from it,
 * each their own way. Pure: no Three.js.
 */

import { hash2 } from '../core/rng';
import type { XZ } from '../core/geom';
import type { ActKind } from '../data/npcActs';
import { actFor } from './actFor';
import { raycast } from '../world/colliders';
import type { Game } from './components';

export interface Spot extends XZ {
  yaw: number;
}

/** Whether a step from one place to another is clear: no wall (at the height of a man's waist and knee), no more than a step up or down. */
export function clearStep(g: Game, a: XZ, b: XZ): boolean {
  const ya = g.world.ground(a.x, a.z, a.y);
  const yb = g.world.ground(b.x, b.z, b.y ?? (a.y === undefined ? undefined : ya)); // (a step is from the floor one stands on)
  if (Math.abs(yb - ya) > 0.7) return false;
  return [0.4, 1.1].every((h) => raycast(g.world, { x: a.x, y: ya + h, z: a.z }, { x: b.x, y: yb + h, z: b.z }) >= 1);
}

/** What `id` does here, and where. */
export function placeFor(id: string, home: Spot): { kind: ActKind; spot: Spot } | null {
  const act = actFor(id);
  if (!act) return null;
  if (act.post) return { kind: act.kind, spot: { x: act.post.x, ...(act.post.y !== undefined && { y: act.post.y }), z: act.post.z, yaw: act.post.yaw } }; // exactly where they are put
  const turn = (hash2(id.length, [...id].reduce((h, c) => h + c.charCodeAt(0), 0), 3) - 0.5) * 1.1; // a little turned from the sign, each their own way
  return { kind: act.kind, spot: { ...home, yaw: home.yaw + turn } };
}
