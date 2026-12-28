/**
 * How a thing on show is given its texture (2026-12-28: out of showpieces.ts, for the door in doorShown.ts wants it too). Render only.
 */

import * as THREE from 'three';

/** A part's texture laid by where each of its faces is, `per` repeats to the metre: a form's own UVs are of every scale. `across`: turned a quarter, so that a board's grain runs along it where it lies level. */
export function layAt(from: THREE.BufferGeometry, per: number, across = false): THREE.BufferGeometry {
  const geo = from.index ? from.toNonIndexed() : from;
  const pos = geo.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1).sub(a);
    c.fromBufferAttribute(pos, i + 2).sub(a);
    b.cross(c);
    const [x, y, z] = [Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)];
    for (let k = i; k < i + 3; k++) {
      const [px, py, pz] = [pos.getX(k), pos.getY(k), pos.getZ(k)];
      const [u, v] = y >= x && y >= z ? [px, pz] : x >= z ? [pz, py] : [px, py];
      uv.set(across ? [v * per + 0.31, u * per + 0.37] : [u * per + 0.31, v * per + 0.37], k * 2);
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
