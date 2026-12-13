/** Hand detail is additive. Equipment and all game-space markers stay on the original wrists. */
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
export function validGloves(extra: readonly ModelBone[], rig: Rig, player: boolean): boolean {
  if (extra.length !== STRIDE * 2 + (player ? 11 : 0)) return false;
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
  if (player) {
    if (!check('spine', rig.names.indexOf('torso'))) return false;
    for (const [k, side] of ['R', 'L'].entries()) {
      if (!check('clavicle' + side, rig.names.indexOf('torso'))) return false;
      for (const face of ['Front', 'Back']) {
        const name = 'coat' + face + side;
        if (!check(name, rig.names.indexOf('skirt' + k)) || !check(name + 'Hem', rig.bones.length + i - 1)) return false;
      }
    }
  }
  return true;
}

export function gloveRig(f: Figure, rig: Rig, extra: readonly ModelBone[], landmarks?: number[][]): Rig {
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
    const rest = new THREE.Vector3().fromArray(landmarks![side]).multiplyScalar(0.001);
    return { rest, contact: rest.clone(), turn: new THREE.Quaternion(), curl: -0.48, point: 0 };
  };
  const hands = landmarks ? { R: control(0), L: control(1) } : undefined;
  const props = Object.values(f.props ?? {});
  const identity = new THREE.Quaternion();
  function apply(offset: number, sign: number, hand: HandPose | undefined, amount: number) {
    const forearm = joints[offset],
      palm = joints[offset + 1],
      thumb = joints[offset + 2];
    if (hand) {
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
    } else {
      // The investigator starts with an open glove. Cup the palm before closing the
      // four chains. The book, reagent, flask and the cane have different widths.
      palm.rotation.set(0.065 * (1 - amount), sign * 0.085 * amount, sign * 0.035 * amount);
      thumb.rotation.set(0.21 * amount, sign * 0.12 * amount, 0);
      for (let i = 0; i < 12; i++) {
        const grip = amount * (0.96 + 0.015 * Math.floor(i / 3));
        joints[offset + 3 + i].rotation.y = -sign * grip * [1.23, 1.24, 0.79][i % 3];
      }
      joints[offset + 15].rotation.x = 0.65 * amount;
      joints[offset + 16].rotation.x = 0.47 * amount;
    }
    // Distribute pronation over the sleeve, independently of wrist flexion.
    const wrist = sign < 0 ? f.handR : f.handL;
    forearm.quaternion.copy(wrist.quaternion).multiply(palm.quaternion);
    forearm.quaternion.set(0, forearm.quaternion.y, 0, forearm.quaternion.w).normalize().slerp(identity, 0.52);
    forearm.updateMatrixWorld(true);
    palm.updateMatrixWorld(true);
  }
  const grip = () => {
    if (hands) {
      apply(0, -1, hands.R, hands.R.curl);
      apply(STRIDE, 1, hands.L, hands.L.curl);
    } else {
      const r = f.arms!.cane.visible ? 0.92 : 1;
      const l = f.props!.book.visible
        ? 0.47
        : f.gun?.visible || f.props!.powder.visible
          ? 0.81
          : f.props!.syringe.visible
            ? 1.04
            : props.some((m) => m.visible)
              ? 0.98
              : 0.36;
      apply(0, -1, undefined, r);
      const frame = f.skin?.release;
      const release =
        frame === undefined ? l : 0.98 - 0.86 * THREE.MathUtils.smoothstep(frame, -2, 2) + 0.24 * THREE.MathUtils.smoothstep(frame, 3, 12);
      apply(STRIDE, 1, undefined, release);
    }
  };
  grip();
  return { ...rig, names, bones, inverseBind, blends, grip, hands };
}
