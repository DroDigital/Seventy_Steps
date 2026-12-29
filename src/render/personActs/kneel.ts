/**
 * Legs that are not stood on (render/personActs): a knee on the ground with the shin laid back behind it, and a leg brought through any place its ankle and
 * its knee pass on the way down and up. In the figure's own frame, as limbs.ts. Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import { armTo, clamp, inFigure, mix, ramp, V, type Side } from './limbs';
import { turnJoint, type Take } from './takes';

const DOWN = V(0, -1, 0);

/** The way that carries (y down, z) to (`down`, as near as can be to `ahead`). */
function facing(down: THREE.Vector3, ahead: THREE.Vector3): THREE.Quaternion {
  const y = down.clone().normalize().negate();
  const z = ahead.clone().addScaledVector(y, -ahead.dot(y));
  if (z.lengthSq() < 1e-6) z.set(0, 1, 0).addScaledVector(y, -y.y);
  z.normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z));
}

const joints = (f: Figure, side: Side): [THREE.Object3D, THREE.Object3D, THREE.Object3D] => (side === 'R' ? [f.legR, f.kneeR, f.footR] : [f.legL, f.kneeL, f.footL]);

/** The hip joint of a side, in the figure's frame. */
export const hipOf = (f: Figure, side: Side): THREE.Vector3 => joints(f, side)[0].position.clone().applyQuaternion(f.body.quaternion).add(f.body.position);

/** Sets thigh and shin along their ways (in the figure's frame), the knee's front toward `front`, and the foot turned by `yaw` with its toes down by `pitch`. */
function lay(f: Figure, side: Side, thigh: THREE.Vector3, shin: THREE.Vector3, front: THREE.Vector3, yaw: number, pitch: number): void {
  const [leg, knee, foot] = joints(f, side);
  const pelvis = f.body.quaternion.clone().invert();
  leg.quaternion.copy(facing(thigh.clone().applyQuaternion(pelvis), front.clone().applyQuaternion(pelvis)));
  const held = f.body.quaternion.clone().multiply(leg.quaternion);
  knee.quaternion.setFromUnitVectors(DOWN, shin.clone().normalize().applyQuaternion(held.clone().invert()));
  held.multiply(knee.quaternion);
  foot.quaternion.copy(held.invert()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')));
}

/** A leg through its ankle, the knee as near as it can be to `toward`. */
export function legVia(f: Figure, side: Side, ankle: THREE.Vector3, toward: THREE.Vector3, yaw: number, pitch: number): void {
  const [upper, shank] = [f.thigh, f.shin - f.ankle];
  const hip = hipOf(f, side);
  const axis = ankle.clone().sub(hip);
  const d = clamp(axis.length(), Math.abs(upper - shank) + 0.03, upper + shank - 0.002);
  axis.normalize();
  const pole = toward.clone().sub(hip);
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  const along = (upper * upper + d * d - shank * shank) / (2 * d);
  const thigh = axis.clone().multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, upper * upper - along * along)));
  const shin = axis.multiplyScalar(d).sub(thigh);
  lay(f, side, thigh, shin, pole, yaw, pitch);
}

/** How high the hips are over a knee that is `ahead` metres before them, the thigh being as long as it is. */
export const overKnee = (f: Figure, ahead: number): number => Math.sqrt(Math.max(0.0004, f.thigh * f.thigh - ahead * ahead));

/** A leg that kneels: its thigh goes down to `knee`, its shin back along the ground toward `ankle`; the toes are tucked under by `pitch`. */
export function kneelTo(f: Figure, side: Side, knee: THREE.Vector3, ankle: THREE.Vector3, yaw: number, pitch: number): void {
  const thigh = knee.clone().sub(hipOf(f, side));
  const at = hipOf(f, side).addScaledVector(thigh.clone().normalize(), f.thigh);
  const shin = ankle.clone().sub(at);
  const front = V(Math.sin(yaw), 0.02, Math.cos(yaw)).addScaledVector(shin.clone().normalize(), -0.2);
  lay(f, side, thigh, shin, front, yaw, pitch);
}

/** How far a foot is bent down that lies on its back behind a kneeling body. */
export const LAID = 2.75;

/**
 * The whole body as somebody recorded had it `t` seconds into going down (or coming up, the take played backward). `bend`: how much of the bowing of the chest is kept.
 * `stays`: the balls of both feet stay where they stood until the knees have the weight (a recording lets them creep).
 */
export function asTaken(f: Figure, take: Take, t: number, bend = 1, stays = false): void {
  const [h, lean, chest, head] = [take.at('hips', t), take.at('lean', t), take.at('chest', t), take.at('head', t)];
  const low = 1 - ramp(h[1], 0.42, 0.62); // the flesh between a knee and the ground, which the recorded bones do not have
  f.body.position.set(h[0], h[1] + mix(0.03, 0.055, low), h[2]);
  turnJoint(f.body, lean[0], lean[1], lean[2]);
  turnJoint(f.torso, chest[0] * bend, chest[1], chest[2]);
  turnJoint(f.head, head[0], head[1], head[2]);
  const stood = take.at('hips', 0)[1];
  const upright = ramp(h[1], stood - 0.1, stood - 0.015);
  const long = f.thigh + f.shin - f.ankle - 0.004;
  for (const side of ['R', 'L'] as const) { // (no higher than the legs are long)
    const [hip, a] = [hipOf(f, side), take.at(`ankle${side}`, t)];
    const flat = Math.min(0.98 * long, Math.hypot(hip.x - a[0], hip.z - a[2]));
    f.body.position.y -= Math.max(0, hip.y - Math.max(f.ankle, a[1]) - Math.sqrt(long * long - flat * flat));
  }
  for (const side of ['R', 'L'] as const) {
    const [a, k] = [take.at(`ankle${side}`, t), take.at(`knee${side}`, t)];
    const ankle = V(a[0], Math.max(f.ankle, a[1]), a[2]);
    const yaw = side === 'R' ? -0.12 : 0.12;
    const bears = ramp(k[1], 0.05, 0.24) * (stays ? 1 : 1 - ramp(a[1] - f.ankle, 0.012, 0.08)); // (and one that is lifted is not skimmed over the ground)
    if (bears > 0) {
      const first = take.at(`ankle${side}`, 0);
      const up = Math.min(ankle.y, f.ankle + 0.115);
      const on = 0.13 * (1 - Math.sqrt(1 - ((up - f.ankle) / 0.13) ** 2)); // the ankle comes ahead over the ball as the heel is lifted
      ankle.lerp(V(first[0] + Math.sin(yaw) * on, up, first[2] + Math.cos(yaw) * on), bears);
    }
    const heel = Math.asin(clamp((ankle.y - f.ankle) / 0.13, 0, 0.95)); // on the ball of the foot, or with the toes tucked under
    const flat = (1 - ramp(k[1], 0.06, 0.2)) * (1 - ramp(a[1], 0.12, 0.2)); // or the foot is laid back, its sole up
    const tucked = mix(heel, LAID, flat);
    ankle.y = Math.max(ankle.y, 0.055 + 0.12 * Math.sin(tucked) * flat);
    const knee = V(k[0], Math.max(0.055, k[1] + 0.055 * (1 - ramp(k[1], 0.1, 0.4))), k[2]);
    knee.lerp(hipOf(f, side).add(V(Math.sin(yaw), 0.15, Math.cos(yaw))), upright); // on two straight legs the knees look where the toes do, as limbs.ts has them
    legVia(f, side, ankle, knee, yaw, tucked);
  }
}

/** The arms as the recorded one had them, `t` seconds into the take: from the shoulder, in the chest's own frame. The hands hang on as the forearms go, open.
 * (No pace is set on them, for somebody did go so fast. And an arm has one memory of how it was: where two ways of holding it are played over each other, neither may be held
 * to a pace against it, or each is held to the other's, and the arm goes off at a bound when one of them ends.) */
export function armsAsTaken(f: Figure, take: Take, t: number): void {
  for (const side of ['R', 'L'] as const) {
    const [w, e] = [take.at(`wrist${side}`, t), take.at(`elbow${side}`, t)];
    const shoulder = (side === 'R' ? f.armR : f.armL).position;
    const wrist = V(...w);
    const elbow = V(...e);
    const fore = wrist.clone().multiplyScalar(0.5).sub(elbow).normalize();
    const at = shoulder.clone().add(wrist).addScaledVector(fore, 0.09);
    const x = side === 'R' ? 1 : -1;
    armTo(f, side, {
      at: inFigure(f, f.torso, at),
      fingers: inFigure(f, f.torso, fore, true),
      palm: inFigure(f, f.torso, V(x, -0.15, -0.35), true),
      elbow: inFigure(f, f.torso, elbow.lengthSq() > 1e-5 ? elbow : V(-x * 0.3, 0, -1), true),
    });
  }
}
