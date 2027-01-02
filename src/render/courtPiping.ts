/**
 * The piping at the Court, played (data/courtPiping.ts says what there is of it, where and how often; docs/OUTSIDENESS.md 4.6). It counts by the game's own clock, so it holds its breath
 * in a menu and goes on from there. The last couplet, when they have all stopped, is a song like the others (systems/claimSung.ts, claimSongs.ts): of that only the flute is moved here, and its
 * place told. Render only; not in the demo.
 */

import { NOTES_OF } from '../data/claimNights';
import { CLAIM_PIECES } from '../data/claimSound';
import { FLUTES, fluteShare, pipedFrom, PIPING, restAfter, ROUNDS, THREE } from '../data/courtPiping';
import { SIM } from '../data/tuning';
import { COURT_LAND } from '../systems/claimLands';
import { wantsLast } from '../systems/claimSung';
import type { Fight, Game } from '../systems/components';
import { courtOpen } from '../systems/endings';
import { actBegins } from '../systems/fightPhase';
import { fluteCourt, type FluteCourt } from '../world/courtFlutes';
import type { ClaimSinging, ClaimVoice } from './audio/claimVoice';
import { COURT_PIPES, type Lulled, type Piper } from './courtPipes';
import { COURT_STOPS } from './courtTime';
import { HIS } from './personActs/hisCue';

export interface CourtPiping {
  /** Each frame, also one in which nothing is drawn because a menu lies over it. */
  hear(): void;
  /** How the flute that has the last couplet is heard from where he stands. */
  from(): { gain: number; pan: number; lowpass: number };
}

export interface PipingParts {
  /** Seconds of the wall's clock. */
  clock?: () => number;
  chance?: () => number;
}

/** What is being piped: one round of the one flute, or the three in the fight; and the game's second at which it began. */
interface Plays { readonly round: number | null; readonly at: number }

/** When nothing is piped, nothing gives way. */
const NOTHING: Lulled = { music: 0, wind: 0, far: 0 };

export function createCourtPiping(g: Game, voice: Pick<ClaimVoice, 'ready' | 'sing'>, { clock = () => performance.now() / 1000, chance = Math.random }: PipingParts = {}): CourtPiping {
  let place: FluteCourt | null | undefined;
  let plays: Plays | null = null;
  let sounds: ClaimSinging | null = null; // what is heard of it: nothing while the clock stands
  let [frame, moved, last] = [-1, 0, 0]; // the game's frame when last asked, the wall's seconds when it last went on, and when this was last asked
  let [came, next, heard] = [-1, 0, 0]; // the game's seconds at which he came there, and from which it may begin again, and how many rounds there have been since
  let read = false; // whether it has been heard where the board says what it is
  let [fought, share] = [-1, 0]; // when his fight began, and what there is of the three now
  let nears = false; // whether a round is about to begin: the land is still for it by then

  const court = (): FluteCourt | null => (place === undefined ? (place = fluteCourt(COURT_LAND)) : place);
  const me = (): { x: number; z: number } => g.ecs.c.transform.get(g.player.id)!.pos;
  const from = (): { gain: number; pan: number; lowpass: number } => {
    const flute = court()?.flutes.find((f) => f.n === PIPING.piper);
    return flute ? pipedFrom(me(), g.camera.yaw, flute) : { gain: 1, pan: 0, lowpass: PIPING.top };
  };
  const alone = (): ReturnType<typeof from> => ({ ...from(), gain: from().gain * PIPING.alone });
  const stop = (seconds: number, to?: number): void => {
    sounds?.(seconds, to);
    sounds = null;
  };
  /** His fight, and whether any other horror has the investigator. */
  const fights = (at: FluteCourt): { his: Fight | null; other: boolean } => {
    let [his, other]: [Fight | null, boolean] = [null, false];
    for (const [id, f] of g.ecs.c.fight) {
      if (!f.engaged || g.ecs.c.dead.has(id)) continue;
      if (Math.hypot(f.arena.x - at.x, f.arena.z - at.z) < 1) his = f;
      else other = true;
    }
    return { his, other };
  };
  const piece = (n: number): (typeof ROUNDS)[number] => ROUNDS[n % ROUNDS.length]!;

  /** One step of it there; `stands`: the game's clock does. */
  const pipe = (at: FluteCourt, now: number, dt: number, stands: boolean): void => {
    nears = false;
    if (came < 0) {
      [came, next, heard, read] = [now, now + PIPING.comes, 0, false];
      voice.ready(piece(0).piece);
    }
    const { his, other } = fights(at);
    const sleeps = courtOpen(g);
    if (his && !sleeps) {
      if (!plays || plays.round !== null) {
        stop(PIPING.lets);
        [plays, fought, share] = [{ round: null, at: now }, now, 0];
      }
      const acting = his.phase > 0 && his.phasedAt !== undefined ? (his.frames - actBegins(his)) / SIM.hz : -1;
      const stopped = his.phase === COURT_STOPS.phase && acting >= COURT_STOPS.from && acting < COURT_STOPS.to;
      const want = fluteShare(now - fought, acting, his.phase >= COURT_STOPS.phase);
      share = stopped ? 0 : share + Math.max(-dt / FLUTES.eases, Math.min(dt / FLUTES.eases, want - share));
      if (stands) return stop(PIPING.stands);
      if (sounds) return sounds.from(0, undefined, share * (1 - HIS.hush));
      const began = plays!.at;
      sounds = voice.sing('fluteThree', { gain: share, since: () => g.frame / SIM.hz - began });
      return;
    }
    const metres = Math.hypot(me().x - at.flutes[PIPING.piper]!.x, me().z - at.flutes[PIPING.piper]!.z);
    if (plays?.round === null) { // it is over: he sleeps, or the investigator is down, or gone
      if (sleeps) stop(FLUTES.falls, FLUTES.to);
      else stop(PIPING.lets);
      [plays, next] = [null, now + restAfter(heard, metres, chance())];
      if (!sleeps) voice.ready(piece(heard).piece);
      return;
    }
    if (plays && (other || sleeps || now - plays.at >= CLAIM_PIECES[piece(plays.round!).piece].lasts)) {
      if (other || sleeps) stop(PIPING.lets);
      [plays, sounds] = [null, null];
      heard++;
      next = now + restAfter(heard, metres, chance());
      voice.ready(piece(heard).piece);
    }
    if (metres < PIPING.near) voice.ready('fluteThree');
    const talks = g.player.listening !== null;
    const board = !read && now - came >= PIPING.least && Math.hypot(me().x - at.gate.x, me().z - at.gate.z) <= PIPING.board;
    if (!plays) {
      if (sleeps || other || talks || g.cutscene) return;
      nears = now >= next - PIPING.lulls[0];
      if (now < next && !board) return;
      plays = { round: heard, at: now };
    }
    read ||= board; // (also where a round was being heard as he came to it)
    if (stands) return stop(PIPING.stands);
    const h = from();
    const gain = h.gain * (talks ? PIPING.talk : 1) * (1 - HIS.hush);
    if (sounds) return sounds.from(h.pan, h.lowpass, gain);
    const began = plays.at;
    sounds = voice.sing(piece(plays.round!).piece, { ...h, gain, since: () => g.frame / SIM.hz - began });
  };

  /** Who is seen at it. */
  const pipers = (now: number): readonly Piper[] => {
    const song = g.overworld?.singing;
    if (song?.what === 'court') return [{ n: PIPING.piper, notes: NOTES_OF.court, t: song.t, much: 1 }];
    if (!plays) return [];
    const t = now - plays.at;
    if (plays.round !== null) return [{ n: PIPING.piper, notes: piece(plays.round).notes, t, much: 1 }];
    return share > 0 ? THREE.map(({ n, notes }) => ({ n, notes, t: t % CLAIM_PIECES.fluteThree.lasts, much: 0.35 })) : []; // (less: they bend for his blows, and that has to be seen)
  };

  return {
    from: alone,
    hear() {
      const wall = clock();
      const dt = Math.min(0.1, Math.max(0, wall - last));
      last = wall;
      if (g.frame !== frame) [frame, moved] = [g.frame, wall];
      const now = g.frame / SIM.hz;
      const at = g.overworld?.region === COURT_LAND ? court() : null;
      if (at) pipe(at, now, dt, wall - moved > PIPING.stands);
      else if (came >= 0) {
        stop(PIPING.lets);
        [came, plays, nears] = [-1, null, false];
      }
      COURT_PIPES.who = at ? pipers(now) : [];
      const waits = at && (wantsLast(g) || g.overworld!.singing?.what === 'court');
      const gives: Lulled = waits ? PIPING.waits : nears || (plays && plays.round !== null) ? PIPING.gives : NOTHING;
      const [down, back] = PIPING.lulls;
      for (const k of ['music', 'wind', 'far'] as const) COURT_PIPES.gives[k] += Math.max(-dt / back, Math.min(dt / down, gives[k] - COURT_PIPES.gives[k]));
    },
  };
}
