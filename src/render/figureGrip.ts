/** The people's hands (the investigator's are playerHands.ts). Hand detail is additive. Equipment and all game-space markers stay on the original wrists. */
import * as THREE from 'three';
import type { Figure } from './figures';
import type { FigureSkin } from './figureSkin';
import type { ModelBone } from './models/modelFormat';

type Rig = Omit<FigureSkin, 'mesh' | 'own'>;
const STRIDE = 17;

const fingers = ['index', 'middle', 'ring', 'little', 'thumb'];

export interface HandPose {
  rest: THREE.Vector3;
  contact: THREE.Vector3;
  turn: THREE.Quaternion;
  curl: number;
  point: number;
}
export type HandPoses = { R: HandPose; L: HandPose };

export function restHands(f: Figure) {
  const hands = f.skin?.hands;
  if (!hands) return;
  for (const hand of [hands.R, hands.L]) {
    hand.contact.copy(hand.rest);
    hand.turn.identity();
    hand.curl = -0.48;
    hand.point = 0;
  }
}

/** See tools/people/hands.py. Never apply a rig to the wrong generation of mesh weights. */
export function validGloves(extra: readonly ModelBone[], rig: Rig): boolean {
  if (extra.length !== STRIDE * 2) return false;
  let i = 0;
  const check = (name: string, parent: number) => {
    const joint = extra[i++];
    return joint.name === name && joint.parent === parent && joint.at.every(Number.isFinite);
  };
  for (const side of ['R', 'L']) {
    const palm = rig.bones.length + i + 1;
    if (
      !check('forearmRoll' + side, rig.names.indexOf('elbow' + side)) ||
      !check('palm' + side, rig.names.indexOf('hand' + side)) ||
      !check('thumbBase' + side, palm)
    )
      return false;
    for (const digit of fingers) {
      let parent = digit === 'thumb' ? palm + 1 : palm;
      for (let k = 0; k < (digit === 'thumb' ? 2 : 3); k++) {
        if (!check(digit + side + k, parent)) return false;
        parent = rig.bones.length + i - 1;
      }
    }
  }
  return true;
}

export function gloveRig(f: Figure, rig: Rig, extra: readonly ModelBone[], landmarks: number[][]): Rig {
  const bones = [...rig.bones],
    inverseBind = [...rig.inverseBind];
  const names = [...rig.names];
  names.splice(bones.length, 0, ...extra.map((b) => b.name));
  const blends = rig.blends.map((b) => ({ ...b, made: b.made?.map((i) => i + extra.length) }));
  const joints = extra.map(({ name, parent, at }) => {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.set(...at).applyMatrix4(inverseBind[parent]);
    bones[parent].add(bone);
    bones.push(bone);
    inverseBind.push(new THREE.Matrix4().makeTranslation(-at[0], -at[1], -at[2]));
    return bone;
  });
  const control = (side: number): HandPose => {
    const rest = new THREE.Vector3().fromArray(landmarks[side]).multiplyScalar(0.001);
    return { rest, contact: rest.clone(), turn: new THREE.Quaternion(), curl: -0.48, point: 0 };
  };
  const hands = { R: control(0), L: control(1) };
  const identity = new THREE.Quaternion();
  function apply(offset: number, sign: number, hand: HandPose, amount: number) {
    const forearm = joints[offset],
      palm = joints[offset + 1],
      thumb = joints[offset + 2];
    // The Studio fists are already curled. Relax the empty hand, flatten for paper
    // and bring the thumb across the fingertips around a narrow object.
    palm.quaternion.copy(hand.turn);
    thumb.rotation.set(-0.19 * amount, -sign * 0.16 * amount, 0.12 * sign * amount);
    for (let i = 0; i < 12; i++) {
      const joint = joints[offset + 3 + i];
      const point = Math.max(0, 1 - i / 3) * hand.point;
      const bend = amount * (0.87 + 0.04 * Math.floor(i / 3)) - point;
      joint.rotation.set(-[0.24, 0.29, 0.15][i % 3] * bend, sign * 0.08 * bend, sign * 0.06 * bend);
    }
    joints[offset + 15].rotation.x = 0.18 * amount;
    joints[offset + 16].rotation.x = 0.13 * amount;
    // Distribute pronation over the sleeve, independently of wrist flexion.
    const wrist = sign < 0 ? f.handR : f.handL;
    forearm.quaternion.copy(wrist.quaternion).multiply(palm.quaternion);
    forearm.quaternion.set(0, forearm.quaternion.y, 0, forearm.quaternion.w).normalize().slerp(identity, 0.52);
    forearm.updateMatrixWorld(true);
    palm.updateMatrixWorld(true);
  }
  const grip = () => {
    apply(0, -1, hands.R, hands.R.curl);
    apply(STRIDE, 1, hands.L, hands.L.curl);
  };
  grip();
  return { ...rig, names, bones, inverseBind, blends, grip, hands };
}
