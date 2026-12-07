/**
 * A joint that swings: a figure's shoulder (2026-12-06, Phase 6c; render/figureJoints.ts, render/figureBones.ts). An arm overhead is turned
 * 170 to 180 degrees from the chest: no blend of the two turns holds there, and a sleeve asked to take the bend along its own length either
 * folds inside out or reads as an arm broken below the shoulder. So the sleeve stays whole, the arm's own, and the chest gives at the
 * armhole, as a coat's yoke does: the arm's turn from the chest is read as its roll about its own length and then its swing away from rest,
 * and every point of the chest's own shell within `chest[1]` of the shoulder's pivot is turned about the pivot by a share of that swing
 * (not the roll: the sleeve turns in the armhole) that depends on its distance from the pivot alone: the whole of it within `chest[0]`.
 * Each shell about the pivot turns whole, so none passes through another: the cloth is sheared, never folded, whatever the swing. A
 * collar, a strap or a scarf laid on the chest is not of its shell and keeps its place (render/figureSkinData.ts).
 * Three joints are made at each shoulder every frame (figureBones.ts), the chest's turned by a third, two thirds and the whole of the
 * swing; a point is carried by the two it lies between, and no two that share a point are more than a third of the swing apart.
 * Pure: no Three.js.
 */

import type { PlacedBlend, Weights } from './figureJoints';
import type { V3 } from './figureSkinMath';

export interface Swing {
  chest: readonly [whole: number, none: number]; // metres from the pivot
}

export const STEPS = 3; // made joints: each a step more of the swing, the last the whole of it

/** The names of the joints made at a joint that swings, each a step more of the swing. They follow the figure's own in its skin's set. */
export const madeNames = (child: string): string[] => Array.from({ length: STEPS }, (_, k) => `${child}~${k + 1}`);

/** The share of the swing each made joint carries, in `madeNames`' order. */
export const madeShares = (): number[] => Array.from({ length: STEPS }, (_, k) => (k + 1) / STEPS);

/** How far `x` is from `a` to `b`, 0 to 1: even all the way, so the cloth is wound no tighter at one distance than at another. */
const ramp = (a: number, b: number, x: number): number => Math.min(1, Math.max(0, (x - a) / (b - a)));

/** The joints that carry a point at `p` of the chest (the part on the joint above `j`): null where the swing does not reach it. */
export function swingWeights(own: number, p: V3, j: PlacedBlend): Weights | null {
  if (own !== j.parentIndex) return null;
  const [s, made] = [j.swing!, j.made!];
  const t = (1 - ramp(s.chest[0], s.chest[1], Math.hypot(p[0] - j.pivot[0], p[1] - j.pivot[1], p[2] - j.pivot[2]))) * STEPS;
  if (!(t > 0)) return null;
  const k = Math.min(STEPS - 1, Math.floor(t));
  return k === 0 ? { index: [own, made[0]], weight: [1 - t, t] } : { index: [made[k - 1], made[k]], weight: [1 - (t - k), t - k] };
}

const GRID = 0.03; // metres between the cuts through the chest about an armhole

/** The planes the chest is cut along about the swinging joint `j`, each a point and a normal: a grid about the armhole. */
export function swingCuts(j: PlacedBlend): [V3, V3][] {
  const reach = Math.floor(j.swing!.chest[1] / GRID) * GRID;
  const out: [V3, V3][] = [];
  for (const n of [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as const) for (let x = -reach; x <= reach + 1e-9; x += GRID) out.push([[j.pivot[0] + n[0] * x, j.pivot[1] + n[1] * x, j.pivot[2] + n[2] * x], n]);
  return out;
}
