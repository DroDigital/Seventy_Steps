/**
 * What hangs on somebody and comes late (render/personActs/): the panels of a coat or a skirt, which stay where they were a moment longer than the hips that carry them, hang
 * straight whatever leans in them, and lie over the knees of one who sits. (A body with cloth of its own has it moved by gown.ts; these are its first two bones.) Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import { clamp, Follower, mix } from './limbs';

export class Hangs {
  private readonly late = [new Follower(1.0, 0.35), new Follower(1.12, 0.32)] as const;
  private readonly behind = [new Follower(1.2, 0.34), new Follower(1.05, 0.34)] as const;

  /** Set after the hips. `seat`: 0 to 1, how far it lies over the knees; `over`: radians it is raised by them. */
  hang(f: Figure, dt: number, seat = 0, over = -1.15): void {
    const { x, z } = f.body.position;
    const turned = new THREE.Euler().setFromQuaternion(f.body.quaternion, 'YXZ');
    const [pitch, roll, sin, cos] = [turned.x, turned.z, Math.sin(turned.y), Math.cos(turned.y)];
    f.skirt.forEach((panel, i) => {
      const n = i ? 1 : 0;
      const side = i ? 1 : -1;
      const [dx, dz] = [x - this.late[n].step(x, dt), z - this.behind[n].step(z, dt)];
      const aside = clamp((dx * cos - dz * sin) * 1.7, -0.22, 0.22); // (by the way the hips look)
      const back = clamp((dz * cos + dx * sin) * 1.7, -0.25, 0.25);
      panel.rotation.set(mix(-pitch * 0.95 + back, over, seat), 0, mix(side * 0.03 + aside - roll * 0.9, side * 0.06, seat), 'YXZ');
    });
  }
}
