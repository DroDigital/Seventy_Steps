import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { terrainJob } from '../src/render/terrainMesh';
import { strandAt } from '../src/world/terrain';
import { landChunk, regionOfChunk, regionRect } from '../src/world/worldMap';

/**
 * The land's edge as it is drawn (2026-12-22): the terrain's metre cells and the cliffs' finer facets, with the turf that hangs over a brink and the beds the
 * rock is cut at, laid side by side with no crack between them, nothing drawn twice, and none of it seen from behind.
 */
type P = readonly [number, number, number];
const s = WORLD.chunk;
const key = (p: P): string => p.map((v) => Math.round(v * 1000)).join(',');

/** Every face drawn of a chunk's ground, its corners in the order it is seen from. */
function faces(cx: number, cz: number): (readonly [P, P, P])[] {
  const all: (readonly [P, P, P])[] = [];
  const meshes: THREE.Mesh[] = [];
  const job = terrainJob(cx, cz, (m) => m && meshes.push(m));
  while (!job.next().done);
  for (const m of meshes) {
    const [pos, index] = [m.geometry.attributes.position, m.geometry.index!];
    const at = (i: number): P => [pos.getX(index.getX(i)), pos.getY(index.getX(i)), pos.getZ(index.getX(i))];
    for (let i = 0; i < index.count; i += 3) all.push([at(i), at(i + 1), at(i + 2)]);
  }
  return all;
}

/** Coast chunks of a realm, the ones with the most of their ground on a cliff's face first. */
function coastChunks(region: string): [number, number][] {
  const rc = regionRect(REGIONS.find((r) => r.id === region)!);
  const list: { c: [number, number]; cliff: number }[] = [];
  for (let cx = Math.floor(rc.x0 / s) - 1; cx <= rc.x1 / s; cx++) {
    for (let cz = Math.floor(rc.z0 / s) - 1; cz <= rc.z1 / s; cz++) {
      const of = landChunk(cx, cz);
      if (regionOfChunk(cx, cz) || !of || regionOfChunk(...of)?.id !== region) continue;
      let cliff = 0;
      for (let i = 2; i < s; i += 4) for (let j = 2; j < s; j += 4) if (strandAt(cx * s + i, cz * s + j)?.face) cliff++;
      list.push({ c: [cx, cz], cliff });
    }
  }
  return list.sort((a, b) => b.cliff - a.cliff).map((l) => l.c);
}

describe("the land's edge, drawn", () => {
  it.each(REGIONS.map((r) => r.id))('%s: no crack in it, and nothing laid twice', (region) => {
    const [cx, cz] = coastChunks(region)[0]!;
    const near = [[cx, cz], [cx + 1, cz], [cx, cz + 1], landChunk(cx, cz)!]; // with two beside it and the land it is the edge of, for the seams between them
    const has = (x: number, z: number): boolean => near.some((c) => c[0] === x && c[1] === z);
    /** Whether an edge lies on the outline of the chunks looked at: what is past it is not drawn here. */
    const outer = (a: P, b: P): boolean => ([0, 2] as const).some((u) => {
      if (a[u] !== b[u] || a[u] % s) return false;
      const [c, d] = [a[u] / s, Math.floor((a[2 - u]! + b[2 - u]!) / 2 / s)];
      return !(u ? has(d, c - 1) && has(d, c) : has(c - 1, d) && has(c, d));
    });
    const edges = new Map<string, { a: P; b: P; n: number }>();
    let [area, back] = [0, 0];
    for (const [a, b, c] of [...new Map(near.map((n) => [n.join(), n])).values()].flatMap(([x, z]) => faces(x!, z!))) {
      const up = ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2; // its area seen from above: less than nothing where it is seen from under
      area += up;
      if (up < -0.05) back++; // (the rock goes in under the turf's lip by a hand's breadth)
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
        const [kp, kq] = [key(p), key(q)];
        if (kp === kq) continue;
        const [k, d] = kp < kq ? [`${kp} to ${kq}`, 1] : [`${kq} to ${kp}`, -1];
        const e = edges.get(k) ?? { a: p, b: q, n: 0 };
        e.n += d;
        edges.set(k, e);
      }
    }
    expect(back).toBe(0);
    expect(area).toBeGreaterThan(s * s);
    // an edge walked one way by the face on one side of it is walked the other way by the face on its other side; one left over is the end of the ground
    const deep = WORLD.seaLevel - 0.9;
    const cracks = [...edges].filter(([, e]) => e.n !== 0 && !(e.a[1] < deep && e.b[1] < deep) && !outer(e.a, e.b));
    expect(cracks.map(([k]) => k).slice(0, 6)).toEqual([]);
  });
});
