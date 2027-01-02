/**
 * What his body does under the thing in the night sky, and on later nights while nobody moves him (2027-01-02; docs/OUTSIDENESS.md 4.3, 4.4), laid over his own stand (playerPose.ts). He has
 * heard that the crickets are gone before he looks up. His face goes up to the point, his ribs open after it, and his hands come a little off him, as of one who has forgotten them. As it
 * comes down his head goes on back, his shoulders are drawn up and his free hand is at his breast. While they have stopped nothing of him moves, not even breath. When there is a light on
 * him that hand comes away from him and turns up, as of one who feels for the first drop of rain, and he looks at it. Whoever looks away has his face down and aside at once, and the rest
 * of him comes after. Later it is only his face that goes up to it, or down to a certain spot on the floor. His boots, his turning to it and the half step back are the simulation's
 * (systems/claim.ts, claimAfter.ts; playerFooting.ts). Render only.
 */

import * as THREE from 'three';
import { wrapAngle } from '../core/geom';
import { CLAIM, course, type Key } from '../data/claimScene';
import { CLAIM_GRASS } from '../data/claimLens';
import { SIM } from '../data/tuning';
import { idleGaze } from '../systems/claimAfter';
import type { Claiming } from '../systems/claim';
import type { Game } from '../systems/components';
import { reachLeft } from './careHand';
import { ARMS, copyBody, mixArms, newBody, type BodyPose } from './playerRig';

const { clamp, lerp } = THREE.MathUtils;
const DEG = Math.PI / 180;

/** What is laid over his stand: angles in radians, the rest shares from 0 to 1. */
export interface LooksUp {
  on: number; // how far his head is taken over from his own stand
  face: number; // how far his face is raised from level (negative: lowered)...
  aside: number; // ...turned to his left...
  tilt: number; // ...and leant to one side
  opens: number; // how far his ribs are bent back (negative: bowed)
  heels: number; // his weight gone back onto his heels
  off: number; // his hands a little off him
  shrinks: number; // his shoulders drawn up and on, his knees given
  lifts: number; // his free hand brought up before his breast...
  palm: number; // ...and held out from there, turned up
}

type Parts = Readonly<Record<keyof LooksUp, readonly Key[]>>;
const ALL: readonly (keyof LooksUp)[] = ['on', 'face', 'aside', 'tilt', 'opens', 'heels', 'off', 'shrinks', 'lifts', 'palm'];
/** Those that are angles: their tables are in degrees. */
const ANGLES: ReadonlySet<keyof LooksUp> = new Set(['face', 'aside', 'tilt', 'opens']);

/** By the seconds of the scene. In the cut of the dark (71.4) he stands again as he stood before it. */
const SCENE: Parts = {
  on: [[1.6, 0], [4.6, 1], [70, 1], [71.3, 0]],
  face: [[2.4, 0], [8, 21], [14, 26], [30, 29], [36, 33], [42, 41], [50, 49], [54, 52], [59.7, 52], [62.4, 45], [64.8, -25], [68.2, -27], [70.4, -8], [71.3, 0]],
  aside: [[14, 0], [22, 3], [30, -3], [38, 1], [46, -2], [54, 0], [62, 0], [64.8, 9], [68.2, 9], [70.6, 0]],
  tilt: [[30, 0], [45, 3], [54, 6], [59.7, 6], [63, 0]],
  opens: [[6, 0], [14, 4], [26, 7], [36, 9], [45, 12], [54, 14], [59.7, 14], [63, 5], [66, -4], [70.8, 0]],
  heels: [[13, 0], [24, 0.45], [36.6, 0.6], [37.8, 1], [60, 1], [64, 0.15], [68, 0]],
  off: [[11, 0], [20, 1], [38, 1], [46, 0.35], [54, 0.2], [62, 0.2], [66, 0]],
  shrinks: [[41, 0], [47, 0.55], [54, 1], [59.8, 1], [62.6, 0.25], [66, 0]],
  lifts: [[42.5, 0], [47.5, 0.8], [53.4, 1], [69.2, 1], [71.3, 0]],
  palm: [[61.2, 0], [64, 1], [68.6, 1], [70.6, 0.6], [71.3, 0.45]],
};
/** By the seconds since he looked away: how far he has gone over to it from wherever he was, and how far he is out of it again. */
const TURNS: readonly Key[] = [[0, 0], [0.3, 1]];
const COMES: readonly Key[] = [[0, 0], [0.55, 1]]; // (his ribs, his shoulders and his hand after his face)
const LEAVES: readonly Key[] = [[1.7, 0], [3.8, 1]];
const AWAY: LooksUp = { on: 1, face: -36 * DEG, aside: -24 * DEG, tilt: -5 * DEG, opens: -11 * DEG, heels: 0.3, off: 0, shrinks: 1, lifts: 0.85, palm: 0 };
/** While the key for it is held: his face begins to go down. */
const WAVERS = { face: -13 * DEG, aside: -7 * DEG, shrinks: 0.3 } as const;
/** In the silence before it, if he stands: he listens. By its seconds. */
const LISTENS: Partial<Parts> = { on: [[0.7, 0], [1.9, 1]], face: [[0.7, 0], [2.2, 7]], aside: [[0.9, 0], [2.3, 13], [4.6, 13], [6.4, -4], [9, 0]], tilt: [[0.9, 0], [2.3, -4], [6.4, 0]] };
/** While they have stopped his own clock stands too, his breath with it: the share of it that is taken. */
const HELD: readonly Key[] = [[53.95, 0], [54.2, 1], [59.6, 1], [61, 0]];

const none = (): LooksUp => ({ on: 0, face: 0, aside: 0, tilt: 0, opens: 0, heels: 0, off: 0, shrinks: 0, lifts: 0, palm: 0 });

function read(parts: Partial<Parts>, t: number, into: LooksUp): LooksUp {
  for (const k of ALL) into[k] = parts[k] ? course(parts[k], t) * (ANGLES.has(k) ? DEG : 1) : 0;
  return into;
}

/** What he does `t` seconds into the scene, if he looked away at `away` (or -1), the key for that held so far as `turning`. */
export function looksAt(t: number, away: number, turning: number, into: LooksUp = none()): LooksUp {
  read(SCENE, away < 0 ? t : away, into);
  if (away < 0) {
    const k = turning * turning * (3 - 2 * turning);
    into.face += WAVERS.face * k;
    into.aside += WAVERS.aside * k;
    into.shrinks = Math.min(1, into.shrinks + WAVERS.shrinks * k);
    return into;
  }
  const since = t - away;
  const [turned, come, left] = [course(TURNS, since), course(COMES, since), 1 - course(LEAVES, since)];
  for (const k of ALL) into[k] = lerp(into[k], AWAY[k], k === 'on' || k === 'face' || k === 'aside' ? turned : come) * left;
  return into;
}

/** How much of his own clock is taken from him at that second. */
export const heldAt = (t: number, away: number): number => (away < 0 ? course(HELD, t) : 0);

/** On a later night: his face up to the point, or down to that spot on the floor; how far either can turn on his neck; and the seconds he takes to it, and from it once he is moved. */
const LATER = { up: 28 * DEG, down: -31 * DEG, neck: 62 * DEG, opens: 4 * DEG, off: 0.5, comes: 2.6, goes: 0.4 } as const;

export interface LookUp {
  /** What is laid over his stand this frame, or null: nothing is. `yaw`: how he stands; `stands`: whether he does, and is at nothing else. */
  of(alpha: number, dt: number, yaw: number, stands: boolean): LooksUp | null;
  /** The seconds his own clock is behind the world's. */
  readonly late: number;
}

export function createLookUp(g: Game): LookUp {
  const now = none();
  let late = 0;
  let k = 0; // how far he is in looking at it on a later night, or in listening
  let kind: 'up' | 'down' | 'hush' | null = null;
  const smooth = (x: number): number => x * x * (3 - 2 * x);
  const wanted = (c: Claiming | undefined): typeof kind => (c ? (c.stage === 'hush' ? 'hush' : null) : idleGaze(g));
  return {
    of(alpha, dt, yaw, stands) {
      const c = g.overworld?.claiming;
      if (c?.stage === 'scene') {
        kind = null;
        k = 0;
        const t = c.t + alpha / SIM.hz;
        late = c.away < 0 && t < CLAIM_GRASS.at ? late + dt * heldAt(t, c.away) : 0; // (it is given back in the dark)
        return looksAt(t, c.away, c.turning, now);
      }
      late = 0;
      const want = stands ? wanted(c) : null;
      if (want && (k <= 0 || want === kind)) [kind, k] = [want, Math.min(1, k + dt / LATER.comes)];
      else k = Math.max(0, k - dt / LATER.goes);
      if (k <= 0) return (kind = null);
      if (kind === 'hush') {
        read(LISTENS, c?.t ?? 0, now);
        now.on *= Math.min(1, k * LATER.comes);
        return now;
      }
      const [s, off] = [smooth(k), clamp(wrapAngle(CLAIM.bearing - yaw), -LATER.neck, LATER.neck)];
      Object.assign(now, none(), { on: s, face: (kind === 'up' ? LATER.up : LATER.down) * s, aside: off * s, opens: (kind === 'up' ? LATER.opens : -LATER.opens) * s, off: kind === 'up' ? LATER.off * s : 0 });
      return now;
    },
    get late() {
      return late;
    },
  };
}

const [X, Z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)];
const Q = (): THREE.Quaternion => new THREE.Quaternion();
const turn = (axis: THREE.Vector3, a: number): THREE.Quaternion => Q().setFromAxisAngle(axis, a);
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
/** Where his left palm is, and which way it and its fingers look, in his own frame: laid at his breastbone, and held out before him. */
const BREAST = { to: V(0.025, 1.3, 0.175), palm: V(0.18, -0.05, -1), fingers: V(-0.9, 0.42, 0.08) };
const OUT = { to: V(0.15, 1.13, 0.385), palm: V(-0.16, 0.95, -0.27), fingers: V(-0.3, 0.16, 0.94) };
const OVER = newBody();

/** One joint of an arm turned by so much, in the frame of the one it hangs on. */
function bend(b: BodyPose, joint: (typeof ARMS)[number], by: THREE.Quaternion): void {
  const i = ARMS.indexOf(joint) * 4;
  Q().fromArray(b.arms, i).premultiply(by).toArray(b.arms, i);
}

/** `b` looking up, or down, as `l` has it. `time`: his own clock. */
export function layLook(b: BodyPose, l: LooksUp, time: number): void {
  const breath = Math.sin(time * 1.25);
  const back = l.opens + 0.006 * breath * l.on;
  for (const [part, share] of [['body', 0.3], ['torso', 0.7], ['chest', 1]] as const) b[part].premultiply(turn(X, -back * share));
  b.hips.z += 0.15 * l.opens - 0.016 * l.heels - 0.014 * l.shrinks; // (his hips go on as his ribs go back: he does not fall over)
  b.hips.y -= 0.007 * l.heels + 0.024 * l.shrinks;

  const face = new THREE.Euler(-l.face + 0.011 * breath * l.on, l.aside + 0.012 * Math.sin(time * 0.53) * l.on, l.tilt, 'YXZ');
  b.head.slerp(Q().setFromEuler(face), clamp(l.on, 0, 1));

  if (l.off > 0) {
    bend(b, 'armL', turn(Z, 0.15 * l.off));
    bend(b, 'elbowL', turn(X, -0.24 * l.off));
    bend(b, 'armR', turn(Z, -0.05 * l.off));
  }
  if (l.shrinks > 0) {
    bend(b, 'clavL', Q().setFromEuler(new THREE.Euler(0, -0.16 * l.shrinks, 0.25 * l.shrinks)));
    bend(b, 'clavR', Q().setFromEuler(new THREE.Euler(0, 0.16 * l.shrinks, -0.2 * l.shrinks)));
  }
  if (l.lifts <= 0) return;
  copyBody(b, OVER);
  const at = (x: keyof typeof OUT): THREE.Vector3 => BREAST[x].clone().lerp(OUT[x], l.palm);
  const to = at('to').add(V(0, 0.045 * Math.sin(Math.PI * l.palm) + 0.004 * breath, 0)); // (by way of a little over the two: an arm swings about its elbow)
  to.add(V(0, 0, b.hips.z)); // (where his ribs have gone it goes with them)
  reachLeft(OVER, to, { palm: at('palm').normalize(), fingers: at('fingers').normalize() });
  mixArms(b, OVER, clamp(l.lifts, 0, 1), 1);
}

/** How far each finger of that glove is from open (0) to a fist (1): eased at his breast, and open when it is held out, the little one always a little more. */
export const fingersUp = (l: LooksUp, i: number): number => lerp(0.34 + 0.05 * i, 0.1 + 0.035 * i, l.palm);
