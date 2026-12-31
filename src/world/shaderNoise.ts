/** The hash and the value noise of the shaders (render/shaders/noise.ts), in the same arithmetic: what is laid out by them there is found by them here. Pure. */

const fract = (v: number): number => v - Math.floor(v);

export function hash12(px: number, py: number): number {
  let [qx, qy, qz] = [fract(px * 0.1031), fract(py * 0.1031), fract(px * 0.1031)];
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33);
  [qx, qy, qz] = [qx + d, qy + d, qz + d];
  return fract((qx + qy) * qz);
}

/**
 * A whole cell's own number, and its `k`th (2026-12-31): in whole numbers, so that every graphics card, either stage of a shader and this all give the very same (render/shaders/noise.ts
 * CELL_GLSL). hash12 is in floats, whose rounding alone turns its answer about a few hundred metres from the world's middle: enough for a look, not for where water stands.
 */
export function cellHash(x: number, y: number, k = 0): number {
  let h = (Math.imul(x, 1597334677) + Math.imul(y, 3812015801) + Math.imul(k, 2798796415)) | 0; // (added, not xor'd: that gives (x, y) and (-x, -y) one number wherever both are odd)
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 8) / 16777216;
}

/** vnoise out of cellHash. */
export function cellNoise(x: number, y: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy];
  const [ux, uy] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  const top = cellHash(ix, iy) + (cellHash(ix + 1, iy) - cellHash(ix, iy)) * ux;
  const bottom = cellHash(ix, iy + 1) + (cellHash(ix + 1, iy + 1) - cellHash(ix, iy + 1)) * ux;
  return top + (bottom - top) * uy;
}

export function vnoise(x: number, y: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy];
  const [ux, uy] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  const top = hash12(ix, iy) + (hash12(ix + 1, iy) - hash12(ix, iy)) * ux;
  const bottom = hash12(ix, iy + 1) + (hash12(ix + 1, iy + 1) - hash12(ix, iy + 1)) * ux;
  return top + (bottom - top) * uy;
}
