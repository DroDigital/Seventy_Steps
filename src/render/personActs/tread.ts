/**
 * Feet that carry somebody (render/personActs): each stays where it was set down in the world until it is wanted somewhere else, and then the body's weight
 * goes over the other one first, the foot is lifted, carried and set down, and only then the second follows. The act asks where the hips belong (`plan`), poses the body
 * there, and has the legs brought to the feet (`stand`). Render only.
 */

import { wrapAngle } from '../../core/geom';
import type { Figure } from '../figures';
import type { Ground } from '../gait';
import { ease, legTo, mix, V, type Side } from './limbs';

/** A place for a foot in the figure's own frame, and the way its toes point there. */
export type Print = readonly [x: number, z: number, yaw: number];
export type Stance = Readonly<Record<Side, Print>>;

interface Foot {
  x: number;
  z: number;
  yaw: number;
  from: readonly [number, number, number];
  t: number; // 0 to 1 through its step; 1: it stands
}

export interface Carried {
  x: number; // the middle between the feet, in the figure's frame
  z: number;
  yaw: number; // the way the feet point, both together
  over: number; // -1 to 1: how far the weight has to be over the right (-1) or the left foot (1) for a step that is begun or about to be
  bears: number; // the z of the foot that carries him while the other is off the ground or about to be; the middle, with both down
  swing: number; // 0 with both down; at the height of a step 1 for the right foot, -1 for the left
}

const OTHER = { R: 'L', L: 'R' } as const;

export class Tread {
  private feet: Record<Side, Foot> | null = null;
  private next: Side | null = null;
  private waits = 0; // seconds until the foot that is wanted is lifted: the weight goes first
  private over = 0;

  constructor(private readonly seconds = 0.42, private readonly lift = 0.05, private readonly first = 0.24) {}

  /** A figure's place in the world, and back. */
  private out(f: Figure, [x, z, yaw]: Print): [number, number, number] {
    const [s, c] = [Math.sin(f.root.rotation.y), Math.cos(f.root.rotation.y)];
    const [px, pz] = [x * f.root.scale.x, z * f.root.scale.z];
    return [f.root.position.x + px * c + pz * s, f.root.position.z - px * s + pz * c, f.root.rotation.y + yaw];
  }

  private into(f: Figure, foot: Foot): [number, number, number] {
    const [s, c] = [Math.sin(f.root.rotation.y), Math.cos(f.root.rotation.y)];
    const [dx, dz] = [foot.x - f.root.position.x, foot.z - f.root.position.z];
    return [(dx * c - dz * s) / f.root.scale.x, (dx * s + dz * c) / f.root.scale.z, wrapAngle(foot.yaw - f.root.rotation.y)];
  }

  /** Whether both feet stand, and stand where they are wanted. */
  get still(): boolean {
    return !this.next && !!this.feet && this.feet.R.t >= 1 && this.feet.L.t >= 1;
  }

  /** The feet go on toward `stance`. `loose`: how far off a foot may stand before it is moved, in tenths of a metre. */
  plan(f: Figure, stance: Stance, dt: number, loose = 0.6): Carried {
    if (!this.feet) {
      const set = (side: Side): Foot => {
        const [x, z, yaw] = this.out(f, stance[side]);
        return { x, z, yaw, from: [x, z, yaw], t: 1 };
      };
      this.feet = { R: set('R'), L: set('L') };
    }
    const feet = this.feet;
    const off = (side: Side): number => {
      const [x, z, yaw] = this.out(f, stance[side]);
      return Math.hypot(x - feet[side].x, z - feet[side].z) / 0.1 + Math.abs(wrapAngle(yaw - feet[side].yaw)) / 0.45;
    };
    if (!this.next && feet.R.t >= 1 && feet.L.t >= 1) {
      const side: Side = off('R') > off('L') ? 'R' : 'L';
      if (off(side) > loose) [this.next, this.waits] = [side, this.first];
    }
    if (this.next) {
      this.waits -= dt;
      const foot = feet[this.next];
      if (this.waits <= 0) {
        Object.assign(foot, { from: [foot.x, foot.z, foot.yaw], t: 0 });
        this.next = null;
      }
    }
    for (const side of ['R', 'L'] as const) {
      const foot = feet[side];
      if (foot.t >= 1) continue;
      foot.t = Math.min(1, foot.t + dt / this.seconds);
      const [x, z, yaw] = this.out(f, stance[side]);
      const k = ease((foot.t - 0.1) / 0.73); // (off the ground before it goes, and over its place before it comes down on it)
      foot.x = mix(foot.from[0], x, k);
      foot.z = mix(foot.from[1], z, k);
      foot.yaw = foot.from[2] + wrapAngle(yaw - foot.from[2]) * k;
    }
    const lifted = (['R', 'L'] as const).find((side) => feet[side].t < 1);
    const bears = this.next ? OTHER[this.next] : lifted && feet[lifted].t < 0.7 ? OTHER[lifted] : null;
    const to = bears === 'R' ? -1 : bears === 'L' ? 1 : 0;
    this.over += (to - this.over) * (1 - Math.exp(-dt * (to ? 9 : 5)));
    const [r, l] = [this.into(f, feet.R), this.into(f, feet.L)];
    const [ry, ly] = [r[2] - stance.R[2], l[2] - stance.L[2]];
    const up = (side: Side): number => (feet[side].t < 1 ? Math.sin(Math.PI * feet[side].t) ** 2 : 0);
    const base = (stance.R[2] + stance.L[2]) / 2;
    return { x: (r[0] + l[0]) / 2, z: (r[1] + l[1]) / 2, yaw: base + ry + wrapAngle(ly - ry) / 2, over: this.over, bears: bears ? (bears === 'R' ? r : l)[1] : (r[1] + l[1]) / 2, swing: up('R') - up('L') };
  }

  /** Brings both legs to the feet, once the hips are where they belong; and the hips down, where a leg would be too short. `heels`: how far each heel has come off the ground, metres. */
  stand(f: Figure, ground: Ground | undefined, heels: Readonly<Record<Side, number>> = { R: 0, L: 0 }): void {
    const put = (['R', 'L'] as const).map((side) => {
      const foot = this.feet![side];
      const [x, z, yaw] = this.into(f, foot);
      let [up, toe] = [0, 0];
      if (foot.t < 1) {
        up = this.lift * Math.sin(Math.PI * Math.min(1, foot.t * 1.02));
        toe = Math.min(0.35, 5.5 * this.lift) * Math.sin(Math.PI * foot.t) * (1 - foot.t); // (no more than there is room for under the toes)
      }
      const at = V(x, (ground?.(x * f.root.scale.x, z * f.root.scale.z) ?? 0) / f.root.scale.y + up, z);
      const heel = heels[side];
      if (heel > 0) { // on the ball of the foot: the ankle rises and comes ahead over it
        const ball = 0.13;
        const tip = Math.asin(Math.min(0.9, heel / ball));
        at.y += ball * Math.sin(tip) - f.ankle * (1 - Math.cos(tip));
        at.add(V(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(ball * (1 - Math.cos(tip)) + f.ankle * Math.sin(tip)));
        toe += tip;
      }
      return { side, at, yaw, toe };
    });
    let short = 0;
    for (const { side, at } of put) {
      const hip = (side === 'R' ? f.legR : f.legL).position.clone().applyQuaternion(f.body.quaternion).add(f.body.position);
      const long = f.thigh + f.shin - f.ankle - 0.004;
      const flat = Math.min(long * 0.98, Math.hypot(hip.x - at.x, hip.z - at.z));
      short = Math.max(short, hip.y - (at.y + f.ankle) - Math.sqrt(long * long - flat * flat));
    }
    f.body.position.y -= short;
    for (const { side, at, yaw, toe } of put) legTo(f, side, at, yaw, toe);
  }
}

/** The same feet with whoever stands on them turned by `yaw` about the place they stand at. */
export function turnedPrints(at: Stance, yaw: number): Stance {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const one = ([x, z, turn]: Print): Print => [x * c + z * s, z * c - x * s, turn + yaw];
  return { R: one(at.R), L: one(at.L) };
}
