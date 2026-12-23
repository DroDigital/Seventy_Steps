/** The thresholds of the dungeons' doorways (2026-12-22, reported: "the transition between floors looks bad"; render/doorSills.ts). */
import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { DUNGEON } from '../src/data/tuning';
import { doorSill, floorTop, SILL, sillLook } from '../src/render/doorSills';
import { SITE_SEED } from '../src/render/siteMaterials';
import { PATTERN_SHIFT } from '../src/render/textures';
import { boardsOf, half } from '../src/render/trueUv';
import { kitOfRoom } from '../src/world/dungeonKit';
import { worldLayout } from '../src/world/placements';
import { DIRS } from '../src/world/worldMap';

const GREY = [0.5, 0.5, 0.5] as const;
const DOORS = worldLayout().dungeons.flatMap((d) => d.layout.doors.map((o) => {
  const n = DIRS[o.side];
  const tops = [-1, 1].map((s) => floorTop(d.parts, o.x + n.x * s * 0.25, o.z + n.z * s * 0.25, o.level) - o.level) as [number, number];
  const kits = [kitOfRoom(d.layout, o.a), o.b && kitOfRoom(d.layout, o.b)] as const;
  return { name: `${d.layout.def.id}: ${o.a.def.id} to ${o.b?.def.id ?? 'the open'}`, d, o, n, tops, kits, sills: doorSill(o, kits, [GREY, o.b && GREY], tops, d.layout.origin) };
}));

/** A sill's points in its doorway's frame: along the wall, up from its floor, through the wall. */
const points = ({ o, n }: (typeof DOORS)[number], g: THREE.BufferGeometry): [number, number, number][] => {
  const p = g.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => {
    const [dx, dz] = [p.getX(i) - o.x, p.getZ(i) - o.z];
    return [dx * n.z - dz * n.x, p.getY(i) - o.level, dx * n.x + dz * n.z];
  });
};

describe('the thresholds of the doorways', () => {
  it('lie in every doorway, but where a flight runs on through the wall', () => {
    expect(DOORS.length).toBeGreaterThan(350);
    const bare = DOORS.filter((q) => !q.sills.length);
    expect(bare.filter((q) => q.tops.some((t) => Math.abs(t) < 0.03)).map((q) => q.name)).toEqual([]);
    expect(bare.length).toBeLessThan(DOORS.length * 0.1);
  });

  it('run from jamb to jamb over the seam of the two floors', () => {
    for (const q of DOORS) {
      if (!q.sills.length) continue;
      const all = q.sills.flatMap((s) => points(q, s.geo));
      expect(Math.min(...all.map((p) => p[0])), q.name).toBeLessThan(-DUNGEON.door / 2);
      expect(Math.max(...all.map((p) => p[0])), q.name).toBeGreaterThan(DUNGEON.door / 2);
      const [z0, z1] = [Math.min(...all.map((p) => p[2])), Math.max(...all.map((p) => p[2]))];
      if (Math.abs(q.tops[0]) < 0.03) expect(z0, q.name).toBeLessThan(-0.15); // over the floor of a level side...
      if (Math.abs(q.tops[1]) < 0.03) expect(z1, q.name).toBeGreaterThan(0.15);
    }
  });

  it("keep within the wall's thickness, so a sealed doorway shows nothing of one", () => {
    for (const q of DOORS) for (const s of q.sills) for (const p of points(q, s.geo)) {
      expect(Math.abs(p[2]), q.name).toBeLessThan(DUNGEON.wall / 2);
      expect(Math.abs(p[0]), q.name).toBeLessThan(DUNGEON.door / 2 + 0.05);
    }
  });

  it('stand proud of the floor by less than a foot is stopped by, and go down into it', () => {
    for (const q of DOORS) for (const s of q.sills) {
      const ys = points(q, s.geo).map((p) => p[1]);
      expect(Math.max(...ys), q.name).toBeGreaterThan(0.012);
      expect(Math.max(...ys), q.name).toBeLessThan(0.05);
      expect(Math.min(...ys), q.name).toBeLessThan(0.006);
    }
  });

  it('end in a nosing over a step down, its face carried down before the step', () => {
    const over = DOORS.filter((q) => q.sills.length && q.tops.some((t) => t < -0.03));
    expect(over.length).toBeGreaterThan(20);
    for (const q of over) {
      const side = q.tops[1] < -0.03 ? 1 : -1;
      const edge = q.sills.flatMap((s) => points(q, s.geo)).filter((p) => p[2] * side > 0);
      expect(Math.max(...edge.map((p) => p[2] * side)), q.name).toBeLessThan(SILL.nosing + 0.01);
    }
  });

  it('are each one stone or one board: no joint of the flags or the planks they are painted with crosses them', () => {
    const boards = boardsOf(SITE_SEED).filter(half); // (half a tile long: the texture's second copy, laid half a tile along, ends its planks where these end)
    expect(boards.length).toBeGreaterThan(3);
    expect(PATTERN_SHIFT.wood).toEqual([0, 1 / 2]);
    for (const q of DOORS) for (const s of q.sills) {
      expect(s.group, q.name).not.toBe('slab+'); // (2026-12-23: a dressed stone wore a piece of a whole floor of flags)
      if (s.group !== 'wood+') continue;
      const uv = s.geo.getAttribute('uv');
      const [us, vs] = [0, 1].map((c) => Array.from({ length: uv.count }, (_, i) => (c ? uv.getY(i) : uv.getX(i)))) as [number[], number[]];
      const within = boards.some((b) => Math.max(...vs) <= b.v + b.h / 2 + 1e-6 && Math.min(...vs) >= b.v - b.h / 2 - 1e-6 && us.filter((u) => Math.abs(u - b.u) <= b.w / 2 + 0.06).length === us.length); // (its sides turn down past the edge)
      expect(within, q.name).toBe(true);
    }
  });

  it('are of the two rooms: boards in a house, earth where both floors are earth, stone between', () => {
    const look = (name: string): string => { const q = DOORS.find((d) => d.name === name)!; return sillLook(...q.kits); };
    expect(look('library: foyer to reading')).toBe('saddle');
    expect(look('library: periodicals to descent')).toBe('stone');
    expect(look('shunned_cellar: doorway to parlour')).toBe('rough');
  });
});
