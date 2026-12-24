/**
 * The seated driver (round 57 rework of round 50's pose): knees bent on the bench, hands on the reins, weight braced through speed
 * and turns, and now what the hands do (systems/mountReins.ts): a gallop leans the driver into it and slaps the reins, a halt hauls both
 * hands to the chest and sits back, a turn draws the inside hand to its side. 2026-12-22: he sits on the cushion with his boots on the
 * boards, and each hand is put where it holds, on its rein or on the wheel's rim, the arm following (armReach.ts). Render only.
 */
import * as THREE from 'three';
import type { MountId } from '../data/mounts';
import { REINS, slapAt, type ReinState } from '../systems/mountReins';
import { reach } from './armReach';
import type { Figure } from './figures';
import { STEERING } from './mountAutomobile';
import { fistTurn } from './weaponHold';

/** What the hands are doing: `pull` and `guide` (-1 right to 1 left) as the simulation keeps them, the slap's arms (`lift`, `snap`), and its ripple (`ripple` on the reins, `arrive` when it reaches the bit). */
export interface RiderCue { pull: number; guide: number; lift: number; snap: number; ripple: number; arrive: number }
export const CALM: RiderCue = Object.freeze({ pull: 0, guide: 0, lift: 0, snap: 0, ripple: -1, arrive: 0 });

/** The cue for this frame; `ahead` seconds carries a slap on to where the picture is between two steps of the simulation. */
export function riderCue(r: ReinState, ahead = 0): RiderCue {
  const s = slapAt(r.slapAge < REINS.total ? r.slapAge + ahead : r.slapAge);
  return { pull: r.pull, guide: r.guide, lift: s.lift, snap: s.snap, ripple: s.ripple, arrive: s.arrive };
}

const smooth = (t: number): number => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Where each mount built in code seats him, in the frame of the seat's own marker: the cushion's top, and where on the boards his boots are set. (The modelled ones say theirs: mountSeats.ts `Holds`.) */
const COACH = { top: 0.55, floor: 0.12, ahead: 0.46, toes: 0 };
export const SEATS: Record<MountId, { top: number; floor: number; ahead: number; toes: number }> = {
  chariot: COACH,
  grey: COACH,
  automobile: { top: 0.415, floor: 0.1, ahead: 0.4, toes: 0.42 }, // (sunk into its springs, for the hood is low, and his boots on the pedals)
};
export const SITS = 0.095; // how far the hip joint is above what he sits on
const BOOT = 0.08; // and an ankle above what it stands on
const WRIST = 0.078; // from the wrist to the middle of what the fist is closed on

const [hand, blade, pole, edge] = Array.from({ length: 4 }, () => new THREE.Vector3());
const turned = new THREE.Quaternion();
const line: THREE.Object3D[] = [];

/** A point of his own frame, or with `way` a direction, carried into the one that `joint` hangs in. */
function into(f: Figure, joint: THREE.Object3D, p: THREE.Vector3, way = false): THREE.Vector3 {
  line.length = 0;
  for (let o = joint.parent; o && o !== f.root; o = o.parent) line.push(o);
  for (let i = line.length - 1; i >= 0; i--) {
    if (!way) p.sub(line[i].position);
    p.applyQuaternion(turned.copy(line[i].quaternion).invert());
  }
  return p;
}

/** Puts a hand where `hand`, `blade`, `pole` and `edge` have it (his own frame: the wrist, the knuckles' way, the elbow's, the thumb's). */
function putHand(f: Figure, side: 1 | -1): void {
  const [arm, elbow, wrist] = side > 0 ? [f.armL, f.elbowL, f.handL] : [f.armR, f.elbowR, f.handR];
  into(f, arm, hand);
  for (const way of [blade, pole, edge]) into(f, arm, way, true);
  reach({ arm, elbow, hand: wrist, upper: -elbow.position.y, fore: -wrist.position.y }, hand.toArray(), blade.toArray(), pole.toArray(), edge.toArray());
}

/** A leg bent so that its boot stands at (`y`, `z`) of his own frame, `pitch` being how far his hips are tipped. */
function putBoot(f: Figure, side: 1 | -1, y: number, z: number, pitch: number, toes: number): void {
  const [leg, knee, foot] = side > 0 ? [f.legL, f.kneeL, f.footL] : [f.legR, f.kneeR, f.footR];
  const [thigh, shank] = [f.thigh, -foot.position.y];
  const [dy, dz] = [y - f.body.position.y, z - f.body.position.z];
  const [down, ahead] = [-(dy * Math.cos(pitch) + dz * Math.sin(pitch)), dz * Math.cos(pitch) - dy * Math.sin(pitch)];
  const far = Math.min(Math.hypot(down, ahead), (thigh + shank) * 0.995);
  const lift = Math.atan2(ahead, down) + Math.acos(clamp((thigh * thigh + far * far - shank * shank) / (2 * thigh * far)));
  const bend = Math.PI - Math.acos(clamp((thigh * thigh + shank * shank - far * far) / (2 * thigh * shank)));
  leg.rotation.set(-lift, 0, side * 0.09, 'YXZ');
  knee.rotation.set(bend, 0, 0);
  foot.rotation.set(lift - bend - pitch - toes, 0, 0);
}
const clamp = (x: number): number => Math.min(1, Math.max(-1, x));

/** A seated driver with bent knees, hands on the reins or the wheel (turned `wheel` radians), weight braced through acceleration and turns; `top`: how high the cushion is. */
export function poseMountedRider(f: Figure, id: MountId, time: number, speed: number, turn = 0, cue: RiderCue = CALM, cycle = 0, wheel = 0, top = SEATS[id].top): void {
  const moving = Math.min(1, Math.max(0, speed) / 3), reins = id !== 'automobile';
  const steer = Math.max(-1, Math.min(1, turn));
  const run = reins ? smooth((speed - 7.2) / 3) : 0; // a gallop: leaning into it
  const { pull, lift, snap } = reins ? cue : CALM;
  const carSpeed = !reins ? smooth(speed / 10.5) : 0;
  const carVibe = !reins ? Math.sin(time * 38) * (0.0022 * (1 - 0.6 * moving) + 0.0012 * moving) : 0;
  // The driver absorbs the same beat as the team. His head stays level
  // while his elbows yield under the pull of the reins.
  const beat = cycle * 4 * Math.PI;
  const give = reins ? moving * Math.sin(beat - 0.35) : 0;
  const liftSeat = reins ? moving * Math.max(-0.4, Math.sin(beat)) * 0.015 : carVibe; // (up off the cushion, and only a little into it)
  const breath = Math.sin(time * 1.64) * 0.013;
  const lean = reins
    ? 0.07 + 0.1 * run - 0.05 * lift + 0.09 * snap - 0.2 * pull // the back's pitch for the hands' work: forward into a gallop and the slap's snap, back to wind up and to haul
    : 0.13 + 0.05 * carSpeed; // at the wheel, and a little more forward at speed in the motor car
  const seat = SEATS[id];
  const tip = (reins ? -0.1 : -0.06) + moving * 0.03 - 0.05 * pull; // his hips: rolled back a little, as anyone sits
  f.body.position.set(0, top + SITS + liftSeat, 0);
  f.body.rotation.set(tip, 0, -steer * (reins ? 0.025 : 0.055 * (0.35 + 0.65 * moving)));
  f.torso.rotation.set(breath * 0.6 + lean + 0.02 * give, steer * (reins ? 0.03 : 0.07), !reins ? -steer * 0.03 : 0);
  if (f.chest) f.chest.rotation.set(0.06 + breath * 0.6 + 0.45 * lean + 0.012 * give, steer * (reins ? 0.03 : 0.06), !reins ? -steer * 0.02 : 0);
  const pitched = f.torso.rotation.x + (f.chest?.rotation.x ?? 0) + tip;
  f.head.rotation.set(-0.02 - 0.8 * pitched - breath * 0.4, steer * (reins ? 0.15 : 0.28), !reins ? steer * 0.04 : 0); // eyes track cleanly into the turn
  for (const [clav, side] of [[f.clavR, -1], [f.clavL, 1]] as const) clav?.rotation.set(0, side * -0.1 * (1 - pull), side * 0.05 * lift); // the shoulders come a little forward to the work, and up with a slap
  for (const side of [-1, 1] as const) {
    putBoot(f, side, seat.floor + BOOT, seat.ahead + 0.03 * pull + (side > 0 ? 0.05 : 0), tip, seat.toes); // braced against the footboard to haul
    if (reins) {
      const inside = Math.max(0, side * cue.guide), outside = Math.max(0, -side * cue.guide);
      const draw = Math.min(1, pull + 0.55 * inside) * (1 - 0.55 * lift); // how far this hand is drawn in to the chest: a halt, or the hand of the side it is going to; and it goes out again to wind up a slap
      const hips = f.body.position.y;
      hand.set(side * (0.105 + 0.035 * draw + 0.05 * lift), hips + 0.2 + 0.1 * draw + 0.2 * lift - 0.09 * snap + 0.012 * give - breath * 0.3, 0.33 + 0.04 * run - 0.2 * draw - 0.02 * lift + 0.07 * snap + 0.045 * outside - 0.012 * give);
      blade.set(-side * 0.12, -0.12 + 0.34 * draw + 0.75 * lift - 0.6 * snap, 1); // the wrist cocks to wind up and flicks down on the strike
      pole.set(side * (0.42 + 0.2 * draw), -1, -0.35 - 0.3 * draw);
      edge.set(-side * 0.25, 1, 0.1);
    } else {
      // on the rim, and round with it as it turns: a fist over each side of the wheel, the wrist behind it
      const at = (side > 0 ? 0.2 : Math.PI - 0.2) + wheel;
      const [c, s] = [Math.cos(at), Math.sin(at)], [ct, st] = [Math.cos(STEERING.tilt), Math.sin(STEERING.tilt)];
      edge.set(-side * s, side * c * ct, side * c * st); // along the rim, the thumb uppermost
      blade.set(-side * 0.3, -0.55, 0.8).addScaledVector(edge, -(-side * 0.3 * edge.x - 0.55 * edge.y + 0.8 * edge.z)).normalize();
      hand.set(STEERING.at[0] + STEERING.rim * c, STEERING.at[1] + STEERING.rim * s * ct, STEERING.at[2] + STEERING.rim * s * st).addScaledVector(blade, -WRIST);
      pole.set(side * 0.75, -1, -0.2);
    }
    putHand(f, side);
  }
  aboard(f);
}

/** What his hands hold as he drives: the reins or the rim, and no weapon (playerHands.ts closes them on it). */
const HANDS_FULL = { drawn: false, props: [], bare: true };

/** What is so of anyone who sits on a mount: feet flat, the skirts over the lap, and no weapon in hand or through the belt. */
export function aboard(f: Figure): void {
  for (const toe of [f.toeR, f.toeL]) toe?.rotation.set(0, 0, 0);
  for (const skirt of f.skirt) skirt.rotation.set(-1.05, 0, 0);
  for (const weapon of Object.values(f.arms ?? {})) weapon.visible = false;
  if (f.hold) fistTurn(0, f.hold.quaternion); // (a rein and a rim cross the palm square, the thumb uppermost)
  if (f.held) f.held = HANDS_FULL;
  if (f.tucked) f.tucked.visible = false;
  if (f.gun) f.gun.visible = false;
  if (f.flash) f.flash.visible = false;
}
