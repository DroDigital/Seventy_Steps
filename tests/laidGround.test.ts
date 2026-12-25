import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { terrainJob } from '../src/render/terrainMesh';
import { monumentGrounds, monumentsOf } from '../src/world/monumentPlan';
import { sceneGrounds, scenesOf } from '../src/world/scenePlan';
import { inDungeon, surface } from '../src/world/terrain';
import { landChunk, regionOfChunk } from '../src/world/worldMap';

/**
 * The ground a monument or a secret's scene lays (render/terrainMesh.ts: its cells are drawn apart, in its own texture) leaves no hole in the land: every
 * metre of it above the sea is drawn, on the land's chunks and on the coast's past their border (2026-12-25: a coast's were set apart and never drawn).
 */
const s = WORLD.chunk;

/** The chunks a floor of the realm's reaches, by their corner. */
function floored(region: string): [number, number][] {
  const found = new Map<string, [number, number]>();
  for (const at of [...monumentsOf(region), ...scenesOf(region)]) {
    if (!at.ground) continue;
    const reach = at.paved + (at.ground.reach ?? 10);
    for (let cx = Math.floor((at.x - reach) / s); cx <= Math.floor((at.x + reach) / s); cx++) {
      for (let cz = Math.floor((at.z - reach) / s); cz <= Math.floor((at.z + reach) / s); cz++) if (landChunk(cx, cz)) found.set(`${cx},${cz}`, [cx, cz]);
    }
  }
  return [...found.values()];
}

/** The middles of the chunk's cells that lie above the sea and under no face drawn of it. */
function holes(cx: number, cz: number): string[] {
  const drawn = new Uint8Array(s * s);
  const mark = (m: THREE.Mesh): void => {
    const [pos, index] = [m.geometry.attributes.position!, m.geometry.index!];
    for (let k = 0; k < index.count; k += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => [pos.getX(index.getX(k + q)) - cx * s, pos.getZ(index.getX(k + q)) - cz * s] as const) as [readonly [number, number], readonly [number, number], readonly [number, number]];
      const side = (p: readonly [number, number], q: readonly [number, number], x: number, z: number): number => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]);
      const [i0, i1] = [Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), Math.min(s - 1, Math.floor(Math.max(a[0], b[0], c[0])))];
      const [j0, j1] = [Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), Math.min(s - 1, Math.floor(Math.max(a[1], b[1], c[1])))];
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          const [x, z] = [i + 0.45, j + 0.4];
          const t = [side(a, b, x, z), side(b, c, x, z), side(c, a, x, z)];
          if (t.every((v) => v <= 1e-6) || t.every((v) => v >= -1e-6)) drawn[j * s + i] = 1;
        }
      }
    }
  };
  const job = terrainJob(cx, cz, (m) => m && mark(m));
  while (!job.next().done);
  const out: string[] = [];
  for (let j = 0; j < s; j++) {
    for (let i = 0; i < s; i++) {
      const [x, z] = [cx * s + i + 0.45, cz * s + j + 0.4];
      if (!drawn[j * s + i] && surface(x, z) > WORLD.seaLevel && !inDungeon(cx * s + i + 0.5, cz * s + j + 0.5)) out.push(`${Math.round(x)}, ${Math.round(z)}`);
    }
  }
  return out;
}

describe('the ground a monument or a scene lays', () => {
  it.each(REGIONS.map((r) => r.id))('%s: no hole in the land under it', (region) => {
    const middle = (c: number): number => (c + 0.5) * s;
    const bad = floored(region).flatMap(([cx, cz]) => {
      const gone = holes(cx, cz);
      const coast = regionOfChunk(cx, cz) ? 'land' : 'coast';
      return gone.length ? [`${coast} ${cx}, ${cz}: ${gone.length} m² not drawn, as at ${gone[0]} (${monumentGrounds(middle(cx), middle(cz), s * 0.71).length} monuments, ${sceneGrounds(middle(cx), middle(cz), s * 0.71).length} scenes)`] : [];
    });
    expect(bad).toEqual([]);
  });
});
