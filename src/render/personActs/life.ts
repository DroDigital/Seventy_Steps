/**
 * What goes on in somebody whatever they are at (render/personActs/): their own clock, their breath, and a small unrest that is never the same twice. The clock is made of
 * the frames that were drawn, so a game that stood still for a minute goes on from the very breath it stopped in. Render only.
 */

import { wrapAngle } from '../../core/geom';
import { wander } from './limbs';

export class Life {
  /** Seconds they have been seen alive. */
  time = 0;
  /** How full they are of breath, -1 (out) to 1 (in): in is quicker than out. */
  breath = 0;
  private phase = 0;

  /** `pace`: radians of breath a second (1.5: at rest, a breath in four seconds). `held`: 0 to 1, how far they hold it. */
  step(dt: number, pace = 1.5, held = 0): void {
    this.time += dt;
    this.phase = wrapAngle(this.phase + dt * pace * (1 - 0.7 * held));
    const full = 0.9 * Math.sin(this.phase + 0.35 * Math.sin(this.phase)) + 0.1;
    this.breath = full * (1 - 0.92 * held);
  }

  /** Draws the breath into the time of something else (a rocking: radians of its own round), the more the greater `much` is. */
  follow(phase: number, dt: number, much: number): void {
    this.phase = wrapAngle(this.phase + wrapAngle(phase - this.phase) * much * (1 - Math.exp(-dt * 1.5)));
  }

  /** A slow wander of about -1 to 1, one for each `seed`. */
  w(seed: number, pace = 1): number {
    return wander(this.time * pace, seed);
  }
}
