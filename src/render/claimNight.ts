/**
 * What stays of the thing in the night sky (docs/OUTSIDENESS.md 4.4): once it has been seen, it stands in the southeast through the last part of every night, a few hairs of light about
 * its star, larger with each stage of the Tall Man's path, and at the last it is not there any more. At each step on that path, and when a seal breaks, it comes near and sings (`comes`); it
 * closes at once if somebody makes a noise against it (`goes`); and to whoever looks up at it, it answers (`answers`).
 * And all the stars keep time from then on, hardly to be seen, in the measure of its song, in whatever land: the thing itself is only in the sky it belongs to (claimLands.ts).
 * All of it is data/claimNights.ts's; this only asks the game how the night and the investigator stand. It keeps out of the way while the scene itself plays. Render only.
 */

import type * as THREE from 'three';
import type { ClaimNow } from '../data/claimCourse';
import { ANSWERS, CLAIM_AGAIN, claimAgainAt, claimAnswerAt, claimLeftAt, claimRestAt, GOES_IN, measureAt, measureOf, NOTES_OF, STARS_KEEP, type ClaimAgain } from '../data/claimNights';
import { CLAIM } from '../data/claimScene';
import { NIGHT_LANDS } from '../systems/claimLands';
import { madeToStop } from '../systems/claimAfter';
import { phaseOf } from '../systems/clock';
import type { Game } from '../systems/components';
import { claimed, outsideStage } from '../systems/outsideness';
import type { ClaimSky, Preparer } from './claimSky';

export interface ClaimNight {
  /** Each drawn frame. `playing`: its scene has it now; `still`: reduced motion. */
  update(time: number, enclosed: boolean, playing: boolean, still: boolean): void;
  /** It comes near for a seal's couplet or a step's one line, if there is a sky over him to see it in; says whether it does. */
  comes(time: number, what: ClaimAgain): boolean;
  /** It goes back from there at once. */
  goes(time: number): void;
  /** He has looked up at it, and it answers. */
  answers(time: number): void;
  /** The night of the scene goes on: until its turn, what stays is as large as the moon. */
  begun(time: number): void;
  /** What stays of it that night, for the scene to go over to before it is done. */
  rest(time: number, still: boolean): ClaimNow | null;
  /** Its programs made ready behind the veil of an arrival, once it has been seen: it comes back late in every night, and the first picture of it would stand still otherwise. (For its scene they are made ready as the crickets stop.) */
  ready(pipeline: Preparer, camera: THREE.Camera): Promise<void>;
}

const COMES_BY = 1.5; // seconds in which it is there, or not, when he goes from one land to another under the open sky...
const ANEW = 0.5; // ...unless nobody has looked for so long

export function createClaimNight(g: Game, claim: ClaimSky): ClaimNight {
  let [from, what]: [number, ClaimAgain] = [-Infinity, 'seal']; // when it last came near, and for what
  let stage = 0; // the stage it came at: to the last one it comes as it stood at the one before, and is gone from then on
  let left: { at: number; was: ClaimNow } | null = null; // when it was driven off, and from what
  let looked = -Infinity; // when it last answered him
  let night = -1; // the phase the night of the scene was last seen at (-1: another night)
  let made = false; // its programs are ready
  let [led, sung, last] = [0, 0, -Infinity]; // how far a song has the stars (0: they keep the time of every night), how bright they were at its last word, and when that was asked
  /** Anything of it is in the nights now: it has been seen, and nobody has made it stop. */
  const stays = (): boolean => !!g.overworld && claimed(g) && !madeToStop(g);
  /** The stars keep time from that night on (data/claimNights.ts `STARS_KEEP`): by a song while there is one, and it has them and lets them go within a second or so. */
  const keeps = (time: number): void => {
    if (!stays()) return claim.keeps(0, 0);
    const t = time - from;
    const sings = t >= 0 && t < CLAIM_AGAIN[what].seconds - 1.5;
    if (sings) sung = measureOf(NOTES_OF[what], t);
    led += ((sings ? 1 : 0) - led) * Math.min(1, Math.max(0, Math.min(0.1, time - last)) * 2.4);
    last = time;
    claim.keeps(STARS_KEEP.share + (STARS_KEEP.sings - STARS_KEEP.share) * led, 2 * (measureAt(time) + (sung - measureAt(time)) * led) - 1);
  };
  let [land, share, asked]: [string, number, number] = ['', 0, -Infinity]; // the land he is in (at sea the last one), how much of it is in the sky over that, and when that was last asked
  /** Whether it belongs to the sky over this land: where there are other stars, or none, there is nothing of it. */
  const overhead = (): boolean => NIGHT_LANDS.includes((land = g.overworld?.region ?? land));
  const goesOver = (time: number): void => {
    const [to, dt] = [overhead() ? 1 : 0, time - asked];
    asked = time;
    share = dt < 0 || dt > ANEW ? to : share + Math.max(-dt / COMES_BY, Math.min(dt / COMES_BY, to - share));
  };
  const there = (enclosed: boolean): boolean => stays() && !enclosed && share > 0;
  /** It as it is now, out of what stands there tonight; null where nothing of it is to be seen. */
  const now = (time: number, rest: ClaimNow | null, still: boolean): ClaimNow | null => {
    if (left) return claimLeftAt(time - left.at, left.was, rest, true);
    if (!rest) return null;
    const near = time - from;
    if (near >= 0 && near < CLAIM_AGAIN[what].seconds) return claimAgainAt(near, rest, what, still);
    const answer = time - looked;
    return answer >= 0 && answer < ANSWERS ? claimAnswerAt(answer, rest) : rest;
  };
  return {
    update(time, enclosed, playing, still) {
      if (playing) return;
      keeps(time);
      goesOver(time);
      const phase = phaseOf(time);
      if (night >= 0) night = phase < night - 0.5 ? -1 : phase; // (the night has turned)
      if (left && (time < left.at || time - left.at > GOES_IN)) left = null;
      const near = time >= from && time - from < CLAIM_AGAIN[what].seconds;
      const rest = there(enclosed) ? claimRestAt(phase, near || left ? Math.min(stage, 4) : outsideStage(g), night >= 0, still ? time * CLAIM.still : time) : null;
      const it = there(enclosed) ? now(time, rest, still) : null;
      claim.update(it && share < 1 ? { ...it, shown: it.shown * share } : it);
    },
    comes(time, why) {
      if (!stays()) return false;
      [from, what, stage, left] = [time, why, outsideStage(g), null]; // (the stars have its measure wherever he is)
      return overhead();
    },
    goes(time) {
      const rest = time - from < CLAIM_AGAIN[what].seconds ? claimRestAt(phaseOf(time), Math.min(stage, 4), night >= 0, time) : null;
      if (rest) left = { at: time, was: claimAgainAt(time - from, rest, what) };
      from = -Infinity;
    },
    answers: (time) => void (looked = time),
    begun(time) {
      night = phaseOf(time);
    },
    rest: (time, still) => claimRestAt(phaseOf(time), outsideStage(g), true, still ? time * CLAIM.still : time),
    async ready(pipeline, camera) {
      if (made || !claimed(g)) return;
      made = true;
      await claim.warm(pipeline, camera);
    },
  };
}
