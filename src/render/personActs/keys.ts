/**
 * A curve through keys (render/personActs/): moments and what stands at each. Flat where two neighbours are alike or it turns back, and never past them; so a hold holds, and
 * what is only passed is passed without a stop. For a stretch that is told once, pose to pose, as a story is. Pure.
 */

/** [seconds, value, value...], one row a key. */
export type Keys = readonly (readonly number[])[];

export class Track {
  private readonly slopes: readonly (readonly number[])[];

  constructor(private readonly keys: Keys) {
    this.slopes = keys.map((b, i) => {
      const [a, c] = [keys[i - 1], keys[i + 1]];
      return b.map((value, k) => {
        if (!a || !c || k === 0) return 0;
        const [h0, h1] = [Math.max(1e-4, b[0] - a[0]), Math.max(1e-4, c[0] - b[0])];
        const [d0, d1] = [(value - a[k]) / h0, (c[k] - value) / h1];
        if (d0 * d1 <= 0) return 0;
        const [w0, w1] = [2 * h1 + h0, h1 + 2 * h0];
        return (w0 + w1) / (w0 / d0 + w1 / d1);
      });
    });
  }

  at(t: number): number[] {
    const { keys, slopes } = this;
    const last = keys.length - 1;
    if (t <= keys[0][0]) return keys[0].slice(1);
    if (t >= keys[last][0]) return keys[last].slice(1);
    let i = 0;
    while (keys[i + 1][0] < t) i++;
    const [a, b] = [keys[i], keys[i + 1]];
    const h = Math.max(1e-4, b[0] - a[0]);
    const u = (t - a[0]) / h;
    const [u2, u3] = [u * u, u * u * u];
    return a.slice(1).map((value, j) => (2 * u3 - 3 * u2 + 1) * value + (u3 - 2 * u2 + u) * h * slopes[i][j + 1] + (3 * u2 - 2 * u3) * b[j + 1] + (u3 - u2) * h * slopes[i + 1][j + 1]);
  }
}
