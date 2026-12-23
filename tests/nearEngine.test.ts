import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import type { DisplaceSource } from '../src/render/displaceMesh';
import { createNearEngine, type NearEngine, type NearEngineTuning, type NearLook, type NearMesh, type NearPicture } from '../src/render/nearEngine';

// 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): what the near field works out off the frame (render/nearEngine.ts).

const D: NearEngineTuning = SURFACE_RELIEF.displace;
const RADIUS = SURFACE_RELIEF.displace.radius;
const never = (): boolean => false;
const once = (): boolean => true;

/** A wall 3 m high and `long` metres along x in `parts` faces, facing +z, its middle at (x, 0, z). */
function wall(key: number, x: number, z: number, long = 6, parts = 1): { kind: 'mesh'; mesh: NearMesh; src: DisplaceSource } {
  const g = new THREE.PlaneGeometry(long, 3, parts).translate(x, 0, z);
  return {
    kind: 'mesh',
    mesh: { key, slot: key, material: 0, share: 1, twoSided: false, ball: [x, 0, z, Math.hypot(long / 2, 1.5)] },
    src: { position: g.attributes.position.array, normal: g.attributes.normal.array, uv: g.attributes.uv.array, index: g.index!.array },
  };
}

const look = (n: number, eye: [number, number, number], reach = RADIUS, coarse = 1): { kind: 'look'; look: NearLook } => ({ kind: 'look', look: { n, eye, reach, coarse, cone: null } });

/** Every picture until nothing is left to do. */
function rest(e: NearEngine, late = never): NearPicture[] {
  const out: NearPicture[] = [];
  for (let i = 0; i < 10000; i++) {
    const p = e.step(late);
    if (p) out.push(p);
    else if (e.resting) return out;
  }
  throw new Error('the engine never came to rest');
}

const cellsOf = (p: NearPicture): number => p.draws.reduce((n, d) => n + d.cells.length / 2, 0);

describe('the near field\'s engine', () => {
  it('makes ready the nearest mesh first, and hands over a picture as soon as one is whole in itself', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 0]));
    e.told(wall(1, 0, -9));
    e.told(wall(2, 0, -2));
    const pictures = rest(e, once);
    const first = pictures.find((p) => p.meshes.length > 0)!;
    expect(first.meshes.map((m) => m.key)).toEqual([2]);
    const last = pictures.at(-1)!;
    expect(last.meshes.map((m) => m.key)).toEqual([2, 1]);
    expect(last.whole).toBe(true);
    expect(last.reach).toBe(RADIUS);
    for (const p of pictures) expect(cellsOf(p)).toBe(p.stats.patches);
  });

  it('comes in to where every mesh is cut as the eye runs ahead of it, and out again once they are', () => {
    const e = createNearEngine(D);
    e.told(look(1, [-15, 0, 2]));
    e.told(wall(1, 0, 0, 60));
    expect(rest(e).at(-1)!.reach).toBe(RADIUS);
    e.told(look(2, [-15 + D.ahead - 0.1, 0, 2])); // within what was cut ahead: whole at once
    expect(rest(e)[0].reach).toBe(RADIUS);
    e.told(look(3, [-15 + D.ahead * 2 + 1, 0, 2]));
    const pictures = rest(e);
    expect(pictures[0].reach).toBeLessThan(RADIUS);
    expect(pictures[0].reach).toBeGreaterThan(RADIUS * D.lag);
    expect(pictures[0].whole).toBe(false);
    expect(pictures.at(-1)!.reach).toBe(RADIUS);
    expect(pictures.at(-1)!.whole).toBe(true);
    e.told(look(4, [25, 0, 2])); // far past it all: the mesh left out, drawn flat, until it is cut there
    const jump = rest(e);
    expect(jump[0].meshes).toEqual([]);
    expect(jump.at(-1)!.meshes.map((m) => m.key)).toEqual([1]);
  });

  it('draws nothing of a mesh it is told to forget, and gives its rows back only once no picture draws them', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 0]));
    e.told(wall(1, 0, -2));
    e.told(wall(2, 0, 2));
    const both = rest(e).at(-1)!;
    const free = e.table.free.length;
    const blocks = new Set(both.draws.flatMap((d) => Array.from(d.cells).filter((_, i) => i % 2 === 0)));
    e.told({ kind: 'forget', key: 1 });
    e.table.dirty.clear();
    const p = e.step(never)!; // (handed over: until it is on show the last one still reads the rows)
    expect(p.meshes.map((m) => m.key)).toEqual([2]);
    expect(p.forgotten).toBe(1);
    expect(e.table.free.length).toBe(free);
    expect([...e.table.dirty]).toEqual([]);
    for (const d of p.draws) for (let i = 0; i < d.cells.length; i += 2) expect(blocks.has(d.cells[i])).toBe(true); // (what is left is drawn from where it was)
    e.step(never);
    expect(e.table.free.length).toBeGreaterThan(free);
  });

  it('draws as far as it could cut when the table is full, and lets a far mesh\'s rows go for a near one', () => {
    const e = createNearEngine({ ...D, rows: 2 }); // (one row but the owners')
    e.told(look(1, [0, 0, 1]));
    e.told(wall(1, 0, 0, 60, 30));
    const full = rest(e).at(-1)!;
    expect(full.stats.rows).toBe(1);
    expect(full.reach).toBeLessThan(RADIUS);
    expect(full.reach).toBeGreaterThanOrEqual(RADIUS * D.lag);
    expect(full.whole).toBe(false);
    // a mesh cut ahead of the eye, that no picture draws yet, gives way to one before it
    const f = createNearEngine({ ...D, rows: 2 });
    f.told(look(1, [0, 0, 0]));
    f.told(wall(1, 0, -11.5, 12));
    rest(f);
    expect(f.table.free.length).toBe(0);
    f.told(wall(2, 0, -1));
    const near = rest(f).at(-1)!;
    expect(near.meshes.map((m) => m.key)).toEqual([2]);
    expect(near.whole).toBe(true);
  });

  it('reaches less far by coarser grids where the picture is small, and out again when it is not', () => {
    const e = createNearEngine(D);
    e.told(wall(1, 0, 0, 40, 20));
    e.told(look(1, [0, 0, 2], RADIUS / 2, 2));
    const small = rest(e).at(-1)!;
    e.told(look(2, [0, 0, 2]));
    const pictures = rest(e);
    const full = pictures.at(-1)!;
    expect([small.reach, small.whole, full.reach, full.whole]).toEqual([RADIUS / 2, true, RADIUS, true]);
    expect(small.stats.patches).toBeLessThan(full.stats.patches);
    expect(small.stats.triangles / small.stats.patches).toBeLessThan(0.8 * (full.stats.triangles / full.stats.patches)); // (within two metres and a half both are as fine as a texel)
  });

  it('leaves out what the eye stands behind, unless both its sides are drawn', () => {
    const cone: NearLook['cone'] = { apex: [0, 0, -4], axis: [0, 0, 1], half: 1.2 };
    for (const twoSided of [false, true]) {
      const e = createNearEngine(D);
      const w = wall(1, 0, 0);
      e.told({ ...w, mesh: { ...w.mesh, twoSided } });
      e.told({ kind: 'look', look: { n: 1, eye: [0, 0, -3], reach: RADIUS, coarse: 1, cone } });
      expect(rest(e).at(-1)!.stats.patches > 0).toBe(twoSided);
    }
  });
});
