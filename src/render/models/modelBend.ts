/**
 * How far a link of what hangs in a chain may stand bent against the one that bears it (docs/BOSS_MOTION.md, `Motion.bends`; 2026-12-28):
 * the end of a tail stood at a right angle to the rest of it, and the end of a long arm whipped round at every blow. A tail is bent all
 * along itself and nowhere sharply. Pure numbers, no Three.js.
 */

const GIVES = 0.4; // of how far it may, how far it goes as it would; from there on it goes the less further the further it is, so that no stop is seen

type Turn = readonly [x: number, y: number, z: number, w: number];
const BENT: [number, number, number, number] = [0, 0, 0, 1];

/** A link that would be turned as `free` in the world, brought no further than `most` radians from how it would be as its clip has it (`own`) on what bears it (`borne`). */
export function bentLess(free: Turn, borne: Turn, own: Turn, most: number): Turn {
  const [px, py, pz, pw] = borne;
  const [lx, ly, lz, lw] = own;
  const tx = pw * lx + px * lw + py * lz - pz * ly;
  const ty = pw * ly - px * lz + py * lw + pz * lx;
  const tz = pw * lz + px * ly - py * lx + pz * lw;
  const tw = pw * lw - px * lx - py * ly - pz * lz;
  const [x, y, z, w] = free;
  const dot = tx * x + ty * y + tz * z + tw * w;
  const half = Math.acos(Math.min(1, Math.abs(dot))); // (of the angle between the two)
  const bent = (2 * half) / most;
  if (bent <= GIVES) return free;
  const goes = GIVES + (1 - GIVES) * Math.tanh((bent - GIVES) / (1 - GIVES));
  const by = goes / bent;
  const sin = Math.sin(half);
  const [a, b] = [Math.sin((1 - by) * half) / sin, (Math.sin(by * half) / sin) * (dot < 0 ? -1 : 1)];
  BENT[0] = a * tx + b * x;
  BENT[1] = a * ty + b * y;
  BENT[2] = a * tz + b * z;
  BENT[3] = a * tw + b * w;
  return BENT;
}
