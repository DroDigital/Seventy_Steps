/**
 * The thing in the night sky (docs/OUTSIDENESS.md 4): where it stands and when what happens, and how a number is led through its keys. What it does second by second is
 * data/claimCourse.ts, what stays of it in later nights data/claimNights.ts, what it sings data/claimSong.ts. Pure data and arithmetic: no Three.js.
 */

const DEG = Math.PI / 180;

export const CLAIM = {
  bearing: -0.75 * Math.PI, // southeast, as the sky measures a bearing (atan2 of x over z; north is +z and +x lies to the west)
  elevation: 32 * DEG, // the point's: high enough to clear the far land, low enough that a player can look at it by himself (CAMERA.pitchMin)
  seconds: 75,
  still: 1 / 3, // the pace of its own movement with reduced motion
  most: [0.69, 0.141, 0.204] as const, // carmine (176, 36, 52): as red as any light of it stays
} as const;

/** When each beat of the scene begins, in seconds (docs/OUTSIDENESS.md 4.3), by what is seen in it. */
export const CLAIM_BEATS = { lean: 0, hush: 6, runs: 14, nearer: 34, turns: 42, stops: 54, turned: 59.6, light: 64, indigo: 68, over: 75 } as const;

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
