/** Movement layered over the investigator's authored clips. Sample in clip
 * time so that scrubbing, hit stop and different display rates agree. */
import * as THREE from 'three';
import { blinkAt } from './figureBlink';
import { PLAYER_CARRY, PLAYER_WALK_TIP } from '../data/player/playerIndex';
import type { Figure } from './figures';
import { blendAt } from './gait';
import { sampleClip, newPose, type Clip, type ClipPose } from './playerClips';
import type { PlayerInput } from './playerPose';
import type { PoseInput } from './poses';

const { smoothstep, lerp } = THREE.MathUtils;

const glance = (t: number) => Math.sin(t * 0.67) * smoothstep(Math.cos(t * 1.19 + 1.4), 0.51, 0.96);

/** The eyes lead the turn of the head. Pull the gaze down to the book,
 * cylinder or wick during close work. Offsets in bind-space metres. */
export function playerGaze(p: PoseInput, gaze: THREE.Vector2) {
  if (p.move && p.def) {
    const near = p.move === 'chant' || p.move === 'reload' || p.move === 'kindle';
    const weight = smoothstep(p.frame, 0, 7) * (1 - smoothstep(p.frame, p.def.frames - 8, p.def.frames - 1));
    return gaze.set(0, near ? -0.003 * weight : 0);
  }
  const still = p.guard ? 0 : 1 - blendAt(p.speed).stride;
  return gaze.set(0.004 * still * glance(p.time + 0.15), -0.003 * (p.kneel ?? 0));
}

export function playerBlink(p: PoseInput): number {
  const { frame, move } = p;
  if (move === 'death') return smoothstep(frame, 13, 26);
  if (!move) return blinkAt(p.time, 17);
  let reflex = 0;
  if (p.def?.shot) reflex = frame - p.def.shot.frame;
  else if (p.def?.use === 'reagent') reflex = frame - (p.def.item ?? 0);
  else if (move === 'stagger' || move === 'parried' || move === 'guardBreak') reflex = frame;
  else if (move === 'roll') reflex = frame - 9;
  else return blinkAt(frame / 60, 17);
  return smoothstep(reflex, 0, 3) * (1 - smoothstep(reflex, 4, 10));
}

/** One phase for breathing in the clip, the collar and the idle hands. */
export function breathe(time: number): number {
  const phase = 1.64 * time + 0.18 * Math.sin(0.63 * time);
  return phase + 0.17 * Math.sin(phase);
}

const angles = new THREE.Euler(0, 0, 0, 'YXZ');
const q = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);

/** The free arm travels opposite the forward foot. Elbows close early on
 * the upswing, wrists a little later. Keep the carrying elbow closer to the
 * ribs, with the point moving through an arc instead of locking it plumb. */
export function carryArms(out: ClipPose, p: PlayerInput, w: ReturnType<typeof blendAt>) {
  const write = (joint: number, x: number, y = 0, z = 0) =>
    q.setFromEuler(angles.set(x, y, z)).toArray(out.q, 4 * joint);
  const { run, sprint } = w;
  const phase = p.stride;
  const side = p.travelX ?? 0, forward = p.travelZ ?? 1;
  const lateral = Math.abs(side);
  const drive = forward * (forward < 0 ? 0.67 : 1);
  const reach = drive * Math.cos(phase - 0.11) + 0.17 * side;
  const swing = drive * Math.cos(phase - 0.34);
  const lag = drive * Math.sin(phase - 0.43);
  const brace = side * Math.sin(phase - 0.21);
  const carry = PLAYER_CARRY[p.weapon] ?? 0;
  const tip = PLAYER_WALK_TIP[p.weapon] ?? 0;
  // A heavier weapon is steadied against a smaller shoulder swing.
  const lever = p.weapon === 'axe' ? 0.77 : p.weapon === 'razor' ? 1.24 : 1;
  const arm = (0.20 + 0.11 * run + 0.04 * sprint) * reach * lever + 0.11 * run;
  const bend = 0.37 + 0.51 * run + 0.11 * sprint - 0.11 * swing + 0.12 * lateral;
  const wrist = lerp(0.45 + carry + tip, 0.35 + carry * 0.51, run) - 0.19 * swing - 0.052 * lag;
  write(3, arm, 0.046 * lag, -0.126 - 0.083 * lateral + 0.026 * swing + 0.089 * brace);
  write(4, -bend - 0.082 * brace);
  write(5, 0.83 * Math.tanh(wrist / 0.83), 0.053 * swing, 0.05 * lag);
  // Let the free hand cross toward the centre line on the forward swing.
  // A side step opens the elbows for balance with little fore/aft pumping.
  write(6, -(0.36 + 0.26 * run + 0.12 * sprint) * reach + 0.095 * run,
    -0.12 * run - 0.095 * swing, 0.136 + 0.095 * lateral - 0.059 * swing + 0.11 * brace);
  write(7, -(0.40 + 0.82 * run + 0.13 * sprint + 0.24 * lateral + 0.16 * swing - 0.11 * lag - 0.13 * brace));
  write(8, 0.055 + 0.15 * lag, 0.065 * swing, 0.077 * lag - 0.06 + 0.12 * brace);
}

/** Change the pelvis lead with the direction of travel before the leg solve.
 * Keep the gaze steady. Arms occupied with a guard or a bottle are carried
 * by a chest that absorbs most of the pelvis's turn. */
export function balance(f: Figure, p: PlayerInput, occupied: boolean) {
  const { stride, run, sprint } = blendAt(p.speed);
  const side = p.travelX ?? 0, forward = p.travelZ ?? 1;
  const drive = forward * (forward < 0 ? 0.67 : 1);
  const lead = (0.087 + 0.035 * (run + sprint)) * Math.cos(p.stride) * stride;
  const redirect = lead * (drive - 1) + 0.12 * side * stride;
  f.body.quaternion.premultiply(q.setFromAxisAngle(up, redirect));
  // Stand with the weapon-side boot half a foot ahead of its mate.
  // Counter-rotate at the ankles to keep both soles flat. The foot solver
  // takes over as soon as the stride starts.
  const still = 1 - stride;
  if (still > 0) {
    f.legR.rotateX(-0.098 * still);
    f.footR.rotateX(0.098 * still);
    f.legL.rotateX(0.066 * still);
    f.footL.rotateX(-0.066 * still);
    f.skirt[0].rotateX(-0.067 * still);
    f.skirt[1].rotateX(0.044 * still);
  }
  if (occupied) {
    f.torso.quaternion.premultiply(q.setFromAxisAngle(up, -0.81 * (lead + redirect)));
    const give = 0.029 * stride * Math.sin(p.stride - 0.32);
    f.torso.rotateZ(give);
    f.head.rotateZ(-give);
    if (p.guard && !p.move) {
      f.elbowL.rotateX(0.074 * Math.sin(breathe(p.time) - 0.36) + 1.55 * give);
      f.handL.rotateZ(0.069 * Math.sin(breathe(p.time) - 0.8));
    }
    return;
  }
  const pitch = (Math.min(0, forward) * (0.06 + run * 0.15) - Math.abs(side) * run * 0.08) * stride;
  const roll = -0.078 * side * stride;
  const counter = lead * (1 - drive);
  f.torso.quaternion.premultiply(q.setFromAxisAngle(up, counter - redirect));
  f.torso.rotateX(pitch);
  f.torso.rotateZ(roll);
  f.head.rotateY(-counter + 0.065 * side * stride);
  f.head.rotateX(-pitch * 0.86);
  f.head.rotateZ(-roll * 0.82);
  // In repose his attention shifts before his shoulders follow. Small,
  // infrequent glances break the repeated side-to-side breathing loop.
  const t = p.time;
  const look = glance(t);
  const breath = Math.sin(breathe(t));
  // Lead with the loaded shoulder and let it hang lower. The free forearm
  // folds in front of the hip, lifting a little as he turns to listen.
  const shift = Math.sin(breathe(t) / 3);
  const attention = Math.abs(glance(t - 0.18));
  const leadShoulder = still * (0.13 + 0.039 * shift + 0.045 * glance(t - 0.18));
  f.torso.rotateY(leadShoulder);
  f.torso.rotateX(0.04 * still);
  f.torso.rotateZ(still * (0.04 + 0.023 * shift));
  f.head.rotateY(0.18 * look * still - leadShoulder * 0.86);
  f.head.rotateZ(still * (0.024 * look + 0.013 * breath - 0.03));
  f.armR.rotateX(still * (0.094 - 0.028 * shift));
  f.armR.rotateZ(-0.047 * still);
  f.elbowR.rotateX(still * (-0.157 + 0.04 * breath));
  f.handR.rotateY(-0.15 * still);
  f.armL.rotateZ(still * (0.06 + 0.024 * breath));
  f.armL.rotateY(-0.45 * still);
  f.armL.rotateX(0.075 * still);
  f.elbowL.rotateX(-still * (0.39 + 0.19 * attention + 0.062 * Math.sin(breathe(t) - 0.35)));
  f.handL.rotateZ(still * (0.045 * look - 0.042 * breath - 0.14));
}

const past = newPose(), next = newPose();
const source = new THREE.Quaternion();
const delta = new THREE.Quaternion();
const zero = new THREE.Quaternion();

/** Lead or trail a joint along its own arc by at most `limit` radians. */
function follow(joint: THREE.Object3D, track: number, ref: ClipPose, fraction: number, limit: number) {
  source.fromArray(ref.q, 4 * track).normalize();
  const angle = joint.quaternion.angleTo(source);
  const amount = Math.min(fraction, limit / Math.max(1e-6, angle));
  joint.quaternion.slerp(source, amount);
}

/** Offset the distal joints according to the incoming motion, without
 * retiming root travel or a contact. A clip has no dependence on the last
 * rendered frame, even when interrupted or played with a different weapon. */
export function overlap(f: Figure, clip: Clip, t: number) {
  const { id, marks } = clip;
  const weight = smoothstep(t, 0, 3) * (1 - smoothstep(t, clip.n - 6, clip.n - 1));
  if (!weight) return;
  const impact = id === 'stagger' || id === 'parried' || id === 'guardBreak' || id === 'death';
  const attack = marks.hit0 !== undefined || marks.parry0 !== undefined;
  const dodge = id === 'roll' || id === 'backstep';
  const delay = id.startsWith('axe.') ? 3.4 : id.startsWith('razor.') ? 1.65 : 2.6;
  sampleClip(clip, t - delay, past);
  sampleClip(clip, t + 2, next);
  // Look ahead of a deliberate change in direction. In a recoil the head
  // is carried back after the trunk. Keep mouth and neck contacts fixed.
  if (id !== 'drink' && id !== 'inject') {
    follow(f.head, 2, impact ? past : next, weight * (impact ? 0.53 : 0.54), 0.14);
  }
  if (attack || dodge || impact) {
    // Let the balancing arm sweep through after the shoulders reverse.
    // The wrist is a static channel in most of these clips. Derive its
    // give from the earlier forearm direction in the shoulder frame.
    delta.fromArray(past.q, 6 * 4).multiply(q.fromArray(past.q, 7 * 4));
    source.multiplyQuaternions(f.armL.quaternion, f.elbowL.quaternion).invert();
    delta.premultiply(source).normalize();
    const angle = delta.angleTo(zero);
    f.handL.quaternion.premultiply(q.identity().slerp(delta, weight * Math.min(0.42, 0.23 / Math.max(angle, 1e-6))));
    follow(f.armL, 6, past, weight * 0.23, 0.105);
    follow(f.elbowL, 7, past, weight * 0.47, 0.16);
  }
  if (attack) {
    // Let the shoulders drive the wind-up. The weapon arm catches up
    // before contact, then folds on recovery after the active window.
    const start = marks.hit0 ?? marks.parry0, end = marks.hit1 ?? marks.parry1;
    const free = weight * (1 - smoothstep(t, start - 4, start) + smoothstep(t, end, end + 4));
    follow(f.armR, 3, past, 0.17 * free, 0.07);
    follow(f.elbowR, 4, past, 0.26 * free, 0.09);
  } else if (id !== 'helm') {
    // The carrying arm absorbs the toss, revolver recoil and the rise of
    // the other hand. Keep held props, lamp and muzzle in their own tracks.
    follow(f.elbowR, 4, past, 0.22 * weight, 0.085);
    follow(f.handR, 5, past, 0.25 * weight, 0.12);
  }
}
