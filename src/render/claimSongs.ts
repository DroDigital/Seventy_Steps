/**
 * The songs of the nights after (docs/OUTSIDENESS.md 4.4, 4.6; when there is one, and what ends it: systems/claimSung.ts). Here one is heard and seen: the thing comes near for it
 * (claimNight.ts), and two seconds after the crickets have stopped its recording begins (audio/claimVoice.ts), from where the point stands in the sky, to whichever side that is of him, and
 * duller with his back to it; and when it has been sung to its end, there is one cricket, and then there are all of them. The last couplet comes from no sky: one of the Court's flutes has it, and it is
 * heard from there (`piped`; courtPiping.ts), and nothing begins again after it. Somebody's noise goes over it, and both let go at once. While the game is paused it holds its breath, and goes on from there. And whoever looks up at the
 * point is answered: with the first note of its own night, and by a little more of it. Render only.
 */

import { CLAIM_AGAIN } from '../data/claimNights';
import { CLAIM } from '../data/claimScene';
import type { ClaimPiece } from '../data/claimSound';
import { lastWordOf, nextSong, type Singing } from '../systems/claimSung';
import type { Game } from '../systems/components';
import type { ClaimSinging, ClaimVoice } from './audio/claimVoice';
import type { ClaimNight } from './claimNight';

export const SONG_HEARD = {
  aside: 0.6, // how far to one side the sky is heard at the most
  before: 18000, // its top in hertz when he faces it...
  behind: 4200, // ...and when it is behind him
  drowned: 1.2, // seconds in which it goes under somebody's noise...
  broken: 0.5, // ...and when a fight or a door has him
  stands: 0.12, // seconds the song's clock may stand before nothing is heard of it
  cricket: 0.9, // seconds after it was sung through: the first that begins again
  looks: 1, // seconds between two times it is asked which is the next
} as const;

/** From where he hears it: which side, and how much of its top is left. */
export function heardFrom(yaw: number): { pan: number; lowpass: number } {
  const off = yaw - CLAIM.bearing;
  const away = Math.max(0, -Math.cos(off));
  return { pan: SONG_HEARD.aside * Math.sin(off), lowpass: SONG_HEARD.before * (SONG_HEARD.behind / SONG_HEARD.before) ** away };
}

const pieceOf = ({ what, n }: Pick<Singing, 'what' | 'n'>): ClaimPiece => (what === 'court' ? 'fluteLast' : (`${what === 'seal' ? 'couplet' : 'step'}${n}` as ClaimPiece));
/** Whether it was driven off: a noise over it, or broken off before its last word was out. */
const driven = (song: Singing): boolean => song.drowned !== null || song.t < lastWordOf(song.what);

export interface ClaimSongs {
  /** Each frame, also one in which nothing is drawn because a menu lies over it. */
  hear(): void;
  /** Each drawn frame, before the sky is asked what of the thing is in it (claimNight.ts). */
  update(time: number): void;
}

export interface SongParts {
  night: Pick<ClaimNight, 'comes' | 'goes' | 'answers'>;
  voice: Pick<ClaimVoice, 'ready' | 'sing'>;
  /** From where the flute is heard that has the last couplet; there is none in the demo. */
  piped?: () => { gain: number; pan: number; lowpass: number };
  /** Seconds of the wall's clock. */
  clock?: () => number;
}

export function createClaimSongs(g: Game, { night, voice, piped, clock = () => performance.now() / 1000 }: SongParts): ClaimSongs {
  let heard: Singing | null = null; // the one that is listened to...
  let sounds: ClaimSinging | null = null; // ...and what sounds of it
  let [told, moved] = [-1, 0]; // its own seconds when last told, and the wall's when they last went on
  let seen: Singing | null = null; // the one it has come near for
  let [asked, fetched] = [-Infinity, '']; // when it was last asked which is next, and which was fetched for that
  let answers = false; // he has looked up at it, and it has not answered yet
  let over = Infinity; // when one was over that had been sung through (the wall's seconds)

  const ahead = (wall: number): void => {
    if (wall - asked < SONG_HEARD.looks) return;
    asked = wall;
    const next = nextSong(g);
    if (!next || pieceOf(next) === fetched) return;
    voice.ready((fetched = pieceOf(next)));
  };
  const quiet = (seconds: number): void => {
    sounds?.(seconds);
    sounds = null;
  };
  g.events.on('SkyAnswered', () => {
    answers = true;
    voice.sing('answer', heardFrom(g.camera.yaw));
  });

  return {
    hear() {
      const wall = clock();
      const now = g.overworld?.singing ?? null;
      if (now !== heard) {
        if (heard) quiet(SONG_HEARD.broken);
        over = heard && heard.what !== 'court' && !driven(heard) ? wall : Infinity; // (no cricket at the Court)
        if (now && now.what !== 'court') voice.ready('cricket');
        [heard, told, moved] = [now, -1, wall];
      }
      if (wall - over >= SONG_HEARD.cricket) {
        over = Infinity;
        voice.sing('cricket');
      }
      if (!now) return ahead(wall);
      if (now.t !== told) [told, moved] = [now.t, wall];
      if (now.drowned !== null) return quiet(SONG_HEARD.drowned);
      if (wall - moved > SONG_HEARD.stands) return quiet(SONG_HEARD.stands);
      const { after } = CLAIM_AGAIN[now.what];
      if (now.t < after) return;
      const from = now.what === 'court' && piped ? piped() : { gain: 1, ...heardFrom(g.camera.yaw) };
      if (sounds) return sounds.from(from.pan, from.lowpass, from.gain);
      sounds = voice.sing(pieceOf(now), { ...from, since: () => now.t - after });
      fetched = ''; // (it is let go when it has been heard)
    },
    update(time) {
      const now = g.overworld?.singing ?? null;
      if (seen && (now !== seen || seen.drowned !== null)) {
        if (driven(seen)) night.goes(time);
        seen = null;
      }
      if (now && now !== seen && now.drowned === null) {
        seen = now;
        night.comes(time - now.t, now.what);
      }
      if (answers) night.answers(time);
      answers = false;
    },
  };
}
