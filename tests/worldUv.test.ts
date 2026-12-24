import * as THREE from 'three';
import { expect, it } from 'vitest';
import { worldUv } from '../src/render/meshKit';

/** Metres of a face to a UV unit, at the most squeezed and the most drawn out. */
function scales(geo: THREE.BufferGeometry): { least: number; most: number } {
  const [pos, uv, index] = [geo.getAttribute('position'), geo.getAttribute('uv'), geo.getIndex()];
  let [least, most] = [Infinity, 0];
  const p = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(pos, i);
  for (let t = 0; t + 2 < (index ? index.count : pos.count); t += 3) {
    const [a, b, c] = [t, t + 1, t + 2].map((k) => (index ? index.getX(k) : k));
    const area = p(b).sub(p(a)).cross(p(c).sub(p(a))).length() / 2;
    if (area < 1e-6) continue;
    const laid = Math.abs((uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) - (uv.getY(b) - uv.getY(a)) * (uv.getX(c) - uv.getX(a))) / 2;
    const m = Math.sqrt(area / Math.max(laid, 1e-9));
    [least, most] = [Math.min(least, m), Math.max(most, m)];
  }
  return { least, most };
}

// 2026-12-23: the plane was chosen a vertex at a time, and a slant face whose corners lay by a hair more along x and along z had one corner measured
// one way and the next the other: the courses of the Elder City's eight-sided cones were squeezed to a few centimetres across every other side.
it.each([
  ['an eight-sided cone', () => new THREE.CylinderGeometry(0.4, 5, 30, 8, 1)],
  ['the same, unshared', () => new THREE.CylinderGeometry(0.4, 5, 30, 8, 1).toNonIndexed()],
  ['a round pillar', () => new THREE.CylinderGeometry(0.6, 0.6, 4, 16, 3)],
  ['a boulder', () => new THREE.IcosahedronGeometry(2, 1)],
  ['a ball', () => new THREE.SphereGeometry(1.5, 12, 8)],
])('lays %s true from corner to corner', (_, make) => {
  const geo = make().rotateY(0.0001).translate(1855, 3, 2253);
  const faces = geo.getIndex()?.count ?? geo.getAttribute('position').count;
  worldUv(geo, { x: 1848, z: 2248 });
  expect(geo.getIndex()?.count ?? geo.getAttribute('position').count).toBe(faces);
  for (const a of Object.values(geo.attributes)) expect(a.count).toBe(geo.getAttribute('position').count);
  const { least, most } = scales(geo);
  expect(least).toBeGreaterThan(1.99); // (two metres to the unit where a face lies in its plane...)
  expect(most).toBeLessThan(2 * Math.sqrt(Math.sqrt(3)) * 1.12); // (...and drawn out by no more than its slant)
});
