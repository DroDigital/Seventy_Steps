/**
 * The way a body goes, as its legs have to answer it (docs/BOSS_MOTION.md). The simulation faces a horror to its quarry and then moves
 * it any way it likes: in, back, or round at the full angle of its side; and it starts and stops between one step and the next. Here
 * that is read from picture to picture: how fast it goes and which way off its facing, whether that is better walked backward, how long
 * a stride suits the speed, and how far its hips, its chest and its feet come round to it. Pure numbers, no Three.js.
 */

import type { MotionSteps } from '../../../data/motion/motionTypes';
import { PACE } from '../../../data/motion/motionTuning';
import { near } from './drift';

export interface Pace {
  left: number; // metres a second, to its left and ahead, evened a little
  ahead: number;
  speed: number;
  yaw: number; // radians a second it turns, evened
  heading: number; // the way it goes off the way it faces, radians, + to its left
  back: boolean; // it walks backward: its loop goes the other way round
  path: number; // how far its feet's path is turned off straight ahead (or straight behind)
  stride: number; // how long its stride is against its clip's
  under: number; // metres a second the ground goes by under its feet, evened: more than its speed, as it wheels
  hips: number; // radians the hips, the chest and the feet have come round
  chest: number;
  feet: number;
  going: number; // seconds it has been going, or below nought, standing
}

export const createPace = (): Pace => ({ left: 0, ahead: 0, speed: 0, yaw: 0, heading: 0, back: false, path: 0, stride: 1, under: 0, hips: 0, chest: 0, feet: 0, going: -1 });

export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export interface Went {
  left: number; // metres in its own size since the last picture, to its left as it faces now
  ahead: number;
  yaw: number; // radians it has turned
}

/**
 * One picture on. `under`: how fast the ground goes by under its feet, metres a second; `moving`: its legs are walking it; `natural`: the
 * speed its loop is made for; `root`: the time its size takes, against a man's. True when it has gone over from walking ahead to walking backward, or back again.
 */
export function stepPace(p: Pace, went: Went, under: number, dt: number, moving: boolean, natural: number, root: number, steps: MotionSteps | null): boolean {
  if (dt <= 0) return false;
  const [left, ahead] = [went.left / dt, went.ahead / dt];
  const off = moving && p.going < 0; // it sets off
  const even = near(PACE.even * root, dt);
  if (off) [p.left, p.ahead, p.under] = [left, ahead, under];
  else [p.left, p.ahead, p.under] = [p.left + (left - p.left) * even, p.ahead + (ahead - p.ahead) * even, p.under + (under - p.under) * even];
  p.yaw += (went.yaw / dt - p.yaw) * near(PACE.even, dt);
  p.speed = Math.hypot(p.left, p.ahead);
  p.going = moving ? Math.max(0, p.going) + dt : Math.min(0, p.going) - dt;
  const was = p.back;
  if (moving && p.speed > PACE.least) {
    const way = Math.atan2(p.left, p.ahead);
    if (off) p.heading = way;
    else {
      const turn = wrap(way - p.heading);
      const most = (PACE.round / root) * dt;
      p.heading = wrap(p.heading + Math.min(most, Math.max(-most, turn * near(PACE.wheel * root, dt))));
    }
    const about = Math.abs(p.heading);
    if (steps?.any) p.back = false;
    else if (off) p.back = about > PACE.back[0];
    else if (!p.back && about > PACE.back[0]) p.back = true;
    else if (p.back && about < PACE.back[1]) p.back = false;
  }
  p.path = steps && moving ? wrap(p.back ? p.heading - Math.PI : p.heading) : 0;
  const come = near(PACE.come * root, dt);
  const share = (of: number): number => (steps ? Math.min(PACE.most, Math.max(-PACE.most, p.path * of)) : 0);
  p.hips += (share(steps?.turn.hips ?? 0) - p.hips) * come;
  p.chest += (share(steps?.turn.chest ?? 0) - p.chest) * come;
  p.feet += (share(steps?.turn.feet ?? 0) - p.feet) * come;
  if (steps) { // half of a change of speed is a longer stride, half a quicker one; to the side and backward it is shorter
    const [short, long] = steps.stride;
    const wants = moving ? Math.sqrt(Math.max(0.05, p.under) / Math.max(0.05, natural)) * (1 - PACE.aside * Math.abs(Math.sin(p.path))) * (p.back ? PACE.behind : 1) : 1;
    const stride = Math.min(long, Math.max(short, wants));
    p.stride = off ? stride : p.stride + (stride - p.stride) * near(PACE.lengthen * root, dt);
  } else p.stride = 1;
  return moving && !off && was !== p.back;
}
