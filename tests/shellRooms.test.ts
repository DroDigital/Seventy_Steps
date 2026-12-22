/** A house's roofs, attics and facings are its outside: none of it shows in its rooms (2026-12-22: the lower rooms' roofs stood up to a metre out of the wall of the next, taller room, and their attic walls lay in that wall's own face). */
import { describe, expect, it } from 'vitest';
import type { Rgb } from '../src/render/palette';
import { enters, type CutBox } from '../src/render/cutAway';
import { dungeonShell } from '../src/render/dungeonShell';
import { DUNGEON } from '../src/data/tuning';
import { floorRange } from '../src/world/dungeonKit';
import { worldLayout } from '../src/world/placements';

const GREY: Rgb = [0.5, 0.5, 0.5];

describe('what a house wears outside', () => {
  it.each(worldLayout().dungeons.map((d) => [d.layout.def.id, d] as const))('%s: none of it stands in a room or in the face of a wall within', (_, d) => {
    const rooms = d.layout.rooms.map((r) => {
      const half = r.half - DUNGEON.wall / 2 + 0.02; // (and 2 cm into the wall: what lies in its face is seen as it is)
      const [lo, hi] = floorRange(r);
      return { id: r.def.id, box: { min: [r.x - half, lo - 0.01, r.z - half], max: [r.x + half, hi + DUNGEON.height, r.z + half] } as CutBox };
    });
    const bad = new Map<string, number>();
    for (const s of dungeonShell(d.layout, d.parts, () => GREY)) {
      if (s.within) continue;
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
