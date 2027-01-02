/**
 * Its look (docs/BOSS_MOTION.md): the head goes to its quarry before the body does, the neck with it and a little of the chest, and
 * follows it up, down and round as far as such a neck goes; now and then it looks a hair aside and back, as eyes do. What turning of the
 * head its clip has is mostly given up for it while there is a quarry; in a move of its own the head does what the move has it do, and
 * is only drawn some of the way to who it is meant for. Who has gone round it is looked for quickly, and before the body comes round to him.
 * And one that reels from a blow looks at nobody: its head goes where that threw it. Pure numbers, no Three.js.
 */

import { GAZE } from '../../../data/motion/motionTuning';
import type { MotionGaze } from '../../../data/motion/motionTypes';
import { chase, drift, near, smooth } from './drift';
import { add, type Posture } from './posture';
import type { Rig } from './rig';
import { faceOf, type Stand } from './stand';

const DEG = Math.PI / 180;

export interface Look {
  yaw: number; // where it looks off its facing, radians, + to its left
  up: number;
  vYaw: number;
  vUp: number;
  on: number; // how far it is looking at anything
  at: number; // seconds since it last shifted
  next: number;
  glances: number;
  aside: [yaw: number, up: number];
  laid: Float32Array; // what its head was last turned by for it, down and round, and how fast that changes
  held: [down: number, round: number]; // and what that was as a blow put it out
}
export const createLook = (seed: number): Look => ({ yaw: 0, up: 0, vYaw: 0, vUp: 0, on: 0, at: 0, next: 1 + 2 * seed, glances: Math.floor(seed * 89), aside: [0, 0], laid: new Float32Array(4), held: [0, 0] });

export interface Quarry { left: number; up: number; ahead: number } // where it is from the body's feet, metres in the model's size

const TURNS = 0.25; // radians a second: slower than this it does not come round
const BEHIND = 1.1; // radians short of straight behind it: from there on a look that way is given up little by little
const F = new Float32Array(3);
const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));

/** A step of a spring that comes home without swinging past. */
function follow(x: number, v: number, to: number, w: number, dt: number): [x: number, v: number] {
  const e = Math.exp(-w * dt);
  const off = x - to;
  const k = (v + w * off) * dt;
  return [to + (off + k) * e, (v - w * k) * e];
}

/** A way to look (a unit vector) as the one turn that brings a level look to it, into `out`: about x (down) and y (to its left). It goes on smoothly past the upright, where a bearing would leap round. */
function turnTo(x: number, y: number, z: number, out: [number, number]): void {
  const across = Math.hypot(x, y);
  const off = Math.acos(clamp(z, -1, 1));
  const k = across > 1e-4 ? (off * smooth((Math.PI - off) / BEHIND)) / across : 0; // (straight behind there is no one way round: nothing)
  [out[0], out[1]] = [-y * k, x * k];
}
const C: [number, number] = [0, 0];
const own: [number, number] = [0, 0];
const to: [number, number] = [0, 0];

/** `turns`: how fast it comes round, radians a second; `busy`: how far it is about a move of its own, 0 to 1; `acts`: or about that or an act (a howl, a change of phase); `reels`: how far a blow has just put it out. */
export function layGaze(p: Posture, rig: Rig, spec: MotionGaze, look: Look, stand: Stand, quarry: Quarry | null, turns: number, dt: number, amount: number, busy: number, acts: number, reels: number, root: number): void {
  if (rig.head < 0) return;
  look.on += ((quarry ? 1 : 0) - look.on) * near(0.35 * root, dt);
  if (quarry) {
    look.at += dt;
    if (look.at > look.next) { // a small shift of the eye, and on to the next
      look.glances++;
      look.at = 0;
      look.next = (1.3 + 1.4 * (1 + drift(look.glances * 2.9, 1))) * root;
      const held = drift(look.glances * 4.1, 2) > -0.1; // (as often as not it comes back to the face)
      look.aside = held ? [0, 0] : [5 * DEG * drift(look.glances * 3.3, 3), 3 * DEG * drift(look.glances * 3.9, 4)];
    }
    const o = rig.head * 3;
    const [dx, dy, dz] = [quarry.left - stand.p[o], quarry.up - stand.p[o + 1], quarry.ahead - stand.p[o + 2]];
    const flat = Math.hypot(dx, dz);
    let yaw = Math.atan2(dx, dz) + look.aside[0];
    const way = Math.abs(turns) > TURNS ? turns : look.yaw;
    if (Math.abs(yaw) > 2.2 && yaw * way < 0) yaw = way; // (behind it: it looks for him over the shoulder it turns to, and does not swing its head from one to the other)
    const up = Math.atan2(dy, Math.max(flat, 0.2)) + look.aside[1];
    const lost = smooth((Math.abs(clamp(yaw, -spec.yaw * DEG, spec.yaw * DEG) - look.yaw) - GAZE.lost[0]) / (GAZE.lost[1] - GAZE.lost[0]));
    const w = (2 * Math.PI * spec.hz * (1 + (GAZE.finds - 1) * lost)) / root; // (who is still before it is followed with the eyes; who is gone round it is looked for with all of the head)
    [look.yaw, look.vYaw] = follow(look.yaw, look.vYaw, clamp(yaw, -spec.yaw * DEG, spec.yaw * DEG), w, dt);
    [look.up, look.vUp] = follow(look.up, look.vUp, clamp(up, -spec.down * DEG, spec.up * DEG), w, dt);
  }
  const much = look.on * amount;
  if (much < 1e-3) {
    look.laid.fill(0);
    return;
  }
  faceOf(stand, rig.head, 0, 0, 1, F);
  turnTo(F[0], F[1], F[2], own);
  const level = Math.cos(look.up);
  turnTo(Math.sin(look.yaw) * level, Math.sin(look.up), Math.cos(look.yaw) * level, to);
  const share = much * (1 + (GAZE.busy - 1) * busy);
  const lost = 1 - (spec.keep ?? GAZE.keep) * (1 - busy);
  const thrown = (spec.throws ?? 0) * acts * smooth((to[0] - own[0] - GAZE.thrown[0]) / (GAZE.thrown[1] - GAZE.thrown[0])); // (a head its blow or its act throws back to howl, or to call on what is above, is not drawn down again)
  const { laid } = look;
  for (const c of [0, 1] as const) { // (where its clip flings its head about, tumbling out of the air or thrown back, its look cannot be kept against that from one picture to the next: it comes back to it as a neck can)
    const wants = (to[c] - lost * own[c]) * share * (c ? 1 : 1 - thrown);
    if (reels <= 0) look.held[c] = laid[c];
    chase(C, laid[c], laid[c + 2], wants + (look.held[c] - wants) * reels, GAZE.gathers / root, dt); // (put out by a blow it holds its head to nobody: where that throws it from how it was held, it goes)
    [laid[c], laid[c + 2]] = C;
  }
  const [down, round] = laid;
  const { chest } = spec;
  add(rig.trunk.length || rig.hung ? p.chest : p.hips, down * chest * 0.6, round * chest, 0); // (one that has no chest over its hips turns all of itself a little)
  add(p.head, down, round, -0.12 * round); // (a head turned is a little tilted)
}
