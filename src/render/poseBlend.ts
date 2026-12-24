/**
 * How one pose becomes the next (render only: poses.ts stays a pure function of the move). Round 116: inertialization (render/inertia.ts)
 * where a frozen crossfade was. When a figure's move or guard changes, or a move begins again (a second roll out of the first, a shot
 * after a shot), what each joint and the pelvis's place are off the new pose, and how fast that was changing over the last frame drawn,
 * are taken and decayed to nothing over a moment, laid each frame over the new pose as it plays. So a swing called off by the guard goes
 * on a little the way it was going and turns into the guard, a blow cut short by a stagger is carried from where it was moving, a chain's
 * next strike flows out of the last; no joint stops dead at the change (the crossfade held the old pose still and eased out of it), and
 * none jumps.
 */

import * as THREE from 'three';
import type { MoveDef } from '../data/moves';
import { SIM } from '../data/tuning';
import type { Figure } from './figures';
import { decayAt, decayOf, NO_DECAY, type Decay } from './inertia';

export const POSE_BLEND = {
  seconds: 0.15, // normal action transition, shortened for early contacts
  settle: 0.24, // time for the last stride or a raised arm to settle at rest
  stale: 0.25, // seconds without a frame drawn after which the pose last drawn is no measure of the next: the change is not eased (the figure was hidden)
};

export interface PoseBlend {
  /** Begin a transition if needed. Returns the frame to pose as its target, normally the current move frame. `reach`: the frame of the move at which his left hand is to be on a thing, whose arm is there by then. */
  watch(move: string | null, guard: boolean, time: number, frame?: number, weapon?: string, def?: MoveDef, stopped?: boolean, reach?: number): number;
  /** After posing: lays what is left of the difference over the new pose. `after` then has the last word on the joints, before they are noted as drawn (the investigator's legs: playerFooting.ts `standFast`). */
  apply(time: number, immediate?: boolean, after?: () => void): void;
}

const [off, back, unit] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const [axisV, vec] = [new THREE.Vector3(), new THREE.Vector3()];

/** The rotation `q` as an axis (into `axis`) and an angle, the short way round. */
function axisAngle(q: THREE.Quaternion, axis: THREE.Vector3): number {
  const s = q.w < 0 ? -1 : 1;
  const sin = Math.hypot(q.x, q.y, q.z);
  if (sin < 1e-9) return (axis.set(1, 0, 0), 0);
  axis.set((q.x * s) / sin, (q.y * s) / sin, (q.z * s) / sin);
  return 2 * Math.atan2(sin, Math.abs(q.w));
}

interface Joint {
  last: THREE.Quaternion; // as drawn the last frame, and the frame before
  prev: THREE.Quaternion;
  axis: THREE.Vector3; // the transition's axis and its decay
  decay: Decay;
  start: number;
}

/** Joints shared by stance transitions. The lantern swings independently. */
export function poseJoints(f: Figure): THREE.Object3D[] {
  const own = [f.chest, f.clavR, f.clavL, f.toeR, f.toeL, f.hold].filter((j) => j !== undefined); // the investigator's
  return [f.body, f.torso, f.head, f.armR, f.armL, f.elbowR, f.elbowL, f.handR, f.handL, f.legR, f.legL, f.kneeR, f.kneeL, f.footR, f.footL, ...f.skirt, ...own];
}

export function createPoseBlend(f: Figure): PoseBlend {
  const list = poseJoints(f);
  const reaches = new Set<THREE.Object3D | undefined>([f.clavL, f.armL, f.elbowL, f.handL]);
  const below = new Set<THREE.Object3D>([f.body, f.legR, f.legL, f.kneeR, f.kneeL, f.footR, f.footL, ...f.skirt, ...(f.toeR ? [f.toeR, f.toeL!] : [])]); // what a guard leaves alone
  const joints: Joint[] = list.map((j) => ({ last: j.quaternion.clone(), prev: j.quaternion.clone(), axis: new THREE.Vector3(1, 0, 0), decay: NO_DECAY, start: -Infinity }));
  const hip = { last: f.body.position.clone(), prev: f.body.position.clone(), axis: new THREE.Vector3(1, 0, 0), decay: NO_DECAY, start: -Infinity };
  let [was, guarded, frameWas] = [null as string | null, false, 0];
  let equipped: string | undefined;
  let [drawn, before] = [-Infinity, -Infinity];
  let atRest = false;
  let pending = false;
  let swap = false;
  let duration = POSE_BLEND.seconds;
  let reaching = Infinity; // seconds his left arm has
  let cue = Infinity;
  let parryFromGuard = false;
  let leavingRoll = false;

  /** Takes the transition from the poses last drawn to the new one now set on the joints. */
  function begin(): void {
    pending = false;
    const dt = drawn - before;
    const rate = dt > 1e-4 && dt < 0.1 ? 1 / dt : 0; // (no measure of speed from a frame long ago)
    list.forEach((j, i) => {
      // Changing the carried weapon affects only its arm. A guard also
      // changes the free arm, chest and head. Keep any leg blend in flight.
      if (swap && (guarded ? below.has(j) : j !== f.armR && j !== f.elbowR && j !== f.handR && j !== f.hold)) return;
      const s = joints[i];
      s.start = drawn;
      unit.copy(j.quaternion).invert();
      const x0 = axisAngle(off.multiplyQuaternions(s.last, unit), s.axis);
      const xPrev = axisAngle(back.multiplyQuaternions(s.prev, unit), axisV); // (the change of the difference's size: d|r|/dt is the speed along its axis, and over a frame in which the axis turns it is the truer measure)
      // Walking out of a side or backward roll can interrupt the turn
      // back to the lock target. Finish the turn as his legs take over.
      const seconds = leavingRoll && j === f.body ? POSE_BLEND.settle : reaches.has(j) ? Math.min(duration, reaching) : duration;
      s.decay = decayOf(x0, (x0 - xPrev) * rate, seconds);
    });
    if (swap) return;
    hip.start = drawn;
    vec.subVectors(hip.last, f.body.position);
    const x0 = vec.length();
    hip.axis.copy(vec).divideScalar(Math.max(x0, 1e-9));
    hip.decay = decayOf(x0, (x0 - axisV.subVectors(hip.prev, f.body.position).length()) * rate, duration);
  }

  return {
    watch(move, guard, time, frame = 0, weapon, def, stopped = false, reach = 0) {
      const again = move !== null && move === was && frame < frameWas - 0.5; // the same move begun again
      const stopChanged = stopped !== atRest; // the last stride comes to the stand, and the first is taken from the pose on the screen
      if (move !== was || guard !== guarded || again || weapon !== equipped || stopChanged) {
        pending = time - drawn < POSE_BLEND.stale;
        swap = !stopChanged && move === null && was === null && guard === guarded;
        // A short windup can end inside the normal transition. Include the
        // time since the last drawing, even when the first samples were skipped.
        cue = def?.parry?.[0] ?? def?.hit?.window[0] ?? def?.shot?.frame ?? def?.volley?.frame ?? def?.item ?? Infinity;
        leavingRoll = was === 'roll' && !move;
        const settle = stopped && !guard && !swap;
        duration = Math.min(settle ? POSE_BLEND.settle : POSE_BLEND.seconds, time - drawn + (cue - frame) / SIM.hz);
        reaching = frame < reach ? time - drawn + (reach - frame) / SIM.hz : Infinity;
        parryFromGuard = pending && guarded && !!def?.parry;
      }
      atRest = stopped;
      equipped = weapon;
      [was, guarded, frameWas] = [move, guard, frame];
      // A parry normally raises a lowered weapon. Adding that arc to a blade
      // already at chest height throws it past its mark. From guard, ease
      // straight into the first active pose over the same windup.
      return parryFromGuard ? Math.max(frame, cue) : frame;
    },
    apply(time, immediate = false, after) {
      // A cutscene owns the standing pose from its first frame, even if
      // the last stride was already settling. Record that pose as usual.
      if (immediate) {
        pending = false;
        hip.start = -Infinity;
        hip.decay = NO_DECAY;
        for (const joint of joints) joint.decay = NO_DECAY;
      } else if (pending) begin();
      const now = frameWas >= cue ? Infinity : time;
      list.forEach((j, i) => {
        const s = joints[i];
        const x = decayAt(s.decay, now - s.start);
        if (x !== 0) j.quaternion.premultiply(off.setFromAxisAngle(s.axis, x));
      });
      const x = decayAt(hip.decay, now - hip.start);
      if (x !== 0) f.body.position.addScaledVector(hip.axis, x);
      after?.();
      list.forEach((j, i) => {
        const s = joints[i];
        s.prev.copy(s.last);
        s.last.copy(j.quaternion);
      });
      hip.prev.copy(hip.last);
      hip.last.copy(f.body.position);
      [before, drawn] = [drawn, time];
    },
  };
}
