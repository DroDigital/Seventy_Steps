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
 * voice horseAudio.ts's.
 * 2026-12-23 (asked: "improve the sound design of both mounts dramatically"): what is heard is what is there. A hoof is a shod horse's,
 * recorded on the ground it comes down on (`HOOF_FALLS`: packed snow, sand, mud, turf, stone), the code's beat a share beneath it; a wheel
 * knocks on the very stones the picture's wheels go over (render/rolling.ts `gone`, rigSprings.ts `stoneMet`), its hind wheel after it; a
 * log or a stump gone over (`MountJolt`) shakes all that is loose on the rig; the timber creaks when it is loaded, coming round, hauled in or
 * on a slope; the wheels, the harness, the crank, the gears, the brakes and the engine are recordings (tools/mount_sounds.py). No more is
 * heard for it: the knocks and the creaks are as seldom as they were. Levels are against the impacts and the realm's ambience: tests/mountAudio.test.ts, tests/rideSound.test.ts.
 */
import type { V3 } from '../../core/geom';
import { CREAK, MOUNT_MIX, NICKER, RIG_RATTLE, SNORT, SPECTRAL_DISMISS, SPECTRAL_SUMMON, SPECTRAL_WHISPER, TRACE_SHIFT, UNHITCH, hoofBeat, hoofLevel, wheelThump, type Ground } from '../../data/mountSounds';
import { ENGINE_START, ENGINE_STOP } from '../../data/carSounds';
import { MOUNT_TRAVERSAL, type MountId } from '../../data/mounts';
import { ENGINE_LOOPS, HOOF_FALLS, HOOF_FEEL, HOOF_TAKE, RIDE_AIR, RIDE_EAR, RIDE_ROAD } from '../../data/rideTuning';
import { SAMPLE_SETS } from '../../data/samples';
import { SIM } from '../../data/tuning';
import type { Sound } from '../../data/sounds';
import type { Game, GameEvents } from '../../systems/components';
import { HORSE_TOSS, pawLanded } from '../../systems/horseIdle';
import { LEG, gaitAt, gaitScale, hoofWeight, touchdowns, type GaitKind } from '../../systems/mountGait';
import { pacing } from '../../systems/mountPortal';
import { groundAt as kindUnder, type GroundKind } from '../../world/groundKind';
import { CAR, WAGON, stoneMet } from '../rigSprings';
import { ROLLING } from '../rolling';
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

const THUMP_EVERY: Record<Ground, readonly [number, number]> = { dirt: [9, 18], road: [7, 14], stone: [5, 10], water: [99, 99] }; // metres between a wheel's thumps (round 68: asked, "way too many noises"; 2026-11-28: seldomer again, and no two alike)
const PAIR = 0.059; // the second spectral horse's gait, a share of a cycle behind the first (0.37 rad: render/mountCarriage.ts)
const GALLOP_SNORT = 14 * gaitScale; // m/s: set for a gallop of 18, kept in step with the mounts' (round 55: a gallop of 10.5 never reached 14)
/** How often a ride speaks besides its hooves (round 68: a horse heard every second or two was "unrealistic"): seconds between each. */
const RIDE = { creak: [8, 16] as const, trace: [6, 14] as const, snort: [18, 34] as const, whisper: [8, 16] as const, idle: [10, 22] as const };

const between = ([a, b]: readonly [number, number]): number => a + (b - a) * Math.random();
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** A ground as a hoof and a wheel hear it: its surface where that settles it (a road, the shallows), else its own name. */
const heardAs = (ground: Ground, kind: GroundKind): GroundKind => (ground === 'road' || ground === 'water' ? ground : kind === 'road' || kind === 'water' ? ground : kind);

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

export function createMountAudio(g: Game, play: Recipe, sampler?: Pick<Sampler, 'play'>, bed?: MountBed, groundAt: (g: Game, x: number, y: number, z: number) => Ground = surfaceAt, kindAt: ((g: Game, x: number, y: number, z: number) => GroundKind) | null = groundAt === surfaceAt ? kindUnder : null): MountAudio {
  /** Every sound of a ride goes through the one level (round 61), which the recipe applies after a recording's own clamp at 1 is made: a true cut, the horse's voice too. */
  const recipe: Recipe = (key, sound, o = {}) => play(key, sound, { ...o, level: (o.level ?? 1) * MOUNT_MIX.level });
  const later: Later[] = []; // what comes a moment after: a horse's answer, a flam's second foot
  const horse = createHorseVoice(g, recipe, later);
  const car = createCarCues(recipe);
  let active: MountId | null = null;
  let last: V3 | null = null;
  let phase = 0;
  let ground: Ground = 'dirt';
  let kind: GroundKind = 'dirt'; // its own name: snow, mud, grass
  let frames = 0;
  let metres = 0;
  let thumpAt = 4;
  let creakIn = 4;
  let strained = 0; // seconds a creak has been due and nothing has loaded the timber
  let joltAgo = 9;
  const road = { serial: ROLLING.serial, gone: 0, still: 9 }; // the picture's wheels at the last frame, and the seconds since it last rolled them
  const jolts: GameEvents['MountJolt'][] = [];
  g.events.on('MountJolt', (e) => void (active && jolts.length < 4 && jolts.push(e)));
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
    jolts.length = 0;
    [strained, joltAgo, road.serial, road.still] = [0, 9, -1, 9];
    horse.reset();
    car.reset();
    g.player.mount.idleToss = null;
    bed?.set(SILENT_BED);
  };
  /** One foot down: the included horse's hoof as it was recorded on this ground, and the recipe beneath it (whole where there is no recording, and for the skeletons), at its gait's accent, a little astray, settled with the ride. */
  const strike = (id: MountId, leg: number, speed: number, pair: boolean, o: { share: number; wet: number; flam: boolean }): void => {
    const weight = hoofWeight(speed);
    const hind = leg >= 2;
    const pan = (leg % 2 === 0 ? -0.3 : 0.3) * (pair ? -1 : 1);
    const shoe = id === 'chariot' ? 'bone' : 'iron';
    const soft = ground === 'dirt' && Math.random() < HOOF_FEEL.soft.share ? HOOF_FEEL.soft.gain : 1;
    const feel = hoofAccent(gaitAt(speed).kind, leg) * 10 ** (((Math.random() * 2 - 1) * HOOF_FEEL.stray) / 20) * soft * (o.flam ? HOOF_FEEL.flam : 1) * o.share;
    const under = id === 'grey' && take(leg, weight, feel, pan) ? (ground === 'water' ? HOOF_TAKE.water : HOOF_TAKE.under) : 1;
    recipe(`mount:${id}:hoof:${leg}${pair ? 'b' : ''}`, hoofBeat(ground, { hind, shoe, weight, wet: o.wet }), { gain: hoofLevel(weight) * feel * (pair ? 0.65 : 1) * under, pitch: hind ? 0.94 : 1.02, vary: 0.6, pan }); // (2026-11-28: vary 0.4: no two hooves land alike)
  };
  /** The recorded hoof of `leg`, duller the lighter it falls and each a little different, with what the ground adds; false where none has loaded. */
  const take = (leg: number, weight: number, feel: number, pan: number): boolean => {
    const fall = HOOF_FALLS[heardAs(ground, kind)];
    const gain = MOUNT_MIX.hoofTake * MOUNT_MIX.level * (hoofLevel(weight) / hoofLevel(1)) * feel;
    const down = HOOF_TAKE.walk + (1 - HOOF_TAKE.walk) * weight; // (a foot set down, not thrown: less of its edge)
    const [pitch, late, tilt] = [leg >= 2 ? 0.94 : 1.02, HOOF_TAKE.late * Math.random(), between(HOOF_TAKE.tilt)];
    const one = (f: { set: keyof typeof SAMPLE_SETS; gain: number; pitch: number; lowpass: number }): boolean =>
      sampler?.play(SAMPLE_SETS[f.set], { gain: gain * f.gain, pan, pitch: f.pitch * pitch, lowpass: f.lowpass * down, life: { late, tilt } }) ?? false;
    const landed = one(fall);
    if (landed && fall.over) one(fall.over);
    return landed;
  };
  /** A wheel on `side` (1 left, -1 right) over a stone, `force` 0..1, and the hind wheel of that side over the same one, a wheelbase later and softer. */
  const knock = (id: MountId, force: number, side: number, speed: number, share: number, alone = false): void => {
    const rig = id === 'automobile' ? CAR : WAGON;
    const load = Math.min(1, speed / MOUNT_TRAVERSAL.gallop);
    const gain = MOUNT_MIX.thump * (0.5 + 0.5 * load) * (ground === 'dirt' ? 0.75 : 1) * (0.55 + 0.45 * force) * share;
    const thump = (k: number, pitch: number): boolean => recipe(`mount:${id}:thump`, wheelThump(id === 'automobile' ? 'rubber' : 'wood', ground), { gain: gain * k, pitch, vary: 0.5, pan: -0.22 * side });
    thump(1, 1.03);
    if (!alone) later.push({ in: (rig.fore.z - rig.hind.z) / Math.max(1.5, speed), play: () => thump(RIDE_ROAD.hind, 0.92) }); // (the hind wheels are the larger)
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
      if (frames++ % 6 === 0) {
        ground = groundAt(g, pos.x, pos.y, pos.z);
        kind = kindAt ? kindAt(g, pos.x, pos.y, pos.z) : ground;
      }
      accel += ((speed - lastSpeed) / dt - accel) * Math.min(1, dt * 8);
      if (moved > 0.02) climb += (Math.max(-0.5, Math.min(0.5, rose / moved)) - climb) * Math.min(1, dt * 3);
      const gait = id === 'automobile' ? (speed < 0.3 ? 'idle' : 'drive') : gaitAt(speed).kind;
      if (heard && (heard.kind !== gait || heard.ground !== ground)) busy = settleAfresh(busy); // a change of gait or ground is heard whole again
      heard = { kind: gait, ground };
      busy = settleRide(busy, dt, (speed > 1 || gait === 'idle') && Math.abs(accel) < RIDE_EAR.steady && Math.abs(mount.yawRate) < RIDE_EAR.turn);
      const share = settleShare(busy, RIDE_EAR.floor.hooves);
      const wet = clamp01(world?.wet ?? 0);
      const gust = world ? gustAt(world.time, pos.x, pos.z) : 0.5;
      const air = world ? airAgainst(speed, tf?.yaw ?? 0, { x: windDir.x, z: windDir.z, speed: (RIDE_AIR.calm + RIDE_AIR.gust * gust) * Math.max(0.5, world.wind) }) : speed;
      bed?.set(bedTargets(id, speed, ground, {
        accel: id === 'automobile' ? accel : 0, climb, air, gust, wet, kind: heardAs(ground, kind),
        caught: Math.max(clamp01((ridden - ENGINE_LOOPS.caught[0]) / (ENGINE_LOOPS.caught[1] - ENGINE_LOOPS.caught[0])), clamp01((speed - 1) / 3)), // (the crank and the catch are its start's: the engine comes in as they go, or as it is driven off)
        settle: settleShare(busy, RIDE_EAR.floor.beds), engineSettle: settleShare(busy, gait === 'idle' ? RIDE_EAR.floor.idle : RIDE_EAR.floor.engine),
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
          const under = take(0, 0.85, 0.8, -0.3) ? HOOF_TAKE.under : 1;
          recipe('mount:grey:hoof:paw', hoofBeat(ground, { hind: false, shoe: 'iron', weight: 0.85, wet }), { gain: MOUNT_MIX.hoof * 0.8 * under, pitch: 1.02, vary: 0.4, pan: -0.3 });
          recipe('mount:grey:trace', TRACE_SHIFT, { gain: MOUNT_MIX.trace * 0.6, vary: 0.5, pan: (Math.random() - 0.5) * 0.4 });
        }
        pawClock = clock;

        const steps = Math.max(0, pacing(g)); // (through a gate they are a walk's, as they are seen, while the ride's own rush goes on over them)
        strikes(id, touchdowns(was, phase, steps), steps, false, { share, wet });
        if (id === 'chariot') strikes(id, touchdowns(was + PAIR, phase + PAIR, steps), steps, true, { share, wet });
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
        if (speed > 1.5 && creakIn <= 0) { // the timber, when something loads it, or a small one of its own on a long straight
          const L = RIDE_ROAD.load;
          const loaded = Math.abs(mount.yawRate) > L.turn || Math.abs(accel) > L.accel || Math.abs(climb) > L.slope || joltAgo < 0.5;
          strained += dt;
          if (loaded || strained >= RIDE_ROAD.wait) {
            [creakIn, strained] = [between(RIDE.creak), 0];
            recipe(`mount:${id}:creak`, CREAK, { gain: MOUNT_MIX.creak * (0.55 + 0.45 * load) * (loaded ? 1 : RIDE_ROAD.idle) * share, pitch: 0.9 + 0.2 * Math.random(), vary: 0.5, pan: Math.random() * 0.3 - 0.15 });
          }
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
      const rig = id === 'automobile' ? CAR : WAGON;
      road.still = ROLLING.wheels.length && ROLLING.serial !== road.serial ? 0 : road.still + dt;
      const shown = road.still < 0.25; // the picture is rolling its wheels: a knock waits for a stone one of them goes over
      const base = rig.fore.z - rig.hind.z;
      const met = shown && road.serial >= 0 && ROLLING.gone > road.gone && ROLLING.gone - road.gone < 3 ? [1, -1].map((side) => ({ side, high: stoneMet(rig, road.gone + base, ROLLING.gone + base, side) })).sort((a, b) => b.high - a.high)[0]! : { side: Math.random() < 0.5 ? 1 : -1, high: shown ? 0 : Math.random() };
      [road.serial, road.gone] = [ROLLING.serial, ROLLING.gone];
      if (metres >= thumpAt && speed > 1.5 && (!shown || met.high > 0)) {
        metres = 0;
        thumpAt = between(THUMP_EVERY[ground]);
        if (ground !== 'water') knock(id, met.high, met.side, speed, share);
      }
      joltAgo += dt;
      for (const j of jolts.splice(0)) { // a stump or a log gone over: the wheel, and all that is loose on the rig
        if (joltAgo < RIDE_ROAD.gap) continue;
        [joltAgo, metres] = [0, 0];
        knock(id, 1 + 1.2 * j.force, j.side, speed, 1, true);
        recipe(`mount:${id}:jolt`, RIG_RATTLE, { gain: MOUNT_MIX.jolt * (0.35 + 0.65 * j.force), pitch: id === 'automobile' ? 1.12 : 1, vary: 0.5, pan: -0.15 * j.side });
      }
      lastSpeed = speed;
    },
  };
}
