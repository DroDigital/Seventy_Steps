/**
 * The horse's voice and the driver's hands (round 57; out of mountAudio.ts on 2026-11-28, unchanged): the huff a moment after the reins
 * slap its back (the slap itself is not heard: round 60), a hard pull's blow through the nose with the hooves braking and the harness shaken
 * as the head goes up, the small noises of a horse standing at its harness (never the same twice running, the head now and then tossed
 * after a breath: systems/horseIdle.ts), and its arrival when called. The skeletons' team only scrapes, shakes and whispers. Each is played
 * through the ride's recipe (its level made by mountAudio.ts); what comes a moment after is put on the ride's `later` list.
 */

import { MOUNT_TRAVERSAL, type MountId } from '../../data/mounts';
import {
  HARNESS_SHAKE, HORSE_BLOW, HORSE_HALT, HORSE_URGE, HORSE_WHICKER, LIP_FLUTTER, MOUNT_MIX, SNORT, SPECTRAL_WHISPER, TAIL_SWISH, hoofScrape, type Ground,
} from '../../data/mountSounds';
import type { Sound } from '../../data/sounds';
import type { Game } from '../../systems/components';

export type RideRecipe = (key: string, sound: Sound, o?: { gain?: number; pitch?: number; vary?: number; pan?: number }) => boolean;
export interface Later { in: number; play: () => void }

/** How often the horse answers the reins: the share of slaps it answers, and the least time (s) between two answers (round 68). */
const ANSWER = { share: 0.4, gap: 5 };
/** What a standing horse does to pass the time, and how often (weights): the skeletons' team only shakes its harness, its breath being the whisper's. */
const IDLE_NOISES = [['blow', 3], ['whicker', 2.5], ['shake', 2], ['snort', 2], ['swish', 1.5], ['flutter', 1]] as const;
type Idle = (typeof IDLE_NOISES)[number][0];

const between = ([a, b]: readonly [number, number]): number => a + (b - a) * Math.random();
const around = (spread: number, middle = 1): number => middle - spread / 2 + spread * Math.random();
const spread = (width: number): number => (Math.random() - 0.5) * width;

export interface HorseVoice {
  /** The reins on its back, `ridden` seconds into the ride. */
  slap(id: MountId, ridden: number): void;
  /** A hard pull at `speed` m/s on `ground`. */
  halt(id: MountId, speed: number, ground: Ground): void;
  /** One small noise of a horse standing at its harness, `seconds` on the render clock. */
  idle(id: MountId, seconds: number): void;
  /** Called, it is there. */
  arrive(): void;
  reset(): void;
}

export function createHorseVoice(g: Game, recipe: RideRecipe, later: Later[]): HorseVoice {
  let answeredAt = -99;
  let idleLast: Idle | null = null;
  let tossed = false; // the head went up after the last noise: the harness has spoken, and the next is not a shake
  return {
    reset() {
      answeredAt = -99;
      tossed = false;
    },
    slap(id, ridden) {
      if (id !== 'grey' || ridden - answeredAt < ANSWER.gap || Math.random() >= ANSWER.share) return; // (a horse that answered every slap would be a machine)
      answeredAt = ridden;
      later.push({ in: between([0.26, 0.38]), play: () => recipe('mount:grey:urge', HORSE_URGE, { gain: MOUNT_MIX.urge, pitch: around(0.18, 1), vary: 0.5, pan: spread(0.3) }) });
    },
    halt(id, speed, ground) {
      const load = Math.min(1, speed / MOUNT_TRAVERSAL.gallop);
      if (id === 'grey') recipe('mount:grey:halt', HORSE_HALT, { gain: MOUNT_MIX.halt * (0.6 + 0.4 * load), pitch: around(0.16, 1), vary: 0.5, pan: spread(0.3) });
      recipe(`mount:${id}:scrape`, hoofScrape(ground), { gain: MOUNT_MIX.scrape * (0.5 + 0.5 * load), pitch: around(0.2, 1), vary: 0.4, pan: spread(0.3) });
      later.push({ in: between([0.2, 0.32]), play: () => recipe(`mount:${id}:shake`, HARNESS_SHAKE, { gain: MOUNT_MIX.shake * (0.55 + 0.45 * load), pitch: around(0.2, id === 'chariot' ? 0.85 : 1), vary: 0.5, pan: spread(0.3) }) });
      if (id === 'chariot') later.push({ in: 0.35, play: () => recipe('mount:chariot:whisper', SPECTRAL_WHISPER, { gain: MOUNT_MIX.whisper * (0.5 + 0.4 * load), pitch: around(0.2, 0.9), vary: 0.5, pan: spread(0.5) }) });
    },
    idle(id, seconds) {
      const pool = id === 'grey' ? IDLE_NOISES.filter(([name]) => name !== idleLast && !(tossed && name === 'shake')) : ([['shake', 1]] as const);
      tossed = false;
      let roll = Math.random() * pool.reduce((sum, [, weight]) => sum + weight, 0);
      const [name] = pool.find(([, weight]) => (roll -= weight) < 0) ?? pool[0];
      idleLast = name;
      const key = `mount:${id}:${name}`;
      const o = { vary: 0.5, pan: spread(0.3) };
      if (name === 'blow') recipe(key, HORSE_BLOW, { ...o, gain: MOUNT_MIX.blow, pitch: around(0.2, 1) });
      else if (name === 'whicker') recipe(key, HORSE_WHICKER, { ...o, gain: MOUNT_MIX.whicker, pitch: around(0.2, 1) });
      else if (name === 'shake') recipe(key, HARNESS_SHAKE, { ...o, gain: MOUNT_MIX.shake * 0.8, pitch: around(0.2, id === 'chariot' ? 0.85 : 1) });
      else if (name === 'swish') recipe(key, TAIL_SWISH, { ...o, gain: MOUNT_MIX.swish, pitch: around(0.2, 1) });
      else if (name === 'flutter') recipe(key, LIP_FLUTTER, { ...o, gain: MOUNT_MIX.flutter, pitch: around(0.2, 1) });
      else recipe(key, SNORT, { ...o, gain: MOUNT_MIX.snort * 0.6, pitch: around(0.16, 0.92 + 0.08) });
      if (id === 'grey' && (name === 'blow' || name === 'snort') && Math.random() < (name === 'snort' ? 0.4 : 0.25)) { // a breath out, and the head goes up: the harness answers it
        tossed = true;
        const delay = between([0.28, 0.45]);
        const cue = g.player.mount.idleToss = { start: seconds, peak: seconds + delay };
        later.push({ in: delay, play: () => {
          if (g.player.mount.idleToss !== cue || g.player.mount.active !== 'grey' || g.player.mount.speed >= 0.5) return;
          recipe('mount:grey:toss', HARNESS_SHAKE, { gain: MOUNT_MIX.shake, pitch: around(0.2, 1), vary: 0.5, pan: spread(0.3) });
        } });
      }
    },
    arrive() { // the whinny is the summon; the harness takes the rider's weight, and a low whicker. Hooves sound only on gait or paw landings.
      later.push({ in: between([0.2, 0.32]), play: () => recipe('mount:grey:settle', HARNESS_SHAKE, { gain: MOUNT_MIX.shake, pitch: around(0.2, 1), vary: 0.5, pan: spread(0.3) }) });
      later.push({ in: between([1.9, 2.5]), play: () => recipe('mount:grey:greet', HORSE_WHICKER, { gain: MOUNT_MIX.whicker, pitch: around(0.2, 1), vary: 0.5, pan: spread(0.3) }) });
    },
  };
}
