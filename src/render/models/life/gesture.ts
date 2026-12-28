/**
 * A small movement laid over whatever a body does (docs/BOSS_MOTION.md): some of its parts turned from where they are and back again, each
 * in its own time. Its habits are made of these (habit.ts), and what one creature alone does about a wound (hurt.ts). Pure numbers.
 */

import type { MotionStroke } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import { smooth } from './drift';
import type { Lay } from './stand';

const DEG = Math.PI / 180;
const MIDDLE = 0.012; // of the height: a bone nearer than this to the middle of the body is of neither side

interface Joint { bone: number; side: 1 | -1 | 0; behind: number }
interface Stroke { spec: MotionStroke; joints: readonly Joint[] }

export interface Gesture {
  strokes: readonly Stroke[];
  over: number; // seconds
}

/** One under way. */
export interface Acted {
  gesture: Gesture;
  at: number; // seconds into it
  side: 1 | -1;
  much: number;
}

export function gestureOf(model: CreatureModel, does: readonly MotionStroke[], over: number): Gesture {
  return {
    over,
    strokes: does.map((spec) => {
      const depth = new Int16Array(model.bones.length).fill(-1);
      const joints: Joint[] = [];
      model.bones.forEach((b, i) => {
        if (!spec.bones.test(b.name)) return;
        depth[i] = b.parent >= 0 && depth[b.parent] >= 0 ? depth[b.parent] + 1 : 0;
        const x = b.at[0] / model.height;
        joints.push({ bone: i, side: x > MIDDLE ? 1 : x < -MIDDLE ? -1 : 0, behind: depth[i] * (spec.late ?? 0) });
      });
      return { spec, joints };
    }),
  };
}

/** How far a stroke is, `u` through its own time: 0 to 1 and back, or to and fro. */
function far(spec: MotionStroke, u: number): number {
  if (u <= 0 || u >= 1) return 0;
  const hold = spec.hold ?? 0.3;
  const up = (1 - hold) * 0.42;
  const env = u < up ? smooth(u / up) : smooth((1 - u) / (1 - hold - up));
  return spec.beats ? Math.min(1, env * 1.15) * Math.sin(2 * Math.PI * spec.beats * u) : env;
}

/** Lays all that is under way, `amount` of it, `dt` on; what is over is let go. */
export function layActed(acts: Acted[], lay: Lay, dt: number, amount: number): void {
  for (let i = acts.length - 1; i >= 0; i--) {
    const { gesture, side, much } = acts[i];
    const t = (acts[i].at += dt) / gesture.over;
    let last = 1;
    for (const { spec, joints } of gesture.strokes) {
      const [from, to] = [spec.from ?? 0, spec.to ?? 1];
      const whose = spec.side ?? 'struck';
      for (const j of joints) {
        last = Math.max(last, to + j.behind);
        if ((whose === 'struck' || whose === 'far') && j.side !== 0 && (whose === 'far') !== (j.side !== side)) continue;
        const k = far(spec, (t - from - j.behind) / Math.max(1e-3, to - from)) * much * amount * DEG;
        if (!k) continue;
        const about = whose === 'own' ? 1 : whose === 'pair' ? (j.side < 0 ? -1 : 1) : side; // (said for its left: the other way about on its right)
        const o = j.bone * 3;
        lay.turn[o] += spec.turn[0] * k;
        lay.turn[o + 1] += spec.turn[1] * k * about;
        lay.turn[o + 2] += spec.turn[2] * k * about;
      }
    }
    if (t >= last) acts.splice(i, 1);
  }
}
