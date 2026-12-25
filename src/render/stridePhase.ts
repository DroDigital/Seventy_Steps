/**
 * One stride for the eye and the ear (2026-11-28). The figure's legs were stepped by a cadence fitted to its clips (3.5 footfalls a second at
 * the pace he is carried at, 4 at a sprint) and the footfalls heard and printed by a stride length of their own (4 and 4.9 a second), so a
 * step was heard a tenth to a quarter oftener than a boot came down and never with it. Now there is one: the cadence lives here, the length
 * of a step is the ground a figure covers between two heel strikes at that cadence, and the investigator's own figure says where in its
 * stride it is (`GAIT`, written by render/actorViews.ts each frame) so a footfall falls as the boot does, on the side it is. Where no figure
 * is drawn (a test, a headless run) a footfall is counted by the ground covered, at the same length. Pure but for `GAIT`. No Three.js.
 */

type Cadence = readonly (readonly [speed: number, hz: number])[];

/** The investigator's stride cycles per second at a ground speed (m/s): a man's, whose steps lengthen more than they quicken as he goes faster (2026-12-22: at his walk, run and sprint the strides his gaits are made with, 1.46, 2.8 and 3.72 m, tools/player/clips/gaits.py; they were 2.4 and 3.2 at the last two, short and pattering). */
const HIS: Cadence = [[0, 0.75], [1, 0.76], [1.4, 0.96], [1.8, 1.17], [2.2, 1.33], [2.6, 1.39], [3, 1.43], [4.2, 1.5], [5, 1.58], [6.4, 1.72]];
/** Everyone else's, who walk by gait.ts: fitted to those legs so the stance foot keeps pace with the ground. */
const THEIRS: Cadence = [[0, 0.75], [1, 0.76], [1.4, 1.03], [2.2, 1.36], [2.6, 1.5], [3, 1.62], [4.2, 1.76], [5, 1.93], [6.4, 1.99]];

function at(table: Cadence, speed: number): number {
  for (let i = 1; i < table.length; i++) {
    const [[s0, h0], [s1, h1]] = [table[i - 1], table[i]];
    if (speed <= s1) return h0 + ((h1 - h0) * Math.max(0, speed - s0)) / (s1 - s0);
  }
  return table[table.length - 1][1];
}

/** The investigator's, which his footfalls heard and printed keep. */
export const cadence = (speed: number): number => at(HIS, speed);
export const walkersCadence = (speed: number): number => at(THEIRS, speed);

/** Metres between two footfalls at `speed`: half the ground a stride cycle covers (0.66 m at a creep, 1.4 m as he is carried, 1.86 m at a sprint). */
export const stepLength = (speed: number): number => Math.max(0.3, speed) / (2 * cadence(speed));

export const STRIDE_START = {
  still: 0.05, // m/s: a figure slower than this stands, and its stride waits where a first step begins
  from: 0.27, // of a cycle: the right boot under the weight, the left coming through, so a walk begins by setting a boot down (the left; the next walk, the right)
  lead: 0.03, // seconds a footfall is asked for before the heel is drawn striking: what the sound's way out takes
} as const;

/** The stride phase (radians) a walk begins from: `from` of a cycle, and half a cycle on for every other walk so the feet take turns to lead. */
export const startPhase = (other: boolean): number => 2 * Math.PI * (STRIDE_START.from + (other ? 0.5 : 0));

/** Where the investigator's figure is in its stride, as drawn: `serial` counts the frames it was said (0: no figure is drawn), `phase` in radians (the right heel strikes at 0, the left at π), `hz` its cadence. */
export const GAIT = { serial: 0, phase: 0, hz: 0 };

export interface StepGate {
  /** A walking body carried `moved` metres since the last look, at `speed`: the foot that fell (1 the right, -1 the left), or 0. */
  step(moved: number, speed: number): 1 | -1 | 0;
  /** Not walking (standing, in a move, mounted): nothing falls; `forget` lets go of the ground counted toward the next step. */
  pass(forget?: boolean): void;
  /** The pace the walker keeps, m/s: the speeds given, steadied (a picture drawn faster than the simulation steps reads the speed now high, now low). */
  readonly pace: number;
}

/** The half strides the drawn figure has begun, counting the lead: one more is a heel come down. */
const halves = (): number => Math.floor((GAIT.phase + 2 * Math.PI * GAIT.hz * STRIDE_START.lead) / Math.PI);

/**
 * Counts a walker's footfalls: by the drawn figure's heel strikes where there is one (the investigator's, `GAIT`), else by the ground
 * covered, a footfall every `length(pace)` metres (2026-12-02: a creature drawn as its picture, `figure: false`, render/audio/creatureSteps.ts).
 */
export function createStepGate(o: { figure?: boolean; length?: (pace: number) => number } = {}): StepGate {
  const drawn = o.figure ?? true;
  const length = o.length ?? stepLength;
  let [walked, foot, half] = [0, 1 as 1 | -1, null as number | null];
  let [metres, seconds, seen] = [0, 0, 0]; // the pace kept: the metres of a look over its seconds, each averaged (a mean of the speeds read would be too fast: the short looks read high)
  return {
    get pace() {
      return seconds > 0 ? metres / seconds : 0;
    },
    step(moved, speed) {
      if (moved > 0 && speed > 0) {
        const k = Math.max(0.1, 1 / ++seen);
        metres += (moved - metres) * k;
        seconds += (moved / speed - seconds) * k;
      }
      const pace = seconds > 0 ? metres / seconds : speed;
      if (drawn && GAIT.serial > 0) {
        const [was, now] = [half, halves()];
        half = now;
        if (was === null || now <= was) return 0; // (the first look, a frame within a step, or a stride begun anew)
        return (foot = now % 2 === 0 ? 1 : -1);
      }
      walked += moved;
      const stride = length(pace);
      if (walked < stride) return 0;
      walked %= stride;
      return (foot = foot === 1 ? -1 : 1);
    },
    pass(forget = false) {
      if (drawn && GAIT.serial > 0) half = halves();
      if (forget) [walked, metres, seconds, seen] = [0, 0, 0, 0];
    },
  };
}
