/**
 * The investigator posed from his clips (round 81, playerClips.ts): the carried gaits (idle, walk, run and sprint, blended by ground speed as gait.ts blends its own, their
 * phase the stride's), the guard's arms over them, and a clip for each move he makes, made for the weapon in his hand where the weapon changes it. Anything without a clip
 * is posed by hand (poses.ts), as the people and the creatures are. Poses are cut from his figure's joints, so these set the same ones.
 */

import * as THREE from 'three';
import type { MoveDef } from '../data/moves';
import { PLAYER_CARRY } from '../data/player/playerIndex';
import type { Figure } from './figures';
import { breathe, carryArms, balance, overlap } from './playerActing';
import { blendAt } from './gait';
import { poseJoints } from './poseBlend';
import { applyPose, clipTime, mixPose, newPose, playerClip, sampleClip, type Clip, type ClipPose } from './playerClips';

/** What the move needs shown in his hands: the sword-cane's blade, and what the off-hand holds (the groups of his figure: flask, laudanum, syringe, powder, match, book). */
export interface Held {
  drawn: boolean;
  props: readonly string[];
}

const UPPER = [1, 2, 3, 4, 5, 6, 7, 8]; // torso, head, and the arms: the joints of PLAYER_JOINTS a guard or a swallow sets while the legs walk on
const [A, B, C, D, E] = [newPose(), newPose(), newPose(), newPose(), newPose()];
const SPECIFIC = /^(light|heavy)\d|^parry$|^guard$/;

export interface PlayerInput {
  move: string | null;
  def: MoveDef | undefined;
  frame: number;
  speed: number;
  stride: number; // radians
  guard: boolean;
  time: number;
  weapon: string;
  travelX?: number;
  travelZ?: number;
  rollYaw?: number; // the roll's direction relative to his facing (locked on, he rolls aside or back without turning)
}

const UP = new THREE.Vector3(0, 1, 0);
const TURN = new THREE.Quaternion();
const QA = new THREE.Quaternion();
const QB = new THREE.Quaternion();
/** legR through both coat panels in PLAYER_JOINTS (the lantern, after them, is left to the walk). */
const LEGS_FROM = 9;
const LEGS_TO = 17;

/** The whole figure turned about the vertical through the root, as the hand-posed roll turns it by `rollYaw`: a clip's roll is made forward. */
function turnAbout(f: Figure, yaw: number): void {
  f.body.quaternion.premultiply(TURN.setFromAxisAngle(UP, yaw));
  f.body.position.applyAxisAngle(UP, yaw);
}

/** The id of the clip a move is made as: by weapon for a blow, a parry or a guard, else by its own name, but for a door's bar, which is worked as a lamp is lit. */
export const idOf = (weapon: string, move: string): string => (SPECIFIC.test(move) ? `${weapon}.${move}` : move === 'unbar' ? 'kindle' : move);

/** The gaits at this speed and stride, written into `out`; false if the clips are not there. */
function carried(p: PlayerInput, out: ClipPose): boolean {
  const [idle, walk, run, sprint] = ['idle', 'walk', 'run', 'sprint'].map((id) => playerClip(id));
  if (!idle || !walk || !run || !sprint) return false;
  const w = blendAt(p.speed);
  const phase = (((p.stride / (2 * Math.PI)) % 1) + 1) % 1;
  // This loop contains three breaths. Play them at rest cadence, allowing
  // a slightly quicker inhale than exhale.
  sampleClip(idle, breathe(p.time) * idle.n / (6 * Math.PI), A);
  if (w.stride > 0.001) {
    sampleClip(walk, phase * walk.n, B);
    sampleClip(run, phase * run.n, C);
    mixPose(B, C, w.run);
    if (w.sprint > 0.001) mixPose(B, sampleClip(sprint, phase * sprint.n, D), w.sprint);
    // At low speeds travel() blends from rest into its leg solve. Mixing
    // the baked walk's deep crouch into that starting pose doubles the dip.
    // Eased out as the stride grows, so the legs and coat panels never pop to
    // the walk's pose at full stride.
    if (w.stride < 1) {
      const rest = 1 - w.stride;
      for (let i = 0; i < 2; i++) B.body[i] += (A.body[i] - B.body[i]) * rest;
      for (let j = LEGS_FROM; j < LEGS_TO; j++) {
        QA.fromArray(B.q, j * 4);
        QB.fromArray(A.q, j * 4);
        QA.slerp(QB, rest).toArray(B.q, j * 4);
      }
    }
    // Carry the weight of the equipped weapon from the resting arms.
    // The guard and walking item overlays replace these joints below.
    if (!p.guard && !p.move) carryArms(B, p, w);
    mixPose(A, B, w.stride, out);
  } else (out.q.set(A.q), out.body.set(A.body));
  return true;
}

/** Joints `which` of `from` onto `into`. */
function overlay(into: ClipPose, from: ClipPose, which: readonly number[]): void {
  for (const j of which) into.q.set(from.q.subarray(j * 4, j * 4 + 4), j * 4);
}

const held = (f: Figure, h: Held): void => {
  f.held = h;
};

/** The figure standing, walking or running, the guard's arms up if it is raised. Sets the pose and returns true, or returns false (no clips). */
export function playerStride(f: Figure, p: PlayerInput): boolean {
  if (!carried(p, A)) return false;
  const g = p.guard ? playerClip(`${p.weapon}.guard`) : undefined;
  if (g) overlay(A, sampleClip(g, p.time * 60, B), UPPER);
  applyPose(f, A);
  balance(f, p, !!g);
  if (!g) f.handR.rotateX((PLAYER_CARRY[p.weapon] ?? 0) * (1 - blendAt(p.speed).stride));
  held(f, { drawn: !!g?.drawn, props: [] }); // the guard clip keeps the cane intact
  return true;
}

// Keep the label in the palm through the whole swallow. Correct the small
// reach error using the clip's elbow plane, preserving both segment lengths
// and the wrist's orientation in the chest frame.
function presentBottle(f: Figure, t: number) {
  const bottle = f.props!.laudanum;
  const palm = new THREE.Vector3(0, -0.055, 0.035);
  const weight = THREE.MathUtils.smoothstep(t, 6, 10) * (1 - THREE.MathUtils.smoothstep(t, 28, 32));
  bottle.rotation.set(0.79, 0, 0);
  if (weight > 0) {
    const upper = f.armL, elbow = f.elbowL, wrist = f.handL;
    const a = elbow.position.clone().applyQuaternion(upper.quaternion);
    const fore = upper.quaternion.clone().multiply(elbow.quaternion);
    const b = wrist.position.clone().applyQuaternion(fore);
    const hand = fore.clone().multiply(wrist.quaternion);
    const target = a.clone().add(b);
    const lip = new THREE.Vector3(0, 0.13, 0.09).applyQuaternion(f.head.quaternion).add(f.head.position);
    const axis = lip.sub(upper.position).sub(target).sub(palm.clone().applyQuaternion(hand));
    const error = axis.length() - 0.115;
    target.addScaledVector(axis.normalize(), weight * error);
    const turn = new THREE.Quaternion().setFromUnitVectors(UP, axis.applyQuaternion(hand.clone().invert()));
    bottle.quaternion.slerp(turn, weight);

    const d = THREE.MathUtils.clamp(target.length(), 0.035, a.length() + b.length() - 0.001);
    const along = (a.lengthSq() + d * d - b.lengthSq()) / (2 * d);
    target.normalize();
    const pole = a.clone().addScaledVector(target, -a.dot(target)).normalize();
    const next = pole.multiplyScalar(Math.sqrt(Math.max(0, a.lengthSq() - along * along))).addScaledVector(target, along);
    const lower = target.multiplyScalar(d).sub(next);
    upper.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(a.normalize(), next.normalize()));
    fore.premultiply(new THREE.Quaternion().setFromUnitVectors(b.normalize(), lower.normalize()));
    elbow.quaternion.copy(upper.quaternion).invert().multiply(fore);
    wrist.quaternion.copy(fore).invert().multiply(hand);
  }
  bottle.position.copy(palm).sub(new THREE.Vector3(0, -0.145, 0.02).applyQuaternion(bottle.quaternion));
}

/** Only change the luminous mesh. Effects and the camera read the original marker. */
export function poseFlash(f: Figure, age: number): void {
  if (!f.flash) return;
  f.flash.visible = age >= 0 && age < 2;
  const light = f.flash.children[0];
  const fade = THREE.MathUtils.clamp(age / 1.65, 0, 1);
  const length = 1 - 0.73 * fade;
  light.scale.set(1 - 0.46 * fade, length, 1 - 0.46 * fade);
  light.rotation.y = 0.58 * fade;
  light.position.y = 0.021 * (1 - length);
}

const landing: THREE.Quaternion[] = [];
const landingHip = new THREE.Vector3();

/** The second boot lands on frame 31. Release the weapon arm before the
 * last aiming keys reverse direction, then let the trailing boot finish
 * its step. Meet the current breath and weapon carry as he stands up. */
function recoverRoll(f: Figure, p: PlayerInput, t: number, end: number): number {
  const turn = 1 - THREE.MathUtils.smoothstep(t, 31, end);
  if (t <= 31) return turn;
  const joints = poseJoints(f);
  landingHip.copy(f.body.position);
  joints.forEach((j, i) => (landing[i] ??= new THREE.Quaternion()).copy(j.quaternion));
  playerStride(f, { ...p, move: null, def: undefined, guard: false, speed: 0 });
  const arm = 1 - THREE.MathUtils.smoothstep(t, 31, 42);
  const rise = 1 - THREE.MathUtils.smoothstep(t, 35, end);
  joints.forEach((j, i) => {
    const weapon = j === f.armR || j === f.elbowR || j === f.handR;
    j.quaternion.slerp(landing[i], weapon ? arm : rise);
  });
  f.body.position.lerp(landingHip, rise);
  return turn;
}

/** The figure in the middle of a move, from its clip. Returns false if there is none. */
export function playerMove(f: Figure, p: PlayerInput): boolean {
  if (!p.move || !p.def) return false;
  const clip: Clip | undefined = playerClip(idOf(p.weapon, p.move));
  if (!clip) return false;
  const t = clipTime(clip, p.def, p.frame);
  sampleClip(clip, t, E);
  if (p.def.walk && carried(p, A)) {
    overlay(A, E, UPPER); // a swallow, a shot of Reagent, a reload: the legs walk on
    applyPose(f, A);
    balance(f, p, true);
  } else applyPose(f, E);
  overlap(f, clip, t);
  const turn = clip.id === 'roll' ? recoverRoll(f, p, t, clip.frames - 1) : 1;
  if (p.rollYaw && p.def.motion?.dir === 'input') turnAbout(f, p.rollYaw * turn);
  const until = p.move === 'unbar' ? -Infinity : clip.marks.props ?? Infinity; // what the hand holds goes at this frame (a flask, once thrown); no match for a door's bar
  held(f, { drawn: clip.drawn, props: t < until ? clip.props : [] });
  if (f.skin?.fitted && Number.isFinite(until)) f.skin.release = t - until;
  if (clip.props.includes('laudanum')) presentBottle(f, t);
  if (p.def.shot) poseFlash(f, p.frame - p.def.shot.frame);
  return true;
}
