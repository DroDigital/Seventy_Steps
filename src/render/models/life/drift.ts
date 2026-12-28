/**
 * The small courses of things in time the life is made of (docs/BOSS_MOTION.md): a slow wandering that never comes round to the same
 * place twice, for what no living thing holds quite still (three waves of paces that do not divide each other: the same for the same
 * clock, so nothing here is random); and the ways a thing goes from where it is to where it is to be.
 */

/** -1 to 1, at `t` seconds, for the `k`th of a body's wanderers. */
export const drift = (t: number, k: number): number =>
  0.5 * Math.sin(t * 1.07 + k * 2.399) + 0.32 * Math.sin(t * 1.913 + k * 4.713 + 1.3) + 0.18 * Math.sin(t * 3.037 + k * 1.171 + 4.1);

/** Nought to one and level at both ends. */
export const smooth = (u: number): number => {
  const v = u < 0 ? 0 : u > 1 ? 1 : u;
  return v * v * (3 - 2 * v);
};

/** How much of the way to where it is going a thing comes in `dt`, that takes about `over` seconds of it. */
export const near = (over: number, dt: number): number => 1 - Math.exp(-dt / Math.max(1e-4, over));

/** A thing at `x` that goes at `v` a second brought on toward `to`, wherever that has gone: at once if it can, but its speed changes by no more than `most` a second each second. Into `out`: where it is after `dt`, and how fast it goes. */
export function chase(out: [number, number], x: number, v: number, to: number, most: number, dt: number): void {
  if (dt <= 0) {
    [out[0], out[1]] = [x, v];
    return;
  }
  const far = to - x;
  const wants = Math.sign(far) * Math.min(Math.abs(far) / dt, Math.sqrt(1.6 * most * Math.abs(far))); // (no faster than it can stop again)
  const goes = v + Math.min(most * dt, Math.max(-most * dt, wants - v));
  [out[0], out[1]] = [x + goes * dt, goes];
}

/** What an error `e` that changes by `v` a second is after `dt` of the `over` seconds in which it is to be gone and at rest, into `out`: that, and how it changes then. */
export function fade(out: [number, number], e: number, v: number, over: number, dt: number): void {
  if (over <= dt) {
    [out[0], out[1]] = [0, 0];
    return;
  }
  const s = dt / over;
  out[0] = e * (1 + s * s * (2 * s - 3)) + v * over * s * (1 - s) * (1 - s);
  out[1] = (e * 6 * s * (s - 1)) / over + v * (1 - s) * (1 - 3 * s);
}
