/**
 * The silence about the thing in the night sky, as it is heard and seen (data/claimHush.ts has its course; docs/OUTSIDENESS.md 4.3, 4.6): how much there is now of the insects, of the wind, of
 * his lamp's hiss and of everything else, for whoever plays them (audio/ambience.ts, leafBed.ts, lanternVoice.ts, atm/voices.ts, gameAudio.ts) or shows them (weather.ts: the grass and the
 * leaves stand still). The whole of it on its own night, and a part of it whenever it sings in a later one. Told once a frame, before all of these. Render only.
 */

import { QUIET_BREAKS, QUIET_OVER, QUIET_PARTS, quietAt, secondsOf, type Quiet } from '../data/claimHush';
import { lastWordOf } from '../systems/claimSung';
import type { Game } from '../systems/components';

/** 1, each of them, on every other night. */
export const CLAIM_QUIET: Quiet = { insects: 1, calls: 1, wind: 1, far: 1, lamp: 1, score: 1 };

export interface ClaimQuiet {
  /** Each drawn frame; `time` the seconds the world has run. */
  update(time: number): void;
}

export function createClaimQuiet(g: Game): ClaimQuiet {
  const kept: Quiet = { ...CLAIM_QUIET }; // what there was of each when it was last there: it does not go again before it comes
  const before: Quiet = { ...CLAIM_QUIET }; // and when a song began: there is no more of it then
  let sung: object | null = null; // the song this is the silence of
  let was = -Infinity; // the world's seconds when something was last there...
  let back: keyof typeof QUIET_OVER = 'scene'; // ...how the night comes back from it...
  let at: number = QUIET_OVER.scene; // ...and how far it was in that
  const keep = (time: number, how: keyof typeof QUIET_OVER, seconds: number): void => {
    [was, back, at] = [time, how, seconds];
    Object.assign(kept, CLAIM_QUIET);
  };
  return {
    update(time) {
      const now = g.overworld?.claiming;
      if (now) {
        const scene = secondsOf(now.t, now.away);
        quietAt(now.stage, now.stage === 'hush' ? now.t : scene, CLAIM_QUIET);
        return keep(time, 'scene', now.stage === 'hush' ? QUIET_BREAKS : scene);
      }
      const song = g.overworld?.singing;
      if (song && song.drowned === null) {
        if (song !== sung) {
          sung = song;
          Object.assign(before, CLAIM_QUIET);
        }
        quietAt('song', song.t, CLAIM_QUIET);
        for (const k of QUIET_PARTS) CLAIM_QUIET[k] = Math.min(CLAIM_QUIET[k], before[k]);
        return keep(time, song.t >= lastWordOf(song.what) ? 'sung' : 'cut', 0);
      }
      if (at >= QUIET_OVER[back]) return;
      const seconds = time >= was ? at + time - was : QUIET_OVER[back]; // (another game has been loaded: as on every other night)
      quietAt(back, seconds, CLAIM_QUIET);
      if (seconds >= QUIET_OVER[back]) return keep(time, back, seconds);
      for (const k of QUIET_PARTS) CLAIM_QUIET[k] = Math.max(CLAIM_QUIET[k], kept[k]);
    },
  };
}
