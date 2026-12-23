/**
 * The hill over a dungeon as it is drawn (2026-12-23; world/moundHill.ts is its shape): a grid of half metres over the land, in the
 * ground's own material and colour (render/terrainMesh.ts), so at its foot nothing says where the land ends and the barrow begins; bare
 * rock in the road's slot of that material where it is steep, darker in its hollows and paler along its ledges; its texture laid along
 * the slope and not dropped on it from above, so no flank is stretched. In tiles, each a mesh of its own, for what is seen and what the
 * near field reads. Pure geometry.
 */

import * as THREE from 'three';
import { fbm } from '../core/noise';
import type { RegionDef } from '../data/regions';
import { DUNGEON } from '../data/tuning';
import { beforeMouth, cragAt, HILL, inCut, riseAt, smoothRise, type Hill } from '../world/moundHill';
import { mixRgb, scaleRgb, type Rgb } from './palette';

const CELL = 0.5; // metres
const TILE = 24; // metres a mesh of it runs
const GAIN = 2; // as the terrain's (render/terrainMesh.ts)
const UV = 2; // metres to a texture unit, as the terrain's
const WITHIN = 0.45; // metres its cut before a way in goes on into the walls built along it (render/hillWorks.ts), so no step of the grid stands out before them
const DIP = 0.35; // how far under the land its edge runs on

const step = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The hill's height at (x, z) over the land `surface`: on its flanks its rise over the level its rooms stand on, at its foot over the land itself. */
export function hillHeight(h: Hill, x: number, z: number, surface: (x: number, z: number) => number): number {
  const r = riseAt(h, x, z);
  const land = surface(x, z);
  const own = step(0.3, 2.6, r);
  return land + (h.base - land) * own + (r > 0.02 ? r : -DIP);
}

/** What the rock of a realm's hills is: the stone of its props, leaned to its ground. */
const rockOf = (region: RegionDef): Rgb => mixRgb([0.5, 0.5, 0.49], scaleRgb(region.biome.tint as Rgb, 0.72), 0.5);

/** The hill's tiles, each with what the ground's material wants of it; sliced, a tile at a time. */
export function* hillTiles(h: Hill, region: RegionDef, surface: (x: number, z: number) => number): Generator<void, THREE.BufferGeometry[]> {
  const out: THREE.BufferGeometry[] = [];
  const turf = region.biome.tint as Rgb;
  const rock = rockOf(region);
  const per = TILE / CELL;
  const drawn = (i: number, j: number): boolean => { // the half-metre cell (i, j) of the whole field
    const [ci, cj] = [i >> 1, j >> 1];
    if (ci < 0 || cj < 0 || ci >= h.nx - 1 || cj >= h.nz - 1 || h.shut[cj * (h.nx - 1) + ci]) return false;
    if (h.mouths.some((m) => inCut(m, h.x0 + (i + 0.5) * CELL, h.z0 + (j + 0.5) * CELL, WITHIN))) return false;
    const k = cj * h.nx + ci;
    return h.rise[k] > 0 || h.rise[k + 1] > 0 || h.rise[k + h.nx] > 0 || h.rise[k + h.nx + 1] > 0;
  };
  for (let tj = 0; tj * TILE < h.nz - 1; tj++) {
    for (let ti = 0; ti * TILE < h.nx - 1; ti++) {
      const [i0, j0] = [ti * per, tj * per];
      let any = false;
      for (let j = 0; j < per && !any; j++) for (let i = 0; i < per && !any; i++) any = drawn(i0 + i, j0 + j);
      if (!any) continue;
      const w = per + 5; // two points past each side, for the slopes and the hollows
      const [x0, z0] = [h.x0 + i0 * CELL, h.z0 + j0 * CELL];
      const y = new Float32Array(w * w);
      for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) y[j * w + i] = hillHeight(h, x0 + (i - 2) * CELL, z0 + (j - 2) * CELL, surface);
      yield;
      const pos: number[] = [];
      const nor: number[] = [];
      const uv: number[] = [];
      const col: number[] = [];
      const splat: number[] = [];
      const index: number[] = [];
      const at = new Int32Array((per + 1) * (per + 1)).fill(-1);
      const point = (i: number, j: number): number => {
        const known = at[j * (per + 1) + i];
        if (known >= 0) return known;
        const [x, z] = [x0 + i * CELL, z0 + j * CELL];
        const k = (j + 2) * w + i + 2;
        const [gx, gz] = [(y[k + 1] - y[k - 1]) / (2 * CELL), (y[k + w] - y[k - w]) / (2 * CELL)];
        const steep = Math.hypot(gx, gz);
        const n = Math.hypot(1, steep);
        pos.push(x, y[k], z);
        nor.push(-gx / n, 1 / n, -gz / n);
        // laid along the slope: what its surface is longer than its plan, drawn back up the way the hill as a whole rises there
        const [sx, sz] = [smoothRise(h, x + 2, z) - smoothRise(h, x - 2, z), smoothRise(h, x, z + 2) - smoothRise(h, x, z - 2)];
        const s = Math.hypot(sx, sz);
        const r = Math.max(0, y[k] - h.base);
        const push = s > 0.01 ? (r * 0.72 * step(0.3, 2.2, s)) / s : 0;
        uv.push((x + sx * push) / UV, (z + sz * push) / UV);
        const lift = y[k] - (y[k + 2] + y[k - 2] + y[k + 2 * w] + y[k - 2 * w]) / 4; // over what is about it: a ledge's lip, or a hollow
        const bare = Math.min(1, step(0.9, 1.35, steep + (fbm(x * 0.35, z * 0.35, h.seed + 51, 2) - 0.5) * 0.9) * (0.3 + 0.9 * cragAt(h, x, z)) + 0.6 * step(1.5, 2.3, steep));
        const k0 = GAIN * (0.62 + 0.38 * fbm(x * 0.15, z * 0.15, 99, 2)) * (1 + Math.max(-0.38, Math.min(0.22, lift * 1.1))); // (the terrain's own tone)
        const c = mixRgb(turf, rock, bare);
        col.push(c[0] * k0, c[1] * k0, c[2] * k0);
        splat.push(bare);
        return (at[j * (per + 1) + i] = pos.length / 3 - 1);
      };
      for (let j = 0; j < per; j++) {
        for (let i = 0; i < per; i++) {
          if (!drawn(i0 + i, j0 + j)) continue;
          const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1)];
          // the diagonal along the hill's own fall, so a flank facing any way has the same facets
          if (Math.abs(pos[a * 3 + 1] - pos[d * 3 + 1]) < Math.abs(pos[b * 3 + 1] - pos[c * 3 + 1])) index.push(a, c, d, a, d, b);
          else index.push(a, c, b, b, c, d);
          for (const [di, dj, p, q] of [[1, 0, d, b], [-1, 0, a, c], [0, 1, c, d], [0, -1, b, a]] as const) {
            if (!drawn(i0 + i + di, j0 + j + dj)) riser(h, p, q, x0 + (i + 0.5 + di) * CELL, z0 + (j + 0.5 + dj) * CELL, { pos, nor, uv, col, splat, index }, [di, dj], rock);
          }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('aSplat', new THREE.Float32BufferAttribute(splat, 1));
      g.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(splat.length), 1));
      g.setIndex(index);
      g.computeBoundingSphere();
      out.push(g);
      yield;
    }
  }
  return out;
}

interface Points { pos: number[]; nor: number[]; uv: number[]; col: number[]; splat: number[]; index: number[] }

/** Where the hill is cut, its face: rock and earth down to the walls' top it lies on, or before a way in down into the ground behind the built sides. `(x, z)` is in the cell past the cut, `p` to `q` its upper edge as one looks at the cut. */
function riser(h: Hill, p: number, q: number, x: number, z: number, o: Points, [nx, nz]: readonly [number, number], c: Rgb): void {
  const [i, j] = [Math.floor(x - h.x0), Math.floor(z - h.z0)];
  const cut = h.mouths.some((m) => inCut(m, x, z, WITHIN));
  if (i < 0 || j < 0 || i >= h.nx - 1 || j >= h.nz - 1 || (!cut && !h.shut[j * (h.nx - 1) + i])) return; // the hill's foot: it runs on into the land
  const low = (k: number): number => {
    const [vx, y, vz] = [o.pos[k * 3], o.pos[k * 3 + 1], o.pos[k * 3 + 2]];
    const at = Math.round(vz - h.z0) * h.nx + Math.round(vx - h.x0);
    const need = h.need[at];
    if (cut) return Math.min(y - 0.02, need === -Infinity ? h.base - 0.4 : h.base + HILL.porch - 0.3); // (the brow's own edge ends on the porch's roof)
    if (need === -Infinity) return y - 0.6;
    if (h.roofed[at]) return Math.min(y - 0.1, h.base + need - HILL.cover - 0.02);
    const door = h.mouths.find((m) => { const w = beforeMouth(m, vx, vz); return Math.abs(w.a) < DUNGEON.door / 2 + 0.6 && Math.abs(w.o) < 2; });
    return Math.min(y - 0.1, Math.max(h.base + need - HILL.broken - 0.2, door ? door.level + DUNGEON.lintel + 0.1 : -Infinity)); // (behind an open room's broken walls, and not down into its doorway)
  };
  const base = o.pos.length / 3;
  for (const [k, y] of [[p, null], [q, null], [q, low(q)], [p, low(p)]] as const) {
    const [vx, vy, vz] = [o.pos[k * 3], y ?? o.pos[k * 3 + 1], o.pos[k * 3 + 2]];
    o.pos.push(vx, vy, vz);
    o.nor.push(nx, 0, nz);
    o.uv.push((nx ? vz : vx) / UV, vy / UV);
    const k0 = GAIN * (y === null ? 0.5 : 0.34);
    o.col.push(c[0] * k0, c[1] * k0, c[2] * k0);
    o.splat.push(1);
  }
  o.index.push(base, base + 3, base + 2, base, base + 2, base + 1);
}
