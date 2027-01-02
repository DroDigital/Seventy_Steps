/**
 * The body behind a blow (docs/BOSS_MOTION.md). A blow begins in the feet: the weight is drawn back and down and the trunk wound away
 * from the arm that will strike, then all of it goes in after the arm and on past the strike before it is gathered in again. Each clip
 * is measured once for how much of that it has (its hips' travel, its trunk's turning) and which arm strikes, and is lent what it lacks;
 * in the strike itself nothing is laid on it. Pure numbers, no Three.js.
 */

import type { MotionDrive } from '../../../data/motion/motionTypes';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip } from '../modelPose';
import { smooth } from './drift';
import { add, type Posture } from './posture';
import type { Rig } from './rig';
import { createStand, faceOf, solveStand } from './stand';

const DEG = Math.PI / 180;

interface Blow {
  side: number; // the arm that strikes: 1 its left, -1 its right, 0 both or neither
  from: number; // the frames it strikes over
  to: number;
  back: number; // how much of the drawing back it lacks, 0 to 1
  wind: number; // and of the winding of the trunk
  lean: number;
}

const blows = new WeakMap<ModelClip, Blow | null>();

/** What `clip` is as a blow: null, where it strikes at nothing. */
function blowOf(model: CreatureModel, rig: Rig, clip: ModelClip, spec: MotionDrive): Blow | null {
  const known = blows.get(clip);
  if (known !== undefined) return known;
  const { markers } = clip;
  const from = markers.hit0?.[0] ?? markers.loose?.[0] ?? markers.cast?.[0];
  const to = markers.hit1?.[markers.hit1.length - 1] ?? from;
  if (from === undefined || from < 6 || rig.hips < 0) {
    blows.set(clip, null);
    return null;
  }
  const [pose, stand] = [createPose(model.bones.length), createStand(model.bones.length)];
  const v = new Float32Array(3);
  const hands = rig.arms.map(() => ({ x: 0, y: 0, z: 0, fast: 0 }));
  let [far, yaw, pitch] = [[0, 0], [0, 0], [0, 0]];
  let [z0, y0, p0] = [0, 0, 0];
  for (let f = 0; f <= to; f += 2) {
    sampleClip(clip, f, pose);
    solveStand(model, pose, stand);
    const z = stand.p[rig.hips * 3 + 2];
    faceOf(stand, rig.chest, 0, 0, 1, v);
    const y = Math.atan2(v[0], v[2]);
    faceOf(stand, rig.chest, 0, 1, 0, v);
    const p = Math.atan2(v[2], v[1]);
    if (!f) [z0, y0, p0] = [z, y, p];
    if (f <= from) {
      far = [Math.min(far[0], z - z0), Math.max(far[1], z - z0)];
      yaw = [Math.min(yaw[0], y - y0), Math.max(yaw[1], y - y0)];
      pitch = [Math.min(pitch[0], p - p0), Math.max(pitch[1], p - p0)];
    }
    rig.arms.forEach((arm, k) => {
      const [h, o] = [hands[k], arm.hand * 3];
      if (f > from - 12) h.fast = Math.max(h.fast, Math.hypot(stand.p[o] - h.x, stand.p[o + 1] - h.y, stand.p[o + 2] - h.z));
      [h.x, h.y, h.z] = [stand.p[o], stand.p[o + 1], stand.p[o + 2]];
    });
  }
  const quick = [1, -1].map((side) => Math.max(0, ...hands.filter((_, k) => rig.arms[k].side === side).map((h) => h.fast)));
  const side = Math.min(...quick) > 0.68 * Math.max(...quick) ? 0 : quick[0] > quick[1] ? 1 : -1;
  const lacks = (range: readonly number[], want: number): number => Math.max(0, 1 - (range[1] - range[0]) / Math.max(1e-4, want));
  const blow: Blow = { side, from, to, back: lacks(far, 1.3 * spec.back * model.height), wind: lacks(yaw, 2.2 * spec.twist * DEG), lean: lacks(pitch, 2.4 * spec.pitch * DEG) };
  blows.set(clip, blow);
  return blow;
}

/** How far it is gathered (below nought) or carried on past (above) at frame `f`. */
function gathered(b: Blow, f: number, frames: number): number {
  const drawn = 0.58 * b.from;
  if (f < drawn) return -smooth(f / drawn);
  if (f < b.from) return -1 + 0.94 * smooth((f - drawn) / (b.from - drawn));
  if (f < b.to) return 0;
  const past = b.to + 0.32 * (frames - b.to);
  if (f < past) return 0.75 * smooth((f - b.to) / (past - b.to));
  return 0.75 * (1 - smooth((f - past) / Math.max(1, frames - past)));
}

/** `amount`: less, as it nears the strike. */
export function layDrive(p: Posture, model: CreatureModel, rig: Rig, spec: MotionDrive, clip: ModelClip, frame: number, amount: number): void {
  const blow = blowOf(model, rig, clip, spec);
  if (!blow || amount <= 0) return;
  const e = gathered(blow, frame, clip.frames) * amount;
  const h = model.height;
  p.move[2] += e * spec.back * h * blow.back * (e < 0 ? 1 : 0.7);
  p.move[1] -= Math.abs(e) * spec.down * h * (0.35 + 0.65 * blow.back) * (e < 0 ? 1 : 0.6);
  const lean = e * spec.pitch * DEG * blow.lean;
  const wind = -blow.side * e * spec.twist * DEG * blow.wind;
  add(p.hips, 0.3 * lean, 0.35 * wind, 0);
  add(p.chest, lean, wind, 0);
  add(p.head, 0.25 * lean, 0.15 * wind, 0);
}
