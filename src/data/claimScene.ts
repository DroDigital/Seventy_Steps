/**
 * The thing in the night sky, second by second (docs/OUTSIDENESS.md 4): every number its picture is drawn by, for any second of the
 * seventy-five its scene lasts (`claimAt`), for the six in which it opens again (`claimAgainAt`), and what stays of it in the last part of
 * every later night (`claimRestAt`). The scene plays these, render/claimSky.ts draws them, and a photograph asks for any second it likes, so
 * all three see the same thing. What it looks like is not here: render/shaders/claimLook.ts. Pure data and arithmetic: no Three.js.
 */

const DEG = Math.PI / 180;

export const CLAIM = {
  bearing: -0.75 * Math.PI, // southeast, as the sky measures a bearing (atan2 of x over z; north is +z and +x lies to the west)
  elevation: 32 * DEG, // its middle: high enough to clear the far land, low enough that a player can look at it by himself (CAMERA.pitchMin)
  seconds: 75,
  again: 6, // seconds in which it opens again, at a step and when a seal breaks
  petals: 20,
  reach: 50 * DEG, // the most of the sky, to each side of its middle, that its picture covers
  still: 1 / 3, // the pace of its own movement with reduced motion
  lag: 0.7, // seconds by which it turns after the eye has turned: a beat late
  most: [0.69, 0.141, 0.204] as const, // carmine (176, 36, 52): as red as anything of it may be
} as const;

/** When each beat of the scene begins, in seconds (docs/OUTSIDENESS.md 4.3), by what is seen in it. */
export const CLAIM_BEATS = { lean: 0, dust: 6, opens: 14, nearer: 34, change: 42, figure: 54, shaft: 64, indigo: 68, over: 75 } as const;

/** Everything its picture is drawn by at one moment. Shares go from 0 to 1 and angles are radians, where nothing else is said. */
export interface ClaimState {
  bearing: number;
  elevation: number;
  clock: number; // its own seconds: whatever moves of itself moves by these, and by nothing else
  shown: number; // how much of it there is at all
  size: number; // from its middle to the tips of its petals, as an angle
  dark: number; // the dark place between the stars that it comes out of
  dust: number; // the gold dust in that dark
  open: number; // how far it has unfolded: 0 a closed bud, 1 the whole flower
  turn: number; // its colour, 0 to 2: gold, carmine at 1, indigo at 2. It creeps in from the rim
  blend: number; // all three colours at once, for one breath
  near: number; // how near it seems: 0 a thing of the far sky, 1 nearer than the chimney it was behind
  roll: number; // radians it has turned about its middle
  petals: readonly number[]; // each of the twenty: 0 open, 1 closed over the middle. The first to close is the first
  past: number; // how plainly his own last minutes are seen in its folds
  figure: number; // the small figure with a lamp, seen from behind, in its middle
  head: number; // how far that figure has lifted its head
  shaft: number; // the light that falls on him, and in the same instant on the figure
  hush: number; // how far the stars and the moon have dimmed for it
  bud: number; // what stays of it when it has closed, drawn without its march
  look?: { x: number; y: number }; // where the eye rests from its middle, to the right and up; left out, the lens says it
  still: boolean; // reduced motion
}

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export type Key = readonly [second: number, value: number];

/**
 * A value led through its keys without a corner, a stop at each, or a swing past any of them (a monotone cubic: Fritsch and Carlson), and
 * held before the first and after the last.
 */
export function course(keys: readonly Key[], t: number): number {
  const n = keys.length;
  if (t <= keys[0]![0]) return keys[0]![1];
  if (t >= keys[n - 1]![0]) return keys[n - 1]![1];
  let i = 0;
  while (t > keys[i + 1]![0]) i++;
  const rise = (k: number): number => (k < 0 || k >= n - 1 ? 0 : (keys[k + 1]![1] - keys[k]![1]) / (keys[k + 1]![0] - keys[k]![0]));
  const slope = (k: number): number => {
    const [a, b] = [rise(k - 1), rise(k)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [t0, v0] = keys[i]!;
  const [t1, v1] = keys[i + 1]!;
  const h = t1 - t0;
  const s = (t - t0) / h;
  const [s2, s3] = [s * s, s * s * s];
  const v = v0 * (2 * s3 - 3 * s2 + 1) + slope(i) * h * (s3 - 2 * s2 + s) + v1 * (3 * s2 - 2 * s3) + slope(i + 1) * h * (s3 - s2);
  return Math.min(Math.max(v, Math.min(v0, v1)), Math.max(v0, v1)); // (it lies between them but for a rounding)
}

/** What changes over the scene, led through its beats. */
const COURSE: Readonly<Record<'size' | 'shown' | 'dark' | 'dust' | 'open' | 'turn' | 'blend' | 'near' | 'past' | 'figure' | 'head' | 'shaft' | 'hush' | 'bud', readonly Key[]>> = {
  size: [[6, 5 * DEG], [14, 9 * DEG], [24, 22 * DEG], [34, 35 * DEG], [42, 45 * DEG], [50, 46 * DEG], [64, 30 * DEG], [68, 27 * DEG], [71.5, 18 * DEG], [75, 2 * DEG]],
  shown: [[6, 0], [10, 1], [71.5, 1], [75, 0]],
  dark: [[6, 0], [12, 1], [70, 1], [75, 0]],
  dust: [[7, 0], [13, 1], [34, 0.75], [54, 0.35], [68, 0.2], [74, 0]],
  open: [[13.5, 0], [24, 0.42], [34, 0.8], [42, 1], [69, 1], [75, 0]],
  turn: [[42, 0], [47, 0.42], [54, 1], [65.5, 1], [71, 2]],
  blend: [[44.2, 0], [46.3, 1], [47, 1], [49.6, 0]],
  near: [[14, 0], [34, 0.35], [42, 1], [56, 1], [68, 0.7], [75, 0]],
  past: [[42.5, 0], [45.5, 1], [51, 1], [54.5, 0]],
  figure: [[54.5, 0], [57.5, 1], [69.5, 1], [73, 0]],
  head: [[58.5, 0], [60.2, 1]],
  shaft: [[64, 0], [64.6, 1], [67.4, 1], [68.4, 0]],
  hush: [[6, 0], [13, 1], [69, 1], [75, 0]],
  bud: [[72.5, 0], [75, 1]],
};

/** With reduced motion the light comes on as slowly as it goes. */
const STILL_SHAFT: readonly Key[] = [[64, 0], [65.6, 1], [66.4, 1], [68.4, 0]];

/** The twenty close one after another: when the first begins, how long after each the next does, and how long one takes. */
export const PETALS = { from: 46.4, gap: 0.29, takes: 2, uneven: 0.05 } as const;
/** ...and with reduced motion: all in the same seconds, each three times as slow. */
export const PETALS_STILL = { from: 44, gap: 0.2, takes: 6, uneven: 0.03 } as const;

/** How far petal `i` has closed at `t` seconds. */
export function petalAt(i: number, t: number, still = false): number {
  const p = still ? PETALS_STILL : PETALS;
  const from = p.from + i * p.gap + p.uneven * Math.sin(i * 2.4); // (a hand's fingers are never quite evenly late)
  return smooth(from, from + p.takes, t);
}

const row = (of: (i: number) => number): readonly number[] => Array.from({ length: CLAIM.petals }, (_, i) => of(i));
const NONE = row(() => 0);

/** The thing at `t` seconds of its scene. `still`: with reduced motion, its own movement at a third of the pace and without a roll. */
export function claimAt(t: number, still = false): ClaimState {
  const at = (k: keyof typeof COURSE): number => course(COURSE[k], t);
  const clock = Math.max(0, t) * (still ? CLAIM.still : 1);
  return {
    bearing: CLAIM.bearing,
    elevation: CLAIM.elevation,
    clock,
    shown: at('shown'),
    size: at('size'),
    dark: at('dark'),
    dust: at('dust'),
    open: at('open'),
    turn: at('turn'),
    blend: at('blend'),
    near: at('near'),
    roll: still ? 0 : 0.011 * clock,
    petals: t <= CLAIM_BEATS.change ? NONE : row((i) => petalAt(i, t, still) * (1 - smooth(69, 74, t))),
    past: at('past'),
    figure: at('figure'),
    head: at('head'),
    shaft: still ? course(STILL_SHAFT, t) : at('shaft'),
    hush: at('hush'),
    bud: at('bud'),
    still,
  };
}

/** How large it stays, by the stage of the Tall Man's path (0 to 5): from its middle to its edge. At the last it is not there any more. */
export const CLAIM_REST = {
  size: [2 * DEG, 1 * DEG, 2 * DEG, 3.5 * DEG, 6 * DEG, 0],
  first: 2 * DEG, // on the night of the scene itself: about as large as the moon
  shut: 2, // the painting's flower, shut, reaches about half of its size: so much larger is it begun when it comes out of the bud
  turn: [0, 0, 0.35, 0.8, 1.35, 1.35], // and how far its colour has gone
} as const;

export interface ClaimRest {
  bearing: number;
  elevation: number;
  size: number; // from its middle to its edge
  shown: number;
  turn: number;
}

/**
 * What stands in the sky of it at `phase` of the night (systems/clock.ts `phaseOf`) once it has been seen: a closed bud that comes up in the
 * last part of the night and goes with the turn. `first`: this is still the night of the scene.
 */
export function claimRestAt(phase: number, stage: number, first = false): ClaimRest {
  const s = Math.min(5, Math.max(0, Math.floor(stage)));
  return {
    bearing: CLAIM.bearing,
    elevation: CLAIM.elevation * (0.45 + 0.55 * smooth(0.66, 0.72, phase)) + 5 * DEG * smooth(0.72, 1, phase),
    size: first && s < 5 ? Math.max(CLAIM_REST.first, CLAIM_REST.size[s]!) : CLAIM_REST.size[s]!,
    shown: s === 5 ? 0 : smooth(0.67, 0.715, phase) * (1 - smooth(0.97, 0.995, phase)),
    turn: CLAIM_REST.turn[s]!,
  };
}

/** The six seconds in which what stays of it opens again, `t` seconds in: out of the bud, and back into it. */
export function claimAgainAt(t: number, rest: ClaimRest, still = false): ClaimState {
  const swell = smooth(0, 2.6, t) * (1 - smooth(3.4, CLAIM.again, t));
  const from = Math.min(t, CLAIM.again - t); // it goes as it came
  const seen = smooth(0.7, 1.1, from);
  const shut = rest.size * CLAIM_REST.shut; // so that, shut, it is as large as what it comes out of
  return {
    ...claimAt(24, still),
    bearing: rest.bearing,
    elevation: rest.elevation,
    clock: 24 + t * (still ? CLAIM.still : 1),
    shown: seen,
    size: shut + (Math.max(16 * DEG, rest.size * 3) - shut) * swell,
    dark: swell,
    dust: 0.5 * swell,
    open: 0.7 * swell,
    turn: rest.turn,
    near: 0.3 * swell,
    roll: still ? 0 : 0.011 * t,
    hush: 0.8 * swell,
    bud: 1 - smooth(1, 1.5, from), // (it stays till the flower has grown past it)
  };
}
