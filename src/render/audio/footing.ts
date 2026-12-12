/**
 * What the foot is heard on (round 80): the recorded step is taken a little differently on each ground (data/footSounds.ts FEEL; 2026-12-12: leaves,
 * snow, sand, gravel, mud and boards have recordings of their own, OWN_STEPS; a slab or a cobble the stone's recording rather than dirt's),
 * which recording a phantom step is made from, and how cold the air is for a breath. Pure; render/audio/foley.ts and render/audio/bodyFoley.ts use it.
 * Round 83: and how loud a step is for the pace it is taken at (understated, and the road's bright recording dulled), and the faint returns
 * a room gives it. Round 124: the level back at round 80's, each foot to its own side, and the ear settling into a long walk (`settleStep`,
 * `settleGain`), which foley.ts and bodyFoley.ts each keep for their own clock. 2026-11-28: no two footfalls alike (`stepLife`: a heel
 * and a ball from two takes, its top end and its instant its own) and a walk's mood that wanders (`createStepMood`).
 */

import { ECHO_MOST, ECHO_PACE, type Echo } from '../../data/acoustics';
import { COLD, COLD_RAIN } from '../../data/bodyTuning';
import { FEEL, OWN_STEPS, STEP_VOICE } from '../../data/footSounds';
import type { SampleSetId } from '../../data/samples';
import { PLAYER } from '../../data/tuning';
import type { GroundKind } from '../../world/groundKind';
import type { Surface } from './foley';
import type { SampleEcho, SampleLife } from './sampler';

export interface Feel {
  set?: SampleSetId; // a recording other than the surface's own
  gain: number;
  pitch: number;
  lowpass?: number;
}

const NEUTRAL: Feel = { gain: 1, pitch: 1 };
const HARD: ReadonlySet<GroundKind> = new Set(['slab', 'stone', 'cobble']); // (boards have their own recording since 2026-12-12: OWN_STEPS)

/** How the recorded step of `surface` (render/audio/foley.ts surfaceAt) is taken on `ground` (world/groundKind.ts). The sea's and the road's recordings are right as they are. */
export function footFeel(surface: Surface, ground: GroundKind): Feel {
  if (surface === 'water' || surface === 'road') return NEUTRAL;
  const own = OWN_STEPS[ground];
  if (own) return { set: own, gain: 1, pitch: 1 }; // (2026-12-12: the ground's own recording, as it was cut)
  const f = FEEL[ground];
  const set: SampleSetId | undefined = HARD.has(ground) ? 'stepStone' : surface === 'stone' && f ? 'stepDirt' : undefined; // (a slab floor under the open sky rings, a cellar's mud does not)
  return set || f ? { set, gain: f?.gain ?? 1, pitch: f?.pitch ?? 1, lowpass: f?.lowpass } : NEUTRAL;
}

/** The recording a phantom step is made of. */
export const stepSetOf = (ground: GroundKind): SampleSetId => OWN_STEPS[ground] ?? (ground === 'water' ? 'stepWater' : ground === 'road' ? 'stepRoad' : HARD.has(ground) ? 'stepStone' : 'stepDirt');

/** How cold the air is, 0..1: the realm's cold times how dark the hour is, a little more in rain, none under a roof. */
export function coldAt(region: string | null, dark: number, raining: boolean, roofed: boolean): number {
  const base = region ? COLD[region] ?? 0 : 0;
  return roofed || base <= 0 ? 0 : Math.min(1, base * dark + (raining ? COLD_RAIN : 0));
}

/** How loud a footfall at `speed` (m/s) is against its set's own level: quiet creeping, a little more at a walk, the most at a sprint; the recipe laid over it keeps to the same. */
export const stepLevel = (speed: number): number => STEP_VOICE.level[0] + (STEP_VOICE.level[1] - STEP_VOICE.level[0]) * Math.min(1, Math.max(0, speed / PLAYER.sprintSpeed));

/** Where a footfall of `foot` (1 the right, -1 the left) is heard: a little to its own side (`STEP_VOICE.spread`, round 124). */
export const footPan = (foot: 1 | -1): number => foot * STEP_VOICE.spread;

/** The walk's mood (2026-11-28, `STEP_VOICE.life.mood`): how much of its level each foot keeps (the softer of the pair, and which it is, wander), and where between dull (-1) and bright (1), heel (-1) and ball (1) the steps lie. Their level is not its to move: the long walk's settling has that. */
export interface StepMood {
  liltOf(foot: 1 | -1): number;
  bright: number;
  ball: number;
}

const between = (r: readonly [number, number], u: number): number => r[0] + (r[1] - r[0]) * u;

/**
 * A walk's mood, which wanders so a long walk is not one bar repeated: it begins as the walk always was (the left foot softer by
 * `STEP_VOICE.offFoot`, neither bright nor dull) and every `every` seconds draws somewhere new to ease toward over `ease`.
 * `at(seconds, rand)` is the mood then; `rand` is drawn from only when a new one is due.
 */
export function createStepMood(): { at(seconds: number, rand: () => number): StepMood } {
  const M = STEP_VOICE.life.mood;
  const now = { lean: 1 - STEP_VOICE.offFoot, bright: 0, ball: 0 }; // lean: how much softer the left foot is (negative: the right)
  const to = { ...now };
  let [due, last] = [Infinity, -1];
  const even = 1 - (1 - STEP_VOICE.offFoot) / 2; // what the pair keeps between them, however it is shared: the walk is no louder or softer for its lilt
  const mood: StepMood = { liltOf: (foot) => even + (foot * now.lean) / 2, bright: 0, ball: 0 };
  return {
    at(seconds, rand) {
      if (last < 0 || seconds < last) due = seconds + between(M.every, rand());
      const dt = last < 0 ? 0 : Math.max(0, seconds - last);
      last = seconds;
      if (seconds >= due) {
        due = seconds + between(M.every, rand());
        to.lean = (rand() < M.swap ? -1 : 1) * Math.sign(to.lean || 1) * between(M.lilt, rand());
        to.bright = 2 * rand() - 1;
        to.ball = 2 * rand() - 1;
      }
      const k = 1 - Math.exp(-dt / M.ease);
      for (const key of ['lean', 'bright', 'ball'] as const) now[key] += (to[key] - now[key]) * k;
      [mood.bright, mood.ball] = [now.bright, now.ball];
      return mood;
    },
  };
}

/**
 * What makes this footfall its own (2026-11-28, `STEP_VOICE.life`; render/audio/sampler.ts `SampleLife`): a moment late, its top end
 * drawn about where the mood has it, and the ball of the foot from another take after the heel, sooner the faster he goes.
 */
export function stepLife(speed: number, mood: Pick<StepMood, 'bright' | 'ball'>, rand: () => number): SampleLife {
  const L = STEP_VOICE.life;
  const pace = Math.min(1, Math.max(0, speed / PLAYER.sprintSpeed));
  const mid = (bias: number): number => Math.min(1, Math.max(0, 0.5 + 0.3 * bias + 0.35 * (2 * rand() - 1))); // (where the mood has it, and each step's own draw about that)
  return {
    late: L.late * rand(),
    tilt: between(L.tilt, mid(mood.bright)),
    open: L.open,
    under: { first: L.ball.heel, gain: between(L.ball.gain, mid(mood.ball)), delay: between(L.ball.wait, pace) * (0.75 + 0.5 * rand()), pitch: between(L.ball.pitch, rand()), tilt: between(L.ball.tilt, rand()) },
  };
}

/**
 * How long the ear has been walking (round 124, `STEP_VOICE.settle`): `busy` seconds, grown by `dt` while footfalls keep coming (`walking`)
 * and given back `recover` times as fast once they stop. Held under the point where the ease is whole, so a walk's end is soon undone.
 */
export function settleStep(busy: number, dt: number, walking: boolean): number {
  const s = STEP_VOICE.settle;
  return walking ? Math.min(s.after + s.over, busy + dt) : Math.max(0, busy - dt * s.recover);
}

/** The share of its level a footfall keeps after `busy` seconds of walking: whole for the first `after`, then easing (smoothly) to `floor` over `over`. */
export function settleGain(busy: number): number {
  const s = STEP_VOICE.settle;
  const u = Math.min(1, Math.max(0, (busy - s.after) / s.over));
  return 1 - (1 - s.floor) * u * u * (3 - 2 * u);
}

/** New ground underfoot is heard whole again: the walk's settling goes back to where the ease begins. */
export const settleAnew = (busy: number): number => Math.min(busy, STEP_VOICE.settle.after);

/** How much louder a footfall is on a dungeon room's floor (render/audio/foley.ts `indoorsAt`) than the same one in the open (`STEP_VOICE.indoors`, round 86); 1 anywhere else. The recipe laid over the step and a failing mind's followers keep to it. */
export const indoorLift = (indoors: boolean): number => (indoors ? STEP_VOICE.indoors : 1);

/** What the surface's recording is given to sit with the others (`STEP_VOICE.surface`): its level against the set's own (lifted on a dungeon room's floor, `indoors`), and the low-pass (Hz) it is dulled to. */
export const stepGain = (surface: Surface, indoors = false): number => (STEP_VOICE.surface[surface]?.gain ?? 1) * indoorLift(indoors);

/** The low-pass (Hz) a footfall on `surface` is played with, the ground's own (`FEEL`) or the surface's, whichever is duller: undefined when neither closes anything. */
export function stepLowpass(surface: Surface, feelLowpass?: number): number | undefined {
  const soft = STEP_VOICE.surface[surface]?.lowpass;
  return soft && feelLowpass ? Math.min(soft, feelLowpass) : soft ?? feelLowpass;
}

/**
 * The returns of a footfall in a room that answers one: the same take again after `echo.delay`, then again a little later (each fainter by
 * `fall`, never louder than `ECHO_MOST` of the step, duller by a quarter, and off to the other side of the first), the first to the `side`
 * given (1 right, -1 left; the feet take turns). `lowpass` is the step's own, which a return is never brighter than. At `speed` (m/s) above
 * a walk the room answers less (`ECHO_PACE`) and at a sprint not at all: none are returned (the footfalls come too close for them).
 */
export function echoesOf(echo: Echo, side: 1 | -1, lowpass = 18000, speed = 0): SampleEcho[] {
  const pace = Math.min(1, Math.max(0, (ECHO_PACE.none - speed) / (ECHO_PACE.none - ECHO_PACE.full)));
  if (pace < 0.05) return [];
  return Array.from({ length: echo.taps }, (_, k) => ({
    delay: echo.delay * (1 + 0.85 * k),
    gain: Math.min(ECHO_MOST, echo.gain * echo.fall ** k) * pace,
    lowpass: Math.min(lowpass, echo.dark * 0.75 ** k),
    pan: (k % 2 === 0 ? side : -side) * Math.min(0.5, 0.2 + 0.1 * k),
  }));
}
