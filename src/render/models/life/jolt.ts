/**
 * What a blow does to a thing at once (docs/BOSS_MOTION.md; 2027-01-02, seven judges of nearly every body: "a hit reads as a remembered pain
 * and not as an impact"). It is driven the way the blow drove, quickest in the very first picture and as far as it goes within three; it
 * stays there while the blow hangs in it, which is the fight's own pause (systems/combat.ts); then it is let go, from rest, and its spring has
 * it back as its weight allows. Before, such a thing was given speed and left to its spring, and a spring is furthest off a quarter of its
 * turn later: six pictures for a man, half a second for a giant, and nobody saw the blow land. Pure numbers, no Three.js.
 */

const STEP = 1 / 120; // seconds: no spring is reckoned in longer steps

/** So many things that can be struck, each three numbers (a rotation vector, or a way in metres). */
export interface Jolts {
  to: Float32Array; // where the spring of each has it...
  v: Float32Array;
  short: Float32Array; // ...and how far short of that it still is, as it is driven there
  over: Float32Array; // seconds that takes, the most of it
  stays: Float32Array; // seconds until it is let go
  live: number[]; // those that are off at all
  on: Uint8Array;
}

export const createJolts = (n: number): Jolts => ({
  to: new Float32Array(n * 3), v: new Float32Array(n * 3), short: new Float32Array(n * 3), over: new Float32Array(n).fill(1), stays: new Float32Array(n), live: [], on: new Uint8Array(n),
});

/** Thing `i` is driven (x, y, z) further off, the most of it in `over` seconds, and let go after `stays`. */
export function jolt(j: Jolts, i: number, x: number, y: number, z: number, over: number, stays: number): void {
  [x, y, z].forEach((by, c) => {
    j.to[i * 3 + c] += by;
    j.short[i * 3 + c] += by;
  });
  j.over[i] = over;
  j.stays[i] = Math.max(j.stays[i], stays);
  if (j.on[i]) return;
  j.on[i] = 1;
  j.live.push(i);
}

/** How far off thing `i` is seen to be, along `c`. */
export const joltedBy = (j: Jolts, i: number, c: number): number => j.to[i * 3 + c] - j.short[i * 3 + c];

/** `dt` on for all of them: `spring` says how stiffly each is held, radians a second, and how soon it is still (1: it does not swing past); none goes further off than `most`. */
export function stepJolts(j: Jolts, dt: number, spring: (i: number) => readonly [w: number, damp: number], most = Infinity): void {
  if (dt <= 0) return;
  for (let k = j.live.length - 1; k >= 0; k--) {
    const i = j.live[k];
    const [w, z] = spring(i);
    const held = Math.min(dt, j.stays[i]);
    const free = dt - held;
    const steps = Math.ceil(free / STEP);
    const s = steps ? free / steps : 0;
    const comes = Math.exp(-dt / j.over[i]);
    const stops = Math.exp(-held / j.over[i]); // (one that was on its way back is stopped by the next blow)
    j.stays[i] -= held;
    let [far, fast] = [0, 0];
    for (let o = i * 3; o < i * 3 + 3; o++) {
      let [x, v] = [j.to[o] + j.v[o] * j.over[i] * (1 - stops), j.v[o] * stops];
      for (let n = 0; n < steps; n++) {
        v += (-w * w * x - 2 * z * w * v) * s;
        x += v * s;
      }
      [j.to[o], j.v[o]] = [x, v];
      j.short[o] *= comes;
      far += x * x;
      fast += v * v;
    }
    far = Math.sqrt(far);
    if (far > most) for (let o = i * 3; o < i * 3 + 3; o++) [j.to[o], j.v[o]] = [(j.to[o] * most) / far, j.v[o] * 0.6];
    if (far >= 2e-4 || fast >= 1e-4 || j.stays[i] > 0) continue;
    for (let o = i * 3; o < i * 3 + 3; o++) j.to[o] = j.v[o] = j.short[o] = 0;
    j.on[i] = 0;
    j.live.splice(k, 1);
  }
}

export function stillJolts(j: Jolts): void {
  for (const a of [j.to, j.v, j.short, j.stays, j.on]) a.fill(0);
  j.live.length = 0;
}

/** The same said at once for one thing and one blow: how much of the way it was driven it is off, `age` seconds after that came to it. */
export function joltAt(age: number, w: number, damp: number, over: number, stays: number): number {
  if (age <= 0) return 0;
  const a = Math.max(0, age - stays);
  const s = Math.sqrt(Math.max(0, 1 - damp * damp));
  const back = s < 1e-3 ? (1 + w * a) * Math.exp(-w * a) : Math.exp(-damp * w * a) * (Math.cos(s * w * a) + (damp / s) * Math.sin(s * w * a));
  return back - Math.exp(-age / over);
}
