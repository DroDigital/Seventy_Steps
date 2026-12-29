/**
 * What was recorded of a real body (motion/, made by tools/people/motion.py from what docs/ASSETS.md credits), played for an act: each part at any moment of the take, smooth between its samples; and the
 * joins, so that nobody sees where a recording begins, is left or skips: what drives the body may change from one picture to the next, and the body goes on from where it
 * was, at the pace it had, and is with the new thing after a while. Render only.
 */

import * as THREE from 'three';

export interface Recorded {
  hz: number;
  frames: number;
  parts: readonly string[]; // three numbers each, one after the other
  data: string; // whole numbers of 16 bits, ten thousand to the metre or the radian
}

/** Three numbers of a part: a place in metres, or a turn as a three.js Euler of the order YXZ. */
export type Three = [number, number, number];
export const three = (x = 0, y = 0, z = 0): Three => [x, y, z];

export class Take {
  readonly seconds: number;
  private readonly rows: Int16Array;
  private readonly middles = new Map<string, Three>();

  constructor(private readonly of: Recorded) {
    const raw = atob(of.data);
    const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    this.rows = new Int16Array(bytes.buffer);
    this.seconds = (of.frames - 1) / of.hz;
  }

  private value(frame: number, column: number): number {
    const f = Math.min(this.of.frames - 1, Math.max(0, frame));
    return this.rows[f * this.of.parts.length * 3 + column] / 1e4;
  }

  /** Where `part` is `t` seconds into it (held at either end). */
  at(part: string, t: number): Three {
    const first = this.of.parts.indexOf(part) * 3;
    const x = Math.min(this.of.frames - 1, Math.max(0, t * this.of.hz));
    const i = Math.floor(x);
    const u = x - i;
    const out = three();
    for (let k = 0; k < 3; k++) {
      const [a, b, c, d] = [this.value(i - 1, first + k), this.value(i, first + k), this.value(i + 1, first + k), this.value(i + 2, first + k)];
      out[k] = b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    }
    return out;
  }

  /** The middle of `part` over the whole take. */
  middle(part: string): Three {
    const known = this.middles.get(part);
    if (known) return known;
    const first = this.of.parts.indexOf(part) * 3;
    const out = three();
    for (let k = 0; k < 3; k++) {
      for (let f = 0; f < this.of.frames; f++) out[k] += this.value(f, first + k) / this.of.frames;
    }
    this.middles.set(part, out);
    return out;
  }

  /** How far `part` is from its own middle: the life in it, without the pose. */
  life(part: string, t: number): Three {
    const [now, mid] = [this.at(part, t), this.middle(part)];
    return three(now[0] - mid[0], now[1] - mid[1], now[2] - mid[2]);
  }

  /** The seconds at which column `k` of `part` is farthest to its + side, `apart` seconds from one another at the least: where a swing turns. */
  turns(part: string, k: 0 | 1 | 2, apart: number): number[] {
    const column = this.of.parts.indexOf(part) * 3 + k;
    const reach = Math.round((apart / 2) * this.of.hz);
    const out: number[] = [];
    for (let f = 1; f < this.of.frames - 1; f++) {
      let top = true;
      for (let g = Math.max(0, f - reach); g <= Math.min(this.of.frames - 1, f + reach) && top; g++) top = this.value(g, column) < this.value(f, column) || g === f;
      if (top) out.push(f / this.of.hz);
    }
    return out;
  }
}

/** Plays the life of a take for ever: forward to its end and back again, so that it never jumps. */
export function toAndFro(t: number, seconds: number): number {
  const u = (((t % (2 * seconds)) + 2 * seconds) % (2 * seconds));
  return u < seconds ? u : 2 * seconds - u;
}

/** A row of numbers that goes on from where it was when what drives it is changed, and is with the new thing about `1 / hz` seconds later. */
export class Join {
  private last: number[] | null = null;
  private pace: number[] = [];
  private off: number[] = [];
  private speed: number[] = [];

  constructor(private readonly hz = 1.1) {}

  /** `changed`: what `now` comes from is not what it came from the last time. */
  step(now: readonly number[], dt: number, changed: boolean): number[] {
    if (!this.last) [this.last, this.pace, this.off, this.speed] = [[...now], now.map(() => 0), now.map(() => 0), now.map(() => 0)];
    if (changed) {
      this.off = now.map((x, i) => this.last![i] - x);
      this.speed = [...this.pace];
    }
    const w = this.hz * Math.PI * 2;
    const out = now.map((x, i) => {
      const e = Math.exp(-w * dt);
      const j = this.speed[i] + w * this.off[i];
      const off = (this.off[i] + j * dt) * e;
      this.speed[i] = (this.speed[i] - w * j * dt) * e;
      this.off[i] = off;
      return x + off;
    });
    if (dt > 1e-5) this.pace = out.map((x, i) => (x - this.last![i]) / dt);
    this.last = out;
    return out;
  }
}

/** Sets a joint by three numbers of a turn. */
export const turnJoint = (joint: THREE.Object3D, x: number, y: number, z: number): void => {
  joint.rotation.set(x, y, z, 'YXZ');
};
