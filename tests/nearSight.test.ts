import * as THREE from 'three';
import { expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { CORNER_TEXELS, HEAD_TEXELS } from '../src/render/displaceTess';
import { SIGHT, newSight, readPatch, seePatches, setSight } from '../src/render/nearSight';

// 2026-12-22, the surface displaced up close (docs/SURFACE_MAPS.md): which of the near field's patches a camera sees (render/nearSight.ts).
// A patch left out that has a point in the picture would be a hole in it; one let in that has none is only work.

const rng = createRng(7);
const BLOCK = HEAD_TEXELS + 4 * CORNER_TEXELS + 4; // (and four texels for its face's corners in a wind)
const COUNT = 4000;

/** Patches up to half a metre a side anywhere about the origin, a few of three corners, one in ten of an owner that is not drawn. */
function table() {
  const u = new Uint32Array(BLOCK * 4 * (COUNT + 1));
  const f = new Float32Array(u.buffer);
  f[4] = 1; // (owner 1: sunk to its depth; owner 2: gone)
  const cells = new Uint32Array(COUNT * 2);
  for (let i = 0; i < COUNT; i++) {
    const block = (i + 1) * BLOCK, h = block * 4;
    const face = block + HEAD_TEXELS + 4 * CORNER_TEXELS;
    const at = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(16);
    const e = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();
    const g = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).cross(e).normalize();
    const [a, b] = [0.05 + 0.45 * rng(), 0.05 + 0.45 * rng()];
    const corners = [at.clone(), at.clone().addScaledVector(e, a), at.clone().addScaledVector(e, a).addScaledVector(g, b), at.clone().addScaledVector(g, b)];
    if (i % 7 === 0) corners[3] = corners[i % 14 === 0 ? 0 : 2].clone();
    u[h] = i % 10 === 0 ? 2 : 1;
    u[h + 1] = face;
    corners.forEach((p, k) => {
      p.toArray(f as unknown as number[], h + (HEAD_TEXELS + CORNER_TEXELS * k) * 4);
      u[(face + k) * 4 + 3] = 255 | (128 << 16); // (a crown's lean, a bough's sway)
    });
    cells[i * 2] = block;
    cells[i * 2 + 1] = i;
  }
  return { u, f, cells };
}

it('sees every patch that has a point in the picture, however its form, a wind or a failing mind moves it, and few besides', () => {
  const { u, f, cells } = table();
  const cameras = Array.from({ length: 24 }, (_, i) => {
    const c = i % 6 === 5 ? new THREE.OrthographicCamera(-3, 3, 2, -2, 0.05, 50) : new THREE.PerspectiveCamera(40 + 40 * rng(), 16 / 9, 0.1, 200);
    c.position.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(4);
    c.quaternion.random();
    c.updateMatrixWorld();
    return c;
  });
  for (const [sways, warp] of [[false, 0], [false, 0.4], [true, 0]] as const) {
    const facts = new Float32Array(COUNT * SIGHT);
    for (let i = 0; i < COUNT; i++) readPatch(u, f, cells[i * 2], sways, facts, i * SIGHT);
    let [drawn, needed] = [0, 0];
    for (const camera of cameras) {
      const sight = newSight();
      setSight(sight, camera.projectionMatrix.elements, camera.matrixWorldInverse.elements, camera.position.x, camera.position.y, camera.position.z);
      sight.warp = warp;
      sight.wind = 1;
      const out = new Uint32Array(COUNT * 2), rect = Float64Array.from([1, 1, -1, -1]);
      const n = seePatches(sight, cells, facts, COUNT, f, false, out, rect);
      const seen = new Set(Array.from({ length: n }, (_, i) => out[i * 2 + 1]));
      drawn += n;
      const p = new THREE.Vector3();
      for (let i = 0; i < COUNT; i++) {
        if (i % 10 === 0) {
          expect(seen.has(i)).toBe(false);
          continue;
        }
        let inside = false;
        for (let k = 0; k < 24; k++) { // points of it, moved as far as they may be
          const [s, t] = [rng(), rng()], o = i * SIGHT;
          for (let c = 0; c < 3; c++) p.setComponent(c, (1 - s) * ((1 - t) * facts[o + c] + t * facts[o + 9 + c]) + s * ((1 - t) * facts[o + 3 + c] + t * facts[o + 6 + c]));
          if (k > 6) p.add(new THREE.Vector3().randomDirection().multiplyScalar(0.1 + warp + (sways ? 0.8 : 0)));
          const ahead = -p.clone().applyMatrix4(camera.matrixWorldInverse).z;
          p.project(camera);
          if (ahead <= 0.1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) continue;
          inside = true;
          if (p.x < rect[0] - 1e-6 || p.x > rect[2] + 1e-6 || p.y < rect[1] - 1e-6 || p.y > rect[3] + 1e-6) throw new Error(`patch ${i} in the picture at ${p.x}, ${p.y}, outside ${rect}`);
        }
        if (!inside) continue;
        needed++;
        if (!seen.has(i)) throw new Error(`patch ${i} is in the picture and not seen`);
      }
    }
    expect(needed).toBeGreaterThan(2000);
    if (!sways && warp === 0) expect(drawn).toBeLessThan(needed * 1.35);
  }
});

it('leaves out a one-sided patch the eye stands well behind, and not one it sees along or from the front', () => {
  const { u, f, cells } = table();
  const facts = new Float32Array(COUNT * SIGHT);
  for (let i = 0; i < COUNT; i++) readPatch(u, f, cells[i * 2], false, facts, i * SIGHT);
  const camera = new THREE.PerspectiveCamera(80, 16 / 9, 0.1, 200);
  camera.updateMatrixWorld();
  const sight = newSight();
  setSight(sight, camera.projectionMatrix.elements, camera.matrixWorldInverse.elements, 0, 0, 0);
  const seen = (oneSided: boolean): Set<number> => {
    const out = new Uint32Array(COUNT * 2);
    const n = seePatches(sight, cells, facts, COUNT, f, oneSided, out, new Float64Array(4));
    return new Set(Array.from({ length: n }, (_, i) => out[i * 2 + 1]));
  };
  const [both, one] = [seen(false), seen(true)];
  let [front, back] = [0, 0];
  for (const i of both) {
    const o = i * SIGHT, to = new THREE.Vector3(-facts[o], -facts[o + 1], -facts[o + 2]).normalize();
    const facing = to.dot(new THREE.Vector3(facts[o + 12], facts[o + 13], facts[o + 14]));
    if (facing > 0) front++;
    if (facing < -0.6) back++;
    if (facing > 0) expect(one.has(i)).toBe(true);
    if (facing < -0.6) expect(one.has(i)).toBe(false);
  }
  expect(Math.min(front, back)).toBeGreaterThan(50);
});
