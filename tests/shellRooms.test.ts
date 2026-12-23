/** A house's roofs, attics and facings are its outside: none of it shows in its rooms (2026-12-22: the lower rooms' roofs stood up to a metre out of the wall of the next, taller room, and their attic walls lay in that wall's own face). */
import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { enters, type CutBox } from '../src/render/cutAway';
import { dungeonShell } from '../src/render/dungeonShell';
import { hillTiles } from '../src/render/hillMesh';
import { hillWorks } from '../src/render/hillWorks';
import { getRegion } from '../src/data/regions';
import { DUNGEON } from '../src/data/tuning';
import { floorRange } from '../src/world/dungeonKit';
import { hillOf } from '../src/world/moundHill';
import { worldLayout, type Dungeon } from '../src/world/placements';
import { surface } from '../src/world/terrain';

/** What a dungeon wears outside: a house's roofs and facings, and the hill over its mound rooms with what is built at its ways in and on its crest. */
function* outside({ layout, parts }: Dungeon): Generator<{ texture: string; geo: THREE.BufferGeometry }, void> {
  for (const s of dungeonShell(layout, parts)) if (!s.within) yield s;
  const [hill, region] = [hillOf(layout), getRegion(layout.region)];
  if (!hill || !region) return;
  const tiles = hillTiles(hill, region, surface);
  let step = tiles.next();
  while (!step.done) step = tiles.next();
  for (const geo of step.value) yield { texture: 'the hill', geo };
  for (const [mat, geos] of hillWorks(layout, hill).groups) for (const geo of geos) yield { texture: `the works, ${mat}`, geo };
}

describe('what a dungeon wears outside', () => {
  it.each(worldLayout().dungeons.map((d) => [d.layout.def.id, d] as const))('%s: none of it stands in a room or in the face of a wall within', (_, d) => {
    const rooms = d.layout.rooms.map((r) => {
      const half = r.half - DUNGEON.wall / 2 + 0.02; // (and 2 cm into the wall: what lies in its face is seen as it is)
      const [lo, hi] = floorRange(r);
      return { id: r.def.id, box: { min: [r.x - half, lo - 0.01, r.z - half], max: [r.x + half, hi + DUNGEON.height, r.z + half] } as CutBox };
    });
    const bad = new Map<string, number>();
    for (const s of outside(d)) {
      const g = s.geo.index ? s.geo.toNonIndexed() : s.geo;
      const p = g.getAttribute('position');
      for (let t = 0; t < p.count; t += 3) {
        const tri = [0, 1, 2].map((k) => [p.getX(t + k), p.getY(t + k), p.getZ(t + k)]);
        for (const { id, box } of rooms) if (enters(tri, box)) bad.set(`${id} ${s.texture}`, (bad.get(`${id} ${s.texture}`) ?? 0) + 1);
      }
    }
    expect([...bad]).toEqual([]);
  });
});
