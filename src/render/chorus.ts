/** Where the wave of Dunwich's evenings is, for one that keeps to it (data/chorus.ts): the fireflies (wonders/swarms.ts) and the bull-frogs (models/lifeActs.ts) ask the same. Pure: no Three.js. */

import { CHORUS as C } from '../data/chorus';

const [WX, WZ] = [Math.sin(C.way), Math.cos(C.way)];

/** Which beat of its round one at (x, z) is in at `time` and how far through it (0..1), and whether it has a part in that beat. `seed` (0..1): of those that begin it or of those that come in later; `late`: seconds it is behind. */
export function chorusAt(time: number, x: number, z: number, seed: number, late = 0): { nth: number; through: number; on: boolean } {
  const t = time - (x * WX + z * WZ) / C.runs - late;
  const round = C.beat * (C.flashes + C.rests);
  const at = ((t % round) + round) % round;
  const nth = Math.floor(at / C.beat);
  return { nth, through: at / C.beat - nth, on: seed * 0.999 < (C.grows[nth] ?? 0) };
}

/** How far a frog there is through its note at `time`, 0..1, or undefined while it is silent: its throat begins to fill a little before the light comes. */
export function noteAt(time: number, x: number, z: number, seed: number): number | undefined {
  const { through, on } = chorusAt(time + C.early * C.beat, x, z, seed, C.apart * (seed - 0.5));
  return on ? through : undefined;
}
