/**
 * The silence about the thing in the night sky, as it is heard and seen (data/claimHush.ts has its course; docs/OUTSIDENESS.md 4.3): how much there is now of the insects, of the wind, of his
 * lamp's hiss and of everything else, for whoever plays them (audio/ambience.ts, leafBed.ts, lanternVoice.ts, atm/voices.ts, gameAudio.ts) or shows them (weather.ts: the grass and the leaves
 * stand still). Told once a frame, before all of these. Render only.
 */

import { QUIET_BREAKS, QUIET_OVER, quietAt, secondsOf, type Quiet } from '../data/claimHush';
import type { Game } from '../systems/components';

/** 1, each of them, on every other night. */
export const CLAIM_QUIET: Quiet = { insects: 1, calls: 1, wind: 1, far: 1, lamp: 1, score: 1 };

export interface ClaimQuiet {
  /** Each drawn frame; `time` the seconds the world has run. */
  update(time: number): void;
}

export function createClaimQuiet(g: Game): ClaimQuiet {
  let over = Infinity; // when it will have been over, by the world's seconds (-Infinity: it has been)
  let was = Infinity; // the world's seconds when it was last there...
  let at = 0; // ...and the scene's
  let there = false;
  return {
    update(time) {
      const now = g.overworld?.claiming;
      if (now) {
        there = true;
        over = Infinity;
        [was, at] = [time, now.stage === 'hush' ? QUIET_BREAKS : secondsOf(now.t, now.away)];
        quietAt(now.stage, now.stage === 'hush' ? now.t : at, CLAIM_QUIET);
        return;
      }
      if (!there) return;
      if (over === Infinity) over = was + QUIET_OVER - at;
      there = time < over && time >= was; // (another game has been loaded: as on every other night)
      quietAt('scene', there ? at + time - was : QUIET_OVER, CLAIM_QUIET);
    },
  };
}
