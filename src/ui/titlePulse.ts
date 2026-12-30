/**
 * The title's pulse on the page (2026-12-30; docs/TITLE.md): what is not drawn in the water, the name (ui/logo.ts) and the light under the chosen line (ui/titleScreen.ts), lives by
 * the same great heart as what is (render/deep/score.ts). It beats by itself from the moment the menu opens, and is told where the theme stands when the water is (ui/titleFlow.ts).
 */

import { createPulse } from '../render/deep/score';

const pulse = createPulse();
let last = -1; // when it was last asked (performance.now()); before the menu it does not beat

export const titlePulse = {
  /** The menu opened at `at` (performance.now()). */
  begin(at: number): void {
    last = performance.now();
    pulse.begin(Math.max(0, last - at) / 1000);
  },
  /** The theme is heard, `at` seconds into its track, a pass of which is `pass` seconds long (null: it is not). */
  hear: (at: number | null, pass: number): void => pulse.hear(at, pass),
  /** How many beats have gone by (below 0: none yet) at `now`. */
  beats(now = performance.now()): number {
    if (last < 0) return -1;
    if (now > last) {
      pulse.pass((now - last) / 1000);
      last = now;
    }
    return pulse.beats;
  },
};
