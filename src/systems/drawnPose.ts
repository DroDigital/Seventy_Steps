/**
 * The great adversaries' bodies as they are drawn, for the simulation (docs/BOSS_SOLID.md): the picture's side plays each of them along with it, a step at a time
 * (render/models/livingBodies.ts), and hands its parts in here. What he walks into (solidPose.ts) and what his blade and his ball find (hurtParts.ts) is then the
 * body he sees. Where a body is drawn as its sprite, or nothing is drawn (the bots' fights, most of the tests), or it is too far off to be followed, there is
 * nothing here, and its clips stand in. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { Body, Game } from './components';

/** The bodies of a game as they are drawn. */
export interface DrawnBodies {
  /** Where the parts of `e` are in this step, in its own frame and its model's metres: seven floats each, in the order of its hurt shape. Null for one that is not drawn as its model. The array is the body's own. */
  step(e: Entity): Float32Array | null;
}
const drawn = new WeakMap<Game, DrawnBodies>();
/** From now on the parts of a great adversary of `g` are where `bodies` has them. */
export const holdAsDrawn = (g: Game, bodies: DrawnBodies): void => void drawn.set(g, bodies);

export interface DrawnPose {
  pose: Float32Array;
  frame: number; // the step it is of
}
const last = new WeakMap<Body, DrawnPose>();

/** Takes the body of `e` on by a step, and answers its parts as it is drawn then; null for one that is not. */
export function stepDrawn(g: Game, e: Entity, body: Body): Float32Array | null {
  const pose = drawn.get(g)?.step(e) ?? null;
  const was = last.get(body);
  if (!pose) last.delete(body);
  else if (was) [was.pose, was.frame] = [pose, g.frame];
  else last.set(body, { pose, frame: g.frame });
  return pose;
}

/** Its `n` parts as it was drawn in this step or in the one before (it is taken on once its blows are judged); null for one that is not followed. */
export function drawnPose(g: Game, body: Body, n: number): DrawnPose | null {
  const k = last.get(body);
  return k && g.frame - k.frame <= 1 && k.pose.length === n * 7 ? k : null;
}
