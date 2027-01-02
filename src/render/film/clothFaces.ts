/**
 * Cloth as a net of any shape (2026-12-27, asked for: "everything should have cloth sim", "weird bulge and unnatural shoulder bending and texture stretching on his right arm"): a whole coat, shoulders
 * and all, cannot be one sheet of rows and columns as a sleeve can (clothNet.ts). Its points lie a thumb's breadth apart, every four of them a mesh; over the meshes goes a surface rounded by the way
 * its points look (Phong tessellation, Boubekeur and Alexa), and each of the many corners of what is drawn is bound to the mesh it lies on where the coat rests, and goes with it: in the picture by
 * the vertex stage (shaders/cloth.ts), for whoever must know it here by `layFaces`. Nothing here knows Three.js, nor whose coat it is.
 */

/** Numbers a point takes on the page the vertex stage reads: its place, and the way it looks, packed. */
export const POINT_FLOATS = 4;
const FINE = 4095; // steps the way is told in, either way

/** Which way each point looks, by the meshes about it: into `out`, three numbers a point. */
export function facing(quads: ArrayLike<number>, p: ArrayLike<number>, out: Float32Array): void {
  out.fill(0);
  for (let i = 0; i < quads.length; i += 4) {
    const [a, b, c, d] = [quads[i] * 3, quads[i + 1] * 3, quads[i + 2] * 3, quads[i + 3] * 3];
    const [ux, uy, uz] = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    const [vx, vy, vz] = [p[d] - p[b], p[d + 1] - p[b + 1], p[d + 2] - p[b + 2]];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (let k = i; k < i + 4; k++) {
      const o = quads[k] * 3;
      out[o] += x;
      out[o + 1] += y;
      out[o + 2] += z;
    }
  }
  for (let o = 0; o < out.length; o += 3) {
    const l = 1 / (Math.sqrt(out[o] * out[o] + out[o + 1] * out[o + 1] + out[o + 2] * out[o + 2]) || 1);
    out[o] *= l;
    out[o + 1] *= l;
    out[o + 2] *= l;
  }
}

/** Writes the page: of each point its place, and the way it looks as one number (the way unfolded from an octahedron onto a square, in steps no eye finds). */
export function paged(p: ArrayLike<number>, n: ArrayLike<number>, page: Float32Array): void {
  for (let i = 0, o = 0; i < p.length; i += 3, o += POINT_FLOATS) {
    const by = 1 / (Math.abs(n[i]) + Math.abs(n[i + 1]) + Math.abs(n[i + 2]) || 1);
    let [x, y] = [n[i] * by, n[i + 1] * by];
    if (n[i + 2] < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
    page[o] = p[i];
    page[o + 1] = p[i + 1];
    page[o + 2] = p[i + 2];
    page[o + 3] = Math.round((x * 0.5 + 0.5) * FINE) * (FINE + 1) + Math.round((y * 0.5 + 0.5) * FINE);
  }
}

/** Corners bound to such a net. */
export interface OnFaces {
  readonly count: number;
  /** The four points of the mesh each lies on, and where on it. */
  readonly mesh: Uint16Array;
  readonly at: Float32Array;
  /** Where it lies off the surface there, in the surface's own frame: across it, along it and out of it; and which way it looks. */
  readonly off: Float32Array;
  readonly way: Float32Array;
}

const ROUND = 0.75; // how far toward the round
const [P, N, F] = [new Float64Array(3), new Float64Array(3), new Float64Array(9)];
const W = new Float64Array(4);

/** The surface over the mesh of four points, `u` across and `v` along it: its place into `P`, its frame into `F`. */
function surface(p: ArrayLike<number>, n: ArrayLike<number>, mesh: ArrayLike<number>, o: number, u: number, v: number): void {
  W[0] = (1 - u) * (1 - v);
  W[1] = u * (1 - v);
  W[2] = u * v;
  W[3] = (1 - u) * v;
  P.fill(0);
  N.fill(0);
  let [dx, dy, dz] = [0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const i = mesh[o + k] * 3;
    const across = k === 1 || k === 2 ? 1 : -1;
    dx += across * p[i];
    dy += across * p[i + 1];
    dz += across * p[i + 2];
    for (let e = 0; e < 3; e++) {
      P[e] += W[k] * p[i + e];
      N[e] += W[k] * n[i + e];
    }
  }
  const [x, y, z] = P;
  for (let k = 0; k < 4; k++) {
    const i = mesh[o + k] * 3;
    const over = ((x - p[i]) * n[i] + (y - p[i + 1]) * n[i + 1] + (z - p[i + 2]) * n[i + 2]) * W[k] * ROUND;
    P[0] -= over * n[i];
    P[1] -= over * n[i + 1];
    P[2] -= over * n[i + 2];
  }
  let l = 1 / (Math.sqrt(N[0] * N[0] + N[1] * N[1] + N[2] * N[2]) || 1);
  const [nx, ny, nz] = [N[0] * l, N[1] * l, N[2] * l];
  const out = dx * nx + dy * ny + dz * nz;
  [dx, dy, dz] = [dx - out * nx, dy - out * ny, dz - out * nz];
  l = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1);
  [dx, dy, dz] = [dx * l, dy * l, dz * l];
  F.set([dx, dy, dz, ny * dz - nz * dy, nz * dx - nx * dz, nx * dy - ny * dx, nx, ny, nz]);
}

const CELL = 0.03; // metres
const NEAR = 2; // cells looked through before it is given up
const LOOKED = 10; // meshes a corner is held against: those whose middles are nearest to it

/**
 * Binds corners to a net as both rest. `p`, `n`: the net's points, and the way they look; `points`, `ways`: the corners', three numbers each. `keeps`: how many metres each is to stand out of the
 * smooth cloth, which it does by `far`, and how much it keeps of its own way of looking, which goes with the cloth's by `agrees` (-1 to 1).
 */
export function bindFaces(quads: ArrayLike<number>, p: ArrayLike<number>, n: ArrayLike<number>, points: ArrayLike<number>, ways: ArrayLike<number>, keeps: (corner: number, far: number, agrees: number) => readonly [off: number, way: number]): OnFaces {
  const count = points.length / 3;
  const b: OnFaces = { count, mesh: new Uint16Array(count * 4), at: new Float32Array(count * 2), off: new Float32Array(count * 3), way: new Float32Array(count * 3) };
  const middles = new Float64Array(quads.length); // of each mesh its middle, and how far its farthest corner is from that
  const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]]; // the cells there is any of it in
  for (let q = 0; q < quads.length; q += 4) {
    for (let e = 0; e < 3; e++) {
      middles[q + e] = (p[quads[q] * 3 + e] + p[quads[q + 1] * 3 + e] + p[quads[q + 2] * 3 + e] + p[quads[q + 3] * 3 + e]) / 4;
      low[e] = Math.min(low[e], Math.floor(middles[q + e] / CELL));
      high[e] = Math.max(high[e], Math.floor(middles[q + e] / CELL));
    }
    for (let k = 0; k < 4; k++) {
      const i = quads[q + k] * 3;
      middles[q + 3] = Math.max(middles[q + 3], Math.hypot(p[i] - middles[q], p[i + 1] - middles[q + 1], p[i + 2] - middles[q + 2]));
    }
  }
  const [wide, tall, deep] = [0, 1, 2].map((e) => high[e] - low[e] + 1);
  const cells = Array.from({ length: Math.max(0, wide * tall * deep) }, (): number[] => []);
  const cell = (i: number, j: number, k: number): number => ((i - low[0]) * tall + j - low[1]) * deep + k - low[2];
  for (let q = 0; q < quads.length; q += 4) cells[cell(Math.floor(middles[q] / CELL), Math.floor(middles[q + 1] / CELL), Math.floor(middles[q + 2] / CELL))].push(q);
  const d = [0, 0, 0];
  let [atU, atV] = [0, 0];
  /** How near a place is to a mesh; where on it that is stays in `atU`, `atV`. */
  const onto = (x: number, y: number, z: number, q: number): number => {
    atU = 0.5;
    atV = 0.5;
    const i0 = quads[q] * 3;
    const i1 = quads[q + 1] * 3;
    const i2 = quads[q + 2] * 3;
    const i3 = quads[q + 3] * 3;
    for (let round = 0; ; round++) {
      let uu = 0;
      let vv = 0;
      let uv = 0;
      let du = 0;
      let dv = 0;
      let far = 0;
      for (let e = 0; e < 3; e++) {
        const a = p[i0 + e];
        const b1 = p[i1 + e];
        const c1 = p[i2 + e];
        const d1 = p[i3 + e];
        const gu = (b1 - a) * (1 - atV) + (c1 - d1) * atV;
        const gv = (d1 - a) * (1 - atU) + (c1 - b1) * atU;
        const off = (e === 0 ? x : e === 1 ? y : z) - ((a * (1 - atU) + b1 * atU) * (1 - atV) + (d1 * (1 - atU) + c1 * atU) * atV);
        far += off * off;
        uu += gu * gu;
        vv += gv * gv;
        uv += gu * gv;
        du += off * gu;
        dv += off * gv;
      }
      if (round === 3) return far;
      const det = uu * vv - uv * uv || 1;
      atU = Math.min(1, Math.max(0, atU + (du * vv - dv * uv) / det));
      atV = Math.min(1, Math.max(0, atV + (dv * uu - du * uv) / det));
    }
  };
  const [close, those] = [new Float64Array(LOOKED), new Int32Array(LOOKED)]; // how far their middles are, and which they are, the nearest first
  for (let c = 0; c < count; c++) {
    const x = points[c * 3];
    const y = points[c * 3 + 1];
    const z = points[c * 3 + 2];
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    const cz = Math.floor(z / CELL);
    let [best, u, v, its] = [Infinity, 0, 0, 0];
    for (let ring = 1; ring <= NEAR && best === Infinity; ring++) {
      let found = 0;
      for (let i = Math.max(low[0], cx - ring); i <= Math.min(high[0], cx + ring); i++) for (let j = Math.max(low[1], cy - ring); j <= Math.min(high[1], cy + ring); j++) for (let k = Math.max(low[2], cz - ring); k <= Math.min(high[2], cz + ring); k++) {
        const here = cells[cell(i, j, k)];
        for (let h = 0; h < here.length; h++) {
          const q = here[h];
          const far = (x - middles[q]) ** 2 + (y - middles[q + 1]) ** 2 + (z - middles[q + 2]) ** 2;
          if (found === LOOKED && far >= close[LOOKED - 1]) continue;
          let to = found < LOOKED ? found++ : LOOKED - 1;
          for (; to > 0 && close[to - 1] > far; to--) {
            close[to] = close[to - 1];
            those[to] = those[to - 1];
          }
          close[to] = far;
          those[to] = q;
        }
      }
      for (let h = 0; h < found; h++) {
        const least = Math.sqrt(close[h]) - middles[those[h] + 3]; // (no place of it is nearer)
        if (least > 0 && least * least > best) continue;
        const far = onto(x, y, z, those[h]);
        if (far < best - 1e-12) [best, u, v, its] = [far, atU, atV, those[h]];
      }
    }
    if (best === Infinity) throw new Error('a corner far from its coat');
    for (let k = 0; k < 4; k++) b.mesh[c * 4 + k] = quads[its + k];
    b.at[c * 2] = u;
    b.at[c * 2 + 1] = v;
    surface(p, n, b.mesh, c * 4, b.at[c * 2], b.at[c * 2 + 1]);
    for (let e = 0; e < 3; e++) d[e] = points[c * 3 + e] - P[e];
    for (let i = 0; i < 3; i++) {
      b.off[c * 3 + i] = d[0] * F[i * 3] + d[1] * F[i * 3 + 1] + d[2] * F[i * 3 + 2];
      b.way[c * 3 + i] = ways[c * 3] * F[i * 3] + ways[c * 3 + 1] * F[i * 3 + 1] + ways[c * 3 + 2] * F[i * 3 + 2];
    }
    const [off, way] = keeps(c, b.off[c * 3 + 2], b.way[c * 3 + 2]);
    b.off[c * 3 + 2] = off;
    let long = 0;
    for (let i = 0; i < 3; i++) {
      const smooth = i < 2 ? 0 : b.way[c * 3 + 2] < 0 ? -1 : 1;
      b.way[c * 3 + i] = smooth + (b.way[c * 3 + i] - smooth) * way;
      long += b.way[c * 3 + i] ** 2;
    }
    for (let i = 0; i < 3; i++) b.way[c * 3 + i] /= Math.sqrt(long) || 1;
  }
  return b;
}

/** Where the corners are and how they look as the net lies now, three numbers each: what shaders/cloth.ts works out for the picture. */
export function layFaces(b: OnFaces, p: ArrayLike<number>, n: ArrayLike<number>, at: Float32Array, way: Float32Array): void {
  for (let c = 0; c < b.count; c++) {
    surface(p, n, b.mesh, c * 4, b.at[c * 2], b.at[c * 2 + 1]);
    for (let e = 0; e < 3; e++) {
      let [x, w] = [P[e], 0];
      for (let i = 0; i < 3; i++) {
        x += b.off[c * 3 + i] * F[i * 3 + e];
        w += b.way[c * 3 + i] * F[i * 3 + e];
      }
      at[c * 3 + e] = x;
      way[c * 3 + e] = w;
    }
  }
}
