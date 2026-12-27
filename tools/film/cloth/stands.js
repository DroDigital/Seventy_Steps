/**
 * What stands about in a film's scene, as cloth meets it (2026-12-27; tools/film_lay.page.js): asked how far off the nearest of it is, and which way that is. It is worked out where it
 * is asked, on a lattice of a centimetre and a quarter, and kept: a sleeve is near little of a room.
 */

import { about, piecesOf, shut, toTriangle } from '../../film_clips.page.js';

const [GRID, BAND, CELL] = [0.0125, 0.045, 0.06];
const key = (x, y, z) => (x + 2048) * 16777216 + (y + 2048) * 4096 + (z + 2048);

const pieces_ = new WeakMap();
const known = (geometry) => {
  let its = pieces_.get(geometry);
  if (!its) pieces_.set(geometry, (its = piecesOf(geometry)));
  return its;
};

/** `meshes`: what stands, in its place; `box`: where it will be asked about, lowest corner and highest. Gives `(x, y, z, into) => metres off it` (below nothing, in it), with the way out in `into`; null, where nothing is near. */
export function standing(meshes, [lo, hi]) {
  const [faces, whose, pieces] = [[], [], []];
  const far = (a, b) => [0, 1, 2].some((k) => b[k] < lo[k] - BAND || a[k] > hi[k] + BAND);
  for (const o of meshes) {
    const e = o.matrixWorld.elements;
    for (const piece of known(o.geometry)) {
      const [min, max] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
      for (let c = 0; c < 8; c++) {
        const p = [0, 1, 2].map((k) => (c & (1 << k) ? piece.max[k] : piece.min[k]));
        for (let k = 0; k < 3; k++) {
          const v = e[k] * p[0] + e[4 + k] * p[1] + e[8 + k] * p[2] + e[12 + k];
          [min[k], max[k]] = [Math.min(min[k], v), Math.max(max[k], v)];
        }
      }
      if (far(min, max)) continue;
      const T = new Float32Array(piece.tris.length);
      for (let i = 0; i < T.length; i += 3) {
        const [x, y, z] = [piece.tris[i], piece.tris[i + 1], piece.tris[i + 2]];
        for (let a = 0; a < 3; a++) T[i + a] = e[a] * x + e[4 + a] * y + e[8 + a] * z + e[12 + a];
      }
      for (let i = 0; i < T.length; i += 9) {
        if (far([0, 1, 2].map((k) => Math.min(T[i + k], T[i + 3 + k], T[i + 6 + k])), [0, 1, 2].map((k) => Math.max(T[i + k], T[i + 3 + k], T[i + 6 + k])))) continue;
        faces.push(T[i], T[i + 1], T[i + 2], T[i + 3], T[i + 4], T[i + 5], T[i + 6], T[i + 7], T[i + 8]);
        whose.push(pieces.length);
      }
      pieces.push({ T, shut: shut(T), sign: piece.sign });
    }
  }
  const F = Float32Array.from(faces);
  const cells = new Map();
  const span = (a, b, c, k) => [Math.floor((Math.max(lo[k], Math.min(a, b, c)) - BAND) / CELL), Math.floor((Math.min(hi[k], Math.max(a, b, c)) + BAND) / CELL)];
  for (let i = 0, id = 0; i < F.length; i += 9, id++) {
    const [x0, x1] = span(F[i], F[i + 3], F[i + 6], 0);
    const [y0, y1] = span(F[i + 1], F[i + 4], F[i + 7], 1);
    const [z0, z1] = span(F[i + 2], F[i + 5], F[i + 8], 2);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const k = key(x, y, z);
      const its = cells.get(k);
      if (its) its.push(id);
      else cells.set(k, [id]);
    }
  }
  const asked = new Map();
  const none = [];
  /** How far a knot of the lattice is off everything. */
  const knot = (ix, iy, iz) => {
    const k = key(ix, iy, iz);
    let d = asked.get(k);
    if (d !== undefined) return d;
    const [x, y, z] = [ix * GRID, iy * GRID, iz * GRID];
    let [near, its] = [BAND * BAND, -1];
    let side = 0;
    for (const id of cells.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))) ?? none) {
      const i = id * 9;
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = [F[i] - x, F[i + 1] - y, F[i + 2] - z, F[i + 3] - x, F[i + 4] - y, F[i + 5] - z, F[i + 6] - x, F[i + 7] - y, F[i + 8] - z];
      const far = toTriangle(ax, ay, az, bx, by, bz, cx, cy, cz);
      if (far > near + 1e-10) continue;
      const [ux, uy, uz, vx, vy, vz] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az];
      const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const off = -(ax * nx + ay * ny + az * nz) / (Math.hypot(nx, ny, nz) || 1); // (over its face, or behind it)
      if (far < near - 1e-10 || Math.abs(off) > Math.abs(side)) [near, side, its] = [far, off, id];
    }
    d = Math.sqrt(near);
    if (its >= 0) {
      const p = pieces[whose[its]];
      if (p.shut ? about(p.T, x, y, z)[0] * p.sign > 0.5 : side < 0 && Math.abs(side) > 0.5 * d) d = -d;
    }
    asked.set(k, d);
    return d;
  };
  return (x, y, z, into) => {
    const [gx, gy, gz] = [x / GRID, y / GRID, z / GRID];
    const [ix, iy, iz] = [Math.floor(gx), Math.floor(gy), Math.floor(gz)];
    const [kx, ky, kz] = [gx - ix, gy - iy, gz - iz];
    const [a, b, c, d, e, f, g, h] = [knot(ix, iy, iz), knot(ix + 1, iy, iz), knot(ix, iy + 1, iz), knot(ix + 1, iy + 1, iz), knot(ix, iy, iz + 1), knot(ix + 1, iy, iz + 1), knot(ix, iy + 1, iz + 1), knot(ix + 1, iy + 1, iz + 1)];
    if (Math.min(a, b, c, d, e, f, g, h) >= BAND * 0.999) return null;
    const mix = (p, q, k) => p + (q - p) * k;
    const [low, high] = [mix(mix(a, b, kx), mix(c, d, kx), ky), mix(mix(e, f, kx), mix(g, h, kx), ky)];
    into[0] = mix(mix(b - a, d - c, ky), mix(f - e, h - g, ky), kz);
    into[1] = mix(mix(c - a, d - b, kx), mix(g - e, h - f, kx), kz);
    into[2] = high - low;
    const l = Math.hypot(into[0], into[1], into[2]);
    if (l < 1e-6) return null;
    for (let i = 0; i < 3; i++) into[i] /= l;
    return mix(low, high, kz);
  };
}
