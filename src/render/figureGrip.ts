/** Hand detail is additive. Equipment and all game-space markers stay on the original wrists. */
import * as THREE from 'three';
import { wrapAngle } from '../core/geom';
import { PLAYER_GRIP_ALONG } from '../data/player/playerIndex';
import { breathe } from './playerActing';
import { playerClip } from './playerClips';
import type { PoseInput } from './poses';
import type { Figure } from './figures';
import type { FigureSkin } from './figureSkin';
import type { ModelBone } from './models/modelFormat';

type Rig = Omit<FigureSkin, 'mesh' | 'own'>;
const STRIDE = 17;
const HANDLE = new THREE.Vector3(...PLAYER_GRIP_ALONG).normalize();
const motion = new WeakMap<Figure, PoseInput>();

/** Sample at pose time. Equipment visibility and the final wrist turns are available at skinning time. */
export function poseGloves(f: Figure, p: PoseInput): void {
  if (f.character !== 'player' || !f.skin) return;
  if (f.skin.fitted) motion.set(f, p);
  f.skin.helmTwist = undefined;
}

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
  if (extra.length !== STRIDE * 2 + (player ? 13 : 0)) return false;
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
    if (!check('scarf', rig.names.indexOf('torso')) || !check('hat', rig.names.indexOf('head'))) return false;
  }
  return true;
}

const { lerp, smoothstep } = THREE.MathUtils;

// Curl from index to little finger, then thumb opposition. The glove is one
// surface across the webs. Keep adjacent fingers close and the thumb/index
// turns on the same side of the dual-quaternion blend's half-turn.
type Curl = readonly [number, number, number, number, number];
const RELAXED: Curl = [0.24, 0.32, 0.39, 0.44, 0.25];
const SPREAD: Curl = [0.06, 0.09, 0.13, 0.17, 0.08];
const GRIPS: Record<string, Curl> = {
  gun: [0.04, 0.64, 0.77, 0.8, 0.78],
  book: [0.25, 0.28, 0.33, 0.42, 0.53],
  syringe: [0.88, 0.96, 0.98, 0.92, 0.7],
  laudanum: [0.73, 0.75, 0.81, 0.85, 0.82],
  powder: [0.68, 0.74, 0.8, 0.82, 0.75],
  match: [0.88, 0.93, 0.85, 0.77, 0.98],
  flask: [0.89, 0.94, 0.95, 0.93, 0.9],
  reins: [0.78, 0.87, 0.91, 0.92, 0.87],
};

function freeHand(p: PoseInput | undefined, i: number): number {
  const rest = RELAXED[i];
  if (!p) return rest;
  const { move, def, frame } = p;
  if (p.drop) return lerp(rest, SPREAD[i], smoothstep(p.drop.t, 0, 0.16));
  if (move && def) {
    // Brace through a tumble, open to balance a cut or recoil. Death
    // releases the tension once and holds, independent of render time.
    const t = frame - 0.3 * i;
    if (def.hold) return lerp(rest, SPREAD[i], smoothstep(t, 6, 42));
    const cue = def.hit?.window ?? def.parry ?? def.motion?.window;
    const reach = cue ? Math.max(4, cue[0]) : 6;
    const relax = cue?.[1] ?? (move === 'helm' ? def.frames - 20 : def.frames * 0.45);
    const weight = smoothstep(t, 0, reach) * (1 - smoothstep(t, relax, def.frames - 2));
    const brace = move === 'roll' || move === 'helm';
    return lerp(rest, brace ? GRIPS.reins[i] : SPREAD[i], weight);
  }
  const pace = smoothstep(p.speed, 0, 5);
  const flex = Math.sin(p.stride - 0.3 - 0.15 * i);
  const drift = Math.sin(breathe(p.time) - 0.21 * i);
  const carried = rest + lerp(0.042 * drift, 0.15 + 0.065 * flex, pace) + (p.guard ? 0.1 : 0);
  return lerp(carried, SPREAD[i], p.kneel ?? 0);
}

function offHand(p: PoseInput | undefined, item: string, release: number | undefined, i: number): number {
  const grasp = GRIPS[item];
  if (!grasp) return freeHand(p, i);
  let amount = grasp[i];
  if (!p?.def || !p.move || item === 'reins') return amount;
  const { frame, def } = p;
  if (def.shot && i === 0) {
    const age = frame - def.shot.frame;
    amount += 0.12 * smoothstep(age, -4, 0) * (1 - smoothstep(age, 2, 8));
  } else if (def.item !== undefined && i === 4) {
    const age = frame - def.item;
    amount += 0.16 * smoothstep(age, -6, 0) * (1 - smoothstep(age, 1, 7));
  }

  // The thumb lets go first. The fingers extend across the actual clip
  // marker and curl back in their own time after the prop has gone.
  const delay = i === 4 ? -0.5 : 0.3 * i;
  if (release !== undefined) {
    const t = release - delay;
    amount = lerp(amount, SPREAD[i], smoothstep(t, -2.35, 2.35));
    amount = lerp(amount, RELAXED[i], smoothstep(t, 3, 10));
  } else {
    amount = lerp(amount, RELAXED[i], smoothstep(frame, def.frames - 6, def.frames - 1));
  }
  return lerp(RELAXED[i], amount, smoothstep(frame - delay, 0, 4));
}

const BEND = [1.18, 1.24, 0.74];
const DOWN = new THREE.Vector3(0, -1, 0);
const PALM_YAW = -0.04;

// Measure the wrist around the forearm, choosing the winding in the palm's
// frame. At the wheel the right hand turns past -π before coming back.
function wristTwist(q: THREE.Quaternion, helm: boolean): number {
  const twist = wrapAngle(2 * Math.atan2(q.y, q.w) + PALM_YAW);
  return (helm && twist > Math.PI / 2 ? twist - 2 * Math.PI : twist) - PALM_YAW;
}

/** Capture the last wheel pose before the next action replaces it. Blend
 * the bend and the unwrapped twist separately so the hand and sleeve turn
 * back together, even when the new pose is a raised guard. */
export function releaseHelm(f: Figure) {
  const wrist = f.handR;
  const start = f.skin?.helmTwist ?? wristTwist(wrist.quaternion, true);
  const bend = wrist.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(DOWN, start));
  return (remaining: number) => {
    const target = wristTwist(wrist.quaternion, false);
    const twist = lerp(target, start, remaining);
    wrist.rotateY(-target);
    wrist.quaternion.slerp(bend, remaining);
    wrist.rotateY(twist);
    if (f.skin) f.skin.helmTwist = twist;
  };
}

function playerGrip(f: Figure, joints: THREE.Bone[], props: [string, THREE.Object3D][], weapons: THREE.Object3D[]) {
  const p = motion.get(f);
  const release = f.skin?.release;
  // The mesh disappears on the release frame. Keep the same grip profile
  // on both sides of that cue until the last fingertip has let go.
  const prop = release !== undefined && p?.move ? playerClip(p.move)?.props[0] : f.held?.props[0];
  const visible = f.gun?.visible ? 'gun' : props.find(([, m]) => m.visible)?.[0];
  const item = prop ?? visible ?? (weapons.some((m) => m.visible) ? '' : 'reins');
  const gun = item === 'gun' && p?.def ? smoothstep(p.frame, 0, 4) * (1 - smoothstep(p.frame, p.def.frames - 6, p.def.frames - 1)) : 0;
  const cue = p?.def?.hit?.window ?? p?.def?.parry;
  const squeeze = p && cue
    ? smoothstep(p.frame, 0, cue[0]) * (1 - smoothstep(p.frame, cue[1], p.def!.frames - 1))
    : p?.guard ? 0.5 : 0;
  const hold = f.arms!.cane.visible ? 0.89 : 0.94;
  for (let side = 0; side < 2; side++) {
    const o = side * STRIDE;
    const axis = side ? DOWN : HANDLE;
    const thumb = side ? offHand(p, item, release, 4) : hold + 0.045 * squeeze;
    const palm = joints[o + 1];
    // Rake the glove over the revolver's angled stock, bringing the
    // straighter index finger alongside the trigger guard.
    if (side) palm.rotation.set(lerp(0.16 * (1 - thumb), 0.66, gun), 0.08 * thumb * (1 - gun), 0.035 * thumb * (1 - gun));
    else palm.rotation.set(0, PALM_YAW, 0);
    joints[o + 2].quaternion.setFromAxisAngle(axis, 0.15 * thumb);
    joints[o + 2].rotateX(0.21 * thumb);
    joints[o + 15].rotation.x = 0.65 * thumb;
    joints[o + 16].rotation.x = 0.47 * thumb;
    for (let i = 0; i < 4; i++) {
      const curl = side ? offHand(p, item, release, i) : hold - 0.07 + 0.031 * i + 0.035 * squeeze;
      for (let k = 0; k < 3; k++) {
        const joint = joints[o + 3 + 3 * i + k];
        joint.quaternion.setFromAxisAngle(axis, curl * BEND[k]);
        if (side && k === 0) {
          const spread = (i - 1.45) * 0.072 * (1 - curl);
          joint.rotateX(i === 0 ? lerp(spread, 0.24, gun) : spread);
        }
      }
    }
    const forearm = joints[o];
    // The sleeve shares the twist, never the flexion.
    let twist: number;
    if (side) {
      const { y, w } = forearm.quaternion.copy(f.handL.quaternion).multiply(palm.quaternion);
      twist = Math.atan2(2 * y * w, w * w - y * y);
    } else {
      twist = (f.skin?.helmTwist ?? wristTwist(f.handR.quaternion, p?.move === 'helm')) + PALM_YAW;
    }
    forearm.rotation.set(0, 0.48 * twist, 0);
    forearm.updateMatrixWorld(true);
    palm.updateMatrixWorld(true);
  }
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
  const props = Object.entries(f.props ?? {});
  const weapons = Object.values(f.arms ?? {});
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
    if (hands) {
      apply(0, -1, hands.R, hands.R.curl);
      apply(STRIDE, 1, hands.L, hands.L.curl);
    } else playerGrip(f, joints, props, weapons);
  };
  grip();
  return { ...rig, names, bones, inverseBind, blends, grip, hands };
}
