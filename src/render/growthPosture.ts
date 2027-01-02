/**
 * How the growth has bent the investigator (docs/OUTSIDENESS.md 7.1). From the fourth step on "the spine takes part": his left shoulder four
 * centimetres lower, his head a little toward it, his left foot turned out, and a drag in his walk of a tenth of a second. At the last step
 * his left arm hangs: it is they that hold the lantern. And twice he does something about it himself: he looks to his sleeve as the first
 * comes, and in one talk out of four he does up his coat.
 * His clips are not touched: this is laid over the pose they have made, before it is eased and before his legs are solved (poseBlend.ts,
 * playerFooting.ts). His ribs are bent and not his arms, so both his hands stay on whatever they hold together. The left boot is seen a tenth of a
 * second late, where it truly was in the world then: so it is late, and does not slide. Render only.
 */

import * as THREE from 'three';
import type { Figure } from './figures';
import type { Noticed } from './limbStirs';
import type { Footing } from './playerFooting';
import { BALL, BOOT, copyLeg, newBody, type LegPose } from './playerRig';

export const STOOP = {
  shoulder: 0.15, // radians his ribs lean to his left: the shoulder is 0.27 m out, and so four centimetres down
  back: 0.05, // ...and his back forward
  head: [0.07, 0.12, 0.14], // his head bent forward, turned and leant toward it
  foot: 0.42, // radians his left foot is turned out
  drag: 0.1, // seconds
  hurry: 0.55, // the share of that he has at a run
  low: 0.6, // the share of its lift the boot keeps: he does not pick it up as he should
  stretch: 0.012, // metres the late boot may be beyond his leg: his heel comes up for that much
  sink: 0.03, // radians he goes down on that side as he puts his weight on it
  ease: 3.5, // 1/s
  pull: [0.16, 0.05, 0.07], // radians his ribs are drawn round, forward and down after a limb that goes out of his sleeve
  moving: 0.55, // how much of the bend a blow leaves him: his arms are where the blow has them, his ribs lean
} as const;

/** What he is about, for the posture. */
export interface Bearings {
  bent: number; // 0..1, growthComing.ts
  open: number;
  look: number; // 0..1: he looks at his left sleeve
  shut: number; // 0..1: his left hand is at his breast, to draw his coat to
  loose: boolean; // nothing that he does needs his arms or his legs: he stands, or goes
  afoot: boolean;
  bare: boolean; // his left hand holds nothing
  speed: number;
  phase: number; // his stride's, radians: the left heel strikes at pi
  time: number;
  dt: number;
  noticed?: Noticed; // one of them stirs of itself: his shoulder is drawn after it, and then he looks
}

interface Seen { t: number; leg: LegPose; at: THREE.Vector3; way: THREE.Quaternion; knee: THREE.Vector3 }

export interface Stoop {
  loose: number; // eased
  arm: number;
  late: number; // seconds the boot is behind now
  sway: number; // the arm that hangs: where it has swung to, and how fast it goes
  swing: number;
  out: number;
  last: THREE.Vector3;
  ring: Seen[];
  next: number;
  many: number;
}

const RING = 48;
const newLeg = (): LegPose => newBody().legs[1];
const [whole, onTime] = [newLeg(), newLeg()];
export const newStoop = (): Stoop => ({
  loose: 0, arm: 0, late: 0, sway: 0, swing: 0, out: 0, last: new THREE.Vector3(), next: 0, many: 0,
  ring: Array.from({ length: RING }, () => ({ t: 0, leg: newLeg(), at: new THREE.Vector3(), way: new THREE.Quaternion(), knee: new THREE.Vector3() })),
});

const [v, w] = [new THREE.Vector3(), new THREE.Vector3()];
const [q, r] = [new THREE.Quaternion(), new THREE.Quaternion()];
const UP = new THREE.Vector3(0, 1, 0);
const E = new THREE.Euler();
const toward = (j: THREE.Object3D, k: number, x: number, y: number, z: number): void => void j.quaternion.slerp(q.setFromEuler(E.set(x, y, z, 'YXZ')), k);
const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/** The boot as it is laid now, kept in the world. */
function note(s: Stoop, f: Footing, leg: LegPose, t: number): void {
  const e = s.ring[s.next];
  s.next = (s.next + 1) % RING;
  s.many = Math.min(RING, s.many + 1);
  e.t = t;
  copyLeg(leg, e.leg);
  r.setFromAxisAngle(UP, f.yaw);
  e.at.copy(BALL).applyQuaternion(leg.foot).add(leg.ankle).applyQuaternion(r);
  e.at.x += f.x;
  e.at.z += f.z;
  e.way.copy(r).multiply(leg.foot);
  e.knee.copy(leg.knee).applyQuaternion(r);
}

/** The boot laid where it was `late` seconds ago. */
function lag(s: Stoop, f: Footing, leg: LegPose, t: number, low: number): void {
  let [after, before] = [-1, -1];
  for (let n = 1; n <= s.many; n++) {
    const i = (s.next - n + RING * 2) % RING;
    if (s.ring[i].t > t) after = i;
    else {
      before = i;
      break;
    }
  }
  if (before < 0) return;
  const b = s.ring[before];
  const a = after < 0 ? b : s.ring[after];
  const k = a === b ? 0 : (t - b.t) / Math.max(1e-6, a.t - b.t);
  v.copy(b.at).lerp(a.at, k);
  v.y -= low * Math.max(0, v.y - BOOT.ground);
  r.setFromAxisAngle(UP, -f.yaw);
  leg.foot.copy(b.way).slerp(a.way, k).premultiply(r);
  leg.knee.copy(b.knee).lerp(a.knee, k).applyQuaternion(r);
  leg.toe = b.leg.toe + (a.leg.toe - b.leg.toe) * k;
  leg.aloft = (k > 0.5 ? a : b).leg.aloft;
  v.x -= f.x;
  v.z -= f.z;
  v.applyQuaternion(r);
  leg.ankle.copy(v).sub(w.copy(BALL).applyQuaternion(leg.foot));
}

/** Metres his left leg lacks to reach the boot as it is laid. */
function lacks(f: Figure, leg: LegPose): number {
  const long = 0.996 * (f.kneeL.position.length() + f.footL.position.length());
  w.copy(f.legL.position).applyQuaternion(f.body.quaternion).add(f.body.position).sub(leg.ankle);
  return w.length() - long;
}

/** The late boot is only as late as his leg is long: past that it is drawn along after him, up on its toe. (Left where it stood, it drew his hips down a hand's breadth with every step.) `now`: the boot as his clip has it. */
function within(f: Figure, now: LegPose, late: LegPose): void {
  const spare = Math.max(STOOP.stretch, lacks(f, now));
  if (lacks(f, late) <= spare) return;
  let [near, far] = [0, 1]; // (how much of the lateness it keeps)
  copyLeg(late, whole);
  for (let i = 0; i < 7; i++) {
    const k = (near + far) / 2;
    late.ankle.lerpVectors(now.ankle, whole.ankle, k);
    if (lacks(f, late) <= spare) near = k;
    else far = k;
  }
  late.ankle.lerpVectors(now.ankle, whole.ankle, near);
  late.foot.slerpQuaternions(now.foot, whole.foot, near);
  late.knee.lerpVectors(now.knee, whole.knee, near);
  late.toe = now.toe + (whole.toe - now.toe) * near;
}

/** Lays the bend on the pose just made. `footing`: where his boots stand, to be solved after this. */
export function stoop(f: Figure, footing: Footing | undefined, s: Stoop, b: Bearings): void {
  s.loose += ((b.loose ? 1 : 0) - s.loose) * Math.min(1, STOOP.ease * 2 * b.dt);
  const free = b.loose ? 1 : 0; // (what a blow takes from him it takes at once: the easing between two poses carries it, poseBlend.ts)
  const { bent } = b;
  if (bent > 0) {
    const k = bent * (free ? 1 : STOOP.moving);
    const going = smooth(b.speed / 1.2) * free;
    const down = STOOP.sink * going * smooth(0.5 - 0.5 * Math.sin(b.phase - 0.5)); // (his weight comes on the left boot half a stride after the right heel's)
    const chest = f.chest ?? f.torso;
    f.torso.rotateX(STOOP.back * k);
    f.torso.rotateZ(-(STOOP.shoulder * 0.3 + down) * k);
    chest.rotateZ(-STOOP.shoulder * 0.7 * k);
    const [nod, turn, lean] = STOOP.head;
    const later = 0.02 * Math.sin(b.time * 0.9) + 0.6 * STOOP.sink * going * Math.sin(b.phase - 1.4); // (his head comes after)
    f.head.rotateY(turn * k * free);
    f.head.rotateX((nod - STOOP.back * 0.8) * k * free);
    f.head.rotateZ(-(lean - STOOP.shoulder * 0.6 + later) * k);
    if (footing?.laid.on) {
      const leg = footing.laid.legs[1];
      const run = smooth((b.speed - 1.6) / 2.6);
      const want = STOOP.drag * bent * smooth(b.speed / 0.7) * (1 - (1 - STOOP.hurry) * run) * (footing.standing ? 0 : 1);
      note(s, footing, leg, b.time);
      s.late += (want - s.late) * Math.min(1, STOOP.ease * b.dt);
      copyLeg(leg, onTime);
      if (s.late > 0.002) lag(s, footing, leg, b.time - s.late, (1 - STOOP.low) * bent * going);
      if (s.late > 0.002) within(f, onTime, leg);
      // turned out about the ball of it, which stays where it stands; and his knee half as far
      v.copy(BALL).applyQuaternion(leg.foot).add(leg.ankle);
      leg.foot.premultiply(q.setFromAxisAngle(UP, STOOP.foot * bent * (1 - 0.5 * run)));
      leg.ankle.copy(v).sub(w.copy(BALL).applyQuaternion(leg.foot));
      leg.knee.applyQuaternion(q.setFromAxisAngle(UP, STOOP.foot * 0.6 * bent * (1 - 0.5 * run)));
    } else (s.many = 0, (s.late = 0));
  }
  // the arm that hangs: out of the pose, and swung by how he goes, a little late
  const hangs = b.open * free * (b.bare ? 1 : 0) * (1 - b.shut);
  s.arm += (hangs - s.arm) * Math.min(1, STOOP.ease * b.dt);
  const arm = s.arm * free;
  if (arm > 0.001) {
    v.setFromMatrixPosition(f.root.matrixWorld);
    const pace = 0.26 * smooth(b.speed / 1.5) * Math.sin(b.phase - 0.9);
    const h = Math.min(0.05, b.dt);
    s.swing += (-(s.sway - pace) * 34 - s.swing * 4.4) * h;
    s.sway += s.swing * h;
    toward(f.armL, arm * 0.92, -0.05 - s.sway, 0.12, 0.1);
    toward(f.elbowL, arm * 0.92, -0.12 - 0.5 * Math.max(0, s.sway), 0, 0);
    toward(f.handL, arm * 0.9, 0.12 + 0.35 * s.swing * 0.12, 0, 0.05);
  } else s.sway = s.swing = 0;
  if (b.look > 0 && free) { // the first of them: his arm comes up a little, and he looks to it
    const k = b.look;
    f.head.rotateY(0.62 * k);
    f.head.rotateX(0.42 * k);
    (f.chest ?? f.torso).rotateY(0.14 * k);
    if (b.bare) {
      toward(f.armL, k * 0.75, -0.5, 0.35, 0.12);
      toward(f.elbowL, k * 0.75, -0.95, 0, 0);
      toward(f.handL, k * 0.7, 0.1, 0.5, 0);
    }
  }
  const heed = b.noticed;
  if (heed && heed.pull > 0.002) { // his left shoulder goes after it, whatever he is at; his hands are where his ribs are, as always
    const k = heed.pull * (free ? 1 : STOOP.moving);
    const [round, on, down] = STOOP.pull;
    const ribs = f.chest ?? f.torso;
    ribs.rotateY(round * k * Math.max(-1, Math.min(1, -Math.cos(heed.way) * 0.6 + Math.max(0, heed.way) * 0.5)));
    ribs.rotateX(on * k * Math.cos(heed.way));
    ribs.rotateZ(-down * k);
  }
  if (heed && heed.look > 0.002) { // (his head alone: he may be running)
    const k = heed.look * (free ? 1 : 0.5);
    f.head.rotateY(heed.turn * k);
    f.head.rotateX(heed.nod * k);
  }
  if (b.shut > 0 && free && b.bare) { // his hand goes to his breast, and holds the coat to
    const k = smooth(b.shut);
    toward(f.armL, k, -0.42, -0.5, 0.18);
    toward(f.elbowL, k, -1.78, 0, 0);
    toward(f.handL, k, 0.35, -0.3, 0);
    f.head.rotateX(0.1 * k * (1 - k) * 4);
  }
}
