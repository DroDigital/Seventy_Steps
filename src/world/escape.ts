/**
 * Whether a body can walk out of where it stands (round 49: two foes stood inside a ruin whose four walls met, and the
 * investigator could not come in to them; four farmyards were shut by their own house and barn). A search over a grid of
 * `step` metres from (x, z), farthest first, satisfied once it has come `reach` metres from where it began: open ground is
 * crossed in about `reach / step` cells, a walled pocket is explored whole, and is small. `blocked` says whether a body
 * cannot stand at a point. Pure.
 */

export const ESCAPE_REACH = 20; // metres out that count as being out
export const ESCAPE_STEP = 0.6; // metres between the points tried (less than a wall is thick, with a body's width round it)

const DIRS: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** How far the search came: out (it reached `reach` metres), or the `cells` of the pocket it was shut into. */
export function walkOut(blocked: (x: number, z: number) => boolean, x: number, z: number, reach = ESCAPE_REACH, step = ESCAPE_STEP): { out: boolean; cells: number } {
  const key = (i: number, j: number): number => i * 100003 + j;
  const seen = new Set<number>([key(0, 0)]);
  const stack = [0, 0]; // i and j of each cell to be looked about from, one after the other
  const ni = [0, 0, 0, 0, 0, 0, 0, 0]; // the cells next to one...
  const nj = [0, 0, 0, 0, 0, 0, 0, 0];
  const far = [0, 0, 0, 0, 0, 0, 0, 0]; // ...and how far each lies from the first, squared
  while (stack.length) {
    const j = stack.pop()!;
    const i = stack.pop()!;
    if (Math.hypot(i, j) * step >= reach) return { out: true, cells: seen.size };
    let n = 0;
    for (const [a, b] of DIRS) {
      const p = i + a;
      const q = j + b;
      if (seen.has(key(p, q))) continue;
      const d = p * p + q * q;
      let k = n++;
      for (; k > 0 && far[k - 1]! > d; k--) { // the farthest comes last, and so is tried first
        ni[k] = ni[k - 1]!;
        nj[k] = nj[k - 1]!;
        far[k] = far[k - 1]!;
      }
      ni[k] = p;
      nj[k] = q;
      far[k] = d;
    }
    for (let k = 0; k < n; k++) {
      const p = ni[k]!;
      const q = nj[k]!;
      seen.add(key(p, q));
      if (!blocked(x + p * step, z + q * step)) stack.push(p, q);
    }
  }
  return { out: false, cells: seen.size };
}

export const escapes = (blocked: (x: number, z: number) => boolean, x: number, z: number, reach = ESCAPE_REACH, step = ESCAPE_STEP): boolean => walkOut(blocked, x, z, reach, step).out;
