/**
 * Where somebody looks (render/personActs/): the head goes to a point of the figure's frame, quickly but not from a standstill to full pace in one picture; it is on its way
 * before the shoulders are, and goes with them once the neck is at its end. An act gives the point; the chest it stands on may turn under it. Render only.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import type { Figure } from '../figures';
import { clamp, Follower, inFigure, turnOf, V } from './limbs';

/** What is laid over the look: radians the head tips to its left shoulder... */
export interface Over {
  tilt?: number;
  nod?: number; // ...and, at once, down
  shake?: number; // ...and to its left
  quick?: number; // how much quicker than usual it goes there
}

const NECK = { yaw: 1.15, up: 0.75, down: 0.72, tilt: 0.55 } as const;

export class Gaze {
  private readonly yaw: Follower;
  private readonly pitch: Follower;
  private readonly tilt: Follower;
  private readonly begins: readonly [yaw: Follower, pitch: Follower];

  constructor(hz = 1.35, damping = 0.86) {
    this.yaw = new Follower(hz, damping, true);
    this.pitch = new Follower(hz * 0.88, damping);
    this.tilt = new Follower(hz * 0.65, 0.95);
    this.begins = [new Follower(hz * 2.4, 1, true), new Follower(hz * 2.4, 1)];
  }

  /** Turns the head toward `at`. Set after the chest. */
  look(f: Figure, at: THREE.Vector3, dt: number, over: Over = {}): void {
    const to = at.clone().sub(this.eyes(f));
    this.angles(f, Math.atan2(to.x, to.z), -Math.atan2(to.y, Math.hypot(to.x, to.z)), dt, over);
  }

  /** The same by angles in the figure's frame: to its left, and down. */
  angles(f: Figure, yaw: number, down: number, dt: number, { tilt = 0, nod = 0, shake = 0, quick = 1 }: Over = {}): void {
    const under = turnOf(f, f.torso);
    const chest = new THREE.Euler().setFromQuaternion(under, 'YXZ');
    const step = dt * quick;
    const y = this.yaw.step(this.begins[0].step(chest.y + clamp(wrapAngle(yaw - chest.y), -NECK.yaw, NECK.yaw), step), step);
    const p = this.pitch.step(this.begins[1].step(clamp(down, chest.x - NECK.up, chest.x + NECK.down), step), step);
    const own = new THREE.Euler().setFromQuaternion(under.invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(p + nod, y + shake, this.tilt.step(tilt, dt), 'YXZ'))), 'YXZ');
    f.head.rotation.set(clamp(own.x, -0.8, 0.8), clamp(own.y, -1.25, 1.25), clamp(own.z, -NECK.tilt, NECK.tilt), 'YXZ');
  }

  /** Something else has turned the head: it goes on from there. */
  from(f: Figure): void {
    const e = new THREE.Euler().setFromQuaternion(turnOf(f, f.head), 'YXZ');
    this.yaw.at = this.begins[0].at = e.y;
    this.pitch.at = this.begins[1].at = e.x;
    this.tilt.at = e.z;
  }

  /** Where they look from. */
  eyes(f: Figure): THREE.Vector3 {
    return inFigure(f, f.torso, f.head.position.clone()).add(V(0, 0.12, 0.05));
  }
}
