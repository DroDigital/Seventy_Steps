/**
 * The water of the marsh (2027-01-01; data/marsh.ts, world/marsh.ts): black and still in the land's own hollows, with the fireflies in it, and the bull-frogs' rings. A level sheet to each pool,
 * laid as the investigator comes near and taken up as they go, one to a look. It is every inland water's look (shaders/waterSheet.ts). Render only.
 */

import * as THREE from 'three';
import { MARSH, MARSHES } from '../../data/marsh';
import { WORLD } from '../../data/tuning';
import { marshIn, type MarshPool } from '../../world/marsh';
import { surface } from '../../world/terrain';
import { chunkOf } from '../../world/worldMap';
import type { Rgb } from '../palette';
import { createSheetMaterial } from '../waterSheet';
import { laySheets } from '../waterSheets';
import type { Wonder } from './wonder';

/** The sheet of one pool: a grid over its hollow, each point knowing how deep it is and how far in from the waterline, as the ground's own lie gives it. */
export function marshSheet(p: MarshPool): THREE.BufferGeometry {
  const C = MARSH.drawn;
  const { x0, z0, x1, z1 } = p.bounds;
  const [nx, nz] = [Math.ceil((x1 - x0) / C) + 1, Math.ceil((z1 - z0) / C) + 1];
  const deep = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) deep[j * nx + i] = p.within(x0 + i * C, z0 + j * C) ? p.y - surface(x0 + i * C, z0 + j * C) : -1;
  const keep = new Int32Array(nx * nz).fill(-1);
  const [pos, water, index] = [[] as number[], [] as number[], [] as number[]];
  const at = (i: number, j: number): number => deep[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))]!;
  const vertex = (i: number, j: number): number => {
    const k = j * nx + i;
    if (keep[k]! >= 0) return keep[k]!;
    const slope = Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * C);
    pos.push(x0 + i * C, p.y, z0 + j * C);
    water.push(0, 0, Math.max(-2, Math.min(3, deep[k]! / Math.max(0.035, slope))), deep[k]!);
    return (keep[k] = pos.length / 3 - 1);
  };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i;
    if (Math.max(deep[k]!, deep[k + 1]!, deep[k + nx]!, deep[k + nx + 1]!) <= 0) continue;
    const [a, b, c, e] = [vertex(i, j), vertex(i + 1, j), vertex(i, j + 1), vertex(i + 1, j + 1)];
    index.push(a, c, b, b, c, e);
  }
  const geo = new THREE.BufferGeometry();
  const tint = new Float32Array(pos.length);
  for (let i = 0; i < tint.length; i++) tint[i] = p.rule.tint[i % 3]!;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  geo.setAttribute('aWater', new THREE.BufferAttribute(new Float32Array(water), 4));
  geo.setIndex(index);
  return geo;
}

export function createMarsh(scene: THREE.Object3D): Wonder {
  const laid = new Map<MarshPool, THREE.Mesh>();
  const looks = new Map(Object.values(MARSHES).map((rule) => [rule, createSheetMaterial({ foam: rule?.foam as Rgb | undefined, murk: rule?.murk, keeps: true })])); // each realm's own
  const lift = (p: MarshPool, mesh: THREE.Mesh): void => {
    scene.remove(mesh);
    mesh.geometry.dispose();
    laid.delete(p);
  };
  let looked = 0;
  return {
    names: ['marsh'],
    regions: Object.keys(MARSHES),
    reach: MARSH.near,
    places: () => [...laid.keys()].map(({ x, y, z }) => ({ x, y, z })),
    update(f, here) {
      if (!here) {
        for (const [p, mesh] of [...laid]) lift(p, mesh);
        looked = 0;
        return;
      }
      if ((looked -= f.dt) > 0) return;
      looked = 0.15;
      const away = (p: MarshPool): number => Math.hypot(p.x - f.eye.x, p.z - f.eye.z);
      for (const [p, mesh] of [...laid]) if (away(p) > MARSH.near + 12) lift(p, mesh);
      const [cx, cz, r] = [chunkOf(f.eye.x), chunkOf(f.eye.z), Math.ceil(MARSH.near / WORLD.chunk)];
      let next: MarshPool | undefined;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const p of marshIn(cx + i, cz + j)) if (!laid.has(p) && away(p) < MARSH.near && (!next || away(p) < away(next))) next = p;
      if (!next) return;
      const p = next;
      const mesh = new THREE.Mesh(marshSheet(p), looks.get(p.rule)!);
      mesh.name = 'marsh';
      laid.set(p, mesh);
      scene.add(mesh);
      laySheets(mesh, [{ y: p.y, bounds: p.bounds, dist: (x, z) => (p.within(x, z) ? (surface(x, z) - p.y) * 6 : Math.max(0.5, Math.hypot(x - p.x, z - p.z) - Math.sqrt(p.area / Math.PI))), mirrors: true }]);
    },
  };
}
