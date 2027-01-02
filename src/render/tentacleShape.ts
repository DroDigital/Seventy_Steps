/**
 * The line of a tentacle that strikes (round 30; render/strikeTentacles.ts): a long curve that leans and arches over as it rises, a wave running up it, its tip
 * curling. (Those that stand up out of the sea far off are longer and move otherwise: render/sights/armLine.ts.) Pure.
 */

/**
 * The centreline of a tentacle `length` metres long at time `t`: `steps + 1` points (x, y, z), from
 * the base (below the water a little) to the tip, in its own frame (y up, it leans toward +x).
 */
export function centreline(length: number, t: number, seed: number, steps = 14): [number, number, number][] {
  const out: [number, number, number][] = [[0, -1.2, 0]];
  let [x, y, z] = [0, 0, 0];
  const ds = length / steps;
  for (let i = 1; i <= steps; i++) {
    const s = i / steps;
    const lean = 0.18 + 0.85 * Math.pow(s, 1.7); // upright at the root, arching over toward the tip
    const wave = 0.3 * s * Math.sin(s * 6.2 - t * 1.7 + seed * 3.1); // a ripple running up it
    const curl = 1.5 * Math.pow(Math.max(0, (s - 0.72) / 0.28), 2); // the tip curls in
    const a = lean + wave + curl;
    const side = 0.22 * s * Math.sin(s * 4.1 - t * 1.1 + seed * 5.3);
    x += Math.sin(a) * ds;
    y += Math.cos(a) * ds;
    z += side * ds;
    out.push([x, y, z]);
  }
  return out;
}

/** Its radius at `s` (0 root, 1 tip) for a root of `thick` metres: swelling a little, then drawn to a point. */
export const radius = (s: number, thick: number): number => Math.max(0.05, thick * Math.pow(1 - s, 0.85) * (1 + 0.12 * Math.sin(s * 22)));
