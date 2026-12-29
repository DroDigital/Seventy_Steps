/**
 * The round of what somebody is at (render/personActs/): one thing after another, each with the second it begins at, dealt anew for every round; and leaving off. Whatever they
 * were at runs out in them over half a second when somebody comes, and only then is it over; afterwards they begin again from the beginning. Render only.
 */

import { ease } from './limbs';

export class Rounds<R extends { readonly end: number }> {
  /** Which round it is, from 0. */
  n = 0;
  /** Seconds into it. */
  t = 0;
  r: R;
  /** 1 to 0: how far they are at it still, once they have left off. What an act does is multiplied by it. */
  at = 1;
  private quits = 0;

  constructor(private readonly make: (n: number) => R, private readonly runsOut = 0.5) {
    this.r = make(0);
  }

  /** `off`: they have left off. `pace`: how quickly they go about it. */
  step(dt: number, off = false, pace = 1): void {
    this.quits = Math.min(1, Math.max(0, this.quits + (off ? dt : -dt) / this.runsOut));
    this.at = 1 - ease(this.quits);
    if (this.quits >= 1) {
      if (this.t > 0) this.next();
      return;
    }
    this.t += dt * pace;
    if (this.t > this.r.end) this.next(this.t - this.r.end);
  }

  /** On to the next round. */
  next(t = 0): void {
    this.t = t;
    this.r = this.make(++this.n);
  }
}
