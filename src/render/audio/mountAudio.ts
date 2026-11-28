/**
 * A ride heard (round 50). The rider's own foley, like footsteps: not placed in the world, or the camera would swallow it, and
 * presentation only: nothing here makes noise the simulation hears. Every hoofbeat is a foot that comes down in the gait the
 * picture shows (systems/mountGait.ts, counted by the simulation in `MountState.phase`), so a horse stopped against a wall stops
 * at once and the sound is the feet's; under the beats runs a bed that follows the speed and the ground (mountBed.ts), and over
 * them the harness, the timber's creak, the wheels' knocks, a snort at the gallop; the motor car has its engine instead of hooves.
 * Procedural (data/mountSounds.ts), except that the included horse's voice and harness are recordings (round 59: data/plannedSounds.ts,
 * found on Freesound as CC0), which stand alone in front of their recipes by key, and the recipes play where a file has not loaded.
 * 2026-11-28 (asked: "takes away from the atmosphere", "sounds static", "too loud and annoying after some time"): the ear settles into a
 * long steady ride and hears it whole again at a change (rideEar.ts); a gallop's and a canter's leading fore strikes hardest and its
 * first hind lightest, two feet landing together are a flam, each beat strays a little and a few fall soft on earth; a soaked ground
 * splashes; the air is the world's own wind against the rider (render/windField.ts); the car's cues are carAudio.ts's and the horse's
 * voice horseAudio.ts's. Levels are against the impacts and the realm's ambience: tests/mountAudio.test.ts, tests/rideSound.test.ts.
 */
import type { V3 } from '../../core/geom';
import { CREAK, MOUNT_MIX, NICKER, SNORT, SPECTRAL_DISMISS, SPECTRAL_SUMMON, SPECTRAL_WHISPER, TRACE_SHIFT, UNHITCH, hoofBeat, hoofLevel, wheelThump, type Ground } from '../../data/mountSounds';
import { ENGINE_START, ENGINE_STOP } from '../../data/carSounds';
import { MOUNT_TRAVERSAL, type MountId } from '../../data/mounts';
import { HOOF_FEEL, RIDE_AIR, RIDE_EAR } from '../../data/rideTuning';
import { SAMPLE_SETS, type SampleSetId } from '../../data/samples';
import { SIM } from '../../data/tuning';
import type { Sound } from '../../data/sounds';
import type { Game } from '../../systems/components';
import { HORSE_TOSS, pawLanded } from '../../systems/horseIdle';
import { LEG, gaitAt, gaitScale, hoofWeight, touchdowns, type GaitKind } from '../../systems/mountGait';
import { gustAt, windDir } from '../windField';
import { createCarCues } from './carAudio';
import { surfaceAt } from './foley';
import { createHorseVoice, type Later } from './horseAudio';
import { SILENT_BED, bedTargets, type MountBed } from './mountBed';
import { settleAfresh, settleRide, settleShare } from './rideEar';
import type { Sampler } from './sampler';

type Recipe = (key: string, sound: Sound, o?: { at?: V3 | null; gain?: number; range?: number; pitch?: number; vary?: number; pan?: number; level?: number }) => boolean;

/** What the world gives a ride to be heard in (gameAudio.ts): the wind's clock and strength (worldUniforms' uTime and uWind) and how soaked the ground is (render/wetness.ts). */
export interface RideWorld { time: number; wind: number; wet: number }

const STEP_SET: Record<Ground, SampleSetId> = { dirt: 'stepDirt', road: 'stepRoad', stone: 'stepStone', water: 'stepWater' };
const THUMP_EVERY: Record<Ground, readonly [number, number]> = { dirt: [9, 18], road: [7, 14], stone: [5, 10], water: [99, 99] }; // metres between a wheel's thumps (round 68: asked, "way too many noises"; 2026-11-28: seldomer again, and no two alike)
const PAIR = 0.059; // the second spectral horse's gait, a share of a cycle behind the first (0.37 rad: render/mountCarriage.ts)
const GALLOP_SNORT = 14 * gaitScale; // m/s: set for a gallop of 18, kept in step with the mounts' (round 55: a gallop of 10.5 never reached 14)
/** How often a ride speaks besides its hooves (round 68: a horse heard every second or two was "unrealistic"): seconds between each. */
const RIDE = { creak: [8, 16] as const, trace: [6, 14] as const, snort: [18, 34] as const, whisper: [8, 16] as const, idle: [10, 22] as const };

const between = ([a, b]: readonly [number, number]): number => a + (b - a) * Math.random();
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** How hard `leg` strikes in a gait of `kind`: a canter and a gallop lead with the left fore, which lands heaviest, after the right hind, which lands lightest. */
export const hoofAccent = (kind: GaitKind, leg: number): number =>
  kind === 'canter' || kind === 'gallop' ? (leg === LEG.LF ? HOOF_FEEL.lead : leg === LEG.RH ? HOOF_FEEL.first : 1) : 1;

/**
 * The air a rider feels, past what the world's wind already gives the realm's ambience (m/s): its speed against the rig is the rig's
 * own less the wind's, and what riding adds to the noise of it is the square of that less the square of the wind's (a head wind more, a
 * tail wind less, a gust as it comes). The speed's own where the world is not told.
 */
export function airAgainst(speed: number, yaw: number, wind: { x: number; z: number; speed: number }): number {
  const [vx, vz] = [Math.sin(yaw) * speed, Math.cos(yaw) * speed]; // (yaw 0 faces +z)
  const [rx, rz] = [vx - wind.x * wind.speed, vz - wind.z * wind.speed];
  return Math.sqrt(Math.max(0, rx * rx + rz * rz - wind.speed * wind.speed));
}

export interface MountAudio {
  /** Delta seconds between consecutive render frames; called only while the world advances. */
  update(dt: number, seconds?: number, world?: RideWorld): void;
  /** Play has stopped (a menu, the title): the beds go quiet. */
  pause(): void;
}

export function createMountAudio(g: Game, play: Recipe, sampler?: Pick<Sampler, 'play'>, bed?: MountBed, groundAt: (g: Game, x: number, y: number, z: number) => Ground = surfaceAt): MountAudio {
  /** Every sound of a ride goes through the one level (round 61), which the recipe applies after a recording's own clamp at 1 is made: a true cut, the horse's voice too. */
  const recipe: Recipe = (key, sound, o = {}) => play(key, sound, { ...o, level: (o.level ?? 1) * MOUNT_MIX.level });
  const later: Later[] = []; // what comes a moment after: a horse's answer, a flam's second foot
  const horse = createHorseVoice(g, recipe, later);
  const car = createCarCues(recipe);
  let active: MountId | null = null;
  let last: V3 | null = null;
  let phase = 0;
  let ground: Ground = 'dirt';
  let frames = 0;
  let metres = 0;
  let thumpAt = 4;
  let creakIn = 4;
  let traceIn = 2;
  let whisperIn = 5;
  let lastSpeed = 0;
  let accel = 0; // smoothed, m/s²
  let climb = 0; // smoothed rise a metre
  let snortIn = 12;
  let idleIn = 8;
  let ridden = 0; // seconds of this ride
  let galloping = false;
  let pawClock: number | null = null;
  let busy = 0; // seconds the ear has ridden steadily (rideEar.ts)
  let heard: { kind: GaitKind | 'idle' | 'drive'; ground: Ground } | null = null;
  const seen = { struck: 0, halts: 0 }; // the driver's slaps and hard pulls already heard (systems/mountReins.ts)

  const reset = (from: number): void => {
    phase = from;
    metres = 0;
    thumpAt = between(THUMP_EVERY[ground]);
    creakIn = between([2, RIDE.creak[0]]);
    traceIn = between([1.5, RIDE.trace[0]]);
    whisperIn = between([3, RIDE.whisper[0]]);
    [lastSpeed, accel, climb, busy, heard, ridden, galloping, pawClock] = [0, 0, 0, 0, null, 0, false, null];
    snortIn = between([0, 6]); // the first gallop of a ride is announced, the next ones seldom
    idleIn = between([6, RIDE.idle[0]]);
    seen.struck = g.player.mount.reins.struck;
    seen.halts = g.player.mount.reins.halts;
    later.length = 0;
    horse.reset();
    car.reset();
    g.player.mount.idleToss = null;
    bed?.set(SILENT_BED);
  };
  /** One foot down: the recipe on this ground (and the recorded footfall beneath, for the included horse), at its gait's accent, a little astray, settled with the ride. */
  const strike = (id: MountId, leg: number, speed: number, pair: boolean, o: { share: number; wet: number; flam: boolean }): void => {
    const weight = hoofWeight(speed);
    const hind = leg >= 2;
    const pan = (leg % 2 === 0 ? -0.3 : 0.3) * (pair ? -1 : 1);
    const shoe = id === 'chariot' ? 'bone' : 'iron';
    const soft = ground === 'dirt' && Math.random() < HOOF_FEEL.soft.share ? HOOF_FEEL.soft.gain : 1;
    const feel = hoofAccent(gaitAt(speed).kind, leg) * 10 ** (((Math.random() * 2 - 1) * HOOF_FEEL.stray) / 20) * soft * (o.flam ? HOOF_FEEL.flam : 1) * o.share;
    recipe(`mount:${id}:hoof:${leg}${pair ? 'b' : ''}`, hoofBeat(ground, { hind, shoe, weight, wet: o.wet }), { gain: hoofLevel(weight) * feel * (pair ? 0.65 : 1), pitch: hind ? 0.94 : 1.02, vary: 0.6, pan }); // (2026-11-28: vary 0.4: no two hooves land alike)
    if (id === 'grey') sampler?.play(SAMPLE_SETS[STEP_SET[ground]], { gain: MOUNT_MIX.hoofSample * MOUNT_MIX.level * weight * weight * feel, pan, pitch: 0.7 + 0.14 * weight - (hind ? 0.05 : 0) });
  };
  /** The feet that came down this frame: the first at once, any other with it a frame behind and softer (no two hooves land as one). */
  const strikes = (id: MountId, legs: readonly number[], speed: number, pair: boolean, o: { share: number; wet: number }): void =>
    legs.forEach((leg, k) => (k === 0 ? strike(id, leg, speed, pair, { ...o, flam: false }) : later.push({ in: 0.012 * k, play: () => strike(id, leg, speed, pair, { ...o, flam: true }) })));

  return {
    pause: () => bed?.set(SILENT_BED),
    update(dt, seconds = g.seaTime?.() ?? g.frame / SIM.hz, world) {
      const mount = g.player.mount;
      const tf = g.ecs.c.transform.get(g.player.id);
      const pos = tf?.pos;
      const now = !g.ecs.c.dead.has(g.player.id) && pos ? mount.active : null;
      const moved = last && pos ? Math.hypot(pos.x - last.x, pos.z - last.z) : 0;
      const rose = last && pos ? pos.y - last.y : 0;
      last = pos ? { ...pos } : null;
      if (now !== active) {
        const prev = active;
        active = now;
        reset(mount.phase);
        if (prev) recipe(`mount:${prev}:dismiss`, prev === 'grey' ? UNHITCH : prev === 'chariot' ? SPECTRAL_DISMISS : ENGINE_STOP, { gain: prev === 'grey' ? MOUNT_MIX.unhitch : prev === 'chariot' ? MOUNT_MIX.spectralDismiss : MOUNT_MIX.engineStop, vary: 0.2 });
        if (now) recipe(`mount:${now}:summon`, now === 'grey' ? NICKER : now === 'chariot' ? SPECTRAL_SUMMON : ENGINE_START, { gain: now === 'grey' ? MOUNT_MIX.nicker : now === 'chariot' ? MOUNT_MIX.spectralSummon : MOUNT_MIX.engineStart, vary: 0.25 });
        if (now === 'grey') horse.arrive();
        return;
      }
      if (!active || !pos) return;
      const id = active;
      const speed = Math.max(0, mount.speed);
      if (speed >= 0.5 || (mount.idleToss && seconds >= mount.idleToss.peak + HORSE_TOSS.settle)) mount.idleToss = null;
      if (!(dt > 0 && dt <= 0.25) || moved > Math.max(3, speed * dt * 3)) { // a long gap, a pause or a jump of place: no backlog of beats
        reset(mount.phase);
        return;
      }
      ridden += dt;
      if (frames++ % 6 === 0) ground = groundAt(g, pos.x, pos.y, pos.z);
      accel += ((speed - lastSpeed) / dt - accel) * Math.min(1, dt * 8);
      if (moved > 0.02) climb += (Math.max(-0.5, Math.min(0.5, rose / moved)) - climb) * Math.min(1, dt * 3);
      const kind = id === 'automobile' ? (speed < 0.3 ? 'idle' : 'drive') : gaitAt(speed).kind;
      if (heard && (heard.kind !== kind || heard.ground !== ground)) busy = settleAfresh(busy); // a change of gait or ground is heard whole again
      heard = { kind, ground };
      busy = settleRide(busy, dt, (speed > 1 || kind === 'idle') && Math.abs(accel) < RIDE_EAR.steady && Math.abs(mount.yawRate) < RIDE_EAR.turn);
      const share = settleShare(busy, RIDE_EAR.floor.hooves);
      const wet = clamp01(world?.wet ?? 0);
      const gust = world ? gustAt(world.time, pos.x, pos.z) : 0.5;
      const air = world ? airAgainst(speed, tf?.yaw ?? 0, { x: windDir.x, z: windDir.z, speed: (RIDE_AIR.calm + RIDE_AIR.gust * gust) * Math.max(0.5, world.wind) }) : speed;
      bed?.set(bedTargets(id, speed, ground, {
        accel: id === 'automobile' ? accel : 0, climb, air, gust, wet,
        settle: settleShare(busy, RIDE_EAR.floor.beds), engineSettle: settleShare(busy, kind === 'idle' ? RIDE_EAR.floor.idle : RIDE_EAR.floor.engine),
      }));
      const was = phase;
      phase = mount.phase;
      for (let i = later.length - 1; i >= 0; i--) if ((later[i]!.in -= dt) <= 0) later.splice(i, 1)[0]!.play();
      const load = Math.min(1, speed / MOUNT_TRAVERSAL.gallop);
      if (id !== 'automobile') { // the driver's hands, and what the horse makes of them
        const reins = mount.reins;
        if (reins.struck > seen.struck) { seen.struck = reins.struck; horse.slap(id, ridden); }
        if (reins.halts > seen.halts) { seen.halts = reins.halts; horse.halt(id, reins.haltSpeed, ground); busy = settleAfresh(busy); }
        if (speed < 0.5 && (idleIn -= dt) <= 0) { idleIn = between(RIDE.idle); horse.idle(id, seconds); } // standing, the small noises of a horse that is awake
        const clock = id === 'grey' && speed < 0.5 ? g.seaTime?.() ?? g.frame / SIM.hz : null; // and its hoof put down in the pawing the picture draws (systems/horseIdle.ts)
        if (clock !== null && pawClock !== null && clock - pawClock < 0.25 && pawLanded(pawClock, clock) > 0) {
          recipe('mount:grey:hoof:paw', hoofBeat(ground, { hind: false, shoe: 'iron', weight: 0.85, wet }), { gain: MOUNT_MIX.hoof * 0.8, pitch: 1.02, vary: 0.4, pan: -0.3 });
          recipe('mount:grey:trace', TRACE_SHIFT, { gain: MOUNT_MIX.trace * 0.6, vary: 0.5, pan: (Math.random() - 0.5) * 0.4 });
        }
        pawClock = clock;

        strikes(id, touchdowns(was, phase, speed), speed, false, { share, wet });
        if (id === 'chariot') strikes(id, touchdowns(was + PAIR, phase + PAIR, speed), speed, true, { share, wet });
        traceIn -= dt;
        if (traceIn <= 0 && speed > 2.5) { // leather and wood shifting, now and then
          traceIn = between(RIDE.trace);
          recipe(`mount:${id}:trace`, TRACE_SHIFT, { gain: MOUNT_MIX.trace * (0.4 + 0.6 * load) * share, pitch: id === 'chariot' ? 0.85 : 1, vary: 0.5, pan: Math.random() * 0.4 - 0.2 });
        }
        if (id === 'chariot') { // a cold breath through the bones, now and then, and the violet fire crackling in it
          whisperIn -= dt * (0.5 + load);
          if (speed > 1 && whisperIn <= 0) {
            whisperIn = between(RIDE.whisper);
            recipe('mount:chariot:whisper', SPECTRAL_WHISPER, { gain: MOUNT_MIX.whisper * (0.5 + 0.5 * load) * share, pitch: 0.9 + 0.2 * Math.random(), vary: 0.5, pan: Math.random() * 0.6 - 0.3 });
          }
        }
        creakIn -= dt * (0.5 + 1.1 * load);
        if (speed > 1.5 && creakIn <= 0) {
          creakIn = between(RIDE.creak);
          recipe(`mount:${id}:creak`, CREAK, { gain: MOUNT_MIX.creak * (0.55 + 0.45 * load) * share, pitch: 0.9 + 0.25 * Math.random(), vary: 0.5 });
        }
        if (id === 'grey') {
          const fast = speed >= GALLOP_SNORT && gaitAt(speed).kind === 'gallop';
          snortIn -= dt;
          if ((fast && !galloping && snortIn <= 8) || (fast && snortIn <= 0)) { // breaking into a gallop, if it has not just snorted, and then seldom
            snortIn = between(RIDE.snort);
            recipe('mount:grey:snort', SNORT, { gain: MOUNT_MIX.snort, pitch: 0.92 + 0.16 * Math.random(), vary: 0.5, pan: Math.random() * 0.3 - 0.15 });
          }
          galloping = fast;
        }
      } else car.update(dt, speed, accel, ground, share);
      metres += speed * dt;
      if (metres >= thumpAt && speed > 1.5) {
        metres = 0;
        thumpAt = between(THUMP_EVERY[ground]);
        if (ground !== 'water') recipe(`mount:${id}:thump`, wheelThump(id === 'automobile' ? 'rubber' : 'wood', ground), { gain: MOUNT_MIX.thump * (0.5 + 0.5 * load) * (ground === 'dirt' ? 0.75 : 1) * (0.55 + 0.45 * Math.random()) * share, vary: 0.5, pan: Math.random() * 0.5 - 0.25 });
      }
      lastSpeed = speed;
    },
  };
}
