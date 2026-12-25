/**
 * How those who ride a mount sit on it (docs/MOUNTS.md): the driver as riderPose.ts has them, and one who comes along (local co-op): on
 * the bench along the wagon's bed, sideways, with a hand on its rail, or beside the driver of the car. Where the mount says what a hand
 * holds and a foot stands on, the limb comes to it (limbReach.ts), so a fist is on the rim as the wheel is turned. Render only.
 */
import * as THREE from 'three';
import type { MountId } from '../data/mounts';
import type { Figure } from './figures';
import { LANTERN_SWING } from './lanternSwing';
import { reachTo, standAs } from './limbReach';
import { aboard, CALM, poseMountedRider, SEATS, SITS, type RiderCue } from './riderPose';

/** What a left and a right limb hold: a hand's hold is where the fist closes, its z along what is held; a foot's is the floor under its ankle, its z toward the toes. */
export interface Pair { L?: THREE.Object3D; R?: THREE.Object3D }
export interface Holds { hands?: Pair; feet?: Pair; top?: number; lamp?: LampPlace } // `top`: how high the cushion is over the seat's own marker
/** Where a rider's own lantern is: on a hook of the mount's, or stood beside them, so far to their left and so high over the seat's marker. (Hung from the belt it would go through what they sit on.) */
export type LampPlace = { hook: THREE.Object3D } | { left: number; top: number };
/** A place for one who comes along: `at` as the driver's seat is, the cushion .47 m over it if `top` does not say. `sideways`: they face the mount's left. */
export interface MateSeat extends Holds { at: THREE.Object3D; sideways: boolean }

export const GRIP = new THREE.Vector3(0, -0.078, 0); // the middle of what a fist closes on, in the wrist's own frame
export const REIN = new THREE.Vector3(0, -0.07, 0.045); // ...and where a rein leaves it, by the thumb
const [to, pole] = [new THREE.Vector3(), new THREE.Vector3()];
const [face, stand] = [new THREE.Quaternion(), new THREE.Quaternion()];

/** A hold on `parent`: `y` away from the palm, `z` along what the hand holds (or the foot's up and its toes). */
export function hold(parent: THREE.Object3D, at: readonly [number, number, number], y: THREE.Vector3, z: THREE.Vector3): THREE.Object3D {
  const h = new THREE.Object3D();
  h.position.set(...at);
  const [up, ahead] = [y.clone().normalize(), z.clone().normalize()];
  const side = up.clone().cross(ahead).normalize();
  h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, side.clone().cross(up)));
  parent.add(h);
  return h;
}

function reach(f: Figure, { hands, feet }: Holds): void {
  f.root.updateMatrixWorld(true);
  f.root.getWorldQuaternion(face);
  for (const [spot, leg, knee, foot, side] of [[feet?.L, f.legL, f.kneeL, f.footL, 1], [feet?.R, f.legR, f.kneeR, f.footR, -1]] as const) {
    if (!spot) continue;
    spot.updateWorldMatrix(true, false);
    spot.localToWorld(to.set(0, f.ankle, 0));
    reachTo(leg, knee, foot, to, pole.set(side * 0.12, 1, 0.5).applyQuaternion(face), true);
    standAs(foot, spot.getWorldQuaternion(stand));
  }
  // (then the hands: one may lie on a thigh)
  for (const [spot, arm, elbow, hand, side] of [[hands?.L, f.armL, f.elbowL, f.handL, 1], [hands?.R, f.armR, f.elbowR, f.handR, -1]] as const) {
    if (!spot) continue;
    spot.updateWorldMatrix(true, false);
    spot.localToWorld(to.copy(GRIP).negate());
    reachTo(arm, elbow, hand, to, pole.set(side * 0.55, -1, -0.2).applyQuaternion(face));
    standAs(hand, spot.getWorldQuaternion(stand));
  }
}

const laps = new WeakMap<Figure, Required<Pair>>();
/** Where a hand with nothing to hold lies on its own thigh: its fingers toward the knee, its thumb inward. */
function lapOf(f: Figure): Required<Pair> {
  let lap = laps.get(f);
  if (!lap) {
    const spot = (leg: THREE.Object3D, side: number): THREE.Object3D => hold(leg, [side * 0.012, -0.25, 0.146], new THREE.Vector3(side * 0.12, 0.98, 0.1), new THREE.Vector3(-side, 0.12, 0));
    laps.set(f, (lap = { L: spot(f.legL, 1), R: spot(f.legR, -1) }));
  }
  return lap;
}

/** The lantern taken from the belt, `share` of the way to its place on the mount; with none it hangs at the hip. Call it once the rider is seated: it hangs from their body. */
export function stow(f: Figure, place: LampPlace | null, share = 1, shown = true): void {
  const lantern = f.lantern;
  if (!lantern) return;
  const belt = (lantern.userData.belt ??= lantern.position.clone()) as THREE.Vector3;
  lantern.position.copy(belt);
  lantern.visible = shown;
  const stands = !!place && 'left' in place && share === 1;
  lantern.userData.stands = stands; // (lanternSwing.ts: it does not swing)
  const chain = lantern.getObjectByName('chain');
  if (chain) chain.visible = !stands;
  if (!place) return;
  const [from, y] = 'left' in place ? [f.root, place.top + LANTERN_SWING.reach] : [place.hook, 0];
  from.updateWorldMatrix(true, false);
  f.torso.updateWorldMatrix(true, false);
  lantern.position.lerp(f.torso.worldToLocal(from.localToWorld(to.set('left' in place ? place.left : 0, y, 0))), share);
}
/** On their own feet again: the lantern hangs at the hip. */
export const afoot = (f: Figure): void => stow(f, null);

/** What the driver sits on and holds: the mount's own say of it, where it is a modelled one. */
export interface DriverSeat { holds?: Holds; steering(): number }
/** How high the driver's cushion is over the seat's marker, and a companion's over theirs. */
export const cushionOf = (id: MountId, holds?: Holds): number => holds?.top ?? SEATS[id].top;
const BENCH = 0.47;
export const benchOf = (seat: MateSeat): number => seat.top ?? BENCH;
/** Where the driver's lantern is: what the mount says, or on the cushion beside them. */
export const lampOf = (id: MountId, holds?: Holds): LampPlace => holds?.lamp ?? { left: id === 'automobile' ? -0.28 : 0.42, top: cushionOf(id, holds) };

/** The driver, seated where the mount's seat is. */
export function poseDriver(f: Figure, { holds, steering }: DriverSeat, id: MountId, time: number, speed: number, turn = 0, cue: RiderCue = CALM, cycle = 0): void {
  poseMountedRider(f, id, time, speed, turn, cue, cycle, steering(), cushionOf(id, holds));
  if (holds) reach(f, holds);
  stow(f, lampOf(id, holds));
}

const between = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const eased = (v: number): number => { const t = between(v, 0, 1); return t * t * (3 - 2 * t); };

/** One who comes along, seated where `seat` is: nothing to drive, so they sway with the road and look about them. */
export function poseMate(f: Figure, seat: MateSeat, time: number, speed: number, turn = 0, cycle = 0): void {
  const side = seat.sideways;
  const moving = between(speed / 3, 0, 1), fast = eased((speed - 7) / 3.5);
  const breath = Math.sin(time * 1.51 + 0.8) * 0.014;
  const beat = side ? moving * Math.sin(cycle * 4 * Math.PI - 0.5) : 0; // the horse's pull, felt through the boards
  const sway = moving * (0.6 * Math.sin(time * 2.3) + 0.4 * Math.sin(time * 3.7 + 1)) * 0.02;
  // a turn carries them outward: across the car's seat, or to and fro of one who sits facing the side
  const out = turn * moving;
  f.body.position.set(0, benchOf(seat) + SITS + 0.004 * beat, 0);
  f.body.rotation.set(side ? -0.05 - 0.05 * out : 0.02, 0, side ? 0.03 * beat : -0.07 * out);
  f.torso.rotation.set((side ? 0.1 + 0.06 * fast : 0.03) + breath + sway, side ? -0.16 - 0.14 * fast : 0.05 * out, side ? 0.03 * beat + 0.02 * out : 0.05 * out);
  // the eyes: out over the side a while, then up the road, then to the driver
  const look = 0.5 + 0.5 * Math.sin(time * 0.31) * Math.sin(time * 0.173 + 1.1) + 0.35 * fast;
  const ahead = eased(look * 1.5 - 0.35);
  const glance = eased(Math.sin(time * 0.137 + 2) * 6 - 4.6); // now and then
  const yaw = side ? -0.12 - 0.78 * ahead : -0.42 * (1 - ahead) + 0.85 * glance;
  f.head.rotation.set(-0.05 - 0.6 * (breath + sway) + 0.1 * (1 - ahead) * moving, yaw + 0.05 * Math.sin(time * 0.9), side ? 0.05 * ahead : 0.03 * out);
  for (const [leg, knee, foot, s] of [[f.legR, f.kneeR, f.footR, -1], [f.legL, f.kneeL, f.footL, 1]] as const) {
    leg.rotation.set(-1.4, 0, s * 0.1);
    knee.rotation.set(1.34, 0, 0);
    foot.rotation.set(0.05, 0, 0);
  }
  for (const [arm, elbow, hand, s] of [[f.armR, f.elbowR, f.handR, -1], [f.armL, f.elbowL, f.handL, 1]] as const) { // a hand on the thigh
    arm.rotation.set(-0.42 + 0.5 * breath, 0, s * 0.1);
    elbow.rotation.set(-0.92 - breath, 0, 0);
    elbow.rotation.z = -s * 0.22;
    hand.rotation.set(0.1, 0, 0);
  }
  for (const joint of [f.chest, f.clavR, f.clavL]) joint?.rotation.set(0, 0, 0);
  aboard(f);
  const [lap, idle] = [lapOf(f), { L: !seat.hands?.L, R: !seat.hands?.R }];
  if (f.held) f.held = { ...f.held, idle }; // (playerHands.ts lays it open)
  reach(f, { feet: seat.feet, hands: { L: seat.hands?.L ?? lap.L, R: seat.hands?.R ?? lap.R } });
  stow(f, seat.lamp ?? null, 1, side); // (in the car the driver's stands between the two, and theirs is put away)
}
