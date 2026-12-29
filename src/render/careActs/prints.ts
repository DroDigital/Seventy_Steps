/**
 * Where somebody who stands has set their feet (2026-12-29; render/careActs/): a sole that is down stays where it is on the ground while the body turns or is moved a little over it, and
 * goes after it in a step, one foot at a time, once it is far enough off. A move that lifts a foot itself (posture.ts `Score`) has it to itself for as long. Render only.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import { clamp, V, type Side } from '../personActs/limbs';
import { SIDES, type Posture } from './posture';

const STEP = { seconds: 0.44, lift: 0.075, off: 0.11, turned: 0.45, up: 0.02 } as const; // `off`, `turned`: metres and radians a sole may be from where it is wanted; `up`: this far over its place it is being lifted by the move itself

interface Print {
  x: number; // in the world
  z: number;
  yaw: number;
  from: { x: number; z: number; yaw: number };
  t: number; // 0 to 1 through a step; 1: it is down
  up: number; // metres it is off the ground by its own step
}

export class Prints {
  private readonly feet: Partial<Record<Side, Print>> = {};
  private next: Side = 'R';

  /** Nothing is known of them: they are down wherever they are next wanted. */
  forget(): void {
    delete this.feet.R;
    delete this.feet.L;
  }

  /** Whether one is off the ground. */
  get stepping(): boolean {
    return SIDES.some((s) => (this.feet[s]?.t ?? 1) < 1);
  }

  /** `flat`: how high an ankle is over the sole. The posture's feet are put where they are. */
  step(p: Posture, root: THREE.Object3D, dt: number, flat: number): void {
    const [s, c] = [Math.sin(root.rotation.y), Math.cos(root.rotation.y)];
    const [kx, kz] = [root.scale.x, root.scale.z];
    const ahead = V();
    const want = (side: Side): { x: number; z: number; yaw: number } => {
      const { ankle, turn } = p.foot[side];
      ahead.set(0, 0, 1).applyQuaternion(turn);
      const [x, z] = [ankle.x * kx, ankle.z * kz];
      return { x: root.position.x + x * c + z * s, z: root.position.z - x * s + z * c, yaw: wrapAngle(root.rotation.y + Math.atan2(ahead.x, ahead.z)) };
    };
    const wanted = { R: want('R'), L: want('L') };
    for (const side of SIDES) this.feet[side] ??= { ...wanted[side], from: { ...wanted[side] }, t: 1, up: 0 };
    const off = (side: Side): number => {
      const [f, w] = [this.feet[side]!, wanted[side]];
      return Math.max(Math.hypot(f.x - w.x, f.z - w.z) / STEP.off, Math.abs(wrapAngle(f.yaw - w.yaw)) / STEP.turned);
    };
    const free = (side: Side): boolean => p.foot[side].ankle.y > flat + STEP.up;
    if (!this.stepping && !free('R') && !free('L')) {
      const side = off(this.next) > 0.35 && off('R') + off('L') > 1.35 ? this.next : off('R') > off('L') ? 'R' : 'L';
      if (off(side) > 1 || (side === this.next && off('R') + off('L') > 1.35)) {
        const f = this.feet[side]!;
        [f.from, f.t] = [{ x: f.x, z: f.z, yaw: f.yaw }, 0];
        this.next = side === 'R' ? 'L' : 'R';
      }
    }
    for (const side of SIDES) {
      const [f, w, foot] = [this.feet[side]!, wanted[side], p.foot[side]];
      if (free(side)) {
        const k = Math.exp(-dt * 10); // (the move has it: it is led over to where that wants it)
        f.x = w.x + (f.x - w.x) * k;
        f.z = w.z + (f.z - w.z) * k;
        f.yaw = w.yaw + wrapAngle(f.yaw - w.yaw) * k;
        [f.t, f.up] = [1, f.up * k];
      } else f.up *= Math.exp(-dt * 20);
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / STEP.seconds);
        const u = clamp((f.t - 0.2) / 0.62);
        const k = u * u * (3 - 2 * u);
        f.x = f.from.x + (w.x - f.from.x) * k;
        f.z = f.from.z + (w.z - f.from.z) * k;
        f.yaw = f.from.yaw + wrapAngle(w.yaw - f.from.yaw) * k;
        f.up = STEP.lift * Math.sin(Math.PI * f.t) ** 2;
      }
      const [dx, dz] = [f.x - root.position.x, f.z - root.position.z];
      foot.ankle.x = (dx * c - dz * s) / kx;
      foot.ankle.z = (dx * s + dz * c) / kz;
      foot.ankle.y += f.up;
      foot.turn.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), wrapAngle(f.yaw - w.yaw)));
      foot.turn.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.15 * Math.sin(2 * Math.PI * f.t) * (f.t < 1 ? 1 : 0)));
      foot.knee.applyAxisAngle(V(0, 1, 0), 0.7 * wrapAngle(f.yaw - w.yaw));
    }
  }
}
