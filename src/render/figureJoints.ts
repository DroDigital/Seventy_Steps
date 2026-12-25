/**
 * Where a figure's skin bends (2026-12-06, Phase 6c: the investigator and the people drawn as one surface on their joints, render/figureSkin.ts).
 * A figure's parts are closed shells that overlap at each joint; a part's points keep to their own joint (weight 1: where they always were)
 * but for those within `radius` of a joint that blends, along the limb: there the share of the joint below goes from 0 to 1 as a smooth step
 * of the distance along the limb alone, so two points of two shells in one place take the same shares, and the shells bend as one.
 *   both   the two parts each side of the joint bend (elbows, knees);
 *   child  only the part below takes its parent's share, and what it hangs from keeps its shape (the neck: the collar and the lapels do
 *          not bend), within `reach` of the limb's own line where it has one (a beard and long hair stay the head's);
 *   parent only the part above takes the share of the one below (ankles: the trouser's hem goes with the boot, and the sole stays flat).
 *   swing  the shoulders: the sleeve stays whole and the chest gives about the armhole, by the distance from the pivot (figureSwing.ts).
 * Wrists, hips, the coat's skirts, the lantern, a hat, a scarf's end and a shawl bend nothing: their parts are whole (weight 1).
 * Pure: no Three.js; places are in the figure's own frame as it was built (its rest pose).
 */

import type { V3 } from './figureSkinMath';
import { swingWeights, type Swing } from './figureSwing';

export interface JointBlend {
  child: string; // the joint below: a name in the figure's set of joints
  parent: string; // and the one it hangs from
  axis: V3; // along the limb at rest, from the parent's part into the child's, in the child joint's own frame
  radius: number; // metres each side of the joint over which the share changes hands
  sides: 'both' | 'child' | 'parent';
  reach?: readonly [whole: number, none: number]; // metres from the limb's line within which a point bends at all, and beyond which it does not
  share?: number; // the most of the joint across that a point takes (1 unless said)
  at?: number; // metres along the limb from the joint to the middle of where the share changes hands (0: at the joint)
  swing?: Swing; // a joint that swings (figureSwing.ts): `radius` is unused; `sides` is 'parent' (the chest's own shell gives)
}

const DOWN: V3 = [0, -1, 0];
const ANKLE_SHARE = 0.4;
const SHOULDER: Swing = { chest: [0.078, 0.13] };

/** A person's joints that blend: the investigator's and the people's (figures.ts `skeleton('humanoid')`). */
export const HUMAN_BLENDS: readonly JointBlend[] = [
  ...(['R', 'L'] as const).flatMap((s): JointBlend[] => [
    { child: `arm${s}`, parent: 'torso', axis: DOWN, radius: 0, sides: 'parent', swing: SHOULDER },
    { child: `elbow${s}`, parent: `arm${s}`, axis: DOWN, radius: 0.055, sides: 'both' },
    { child: `knee${s}`, parent: `leg${s}`, axis: DOWN, radius: 0.06, sides: 'both' },
    { child: `foot${s}`, parent: `knee${s}`, axis: DOWN, radius: 0.045, sides: 'parent', share: ANKLE_SHARE },
  ]),
  { child: 'head', parent: 'torso', axis: [0, 1, 0], radius: 0.045, sides: 'child', reach: [0.068, 0.084] },
];

/** The investigator's, where he is drawn from his parts (2026-12-22): his ribs carry what a person's torso does, and give at the waist. */
export const PLAYER_BLENDS: readonly JointBlend[] = [
  ...HUMAN_BLENDS.map((j) => (j.parent === 'torso' ? { ...j, parent: 'chest' } : j)),
  { child: 'chest', parent: 'torso', axis: [0, 1, 0], radius: 0.05, sides: 'both' },
];

/** The most a blended joint may turn, radians: past it the two turns' nearer signs change places and a shared point would jump (tests/figureSkin.test.ts holds every clip to it). */
export const MOST_TURN = (165 * Math.PI) / 180;
export const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A joint that blends, placed: its pivot and its limb's line in the figure's frame at rest, and the indices of its two joints. */
export interface PlacedBlend extends JointBlend {
  pivot: V3;
  line: V3; // `axis`, as the figure's frame has it
  childIndex: number;
  parentIndex: number;
  made?: readonly number[]; // a joint that swings: the indices of its made joints (figureSwing.ts `madeNames`)
}

/** The share of the joint below that a point at `p` takes at this joint: 0 above it, 1 below, a smooth step between. */
export function childShare(p: V3, j: PlacedBlend): number {
  const d: V3 = [p[0] - j.pivot[0], p[1] - j.pivot[1], p[2] - j.pivot[2]];
  const s = d[0] * j.line[0] + d[1] * j.line[1] + d[2] * j.line[2];
  return smoothstep(-j.radius, j.radius, s - (j.at ?? 0));
}

/** How much of that share a point takes for how far it is from the limb's line: all of it, but for a joint with a `reach`. */
function within(p: V3, j: PlacedBlend): number {
  if (!j.reach) return 1;
  const d: V3 = [p[0] - j.pivot[0], p[1] - j.pivot[1], p[2] - j.pivot[2]];
  const s = d[0] * j.line[0] + d[1] * j.line[1] + d[2] * j.line[2];
  const off = Math.hypot(d[0] - s * j.line[0], d[1] - s * j.line[1], d[2] - s * j.line[2]);
  return 1 - smoothstep(j.reach[0], j.reach[1], off);
}

export interface Weights {
  index: [number, number];
  weight: [number, number];
}

/**
 * The joints a point of the part on joint `own` is carried by, at `p` in the rest pose: its own, and at most one neighbour's share
 * (the first joint of `blends` that it lies in the reach of), the lower joint first and the shares worked the same way from either side:
 * two shells' points in one place are blended alike to the last bit. The two weights sum to 1; the second is 0 for a point that is wholly
 * its own joint's.
 */
export function weightsAt(own: number, p: V3, blends: readonly PlacedBlend[]): Weights {
  for (const j of blends) {
    const below = j.childIndex === own && j.sides !== 'parent';
    if (!below && !(j.parentIndex === own && j.sides !== 'child')) continue;
    if (j.made) {
      const w = swingWeights(own, p, j);
      if (w) return w;
      continue; // (past the shoulder's reach: its own joint's, or the elbow's further down)
    }
    const [c, k] = [childShare(p, j), within(p, j)];
    const most = k * (j.share ?? 1);
    const other = (below ? 1 - c : c) * most; // what the joint across holds of it
    if (!(other > 0)) continue;
    const [child, parent] = most === 1 ? [c, 1 - c] : below ? [1 - other, other] : [other, 1 - other];
    return j.childIndex < j.parentIndex ? { index: [j.childIndex, j.parentIndex], weight: [child, parent] } : { index: [j.parentIndex, j.childIndex], weight: [parent, child] };
  }
  return { index: [own, own], weight: [1, 0] };
}

/** The joints of `blends` whose bend the part on joint `own` takes a share of: the planes it is cut along (figureSlice.ts). */
export const blendsOf = (own: number, blends: readonly PlacedBlend[]): PlacedBlend[] =>
  blends.filter((j) => (j.childIndex === own && j.sides !== 'parent') || (j.parentIndex === own && j.sides !== 'child'));

const PATCH_OFF = 0.015; // metres off the limb's line that a patch's middle lies, at the least

/**
 * Where a piece of a part is held, if it is a patch: a piece that hangs together apart from the rest (an elbow's patch on its sleeve), wholly
 * within one joint's reach along the limb and its middle off the limb's line. Its points all take the shares of its middle (`weightsAt`
 * there), so it rides the fold whole and is not drawn out with the cloth under it. Null for any other piece: it bends point by point.
 */
export function patchAt(points: readonly V3[], blends: readonly PlacedBlend[]): V3 | null {
  const mid = [0, 0, 0];
  for (const p of points) for (let k = 0; k < 3; k++) mid[k] += p[k] / points.length;
  for (const j of blends) {
    const along = (p: ArrayLike<number>): number => (p[0] - j.pivot[0]) * j.line[0] + (p[1] - j.pivot[1]) * j.line[1] + (p[2] - j.pivot[2]) * j.line[2];
    const s = along(mid);
    const off = Math.hypot(mid[0] - j.pivot[0] - s * j.line[0], mid[1] - j.pivot[1] - s * j.line[1], mid[2] - j.pivot[2] - s * j.line[2]);
    if (!j.swing && off >= PATCH_OFF && points.every((p) => Math.abs(along(p) - (j.at ?? 0)) <= j.radius)) return [mid[0], mid[1], mid[2]];
  }
  return null;
}
