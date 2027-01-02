/**
 * The scene of the thing in the night sky, played (docs/OUTSIDENESS.md 4.3). The rules say when it is there and when it is over (systems/claim.ts); this holds together what is seen and heard of
 * it, all of it by the one clock of the scene (cinema.ts): the lens (claimEye.ts), the sky and what the land takes of it (claimSky.ts), the voices (audio/claimVoice.ts), the words
 * (data/cutscenesClaim.ts), the one thing that can be done in it, and the light that falls on him alone. Whoever looks away has his eyes torn down to the ground, the voices are gone, and
 * behind his back it goes to what stays of it that night; whoever stays has the end of it, and comes to himself at the grass by his feet. So nothing is ever cut to where it can be seen.
 * While the game is paused over it the scene stands, and its voices with it (`hear`). Render only.
 */

import { Euler, type PerspectiveCamera } from 'three';
import { clamp, wrapAngle } from '../core/geom';
import { t as word } from '../core/i18n';
import { claimNow, type ClaimNow } from '../data/claimCourse';
import { CLAIM_GRASS } from '../data/claimLens';
import { claimLeftAt, measureAt, measureOf, STARS_KEEP } from '../data/claimNights';
import { CLAIM, course, type Key } from '../data/claimScene';
import { swellAt, type ClaimPiece } from '../data/claimSound';
import { BREATH, NOTES, STOPS } from '../data/claimSong';
import { CLAIM_AWAY } from '../data/claimWhen';
import { CLAIM_SCENE } from '../data/cutscenesClaim';
import { resetAim } from '../systems/camera';
import type { Game } from '../systems/components';
import { hostId } from '../systems/seats';
import type { CinemaUi } from '../ui/cinemaUi';
import type { ClaimVoice } from './audio/claimVoice';
import type { Cinema } from './cinema';
import type { Frame } from './cinemaPlan';
import { atHisFeet, composed, createKeeper, frameOfEye, leaned, leanOf, leansFor, sinking, tornAway, type ClaimStand, type Eye } from './claimEye';
import type { ClaimNight } from './claimNight';
import type { ClaimSky } from './claimSky';
import type { LightSpot, WorldLights } from './worldLights';

/** The second of the scene whoever has looked away goes on from: the end of it is the same for both. */
const LEFT = CLAIM.seconds - CLAIM_AWAY.takes;
/** ...and, with motion reduced, how long the dark takes to fall before he sees the ground (the scene's own clears it). */
const DARKENS = 0.24;
/** Where the lens goes if nobody has looked for a place for it: as where nothing opens (world/claimPlace.ts). */
const NEAR: ClaimStand['place'] = { side: 1, back: 2.6, free: 0, wide: false };
/** From when the lens does not ask for the follow camera any more, so that this may be turned to where he will look afterwards. */
const LEANT = 7;

/** How plainly it stands there that one can look away: to be read once, then hardly there, and gone before they stop. */
const ASKS: readonly Key[] = [[CLAIM_AWAY.from, 0], [CLAIM_AWAY.from + 1, 1], [21, 1], [24, 0.3], [STOPS - 1.6, 0.3], [STOPS - 0.4, 0]];

/**
 * The light on him when all of them have turned to him, and on nothing else: it comes from straight above, for they are everywhere, and ends short of the ground he stands on. So it lies on his
 * hat and his shoulders, where the lens behind him sees it, and in the hand that he holds open (past the brim, whose shade his face keeps). `over` and `before`: metres from his crown to
 * where it hangs (2027-01-02: it hung before him, and from behind he was as dark as the land).
 */
const ON_HIM = { at: [[61.3, 0], [64, 1], [68.4, 1], [70.6, 0]] as readonly Key[], over: 0.95, before: 0.17, crown: 1.7, reach: 2.5, power: 3.3, spared: 0.4 } as const;

/** How far the stars twinkle together while it plays, and how far they have gone over to the time they keep in every night after it (data/claimNights.ts). */
const KEEPS: readonly Key[] = [[13, 0], [18.5, STARS_KEEP.sings], [53.8, STARS_KEEP.sings], [54.2, 1], [71, 1], [74, STARS_KEEP.share]];
const KEEPS_ON: readonly Key[] = [[71, 0], [74, 1]];

/** The ring comes with the breath, from his feet outward, in the dark (claimRing.ts); behind the back of whoever looks away it is there by the time he looks down. */
const RING: readonly Key[] = [[BREATH, 0], [BREATH + 1.5, 1]];
const RING_TORN = 0.35;

/** What is heard as it ends, past the song, once: a cricket begins again; and he lets go the breath he has held since the first star. From which second of the scene on: for whoever stayed, and for whoever looked away. */
const ENDS: readonly { readonly piece: ClaimPiece; readonly at: number; readonly torn: number }[] = [{ piece: 'cricket', at: 72.2, torn: 72.9 }, { piece: 'letsGo', at: 73.2, torn: LEFT + 0.5 }];

export interface ClaimScene {
  /** It is being seen now: the sky, and what the land takes of it, are the scene's. */
  readonly plays: boolean;
  /** Where it has begun to lay what grows about him, and how much of the ring is there. */
  readonly ring: { x: number; z: number; share: number } | null;
  /** How hard his heart beats now, 0..1, as it is heard: for the hands (rumbleFx.ts). Nothing in the silence, and nothing for whoever has looked away. */
  readonly beats: number;
  /** Each drawn frame, over the scene's lens and before the land's look is asked for. */
  update(time: number): void;
  /** Each frame, also one in which nothing is drawn because a menu lies over it. */
  hear(): void;
}

export interface ClaimParts {
  cinema: Pick<Cinema, 'play' | 'leap' | 'sceneId'>;
  ui: Pick<CinemaUi, 'leave' | 'fade'>;
  sky: Pick<ClaimSky, 'update' | 'keeps'>;
  night: Pick<ClaimNight, 'rest' | 'begun'>;
  voice: Pick<ClaimVoice, 'fetch' | 'at' | 'away' | 'forget' | 'ready' | 'sing'>;
  lights: Pick<WorldLights, 'add' | 'remove'>;
  /** Its programs are made ready while the silence lasts. */
  warm: () => void;
  /** Motion is reduced. */
  calm: () => boolean;
}

const euler = new Euler();
/** The lens as the follow camera has it. */
export function eyeOf(camera: PerspectiveCamera): Eye {
  euler.setFromQuaternion(camera.quaternion, 'YXZ');
  const { x, y, z } = camera.position;
  return { pos: { x, y, z }, yaw: wrapAngle(euler.y + Math.PI), pitch: euler.x, roll: euler.z, fov: camera.fov };
}

export function createClaimScene(g: Game, o: ClaimParts): ClaimScene {
  const HIS = Symbol('claim');
  const colour: [number, number, number] = [0, 0, 0];
  let plays = false;
  let stand: ClaimStand | null = null; // where he stood as it began
  let from: Eye | null = null; // and the lens...
  let leans = 0; // ...and how many seconds it takes to lean round him
  let seen: Eye | null = null; // as it was last
  let torn: { eye: Eye; left: number } | null = null; // he has looked away: the lens then, and the scene's second
  let low = false; // the lens is at his feet
  let turned = false; // the follow camera is
  let keep = createKeeper();
  let at = 0; // the scene's second of this picture
  let heard: readonly ClaimPiece[] = []; // what has been heard of its end

  const lens = (t: number, camera: PerspectiveCamera): Frame => {
    const now = g.overworld?.claiming;
    const { pos } = g.ecs.c.transform.get(hostId(g))!;
    const [dt, still] = [clamp(t - at, 0, 0.1), o.calm()];
    at = t;
    stand ??= { w: g.world, him: { ...pos }, place: now?.place ?? NEAR };
    if (!from) {
      from = eyeOf(camera);
      leans = leansFor(from, composed(stand, t, still), stand.him);
    }
    const since = t - LEFT;
    const grass = torn ? still && since >= DARKENS + 0.04 : t >= CLAIM_GRASS.at;
    if (grass && !low) [low, keep] = [true, createKeeper()]; // (it has not come from anywhere)
    const eye = grass ? atHisFeet(stand, pos)
      : torn ? (still ? torn.eye : tornAway(stand, torn.eye, pos, since))
        : sinking(leaned(from, composed(stand, t, still), stand.him, leanOf(t, still, leans)), now?.turning ?? 0);
    return frameOfEye((seen = keep(g.world, pos, eye, dt)));
  };

  /** What is in the sky now. */
  const shows = (time: number): ClaimNow | null => {
    const [still, since] = [o.calm(), Math.max(0, at - LEFT)];
    if (torn) return claimLeftAt(since, claimNow(torn.left + Math.min(since, 0.5), still), o.night.rest(time, still));
    return at >= CLAIM_GRASS.at ? o.night.rest(time, still) : claimNow(at, still); // (in the dark of the cut)
  };

  /** The stars keep its measure from its first line on, and stand when it does; then they go on, as in every night from now. */
  const keepTime = (time: number): void => {
    const [stood, on] = [measureOf(NOTES, Math.min(torn?.left ?? at, STOPS)), course(KEEPS_ON, at)];
    o.sky.keeps(course(KEEPS, at), 2 * (stood + (measureAt(time) - stood) * on) - 1);
  };

  const lightHim = (now: ClaimNow | null): void => {
    const share = torn ? 0 : course(ON_HIM.at, at);
    if (share <= 0 || !now) return o.lights.remove(HIS);
    const { pos, yaw } = g.ecs.c.transform.get(hostId(g))!;
    now.star.forEach((c, i) => void (colour[i] = c * share * ON_HIM.power)); // (theirs)
    const spot: LightSpot = {
      x: pos.x + Math.sin(yaw) * ON_HIM.before, y: pos.y + ON_HIM.crown + ON_HIM.over, z: pos.z + Math.cos(yaw) * ON_HIM.before,
      kind: 'lamp', slight: true, flame: 0, haloGain: 0, mendsSanity: false,
      key: { colour, reach: ON_HIM.reach, spared: ON_HIM.spared, way: { x: 0, y: -1, z: 0 }, edge: 0, waver: 0 },
    };
    o.lights.add(HIS, [spot]);
  };

  const begin = (): void => {
    [plays, stand, from, seen, torn, low, turned, keep, at, heard] = [true, null, null, null, null, false, false, createKeeper(), 0, []];
    void o.cinema.play(CLAIM_SCENE, { lens });
  };
  const end = (time: number): void => {
    plays = false;
    o.lights.remove(HIS);
    o.ui.leave?.('', 0, 0);
    o.voice.away();
    o.voice.forget();
    o.night.begun(time);
  };
  /** He has looked away: the scene goes on with its end. */
  const tear = (left: number): void => {
    torn = { eye: seen!, left };
    keep = createKeeper();
    o.voice.away();
    if (o.calm()) o.ui.fade('black', DARKENS);
    o.cinema.leap(LEFT);
  };

  g.events.on('Claiming', () => {
    o.voice.fetch();
    for (const { piece } of ENDS) o.voice.ready(piece);
    o.warm();
  });
  g.events.on('ClaimBroken', ({ passed }) => {
    o.voice.forget();
    if (passed) o.voice.sing('cricket'); // (it has gone by, and one of them begins again)
  });

  return {
    get plays() {
      return plays;
    },
    get ring() {
      const share = !plays ? 0 : torn ? clamp((at - LEFT) / RING_TORN, 0, 1) : course(RING, at);
      if (share <= 0) return null;
      const { x, z } = g.ecs.c.transform.get(hostId(g))!.pos;
      return { x, z, share };
    },
    get beats() {
      return plays && seen && !torn ? swellAt('heart', at) : 0;
    },
    update(time) {
      const now = g.overworld?.claiming;
      if (!plays) return now?.stage === 'scene' ? begin() : undefined;
      if (o.cinema.sceneId !== CLAIM_SCENE.id) return seen || !now ? end(time) : undefined; // (or another is still on: it waits for that)
      const sky = shows(time);
      o.sky.update(sky);
      keepTime(time);
      lightHim(sky);
      const turning = now?.turning ?? 0;
      o.ui.leave?.(word('hud.lookAway'), turning, torn ? 0 : Math.max(course(ASKS, at), Math.min(1, turning * 3)));
      if (!turned && at > LEANT) {
        turned = true;
        resetAim(g.camera, CLAIM.bearing);
      }
      if (now && now.away >= 0 && !torn && seen) tear(now.away);
    },
    hear() {
      if (!plays || !seen) return;
      if (!torn) o.voice.at(at);
      for (const end of ENDS) {
        if (at < (torn ? end.torn : end.at) || heard.includes(end.piece)) continue;
        heard = [...heard, end.piece];
        o.voice.sing(end.piece);
      }
    },
  };
}
