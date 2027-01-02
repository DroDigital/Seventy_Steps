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
  const kept: Quiet = { ...CLAIM_QUIET }; // what there was of each when it was last there: it does not go again before it comes
  let was = -Infinity; // the world's seconds then...
  let at = QUIET_OVER; // ...and the scene's
  const keep = (time: number, scene: number): void => {
    [was, at] = [time, scene];
    Object.assign(kept, CLAIM_QUIET);
  };
  return {
    update(time) {
      const now = g.overworld?.claiming;
      if (now) {
        const scene = secondsOf(now.t, now.away);
        quietAt(now.stage, now.stage === 'hush' ? now.t : scene, CLAIM_QUIET);
        return keep(time, now.stage === 'hush' ? QUIET_BREAKS : scene);
      }
      if (at >= QUIET_OVER) return;
      const scene = time >= was ? at + time - was : QUIET_OVER; // (another game has been loaded: as on every other night)
      quietAt('scene', scene, CLAIM_QUIET);
      if (scene >= QUIET_OVER) return keep(time, scene);
      for (const k of Object.keys(kept) as (keyof Quiet)[]) CLAIM_QUIET[k] = Math.max(CLAIM_QUIET[k], kept[k]);
    },
  };
}
