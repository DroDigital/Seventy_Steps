/**
 * Round 116, the investigator's lantern swung live. Round 81 solved its pendulum in Blender for each clip on its own (tools/player/lantern.py)
 * and baked it, so it swung only with the motion the clip itself made, was brought to rest at the end of every move whether or not it would
 * have been, and knew nothing of a turn on the spot, a start or a stop, a blow that knocked him back, a jolt of the rig he rides or a fall.
 * Here the same pendulum (its length, damping and push are lantern.py's) is solved each frame from the way the pivot at his belt truly moves
 * through the world, after his pose is made, and carries on across one move into the next.
 * 2026-12-23: and it knows the ground: where his belt comes too low for it to hang, in a roll, a deep kneel or as he falls, it is tipped over,
 * away from him, and lies on its side. Render only.
 *
 * 2026-12-31 (docs/LANTERN.md "On his coat"): and it knows his leg. It hung through the skirt of his coat, for all that stopped it was an angle. Now it is a weight on a chain that may hang
 * any way at all, and what stands about it holds it off: his left leg with the wool over it, which it leans on and is pushed out by as he strides; and the ground. The coat is then laid between
 * the two (coatCloth.ts), so that one never moves the other back and nothing trembles. It is carried in a frame that turns with his hips: his own left, which stays his left as he goes heels over head.
 */

import * as THREE from 'three';
import { smoothstep } from './figureJoints';
import type { Figure } from './figures';
import { bulkAt } from './lanternBulk';
import { BONES, LEG, outOfLegs } from './legBulk';
import { legsNow } from './legsNow';

export const LANTERN_SWING = {
  length: 0.23, // metres from the pivot to the cage's weight (lantern.py LENGTH)
  zeta: 0.28, stilled: 1.25, // damping (ZETA), and under his hand (2026-12-28: an oil is poured into it, its shutter worked)
  push: 0.55, // the share of the pivot's acceleration that moves the bob (PUSH)
  soft: 9, // m/s²: a push past this is only softly more (SOFT)
  lag: 0.03, // seconds over which the chain takes up a jerk: a step of the picture's clock is no blow
  air: 0.018, // 1/m, of the square of its speed: a run leaves it trailing a little
  tilt: 0.42, stiff: 20, // radians: past this its chain is taut, and it is drawn back, so firmly (1/s): it is not stopped dead
  wall: -0.2, // the lean toward his body at which his hip stops it, where he has no coat for it to lie on (IN_WALL: x is his left, where it hangs)
  step: 1 / 240, // seconds: the longest step of the solve (lantern.py: four to a 60 Hz frame)
  leap: 1.5, // metres the pivot moves in a frame before it is taken for a journey, not a swing
  reach: 0.347, // metres from the pivot to the lantern's foot, and the foot's radius (model_gear.py)
  foot: 0.07,
  near: 0.05, // how much before it would touch the ground it begins to be tipped
  ahead: 0.16, sweeps: [16, 9], // seconds before that, as he dives into a roll; and how soon (1/s) and how fast at most (radians a second): it is swept aside, not knocked over in one picture
  drags: 0.05, // the share of its slide it loses along the ground, a step
};

/** How it lies against his leg: not as on a wall, but as in thick wool, which takes its time. (The coat between gives way to it at once: what a stride or a lunge has over it for a moment is pressed into the wool, and never seen.) */
export const LANTERN_LEANS = {
  gives: 0.012, // metres before it would touch that it is felt
  spring: 17, eases: 1, // how firmly it is put off (1/s), and how much of its haste into the leg that takes: all of it, so that it never knocks or bounces
  most: 0.5, // radians: a push no greater than for so much
  lifts: [0.5, 0.95], // radians: a thigh come up under his belt (a lunge) lifts it on its back so far, and then sinks into the wool under it
};
/** Where along it that is asked, metres down from its pivot, and how much of his breeches the coat may be pressed into there: they are blown out with air, and drawn well behind it (playerBody.ts `UNDER`); most where its bail hangs close under his belt. */
const TOUCHES: readonly (readonly [down: number, into: number])[] = [[0.075, 0.032], [0.13, 0.024], [0.19, 0.012], [0.25, 0.004], [0.3, 0], [0.345, 0]];
const RATE2 = 9.81 / LANTERN_SWING.length, RATE = Math.sqrt(RATE2);

export interface Swing {
  /** The way it hangs, in the frame that turns with his hips: toward his left, up, and ahead (a length of one: at rest straight down); and how fast that goes. */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  at: THREE.Vector3; // the pivot when last drawn, and its speed as the chain has it
  speed: THREE.Vector3;
  yaw: number; // the way that frame faces
  legs: Float32Array; // his legs when last drawn, from the pivot, in that frame
  high: number; // metres the pivot was over the ground then
  seen: number; // frames of the pivot seen since a jump: its speed needs one, its acceleration two
  still: boolean; // he was held in a blow, and shaken, when last drawn
  time: number;
}

export function newSwing(): Swing {
  return { x: 0, y: -1, z: 0, vx: 0, vy: 0, vz: 0, at: new THREE.Vector3(), speed: new THREE.Vector3(), yaw: 0, legs: new Float32Array(BONES * LEG), high: Infinity, seen: 0, still: false, time: -Infinity };
}

/** What stands about the lantern in a step: his legs, from its pivot, in the frame it swings in; how high that is over the ground (`Infinity`: over none), and how high it is about to be. */
export interface About {
  legs?: Float32Array;
  high: number;
  soon?: number;
}

const softly = (a: number): number => (Number.isFinite(a) ? LANTERN_SWING.soft * Math.tanh(a / LANTERN_SWING.soft) : 0);

const out = new Float32Array(3); // the way it is pushed off a leg
const way = [0, 0, 0]; // ...as a turn of the chain: which way the bob goes, square to it
/** How far his legs would have it turned to hang clear of them with all the wool between, radians, and which way (`way`). */
function pressed(s: Swing, legs: Float32Array): number {
  let most = 0;
  for (let i = 0; i < TOUCHES.length; i++) {
    const [down, into] = TOUCHES[i];
    if (!outOfLegs(legs, s.x * down, s.y * down, s.z * down, 1, 0, into - bulkAt(down) - LANTERN_LEANS.gives, out)) continue;
    const along = out[0] * s.x + out[1] * s.y + out[2] * s.z;
    const x = out[0] - along * s.x, y = out[1] - along * s.y, z = out[2] - along * s.z;
    const size = Math.sqrt(x * x + y * y + z * z), turn = size / down;
    if (turn <= most) continue;
    most = turn;
    way[0] = x / size;
    way[1] = y / size;
    way[2] = z / size;
  }
  return most && most * (1 - smoothstep(LANTERN_LEANS.lifts[0], LANTERN_LEANS.lifts[1], Math.acos(Math.min(1, Math.max(-1, -s.y)))));
}

function level(s: Swing): void {
  const size = Math.sqrt(s.x * s.x + s.y * s.y + s.z * s.z) || 1;
  s.x /= size;
  s.y /= size;
  s.z /= size;
  const along = s.vx * s.x + s.vy * s.y + s.vz * s.z;
  s.vx -= along * s.x;
  s.vy -= along * s.y;
  s.vz -= along * s.z;
}

/** Which way it goes over, of itself, where it stands straight on the ground: a little toward his left. */
const ASIDE = 0.06;

/** The pendulum `dt` seconds on, pushed by the pivot's acceleration `ax` (toward his left) and `az` (ahead), m/s², softly held under `soft`. `held`: how firmly his hand stills it, 0 to 1. `about`: what it hangs against. */
export function stepSwing(s: Swing, ax: number, az: number, dt: number, held = 0, about?: About): void {
  const { length, tilt, wall, stilled, stiff } = LANTERN_SWING;
  const zeta = LANTERN_SWING.zeta + (stilled - LANTERN_SWING.zeta) * held, push = LANTERN_SWING.push * (1 - 0.85 * held);
  if (!(dt > 0)) return;
  const px = (-push * softly(ax)) / length, pz = (-push * softly(az)) / length;
  const n = Math.min(60, Math.ceil(dt / LANTERN_SWING.step - 1e-6));
  const h = dt / n;
  const legs = about?.legs, over = about ? tipOver(about.high) : 0, soon = about ? tipOver(about.soon ?? about.high) : 0;
  const { spring, eases, most } = LANTERN_LEANS;
  for (let i = 0; i < n; i++) {
    let fx = px, fy = -RATE2, fz = pz;
    let slows = 2 * zeta * RATE;
    if (!legs && s.x < wall) fx += 900 * (wall - s.x) - 20 * Math.min(s.vx, 0); // his hip
    const leans = Math.acos(Math.min(1, Math.max(-1, -s.y)));
    if (leans > tilt) { // (toward straight down, along the way it hangs)
      const back = (stiff * stiff * (leans - tilt)) / Math.sqrt(1 - s.y * s.y);
      fx += s.y * s.x * back;
      fy -= (1 - s.y * s.y) * back;
      fz += s.y * s.z * back;
      slows += 2 * stiff * Math.min(1, (leans - tilt) / 0.1);
    }
    if (legs) {
      const deep = Math.min(pressed(s, legs), most);
      if (deep) {
        const back = spring * spring * deep, haste = s.vx * way[0] + s.vy * way[1] + s.vz * way[2];
        const slowed = 2 * spring * eases * haste * Math.min(1, deep / 0.05);
        fx += way[0] * (back - slowed);
        fy += way[1] * (back - slowed);
        fz += way[2] * (back - slowed);
      }
    }
    const along = fx * s.x + fy * s.y + fz * s.z;
    s.vx += (fx - along * s.x - slows * s.vx) * h;
    s.vy += (fy - along * s.y - slows * s.vy) * h;
    s.vz += (fz - along * s.z - slows * s.vz) * h;
    s.x += s.vx * h;
    s.y += s.vy * h;
    s.z += s.vz * h;
    level(s);
    if (soon > 0) lie(s, over, soon, h);
  }
}

/** On the ground: no nearer upright than `least`, and swept on toward `soon`, on the side it is on already, and slowed as it is dragged there. */
function lie(s: Swing, least: number, soon: number, h: number): void {
  const { sweeps } = LANTERN_SWING, leans = Math.acos(Math.min(1, Math.max(-1, -s.y)));
  const over = Math.max(least, leans + Math.min((soon - leans) * (1 - Math.exp(-sweeps[0] * h)), sweeps[1] * h));
  if (leans >= over) return;
  const x = s.x + ASIDE, size = Math.hypot(x, s.z) || 1;
  const [ox, oz] = [x / size, s.z / size];
  [s.x, s.y, s.z] = [ox * Math.sin(over), -Math.cos(over), oz * Math.sin(over)];
  way[0] = ox * Math.cos(over);
  way[1] = Math.sin(over);
  way[2] = oz * Math.cos(over);
  const slid = 1 - LANTERN_SWING.drags;
  const into = Math.min(0, s.vx * way[0] + s.vy * way[1] + s.vz * way[2]); // (what haste it had down into it is gone)
  s.vx = (s.vx - way[0] * into) * slid;
  s.vy = (s.vy - way[1] * into) * slid;
  s.vz = (s.vz - way[2] * into) * slid;
}

/** How far over the lantern has to be, radians, to lie on ground that is `high` metres under its pivot: nothing while it can hang, a right angle and more as its pivot comes down to the ground. */
export function tipOver(high: number): number {
  const { reach, foot, near } = LANTERN_SWING;
  const corner = Math.hypot(reach, foot), lean = Math.atan2(foot, reach); // (it stands on the rim of its foot as it goes over)
  if (high >= reach + near) return 0;
  if (high >= reach) return 2 * lean * (1 - smoothstep(reach, reach + near, high));
  return lean + Math.acos(Math.max(-0.2, high / corner));
}

/** Whether it hangs at his own belt, and not on a hook of what he rides, or beside him there (mountSeats.ts `stow`). */
export function atBelt(f: Figure): boolean {
  const { belt, stands } = f.lantern!.userData as { belt?: THREE.Vector3; stands?: boolean };
  return !stands && (!belt || f.lantern!.position.distanceToSquared(belt) < 1e-4);
}

/** How it hangs there, for the coat it lies on (lanternBulk.ts `HANGS`), in the frame of `from`, or in the world: its joint's matrices must be current. False, and nothing written, where it does not. */
export function hangsNow(f: Figure, into: Float32Array, from?: THREE.Matrix4): boolean {
  if (!f.lantern?.visible || !atBelt(f)) return false;
  const e = from ? fromIt.copy(from).invert().multiply(f.lantern.matrixWorld).elements : f.lantern.matrixWorld.elements;
  const size = Math.hypot(e[4], e[5], e[6]);
  for (let x = 0; x < 3; x++) {
    into[x] = e[12 + x];
    into[3 + x] = -e[4 + x] / size;
    into[6 + x] = e[x] / size;
  }
  return true;
}
const fromIt = new THREE.Matrix4();

const [pivot, v, left, down, dir] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, -1, 0), new THREE.Vector3()];
const [torso, hang, turn] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const UP = new THREE.Vector3(0, 1, 0);
const now = new Float32Array(BONES * LEG), between = new Float32Array(BONES * LEG);
const about: About = { high: Infinity };
const SETTLES = 45; // sixtieths of a second it is given to come to hang where it is first seen

/** Which way his hips' own left lies: the way he faces, whatever he does head over heels. Where that is nearly upright (he is on his side), the way he faced last. */
function facing(s: Swing): number {
  left.set(1, 0, 0).applyQuaternion(torso);
  const by = s.time === -Infinity ? 1 : smoothstep(0.2, 0.5, Math.hypot(left.x, left.z));
  const more = Math.atan2(-left.z, left.x) - s.yaw;
  return s.yaw + Math.atan2(Math.sin(more), Math.cos(more)) * by;
}

/** Swings the figure's lantern from the way its pivot has moved since the last frame drawn (its pose made and placed: the figure's world matrices are brought up to date). `still`: the figure is held in a blow's hitstop and shaken, which is no motion of its own; `floor`: how high the ground under it is, where there is any to lie on. */
export function swingLantern(f: Figure, s: Swing, time: number, still = false, floor?: number, held = 0): void {
  if (!f.lantern) return;
  f.root.updateMatrixWorld(true);
  f.lantern.getWorldPosition(pivot);
  f.torso.getWorldQuaternion(torso);
  const dt = time - s.time;
  if (f.lantern.userData.stands) { // (on a bench beside whoever rides: mountSeats.ts)
    s.seen = s.x = s.z = s.vx = s.vy = s.vz = 0;
    s.y = -1;
    s.time = time;
    f.lantern.quaternion.copy(torso.invert()).multiply(f.root.getWorldQuaternion(hang));
    return;
  }
  const yaw = facing(s), [c, sn] = [Math.cos(yaw), Math.sin(yaw)]; // into the frame that turns with his hips: x his left, z ahead
  s.yaw = yaw;
  s.time = time;
  // his legs, where he has a coat over them that the lantern would hang in
  const worn = f.skin?.coat && atBelt(f);
  if (worn) {
    legsNow(f, now);
    for (let l = 0; l < now.length; l += LEG)
      for (const at of [0, 4, 8, 11]) {
        const a = l + at, place = at < 8 ? 1 : 0;
        const [x, z] = [now[a] - place * pivot.x, now[a + 2] - place * pivot.z];
        now[a] = c * x - sn * z;
        now[a + 1] -= place * pivot.y;
        now[a + 2] = sn * x + c * z;
      }
    if (!s.legs[3]) s.legs.set(now); // (hung on it this moment)
  } else s.legs.fill(0);
  const high = floor === undefined ? Infinity : pivot.y - floor;
  if (s.seen === 0 || dt < 0 || dt > 0.1 || (!still && !s.still && pivot.distanceTo(s.at) > LANTERN_SWING.leap)) { // a first frame, a journey or a stall: it hangs as it comes to hang there, no speed known
    about.legs = worn ? now : undefined;
    about.high = about.soon = high;
    [s.x, s.y, s.z] = [0, -1, 0];
    s.vx = s.vy = s.vz = 0;
    for (let i = 0; i < SETTLES; i++) stepSwing(s, 0, 0, 1 / 60, 1, about);
    s.vx = s.vy = s.vz = 0;
    s.seen = 1;
    s.speed.set(0, 0, 0);
  } else if (dt > 0) {
    if (still || s.still) v.copy(s.speed); // (held, it swings on, and the shaking pivot is not followed, nor the step out of it: nothing is thrown when the blow lets go)
    else v.subVectors(pivot, s.at).divideScalar(dt);
    if (s.seen < 2) s.speed.copy(v);
    const n = Math.ceil(dt / LANTERN_SWING.step - 1e-6), h = dt / n, takes = 1 - Math.exp(-h / LANTERN_SWING.lag);
    const was = Number.isFinite(s.high) ? s.high : high;
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      let [ax, az] = [0, 0];
      if (!still) { // how the chain has taken up the way the pivot goes, and the air it is drawn through
        const [gx, gz] = [(v.x - s.speed.x) * takes, (v.z - s.speed.z) * takes];
        s.speed.x += gx;
        s.speed.y += (v.y - s.speed.y) * takes;
        s.speed.z += gz;
        const drag = LANTERN_SWING.air * Math.hypot(s.speed.x, s.speed.z);
        const [x, z] = [gx / h + drag * s.speed.x, gz / h + drag * s.speed.z];
        [ax, az] = [c * x - sn * z, sn * x + c * z];
      }
      if (worn) {
        for (let k = 0; k < now.length; k++) between[k] = s.legs[k] + (now[k] - s.legs[k]) * u;
        about.legs = between;
      } else about.legs = undefined;
      about.high = high === Infinity ? high : was + (high - was) * u;
      about.soon = about.high + Math.min(0, s.speed.y) * LANTERN_SWING.ahead;
      stepSwing(s, ax, az, h, held, about);
    }
    s.seen = 2;
  }
  s.at.copy(pivot);
  s.still = still;
  if (worn) s.legs.set(now);
  s.high = high;
  turn.setFromAxisAngle(UP, yaw);
  dir.set(s.x, s.y, s.z).applyQuaternion(turn);
  hang.setFromUnitVectors(down, dir).multiply(turn); // plumb but for its swing, turned with his hips
  f.lantern.quaternion.copy(torso.invert()).multiply(hang); // in the torso's own frame, which it hangs from
}
