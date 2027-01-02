/**
 * The silence about the thing in the night sky, as it is heard and seen (data/claimHush.ts has its course; docs/OUTSIDENESS.md 4.3, 4.6): how much there is now of the insects, of the wind, of
 * his lamp's hiss and of everything else, for whoever plays them (audio/ambience.ts, claimCrickets.ts, leafBed.ts, lanternVoice.ts, creatureVoices.ts, atm/, gameAudio.ts) or shows them
 * (weather.ts: the grass and the leaves stand still; fauna.ts, skyLife.ts: so does whatever lives there). The whole of it on its own night, and a part of it whenever it sings in a later one;
 * and before either, its coming; and at the Court, where its tune is piped, what gives way to that. Told once a frame, before all of these. 2027-01-02: and what the tall man's nearness leaves of the night's small voices, beside it (`HIS_QUIET`). Render only.
 */

import { ANY_NIGHT, NEAR_LETS, QUIET_BREAKS, QUIET_OVER, QUIET_PARTS, quietAt, secondsOf, type Hushed, type Quiet } from '../data/claimHush';
import { claimNears } from '../systems/claim';
import { lastWordOf, songNears } from '../systems/claimSung';
import type { Game } from '../systems/components';
import { hisHush } from '../systems/tallMan';
import { COURT_PIPES } from './courtPipes';
import { HELD_BREATH } from './heldBreath';
import { HIS } from './personActs/hisCue';

/** As on any other night, whenever there is nothing of it. */
export const CLAIM_QUIET: Quiet = { ...ANY_NIGHT };
/** Whether whatever lives about him holds still for it: from the moment the crickets stop until something calls again. */
export const CLAIM_STILL = { on: false };

/** What is left of the frogs and the crickets where the tall man stands, and whether anything calls there (docs/OUTSIDENESS.md 5.4): they leave off by degrees as one comes near him, and come back. */
export const HIS_QUIET = { insects: 1, calls: true };

export interface ClaimQuiet {
  /** Each drawn frame; `time` the seconds the world has run. */
  update(time: number): void;
}

export function createClaimQuiet(g: Game): ClaimQuiet {
  const kept: Quiet = { ...CLAIM_QUIET }; // what there was of each when something last had it: it does not go again before it comes back
  const before: Quiet = { ...CLAIM_QUIET }; // and when this began: there is no more of it then
  let has: object | Hushed | null = null; // what has it: the silence, a song, or its coming
  let was = -Infinity; // the world's seconds when something last had it...
  let back: keyof typeof QUIET_OVER = 'scene'; // ...how the night comes back from it...
  let at: number = QUIET_OVER.scene; // ...and how far it was in that

  /** It goes by one of its courses from where it is. `how`, and from which second on, it would come back from there. */
  const goes = (time: number, what: object | Hushed, stage: Hushed, t: number, how: keyof typeof QUIET_OVER, from: number): void => {
    if (what !== has) {
      has = what;
      Object.assign(before, CLAIM_QUIET);
    }
    quietAt(stage, t, CLAIM_QUIET);
    for (const k of QUIET_PARTS) CLAIM_QUIET[k] = k === 'near' && stage === 'comes' ? Math.max(CLAIM_QUIET.near, before.near * Math.max(0, 1 - t / NEAR_LETS)) : Math.min(CLAIM_QUIET[k], before[k]);
    [was, back, at] = [time, how, from];
    Object.assign(kept, CLAIM_QUIET);
  };
  const plain: Quiet = { ...CLAIM_QUIET }; // what there is of each, but for what he says into one's ear
  const night = {
    update(time: number): void {
      const ow = g.overworld;
      const his = Math.max(hisHush(g), HELD_BREATH.k);
      HIS_QUIET.insects = 1 - his;
      HIS_QUIET.calls = his < 0.3;
      const now = ow?.claiming;
      const song = ow?.singing?.drowned === null ? ow.singing : null;
      CLAIM_STILL.on = !!now || !!song || (back !== 'lets' && at < QUIET_OVER[back] && CLAIM_QUIET.calls < 1);
      if (now?.stage === 'hush') return goes(time, 'hush', 'hush', now.t, 'scene', QUIET_BREAKS);
      if (now) {
        const scene = secondsOf(now.t, now.away);
        has = now;
        quietAt('scene', scene, CLAIM_QUIET);
        [was, back, at] = [time, 'scene', scene];
        Object.assign(kept, CLAIM_QUIET);
        return;
      }
      if (song?.what === 'court') return goes(time, song, 'pipes', song.t, 'piped', 0);
      if (song) return goes(time, song, 'song', song.t, song.t >= lastWordOf(song.what) ? 'sung' : 'cut', 0);
      const near = ow ? Math.max(claimNears(g), songNears(g)) : -1;
      if (near >= 0) return goes(time, 'comes', 'comes', near, 'lets', 0);
      has = null;
      if (at >= QUIET_OVER[back]) return;
      const since = time - was;
      const seconds = since >= 0 ? at + since : QUIET_OVER[back]; // (another game has been loaded: as on every other night)
      quietAt(back, seconds, CLAIM_QUIET);
      if (seconds >= QUIET_OVER[back]) {
        at = seconds;
        Object.assign(CLAIM_QUIET, ANY_NIGHT);
        return;
      }
      for (const k of QUIET_PARTS) CLAIM_QUIET[k] = Math.max(CLAIM_QUIET[k], k === 'near' ? kept.near * Math.max(0, 1 - since / NEAR_LETS) : kept[k]);
    },
  };
  return {
    update(time) { // 2027-01-02: and while the tall man says the name at somebody's ear, there is no sound in the world at all
      Object.assign(CLAIM_QUIET, plain);
      night.update(time);
      Object.assign(plain, CLAIM_QUIET);
      if (HIS.hush > 0) for (const k of QUIET_PARTS) CLAIM_QUIET[k] *= 1 - HIS.hush;
      const { music, wind, far } = COURT_PIPES.gives; // (the land's own music is not in the tune's key, and its wind has the same notes: data/courtPiping.ts)
      CLAIM_QUIET.score *= 1 - music;
      CLAIM_QUIET.wind *= 1 - wind;
      CLAIM_QUIET.far *= 1 - far;
    },
  };
}
