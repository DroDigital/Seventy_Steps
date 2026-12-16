/**
 * 2026-12-15, a drape's leaf drawn from its cloth (render/curtainCloth.ts): a sheet over the cloth's grid of points, one face toward
 * each side of the doorway (each its own points a hair apart and its own normal, so both are lit as cloth is), its columns in the
 * drape's colour, alternately lighter and darker as its folds were, the last row its hem in the trim. Moved on the CPU: one geometry
 * a leaf, rewritten each frame the cloth moves. Render only.
 */

import * as THREE from 'three';
import type { Cloth } from './curtainCloth';
import type { Rgb } from './palette';

const SKIN = 0.006; // metres each face stands off the cloth's middle

/** The sheet of `cloth`, coloured `tone` with its hem `trim`, its texture repeating every `metres`. */
export function clothGeometry(cloth: Cloth, tone: Rgb, trim: Rgb, metres = 1.5): THREE.BufferGeometry {
  const { cols, rows } = cloth;
  const n = cols * rows;
  const g = new THREE.BufferGeometry();
  const uv = new Float32Array(n * 4);
  const rest = new Float32Array(n * 6);
  const color = new Float32Array(n * 6);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    const f = i % 2 ? 1.04 : 0.82;
    const c: Rgb = j >= rows - 1 ? trim : [Math.min(1, tone[0] * f), Math.min(1, tone[1] * f), Math.min(1, tone[2] * f)];
    for (const side of [0, 1]) {
      uv.set([cloth.pos[i * 3] / metres, cloth.pos[k * 3 + 1] / metres], (side * n + k) * 2); // (as it hangs at rest: the weave moves with the cloth)
      rest.set([cloth.pos[i * 3], cloth.pos[k * 3 + 1], 1], (side * n + k) * 3);
      color.set(c, (side * n + k) * 3);
    }
  }
  const index: number[] = [];
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) {
    const [a, b, c, d] = [j * cols + i, j * cols + i + 1, (j + 1) * cols + i, (j + 1) * cols + i + 1];
    index.push(a, c, b, b, c, d); // the front...
    index.push(n + a, n + b, n + c, n + b, n + d, n + c); // ...and the back, wound the other way
  }
  g.setIndex(index);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aClothRest', new THREE.BufferAttribute(rest, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  layCloth(g, cloth);
  return g;
}

/** Writes `cloth`'s points into its sheet, with each face's normal. */
export function layCloth(g: THREE.BufferGeometry, cloth: Cloth): void {
  const { cols, rows, pos } = cloth;
  const n = cols * rows;
  const P = g.getAttribute('position') as THREE.BufferAttribute;
  const N = g.getAttribute('normal') as THREE.BufferAttribute;
  const [p, q] = [P.array as Float32Array, N.array as Float32Array];
  const at = (i: number, j: number, a: number): number => pos[(Math.min(rows - 1, Math.max(0, j)) * cols + Math.min(cols - 1, Math.max(0, i))) * 3 + a];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    const across = [at(i + 1, j, 0) - at(i - 1, j, 0), at(i + 1, j, 1) - at(i - 1, j, 1), at(i + 1, j, 2) - at(i - 1, j, 2)];
    const down = [at(i, j + 1, 0) - at(i, j - 1, 0), at(i, j + 1, 1) - at(i, j - 1, 1), at(i, j + 1, 2) - at(i, j - 1, 2)];
    let [nx, ny, nz] = [down[1] * across[2] - down[2] * across[1], down[2] * across[0] - down[0] * across[2], down[0] * across[1] - down[1] * across[0]];
    const l = Math.hypot(nx, ny, nz) || 1;
    [nx, ny, nz] = [nx / l, ny / l, nz / l];
    for (const [side, s] of [[0, 1], [1, -1]] as const) { // (the front's winding faces down × across; the back's the other way)
      const o = (side * n + k) * 3;
      p[o] = pos[k * 3] + s * nx * SKIN;
      p[o + 1] = pos[k * 3 + 1] + s * ny * SKIN;
      p[o + 2] = pos[k * 3 + 2] + s * nz * SKIN;
      q[o] = s * nx;
      q[o + 1] = s * ny;
      q[o + 2] = s * nz;
    }
  }
  P.needsUpdate = true;
  N.needsUpdate = true;
  g.computeBoundingSphere();
}
