/**
 * Cloth as a net of points (2026-12-27, asked for: "everything should have cloth sim in the cinematics to further increase realism"). What somebody in a film wears was laid ahead of
 * time, point by point, by a solver that knows their arm, their lap and the table (tools/film/cloth); a net has a point to every thumb's breadth. Here is the smooth surface through
 * its points (a cubic B-spline, so that no fold shows a corner), and how the many corners of what is drawn are bound to that surface where the cloth rests as it was cut, and go
 * with it as it lies: in the picture by the vertex stage (shaders/cloth.ts), for whoever must know it here by `layOver`. Nothing here knows Three.js, nor whose cloth it is.
 */

/** `rows` of `cols` points; where `closed`, the last of a row is next to its first: a sleeve. */
export interface NetShape {
  readonly cols: number;
  readonly rows: number;
  readonly closed: boolean;
}

/** A net's points as the surface wants them: a rim laid about them, for it to go to its very edge, two rows and three columns more; four numbers a point, on a page that others may share. */
export interface Rim {
  readonly data: Float32Array;
  /** The row of the page its first is. */
  readonly at: number;
  /** Points to a row of the page: the last of each is the middle of that row. */
  readonly wide: number;
}
export const rowsOf = (s: NetShape): number => s.rows + 2;
export const wideOf = (s: NetShape): number => s.cols + 4;
export const rimOf = (s: NetShape): Rim => ({ data: new Float32Array(rowsOf(s) * wideOf(s) * 4), at: 0, wide: wideOf(s) });

/** Writes a net's points into such a rim. */
export function rim(s: NetShape, points: ArrayLike<number>, { data, at, wide }: Rim): void {
  const { cols, rows, closed } = s;
  const row = wide * 4;
  const top = at * row;
  for (let r = 0; r < rows; r++) {
    const [from, to] = [r * cols * 3, top + (r + 1) * row + 4];
    let [x, y, z] = [0, 0, 0];
    for (let c = 0; c < cols; c++) {
      const [i, o] = [from + c * 3, to + c * 4];
      x += data[o] = points[i];
      y += data[o + 1] = points[i + 1];
      z += data[o + 2] = points[i + 2];
    }
    const last = to + (cols - 1) * 4;
    for (let k = 0; k < 3; k++) {
      data[to - 4 + k] = closed ? data[last + k] : 2 * data[to + k] - data[to + 4 + k];
      data[last + 4 + k] = closed ? data[to + k] : 2 * data[last + k] - data[last - 4 + k];
      data[last + 8 + k] = closed ? data[to + 4 + k] : 3 * data[last + k] - 2 * data[last - 4 + k];
    }
    const mid = top + (r + 2) * row - 4;
    data[mid] = x / cols;
    data[mid + 1] = y / cols;
    data[mid + 2] = z / cols;
  }
  for (let i = 0; i < row; i++) {
    data[top + i] = 2 * data[top + row + i] - data[top + 2 * row + i];
    data[top + (rows + 1) * row + i] = 2 * data[top + rows * row + i] - data[top + (rows - 1) * row + i];
  }
}

/** Corners bound to a net. */
export interface Bound {
  readonly count: number;
  /** Where on the net the point of the surface is that each stands over, in columns and rows. */
  readonly on: Float32Array;
  /** Where each lies off it, in the surface's own frame there: across it, along it and out of it; and 1, or, for what lies within a sleeve, how far out from the middle of it. */
  readonly off: Float32Array;
  /** And which way it faces. */
  readonly way: Float32Array;
}

const [WU, DU, WV, DV] = [0, 0, 0, 0].map(() => new Float64Array(4));
/** The share each of four points in a row has in the surface `f` of the way from the second to the third, and how that share changes. */
function shares(f: number, w: Float64Array, d: Float64Array): void {
  const g = 1 - f;
  w[0] = (g * g * g) / 6;
  w[1] = (3 * f * f * f - 6 * f * f + 4) / 6;
  w[2] = (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6;
  w[3] = (f * f * f) / 6;
  d[0] = -(g * g) / 2;
  d[1] = (3 * f * f - 4 * f) / 2;
  d[2] = (-3 * f * f + 2 * f + 1) / 2;
  d[3] = (f * f) / 2;
}

const [P, U, V, M] = [0, 0, 0, 0].map(() => new Float64Array(3));
/** The surface at a column and a row: its place, how it goes across and along, and the middle of the net there. */
function surface(net: Rim, col: number, row: number): void {
  const { data, at, wide } = net;
  const [i, j] = [Math.floor(col), Math.floor(row)];
  shares(col - i, WU, DU);
  shares(row - j, WV, DV);
  for (const v of [P, U, V, M]) v.fill(0);
  for (let r = 0; r < 4; r++) {
    const o = ((at + j + r) * wide + i) * 4;
    const mid = ((at + j + r + 1) * wide - 1) * 4;
    for (let k = 0; k < 3; k++) {
      const [a, b, c, d] = [data[o + k], data[o + 4 + k], data[o + 8 + k], data[o + 12 + k]];
      const s = WU[0] * a + WU[1] * b + WU[2] * c + WU[3] * d;
      P[k] += WV[r] * s;
      U[k] += WV[r] * (DU[0] * a + DU[1] * b + DU[2] * c + DU[3] * d);
      V[k] += DV[r] * s;
      M[k] += WV[r] * data[mid + k];
    }
  }
}

const F = new Float64Array(9); // the surface's frame: across, along, out
/** The frame of what `surface` left: it goes with the thread that runs along. */
function frame(): void {
  let [nx, ny, nz] = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]];
  const n = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
  [nx, ny, nz] = [nx * n, ny * n, nz * n];
  const l = 1 / (Math.sqrt(V[0] * V[0] + V[1] * V[1] + V[2] * V[2]) || 1);
  const [vx, vy, vz] = [V[0] * l, V[1] * l, V[2] * l];
  F.set([vy * nz - vz * ny, vz * nx - vx * nz, vx * ny - vy * nx, vx, vy, vz, nx, ny, nz]);
}

const STEPS = 6;
const WITHIN = 0.72; // nearer the middle of a sleeve than this share of its breadth, a corner is of what closes it inside and not of its cloth
const EDGE = 1e-4;

/**
 * Binds corners to a net as both rest. `points` and `ways`: where the corners are and how they face, three numbers each; `near`: about where on the net each is, in columns and rows;
 * `net`: the net's own points at rest, rimmed. `keeps`: how much of what stands out from the smooth cloth each keeps (a sculpted crease, a facet).
 */
export function bind(s: NetShape, net: Rim, points: ArrayLike<number>, ways: ArrayLike<number>, near: (n: number) => readonly [col: number, row: number], keeps: (n: number) => number = () => 1): Bound {
  const count = points.length / 3;
  const b: Bound = { count, on: new Float32Array(count * 2), off: new Float32Array(count * 4), way: new Float32Array(count * 3) };
  let [col, row] = [0, 0];
  const go = (c: number, r: number): void => {
    col = s.closed ? Math.min(s.cols - EDGE, ((c % s.cols) + s.cols) % s.cols) : Math.min(s.cols - 1 - EDGE, Math.max(0, c));
    row = Math.min(s.rows - 1 - EDGE, Math.max(0, r));
    surface(net, col, row);
  };
  const clamp = (x: number): number => Math.min(1, Math.max(-1, x));
  const d = [0, 0, 0];
  for (let n = 0; n < count; n++) {
    go(...near(n));
    for (let step = 0; step < STEPS; step++) { // to the point of it this corner stands over
      for (let k = 0; k < 3; k++) d[k] = points[n * 3 + k] - P[k];
      const [uu, vv, uv] = [U[0] * U[0] + U[1] * U[1] + U[2] * U[2], V[0] * V[0] + V[1] * V[1] + V[2] * V[2], U[0] * V[0] + U[1] * V[1] + U[2] * V[2]];
      const [du, dv] = [d[0] * U[0] + d[1] * U[1] + d[2] * U[2], d[0] * V[0] + d[1] * V[1] + d[2] * V[2]];
      const det = uu * vv - uv * uv || 1;
      go(col + clamp((du * vv - dv * uv) / det), row + clamp((dv * uu - du * uv) / det));
    }
    b.on.set([col, row], n * 2);
    [col, row] = b.on.subarray(n * 2, n * 2 + 2);
    surface(net, col, row); // (as it is kept, and no finer)
    for (let k = 0; k < 3; k++) d[k] = points[n * 3 + k] - P[k];
    frame();
    let within = 1;
    if (s.closed) {
      let [far, its] = [0, 0];
      for (let k = 0; k < 3; k++) {
        far += (P[k] - M[k]) ** 2;
        its += (P[k] - M[k]) * (points[n * 3 + k] - M[k]);
      }
      const share = its / Math.max(1e-9, far);
      if (share < WITHIN) within = Math.max(0, share);
    }
    for (let i = 0; i < 3; i++) {
      b.off[n * 4 + i] = (d[0] * F[i * 3] + d[1] * F[i * 3 + 1] + d[2] * F[i * 3 + 2]) * (i === 2 ? keeps(n) : 1);
      b.way[n * 3 + i] = ways[n * 3] * F[i * 3] + ways[n * 3 + 1] * F[i * 3 + 1] + ways[n * 3 + 2] * F[i * 3 + 2];
    }
    b.off[n * 4 + 3] = within;
  }
  return b;
}

/** Where the corners are and how they face as the net lies now, three numbers each: what shaders/cloth.ts works out for the picture. */
export function layOver(b: Bound, net: Rim, at: Float32Array, way: Float32Array): void {
  for (let n = 0; n < b.count; n++) {
    surface(net, b.on[n * 2], b.on[n * 2 + 1]);
    frame();
    const within = b.off[n * 4 + 3];
    for (let k = 0; k < 3; k++) {
      let [p, w] = [P[k], 0];
      for (let i = 0; i < 3; i++) {
        p += b.off[n * 4 + i] * F[i * 3 + k];
        w += b.way[n * 3 + i] * F[i * 3 + k];
      }
      at[n * 3 + k] = within < 1 ? M[k] + (P[k] - M[k]) * within : p;
      way[n * 3 + k] = w;
    }
  }
}
