/**
 * Who is there (render/personActs/): how far off and which way, how long since they came and since they went, whether they are spoken with, and what a line that is said does
 * with somebody: one of a few ways, dealt anew for each line, so that nobody answers every sentence with the same nod. Render only.
 */

import { hash2 } from '../../core/rng';
import type { Moment } from './index';

export class Company {
  /** Seconds since somebody came within reach of them; -1 while nobody is there. */
  seen = -1;
  /** Seconds since the last of them went. */
  alone = 99;
  /** Metres to the investigator, in the figure's own measure. */
  far = 99;
  /** Radians the investigator is to their left. */
  bearing = 0;
  /** 0 to 1: how far they are with whoever speaks to them. */
  talk = 0;
  /** Seconds they have been spoken with this time; -1 while they are not. */
  spoken = -1;
  private since = 99;
  private lines = 0;

  /** `near`: metres at which somebody has come; they have gone a metre farther off. `forgets`: seconds until they are thought gone. */
  constructor(private readonly seed: number, private readonly near = 5, private readonly forgets = 1.6) {}

  step(m: Moment): void {
    const { dt } = m;
    this.far = m.me ? Math.hypot(m.me.x, m.me.z) : 99;
    if (m.me && this.far > 0.05) this.bearing = Math.atan2(m.me.x, m.me.z);
    const about = m.spoken || this.far < (this.seen >= 0 ? this.near + 1 : this.near);
    if (about) {
      this.seen = Math.max(0, this.seen) + dt;
      this.alone = 0;
    } else {
      this.alone += dt;
      if (this.alone > this.forgets) this.seen = -1;
    }
    this.spoken = m.spoken ? Math.max(0, this.spoken) + dt : -1;
    this.talk += ((m.spoken ? 1 : 0) - this.talk) * (1 - Math.exp(-dt * 2.4));
    this.since = m.spoken ? m.since : 99;
    this.lines = m.lines;
  }

  get met(): boolean {
    return this.seen >= 0;
  }

  /** Seconds since the last line began, while one is spoken with; else long ago. */
  get line(): number {
    return this.since;
  }

  /** Which of `n` ways the last line is taken. */
  way(n: number, salt = 0): number {
    return Math.min(n - 1, Math.floor(hash2(this.seed, this.lines, 71 + salt) * n));
  }

  /** A nod or two to what is said, radians: on some lines, and never as deep twice. */
  nods(): number {
    const u = this.since - 0.25 - 0.5 * hash2(this.seed, this.lines, 83);
    if (u < 0 || u > 2.6 || hash2(this.seed, this.lines, 82) < 0.3) return 0;
    return (0.05 + 0.06 * hash2(this.seed, this.lines, 84)) * Math.max(0, Math.sin(u * 5.3)) * Math.exp(-u * 0.9);
  }
}
