/**
 * A net of cloth drawn twice as fine as it was laid (2026-12-27; blanket.ts, muslin.ts): cubic splines through its points, which are smooth in their slopes and in how those change, and the way each drawn
 * point looks. Render only.
 */

/** What of a finer row its coarser one gives, `n` points of it. */
function finer(from: Float32Array, n: number, at: number, step: number, to: Float32Array, out: number, leap: number): void {
  for (let e = 0; e < 3; e++) {
    const p = (i: number): number => (i < 0 ? 2 * from[at + e] - from[at + step + e] : i >= n ? 2 * from[at + (n - 1) * step + e] - from[at + (n - 2) * step + e] : from[at + i * step + e]);
    let [a, b, c, d] = [p(-1), p(0), p(1), p(2)];
    for (let i = 0; i < n; i++) {
      to[out + 2 * i * leap + e] = (a + 4 * b + c) / 6;
      if (i < n - 1) to[out + (2 * i + 1) * leap + e] = (a + 23 * (b + c) + d) / 48;
      [a, b, c, d] = [b, c, d, p(i + 3)];
    }
  }
}

export interface DrawnNet {
  /** Points across it and along it, row by row. */
  readonly wide: number;
  readonly long: number;
  /** Where each is, and which way it looks: up from a net whose columns go to the right and whose rows come nearer. */
  readonly at: Float32Array;
  readonly out: Float32Array;
  draw(net: Float32Array): void;
}

export function drawnNet(cols: number, rows: number): DrawnNet {
  const [wide, long] = [2 * cols - 1, 2 * rows - 1];
  const half = new Float32Array(rows * wide * 3);
  const [at, out] = [new Float32Array(wide * long * 3), new Float32Array(wide * long * 3)];
  return {
    wide, long, at, out,
    draw(net) {
      for (let j = 0; j < rows; j++) finer(net, cols, j * cols * 3, 3, half, j * wide * 3, 3);
      for (let u = 0; u < wide; u++) finer(half, rows, u * 3, wide * 3, at, u * 3, wide * 3);
      for (let v = 0; v < long; v++) for (let u = 0; u < wide; u++) {
        const o = (v * wide + u) * 3;
        const [l, r] = [(v * wide + Math.max(0, u - 1)) * 3, (v * wide + Math.min(wide - 1, u + 1)) * 3];
        const [b, f] = [(Math.max(0, v - 1) * wide + u) * 3, (Math.min(long - 1, v + 1) * wide + u) * 3];
        const [ax, ay, az] = [at[f] - at[b], at[f + 1] - at[b + 1], at[f + 2] - at[b + 2]];
        const [bx, by, bz] = [at[r] - at[l], at[r + 1] - at[l + 1], at[r + 2] - at[l + 2]];
        const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
        const far = Math.sqrt(x * x + y * y + z * z) || 1;
        out[o] = x / far;
        out[o + 1] = y / far;
        out[o + 2] = z / far;
      }
    },
  };
}
