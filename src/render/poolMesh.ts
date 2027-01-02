/**
 * The water of a court's pool (round 75; world/enclosure.ts `Pool`) and of the river about an island: a sheet at the water's surface laid over
 * the outline of the ground that was sunk for it and a little past it, where the rising bank hides its edge. 2026-12-23 (docs/WATER.md): it is
 * lit as water (shaders/waterSheet.ts), so all its cells carry is its tint, the way it runs, how far in from the waterline and how deep each
 * point of it is; the foam and the streaks its colours held are the shader's. Render only.
 */

import * as THREE from 'three';
import type { Living, Pool } from '../world/enclosure';
import { polygonFootprint } from '../world/sitePads';
import { createSheetMaterial } from './waterSheet';
import { laySheets } from './waterSheets';
import type { Rgb } from './palette';

const CELL = 1.1; // metres
const RIVER = { cell: 1.5, speed: 0.9, water: [0.15, 0.2, 0.26] as Rgb, foam: [0.52, 0.58, 0.62] as Rgb }; // black water, a little cold, and paler than the dark about it: it has to be seen from the ford

export type River = Extract<Living, { kind: 'river' }>;
/** How deep the water is at a point `d` metres from the pool's outline (negative within): the bed's height is asked of `ground` where it is known. */
type Ground = (x: number, z: number, y?: number) => number;

/** The attributes of a level sheet: every vertex's place, tint and water. */
function sheet(pos: number[], tint: Rgb, water: number[], index: number[]): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const col = new Float32Array(pos.length);
  for (let i = 0; i < col.length; i++) col[i] = tint[i % 3]!;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aWater', new THREE.BufferAttribute(new Float32Array(water), 4));
  geo.setIndex(index);
  return geo;
}

function named(name: string, geo: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.name = name;
  return mesh;
}

export function poolMesh(p: Pool, ground?: Ground): THREE.Mesh {
  const fp = polygonFootprint(p.pts);
  const past = p.bank + CELL; // the sheet runs past the outline by the bank's width, and a cell
  const { x0, z0, x1, z1 } = fp.bounds;
  const [nx, nz] = [Math.ceil((x1 - x0 + 2 * past) / CELL) + 1, Math.ceil((z1 - z0 + 2 * past) / CELL) + 1];
  const d = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) d[j * nx + i] = fp.dist(x0 - past + i * CELL, z0 - past + j * CELL);
  const keep = new Int32Array(nx * nz).fill(-1);
  const [pos, water, index] = [[] as number[], [] as number[], [] as number[]];
  const flow = p.flow ?? { x: 0, z: 0 };
  const line = p.bank * 0.64; // metres past the outline at which the bank, eased up to the level, comes through the surface (SURFACE of its depth under it, world/places/water.ts)
  const vertex = (i: number, j: number): number => {
    const k = j * nx + i;
    if (keep[k]! >= 0) return keep[k]!;
    const [x, z] = [x0 - past + i * CELL, z0 - past + j * CELL];
    const deep = ground ? p.y - ground(x, z, p.y) : 0.8 * Math.min(1, Math.max(-1, (line - d[k]!) / p.bank));
    const still = Math.min(1, Math.max(0, (line - d[k]!) / 2)); // (the current is slack at its bank)
    pos.push(x, p.y, z);
    water.push(flow.x * still, flow.z * still, line - d[k]!, deep);
    return (keep[k] = pos.length / 3 - 1);
  };
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const k = j * nx + i;
      if (Math.min(d[k]!, d[k + 1]!, d[k + nx]!, d[k + nx + 1]!) > p.bank) continue;
      const [a, b, c, e] = [vertex(i, j), vertex(i + 1, j), vertex(i, j + 1), vertex(i + 1, j + 1)];
      index.push(a, c, b, b, c, e);
    }
  }
  const mesh = named('pool', sheet(pos, p.tint as Rgb, water, index), createSheetMaterial({ foam: p.foam as Rgb, glow: p.glow, flow: p.flow }));
  laySheets(mesh, [{ y: p.y, bounds: { x0: x0 - line, z0: z0 - line, x1: x1 + line, z1: z1 + line }, dist: (x, z) => fp.dist(x, z) - line, mirrors: true }]);
  return mesh;
}

/** The river's water: an annulus between `inner` and `outer`, a sheet at `level` under the land, left open at the ford (its kerbs), running round it. */
export function riverMesh(r: River, ground?: Ground): THREE.Mesh {
  const rings = Math.max(2, Math.ceil((r.outer - r.inner) / RIVER.cell));
  const mid = (r.inner + r.outer) / 2;
  const open = Math.asin(Math.min(0.95, r.ford / 2 / mid)); // the angle the ford takes out of it, at its middle
  const [from, span] = [Math.atan2(r.front.z, r.front.x) + open, Math.PI * 2 - 2 * open];
  const around = Math.max(8, Math.ceil((span * mid) / RIVER.cell));
  const [pos, water, index] = [[] as number[], [] as number[], [] as number[]];
  const y = r.y - r.level;
  for (let j = 0; j <= rings; j++) {
    for (let i = 0; i <= around; i++) {
      const [rad, th] = [r.inner + ((r.outer - r.inner) * j) / rings, from + (span * i) / around];
      const [x, z] = [r.x + Math.cos(th) * rad, r.z + Math.sin(th) * rad];
      const edge = Math.min(rad - r.inner, r.outer - rad);
      const fast = RIVER.speed * (0.45 + 0.55 * Math.min(1, edge / 3)); // slack along its kerbs
      const k = j * (around + 1) + i;
      pos.push(x, y, z);
      water.push(-Math.sin(th) * fast, Math.cos(th) * fast, edge, Math.max(0.15, ground ? y - ground(x, z, y) : 1));
      if (i < around && j < rings) index.push(k, k + around + 1, k + 1, k + 1, k + around + 1, k + around + 2);
    }
  }
  const mesh = named('river', sheet(pos, RIVER.water, water, index), createSheetMaterial({ foam: RIVER.foam }));
  const box = { x0: r.x - r.outer, z0: r.z - r.outer, x1: r.x + r.outer, z1: r.z + r.outer };
  laySheets(mesh, [{ y, bounds: box, dist: (x, z) => Math.abs(Math.hypot(x - r.x, z - r.z) - mid) - (r.outer - r.inner) / 2, mirrors: true }]);
  return mesh;
}
