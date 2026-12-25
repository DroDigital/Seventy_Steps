/**
 * How far a body's death has gone, in seconds of its own (docs/FX_FIDELITY.md, "The other moments"; render only). A horror's fall is slowed by
 * its scene (render/cinema.ts) while the picture's clock runs on, so what goes with the body as it falls goes by the frames of its death, and
 * by the picture's clock once it lies. Pure: no Three.js.
 */

import type { Actor } from '../systems/components';
import { SIM } from '../data/tuning';

export class DeathClock {
  /** Seconds of its death gone by. */
  seconds = 0;
  private last?: number;
  /** The picture at `time`, `alpha` of a frame past the actor's own. */
  tell(a: Pick<Actor, 'frame' | 'moves'>, alpha: number, time: number): number {
    const lies = a.frame >= (a.moves.death?.frames ?? 1) - 1;
    if (lies) this.seconds += Math.max(0, time - (this.last ?? time));
    else this.seconds = Math.max(this.seconds, (a.frame + alpha) / SIM.hz);
    this.last = time;
    return this.seconds;
  }
}
