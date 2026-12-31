/**
 * The way of an elbow through a scene (2026-12-27; tools/film_lay.mjs): of every place round the line from shoulder to wrist it is known what it weighs at each moment
 * (src/render/film/filmArm.ts), and the way that weighs least over all of its time is looked for, its own haste weighed as well: so it stays where it is while another place is only a little better
 * for a little while, and goes over in good time where it must. Then it is evened, as an arm's own weight evens it. No Three.js.
 */

const ROUND = 72; // places that are looked at
const FAR = 5; // of those, from one knot to the next at the most
const HASTE = 0.12; // what a radian a second weighs, for a second
const EVEN = [0.0625, 0.25, 0.375, 0.25, 0.0625]; // of five knots

/** What it weighs `turn` places round, of those that were weighed, as a smooth curve through them; which goes under them only in the bottom of a valley, and not at the foot of a cliff. */
function between(all: readonly number[], turn: number): number {
  const n = Math.floor(turn);
  const k = turn - n;
  const [a, b, c, d] = [-1, 0, 1, 2].map((i) => all[(((n + i) % all.length) + all.length) % all.length]);
  const smooth = b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)));
  return Math.max(smooth, Math.min(b, c) - 0.25 * Math.min(Math.max(0, a - b), Math.max(0, d - c)));
}

/** `weighs`: at each knot, `apart` seconds from the last, what each of the places round weighs. The turns, radians, going on over a whole round where they do. */
export function pathOf(weighs: readonly (readonly number[])[], apart: number): number[] {
  const step = (2 * Math.PI) / ROUND;
  const fine = weighs.map((all) => {
    const its = Array.from({ length: ROUND }, (_, i) => between(all, (i / ROUND) * all.length));
    const least = Math.min(...its);
    return its.map((x) => (x - least) * apart);
  });
  const goes = Array.from({ length: FAR + 1 }, (_, i) => (HASTE * (i * step) ** 2) / apart);
  const from: Int8Array[] = [];
  let sum = fine[0].slice();
  for (let n = 1; n < fine.length; n++) {
    const came = new Int8Array(ROUND);
    sum = fine[n].map((here, i) => {
      let [best, by] = [1e9, 0];
      for (let d = -FAR; d <= FAR; d++) {
        const x = sum[(i - d + ROUND) % ROUND] + goes[Math.abs(d)];
        if (x < best - 1e-12) [best, by] = [x, d];
      }
      came[i] = by;
      return best + here;
    });
    from.push(came);
  }
  let i = sum.indexOf(Math.min(...sum));
  const way = [i > ROUND / 2 ? i - ROUND : i];
  for (let n = from.length - 1; n >= 0; n--) {
    const d = from[n][((way[0] % ROUND) + ROUND) % ROUND];
    way.unshift(way[0] - d);
    i -= d;
  }
  let turns = way.map((x) => x * step);
  for (let pass = 0; pass < 3; pass++) turns = turns.map((_, n) => EVEN.reduce((s, k, j) => s + k * turns[Math.min(turns.length - 1, Math.max(0, n + j - 2))], 0));
  return turns;
}
