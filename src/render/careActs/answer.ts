/**
 * How somebody answers to the hand that is held out to them (2026-12-29; docs/IN_YOUR_CARE.md 2.3), whoever they are and whatever they are at: laid over the posture they have, and always a
 * moment late. A hand on the shoulder: they look up to whose it is, that shoulder gives under it, the breath goes out of them, and after a while their other hand comes up and lies
 * on it. Taken by the arm: the shoulder is drawn on, they look at the hand and then at the face, their weight goes over toward it, and when it lets go they come: bent, a step behind,
 * their arm still where it was held, until their own walk has them again. Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import { clamp, Follower, ramp, V, type Side } from '../personActs/limbs';
import type { Posture } from './posture';
import type { CareMoment } from './types';

/** What of them is free to answer. */
export interface Free {
  R: boolean; // a hand that has nothing to hold
  L: boolean;
  torso: number; // how much their back gives, 0 to 1 (one who lies on it: little)
  legs: boolean; // whether their hips are this act's to move
}

const UP = V(0, 1, 0);
const LATE = { look: 0.24, gives: 0.12, hand: 0.72, comes: 0.45 } as const; // seconds

export class Answer {
  private readonly look = new Follower(1.5, 0.9);
  private readonly gives = new Follower(1.6, 0.6); // (it dips under the hand, and comes back up a little)
  private readonly covers = new Follower(0.85, 1);
  private readonly comes = new Follower(0.8, 1);
  private readonly leaves = new Follower(1.1, 1); // their eyes, off him again as they come
  private side: Side = 'R';
  private kind: 'hand' | 'arm' = 'hand';
  private since = 0;
  private gone = 9; // seconds since it was let go
  private readonly at = V();

  /** Whether there is anything of it. */
  get much(): number {
    return Math.max(...[this.look, this.gives, this.covers, this.comes].map((f) => Math.abs(f.at || 0)));
  }

  step(f: Figure, p: Posture, m: CareMoment, free: Free): void {
    const { hand, dt } = m;
    for (const w of [this.look, this.gives, this.covers, this.comes]) if (Number.isNaN(w.at)) w.at = 0;
    if (hand) {
      if (this.gone > 0) [this.kind, this.gone, this.since] = [hand.kind, 0, 0];
      this.since += dt;
      if (hand.at) {
        if (this.since < 0.3) this.side = hand.at.x > 0 ? 'L' : 'R';
        this.at.copy(hand.at);
      }
    } else this.gone += dt;
    const [on, arm] = [!!hand, this.kind === 'arm'];
    const after = (late: number): number => (on && this.since > late ? 1 : 0);
    const led = arm && this.since > 0.7 && this.gone < 2.2; // it has let go, and they come
    const other: Side = this.side === 'R' ? 'L' : 'R';
    const look = clamp(this.look.step(after(LATE.look) || (this.gone < 0.7 && this.since > 0.4) ? 1 : 0, dt), 0, 1.05);
    const gives = this.gives.step(after(LATE.gives), dt);
    const covers = this.covers.step(!arm && free[other] && m.speed < 0.2 ? after(LATE.hand) : 0, dt);
    const comes = this.comes.step(arm && (after(LATE.comes) || led) ? 1 : 0, dt);
    if (Number.isNaN(this.leaves.at)) this.leaves.at = 0;
    const leaves = this.leaves.step(led && !on ? 1 : 0, dt);
    if (this.much < 0.002) return;
    const s = this.side === 'R' ? -1 : 1; // that shoulder: to their right, or to their left

    // the ribs: down on that side and back under a hand; drawn on by the arm, and bent
    const t = free.torso;
    const lean = new THREE.Euler(t * (0.05 * gives + 0.24 * comes), t * s * (0.09 * gives * (arm ? -1 : 1) - 0.3 * comes), t * -s * (0.085 * gives + 0.05 * comes), 'YXZ');
    p.torso.multiply(new THREE.Quaternion().setFromEuler(lean));
    if (free.legs) p.hips.y -= 0.02 * gives * t;
    const ribs = p.body.clone().multiply(p.torso);

    // the eyes: to the hand first, where it takes them by the arm, then to whoever's it is
    if (look > 0.002 && m.me) {
      const neck = f.head.position.clone().applyQuaternion(ribs).add(p.hips).add(V(0, 0.1, 0));
      const to = m.me.clone().lerp(this.at, arm ? 0.8 * (1 - ramp(this.since, 0.35, 0.95)) : 0.25 * (1 - ramp(this.since, 0.2, 0.6))).sub(neck);
      const own = to.applyQuaternion(ribs.clone().invert());
      const [yaw, down] = [clamp(Math.atan2(own.x, own.z), -1.15, 1.15), clamp(-Math.atan2(own.y, Math.hypot(own.x, own.z)), -0.72, 0.6)];
      p.head.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(down, yaw, -0.09 * s * gives, 'YXZ')), clamp(look, 0, 1) * (0.92 - 0.42 * clamp(leaves, 0, 1)));
    }
    // the hand that comes up and lies on his
    if (covers > 0.002) {
      const h = p.hand[other];
      const to = this.at.clone().add(V(-s * 0.035, 0.035, 0.05).applyQuaternion(ribs));
      const k = clamp(covers, 0, 1);
      h.at.lerp(to, k).add(V(0, 0, 0.5 * k * (1 - k)).applyQuaternion(ribs)); // (out round the breast, not through it)
      h.fingers.lerp(V(s, 0.42, -0.1).applyQuaternion(ribs), k).normalize();
      h.palm.lerp(V(0, -0.35, -1).applyQuaternion(ribs), k).normalize();
      h.elbow.lerp(V(-s * 0.6, -0.75, 0.75).applyQuaternion(ribs), k).normalize();
      h.curl += (-0.75 - h.curl) * k;
    }
    // the arm that was taken: held a little out and on, the elbow bent, until they walk by themselves
    if (comes > 0.002) {
      const h = p.hand[this.side];
      const k = clamp(comes, 0, 1) * 0.85;
      const shoulder = V(s * 0.27, 0.57, 0);
      h.at.lerp(shoulder.add(V(s * 0.1, -0.36, 0.34)).applyQuaternion(ribs).add(p.hips), k);
      h.fingers.lerp(V(-s * 0.1, -0.2, 1).applyQuaternion(ribs), k).normalize();
      h.palm.lerp(V(-s, -0.5, 0).applyQuaternion(ribs), k).normalize();
      h.elbow.lerp(V(s * 0.8, -0.7, -0.6).applyQuaternion(ribs), k).normalize();
    }
    void UP;
  }
}
