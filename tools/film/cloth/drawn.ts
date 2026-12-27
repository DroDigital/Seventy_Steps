/**
 * A sleeve kept down at the wrist (2026-12-27, asked for: "too much shirt at the wrists"; tools/film_lay.page.js). Whoever reaches or leans on an elbow has tugged their cuff down again, which cloth that is
 * left to itself does not know. So its hem is drawn along the forearm to where it is to end: the harder the farther it is from there, and never hard, so that it still creases and turns, and rides up when an
 * arm is quick. Metres, in the world.
 */

import type { P3 } from './meets';
import type { Meets } from './solver';

const PULL = { share: 0.02, most: 1.5e-4 }; // in a step: of what it is short of, and the most, metres

export interface Drawn extends Meets {
  /** Where the wrist and the elbow are when the next frame ends, how far over the wrist the sleeve is to end, and how many times as hard it is drawn. */
  to(wrist: P3, elbow: P3, over: number, hard?: number): void;
  /** Forgets where they were. */
  anew(): void;
}

/** `mouth`: the points a sleeve ends with, the middle of which is `half` metres up from its edge; `hem`: what is drawn, and how much of the pull each point has. */
export function drawn(mouth: readonly number[], half: number, hem: ReadonlyMap<number, number>): Drawn {
  const [from, end, now] = [0, 0, 0].map(() => new Float64Array(6));
  let there = false;
  let [over, hard] = [0, 1];
  let by: [number, number, number] | null = null;
  return {
    only: [...hem.keys()],
    to(wrist, elbow, up, by_ = 1) {
      if (there) from.set(end);
      end.set([...wrist, ...elbow]);
      if (!there) from.set(end);
      there = true;
      [over, hard] = [up, by_];
    },
    anew() {
      there = false;
    },
    step(k) {
      for (let i = 0; i < 6; i++) now[i] = from[i] + (end[i] - from[i]) * k;
      by = null;
    },
    push(p, _q, i) {
      if (!by) {
        const [x, y, z] = [now[3] - now[0], now[4] - now[1], now[5] - now[2]];
        const long = Math.hypot(x, y, z);
        const up = mouth.reduce((sum, m) => sum + ((p[m * 3] - now[0]) * x + (p[m * 3 + 1] - now[1]) * y + (p[m * 3 + 2] - now[2]) * z) / long, 0) / mouth.length;
        const pull = (hard * Math.min(PULL.most, Math.max(0, up - half - over) * PULL.share)) / long;
        by = [x * pull, y * pull, z * pull];
      }
      const share = hem.get(i)!;
      p[i * 3] -= by[0] * share;
      p[i * 3 + 1] -= by[1] * share;
      p[i * 3 + 2] -= by[2] * share;
    },
  };
}
