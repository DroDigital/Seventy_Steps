/**
 * How the light of a flame moves (2026-12-22): it breathes, licks and trembles, each at its own pace and never the same way twice, ducks now and then as a
 * draught takes it, and is redder as it sinks. And the flame does not stand still in the air: its light sways a hair, so the shadows it throws sway with it.
 * It was two sines, one swell over and over, and the shadows were nailed to the wall. Read by the world's lights (render/worldLights.ts). Pure.
 */

const share = (n: number): number => n - Math.floor(n);
const hash = (n: number): number => share(Math.sin(n * 127.1 + 311.7) * 43758.5453);
/** Noise along a line, -1..1, without a step or a corner. */
const along = (x: number): number => {
  const [i, f] = [Math.floor(x), share(x)];
  return (hash(i) + (hash(i + 1) - hash(i)) * f * f * (3 - 2 * f)) * 2 - 1;
};

const PACE = { breath: 1.7, lick: 5.3, tremble: 11.9 } as const; // turns a second of each
const PART = { breath: 0.5, lick: 0.36, tremble: 0.14 } as const; // of its movement
const DRAUGHT = { every: 5.1, chance: 0.6, wide: 0.16, deep: 1.25 } as const; // one may come in each stretch of so many seconds, lasting about twice `wide`; how far it bows, of how much the flame moves

/** The share of its strength a flame of `seed` (0..1) gives at `time` seconds: about 1, by `amount` at the most, and less in a draught. */
export function wavering(seed: number, time: number, amount: number): number {
  if (amount <= 0) return 1;
  const s = seed * 977;
  const moved = PART.breath * along(time * PACE.breath + s) + PART.lick * along(time * PACE.lick + s * 1.7) + PART.tremble * along(time * PACE.tremble + s * 2.3);
  const turn = time / DRAUGHT.every + seed * 13;
  const n = Math.floor(turn);
  const from = (turn - n - 0.15 - 0.7 * hash(n * 3.1 + s)) * DRAUGHT.every; // seconds since its height
  const draught = hash(n * 7.7 + s) < DRAUGHT.chance ? Math.exp(-((from / DRAUGHT.wide) ** 2)) : 0;
  return 1 + amount * (moved - DRAUGHT.deep * draught);
}

/** Where its light has swayed to, -1..1 each way (a share of how far it may: `LIGHTS.sway`). */
export const dance = (seed: number, time: number): readonly [number, number, number] => {
  const s = seed * 611;
  return [along(time * 2.3 + s), 0.6 * along(time * 3.1 + s * 1.3), along(time * 2.7 + s * 1.9)];
};

/** The colour a flame's light turns as it gives `strength` of itself: redder below 1, a little paler above. */
export const warmth = (strength: number): readonly [number, number, number] => {
  const k = Math.max(0.05, strength);
  return [1, k ** 0.18, k ** 0.42];
};
