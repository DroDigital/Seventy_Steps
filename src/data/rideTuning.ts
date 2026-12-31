/**
 * How a ride is kept easy on the ear over a long road (2026-11-28; asked: the chariot and the car "take away from the atmosphere", "sound
 * static" and are "too loud and annoying after some time"). Measured offline (tools/ride_ab.mjs, Arkham's wind and crickets beside it at
 * about -21 LUFS): a gallop was -21 LUFS, level with the realm's whole ambience, and the car at speed -18, 3 dB over it, its loudness
 * steady to half a decibel and two thirds of its energy under 150 Hz. The numbers here are what replaced that; the levels themselves are
 * `MOUNT_MIX` (data/mountSounds.ts). Render only.
 */

import type { GroundKind } from '../world/groundKind';
import type { Ground } from './mountSounds';
import type { SampleSetId } from './samples';

/**
 * The ear settles into a long, steady ride (the footsteps' way, data/footSounds.ts `settle`): after `after` seconds of riding at one pace
 * on one ground the ride eases over `over` seconds toward `floor` of its level (the beds furthest, being steady; the hooves least, being the
 * ride), comes back `recover` times as fast once the ride is unsteady (a stop, a spurt, a hard turn), and is whole again from `after` at a
 * change of gait or ground. A car standing with its engine running settles too, further. `steady`: what counts as one pace (m/s²).
 */
export const RIDE_EAR = {
  after: 10,
  over: 30,
  recover: 3,
  floor: { beds: 0.62, hooves: 0.8, engine: 0.7, idle: 0.6 },
  steady: 1.4,
  turn: 0.9, // rad/s: a turn harder than this is a change the ear follows
} as const;

/**
 * The air a rider feels (render/audio/mountBed.ts): its speed against the rider's is the rig's own less the world's wind, which blows along
 * the realm's bearing at `calm` m/s, `gust` more at the height of a gust (render/windField.ts, the very gust the grass bends to) and the
 * weather's strength on top. Heard from `from` m/s, whole at `full`, its top let through from `hz[0]` to `hz[1]`.
 */
export const RIDE_AIR = { calm: 1.5, gust: 4, from: 2, full: 13, hz: [570, 2000] as const } as const;

/** The wheels: the rate a ground's loop is read at, from a crawl to the gallop, the car's tyres a little faster (smaller grit), and the ceiling of each ground (a low-pass, Hz, opening a little with the speed). */
export const RIDE_WHEELS = {
  rate: [0.5, 1.2] as const,
  tyre: 1.08,
  ceiling: { dirt: 1300, road: 1600, stone: 1900, water: 1500 } as Readonly<Record<Ground, number>>,
  wet: 0.4, // the wash a soaked ground lays under the grit, at full soak (render/wetness.ts)
} as const;

/**
 * 2026-12-23 (asked: "improve the sound design of both mounts dramatically"): the wheels are recordings of real ones (tools/mount_sounds.py,
 * public/audio/amb/ride_*) once they have loaded, the grit under the rim (`RIDE_GRIT`) kept at `grit` of its level beneath them. A recording
 * is read between `rate` of its own speed and no further (a wagon read at half speed is a landslide, at double a toy). The
 * wagon's on earth and on what is hard; the shallows' for both; the car's tyres on dry ground stay the grit. `brush`: grass and dead
 * leaves going by under either.
 */
export const RIDE_LOOPS = {
  wood: { dirt: 'ride_wagon_soft', road: 'ride_wagon_hard', stone: 'ride_wagon_hard', water: 'ride_ford' } as Readonly<Record<Ground, string>>,
  tyre: { water: 'ride_ford' } as Readonly<Partial<Record<Ground, string>>>,
  brush: 'ride_brush',
  level: 0.8, // a recording's gain where the grit's is 1
  grit: 0.35,
  rate: [0.74, 1.1] as const,
} as const;

/** The grit under the rim, by the wheel and the ground (2026-12-31: recorded, public/audio/made/bed; until then a loop of it drawn in code). In the shallows there is none: the ford is recorded whole. */
export const RIDE_GRIT = {
  wood: { dirt: 'bed/wheel_dirt', road: 'bed/wheel_stone', stone: 'bed/wheel_stone' },
  tyre: { dirt: 'bed/tyre_dirt', road: 'bed/tyre_road', stone: 'bed/tyre_stone' },
} as const;

/** What each ground does to the wheels, by its own name (world/groundKind.ts): the ceiling and the gain it leaves them of its surface's (snow and sand swallow them, gravel is bright), and how much of the brush is heard. */
export const WHEEL_FEEL: Readonly<Partial<Record<GroundKind, { ceiling: number; gain: number; brush?: number }>>> = {
  snow: { ceiling: 0.45, gain: 0.75, brush: 0.25 },
  sand: { ceiling: 0.6, gain: 0.85, brush: 0.2 },
  mud: { ceiling: 0.7, gain: 0.95 },
  rot: { ceiling: 0.65, gain: 0.85, brush: 0.15 },
  flesh: { ceiling: 0.5, gain: 0.8 },
  grass: { ceiling: 0.8, gain: 0.85, brush: 0.75 },
  leaves: { ceiling: 0.9, gain: 0.85, brush: 1 },
  gravel: { ceiling: 1.25, gain: 1.15 },
  boards: { ceiling: 0.75, gain: 1.2 },
};

/**
 * The motor car's engine, recorded (public/audio/amb/ride_engine*): each loop is a real engine's own explosions laid closer together, by the
 * firings a second it holds (tools/mount_sounds.py `FIRINGS`, which must agree). Between two of them both are read at the note asked for and
 * crossed (render/audio/carEngine.ts `engineBlend`). `within`: a second engine, idling and driven, heard from inside it (public/audio/made/bed; the
 * firings a second each holds were measured), kept at `under` of its level beneath them for the weight a small microphone lost; `open`: how much wider the throat stands for the recording; `level`: its gain where the inner engine's is 1. `caught`: the
 * seconds after the crank between which the running engine comes in under the recording of its start.
 */
export const ENGINE_LOOPS = {
  files: [['ride_engine22', 21.6], ['ride_engine34', 34], ['ride_engine50', 50], ['ride_engine74', 74]] as const,
  within: [['bed/engine_idle', 28], ['bed/engine_fast', 44]] as const,
  under: 0.36,
  open: 1.6,
  level: 2.3,
  caught: [1.1, 2.5] as const,
} as const;

/** A hoof's fall on a ground: the recording, its share of the hoof's level, its pitch and its ceiling (Hz, at a gallop; a walk's is lower), and what the ground adds (a boot's own recording of it, deeper: snow packed, sand thrown). */
export interface HoofFall {
  set: SampleSetId;
  gain: number;
  pitch: number;
  lowpass: number;
  over?: { set: SampleSetId; gain: number; pitch: number; lowpass: number };
}
/** 2026-12-23: a shod horse recorded on each ground (tools/mount_sounds.py), where one boot's four recordings pitched down served them all. */
export const HOOF_FALLS: Readonly<Record<GroundKind, HoofFall>> = {
  stone: { set: 'hoofHard', gain: 0.95, pitch: 1, lowpass: 3800 },
  slab: { set: 'hoofHard', gain: 0.95, pitch: 0.97, lowpass: 3400 },
  cobble: { set: 'hoofHard', gain: 1, pitch: 1.04, lowpass: 3800 },
  boards: { set: 'hoofRoad', gain: 1.05, pitch: 0.84, lowpass: 1700 }, // hollow under them
  road: { set: 'hoofRoad', gain: 1, pitch: 1, lowpass: 2800 },
  dirt: { set: 'hoofSoft', gain: 1, pitch: 1, lowpass: 2200 },
  grass: { set: 'hoofSoft', gain: 0.95, pitch: 0.96, lowpass: 1700 },
  leaves: { set: 'hoofSoft', gain: 0.85, pitch: 0.97, lowpass: 1700, over: { set: 'stepLeaves', gain: 0.55, pitch: 0.82, lowpass: 2600 } },
  mud: { set: 'hoofMud', gain: 0.95, pitch: 0.94, lowpass: 2300 },
  gravel: { set: 'hoofGravel', gain: 0.95, pitch: 0.97, lowpass: 3000 },
  sand: { set: 'hoofSoft', gain: 0.8, pitch: 0.92, lowpass: 900, over: { set: 'stepSand', gain: 1.1, pitch: 0.8, lowpass: 2000 } },
  snow: { set: 'hoofSoft', gain: 0.75, pitch: 0.9, lowpass: 800, over: { set: 'stepSnow', gain: 1.2, pitch: 0.8, lowpass: 2400 } },
  flesh: { set: 'hoofMud', gain: 0.9, pitch: 0.8, lowpass: 1200 },
  rot: { set: 'hoofMud', gain: 0.9, pitch: 0.86, lowpass: 1500 },
  water: { set: 'stepWater', gain: 1.05, pitch: 0.82, lowpass: 2600 },
};
/** What is kept of the code's hoofbeat under a recorded one (its weight), whole in the shallows, whose recording is a boot's; how much of the ceiling a walk keeps; and how far each beat strays from it. */
export const HOOF_TAKE = { under: 0.3, water: 0.8, walk: 0.55, tilt: [0.75, 1.2] as const, late: 0.006 } as const;

/**
 * The rig over its road (2026-12-23): a knock is a stone the picture's wheel goes over (render/rigSprings.ts), its hind wheel a wheelbase
 * behind and softer (`hind`), and a knee-high thing gone over (systems/mountJolts.ts) is that and all that is loose on it shaken, `gap` s
 * apart at the least (both wheels of an axle meet a log at once). The timber creaks when it is loaded, not by a clock: coming round, pulled
 * away or hauled in, on a slope, jolted (`load`: rad/s, m/s², metres a metre); on a long straight it waits `wait` s for that, then
 * gives a small one of its own at `idle` of the level.
 */
export const RIDE_ROAD = { hind: 0.6, gap: 0.09, load: { turn: 0.35, accel: 1.6, slope: 0.09 }, wait: 3, idle: 0.6 } as const;

/** How hard each foot strikes in its gait: the leading fore of a canter or gallop the heaviest and its first hind the lightest; two feet landing together are a flam, the second a frame behind and softer; each beat strays `stray` dB, and on soft ground a few fall soft. */
export const HOOF_FEEL = { lead: 1.15, first: 0.86, flam: 0.62, stray: 1.5, soft: { share: 0.1, gain: 0.6 } } as const;

/**
 * The motor car's own cues (render/audio/carAudio.ts). A gear is heard going up under way, not going down (the note falls by itself), at
 * most every `shiftGap` s. Easing off after `pull` s of throttle is a short burble of `pops` pops (fewer than it was: it fired on every
 * other frame of a slowing, a dozen in a third of a second), `gap` s apart and dying away, not again for `rearm` s. The brakes are heard
 * only on a stop from `brakeFrom` m/s or more (every slowing brakes the car at 15 m/s², so a scrub on each was heard at each lift of the
 * stick), when the speed has fallen to `brakeAt` of what it was, at most every `brakeGap` s.
 */
export const CAR_CUES = {
  shiftGap: 0.6,
  pull: 1.2,
  lift: -4, // m/s²: a slowing this hard is a lift of the foot
  pops: [2, 4] as const,
  gap: [0.08, 0.2] as const,
  fade: 0.72,
  rearm: 2.5,
  brakeFrom: 6,
  brakeAt: 0.45,
  brakeGap: 3,
} as const;
