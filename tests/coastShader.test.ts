import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { terrainJob } from '../src/render/terrainMesh';
import { createWorldScene } from '../src/render/worldScene';
import { chunkOf, regionRect } from '../src/world/worldMap';

/** What decides a world material's program: its defines (its textures and its numbers are uniforms). */
const program = (m: THREE.Material): string => JSON.stringify(Object.entries((m as THREE.ShaderMaterial).defines ?? {}).sort());
const materialsOf = (o: THREE.Object3D): THREE.Material[] => {
  const out: THREE.Material[] = [];
  o.traverse((x) => out.push(...[(x as THREE.Mesh).material ?? []].flat()));
  return out;
};

describe('the coast\'s ground is drawn by a shader made before the game is shown (render/worldScene.ts)', () => {
  const scene = (() => { let made: THREE.Scene | undefined; return () => (made ??= createWorldScene().scene); })();
  const [ready, laid] = [new Set<string>(), new Set<string>()];
  beforeAll(() => { for (const m of materialsOf(scene())) ready.add(program(m)); });

  // (2026-12-23: a case for each realm: its grounds are painted as they are first laid, here with no worker to do it)
  it.each(REGIONS.filter((r) => !LANDLESS.has(r.id)).map((r) => r.id))('has the program of the coast of %s in the scene from the start, unseen, where the rest are compiled behind the veil', (id) => {
    const q = regionRect(REGIONS.find((r) => r.id === id)!);
    const [mx, mz] = [chunkOf((q.x0 + q.x1) / 2), chunkOf((q.z0 + q.z1) / 2)];
    const seen = new Map<string, string>();
    for (const [cx, cz] of [[chunkOf(q.x0) - 1, mz], [chunkOf(q.x1), mz], [mx, chunkOf(q.z0) - 1], [mx, chunkOf(q.z1)]] as const) {
      const job = terrainJob(cx, cz, (m) => m && materialsOf(m).forEach((x) => 'LAID_GROUND' in ((x as THREE.ShaderMaterial).defines ?? {}) && seen.set(program(x), `${cx},${cz}`)));
      while (!job.next().done);
    }
    for (const [p, where] of seen) { laid.add(p); expect(ready.has(p), `${where}: ${p}`).toBe(true); }
  });

  // 2026-12-23: a land of snow has shaders of its own too (render/shaders/snow.ts), and walking over its border must not wait for one
  it.each(REGIONS.filter((r) => r.biome.texture === 'snow').map((r) => r.id))('has every program the snow of %s is drawn with, within it and along its borders', (id) => {
    const q = regionRect(REGIONS.find((r) => r.id === id)!);
    const [x0, x1, z0, z1] = [chunkOf(q.x0), chunkOf(q.x1 - 1), chunkOf(q.z0), chunkOf(q.z1 - 1)];
    const seen = new Map<string, string>();
    for (const [cx, cz] of [[x0 + 2, z0 + 2], [x0, z0 + 2], [x0 - 1, z0 + 2], [x1, z0 + 2], [x1 + 1, z0 + 2], [x0 + 2, z0], [x0 + 2, z0 - 1], [x0 + 2, z1], [x0 + 2, z1 + 1], [x0, z0], [x0 - 1, z0 - 1], [x1 + 1, z1 + 1]] as const) {
      const job = terrainJob(cx, cz, (m) => m && materialsOf(m).forEach((x) => 'SNOW' in ((x as THREE.ShaderMaterial).defines ?? {}) && seen.set(program(x), `${cx},${cz}`)));
      while (!job.next().done);
    }
    expect(seen.size).toBeGreaterThan(0);
    for (const [p, where] of seen) expect(ready.has(p), `${where}: ${p}`).toBe(true);
  });

  // 2026-12-28: three.js makes another program for points with no normal, so a face that had its places alone asked for one that no coast is drawn with
  it('and asks for them with points that lie as the land\'s do', () => {
    const lie = (g: THREE.BufferGeometry): string => [g.index?.array.constructor.name, ...Object.keys(g.attributes).sort().map((k) => `${k} ${g.attributes[k]!.array.constructor.name} ${g.attributes[k]!.itemSize}`)].join(', ');
    const drawn: THREE.Mesh[] = [];
    for (const [cx, cz] of [[0, 0], ...REGIONS.filter((r) => !LANDLESS.has(r.id)).slice(0, 1).map((r) => [chunkOf(regionRect(r).x0) - 1, chunkOf((regionRect(r).z0 + regionRect(r).z1) / 2)])] as [number, number][]) {
      const job = terrainJob(cx, cz, (m) => m && drawn.push(m));
      while (!job.next().done);
    }
    expect(drawn.length).toBeGreaterThan(0);
    const ahead: THREE.Mesh[] = [];
    scene().traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.visible && o.position.y < -WORLD.chunk) ahead.push(o as THREE.Mesh); });
    expect(ahead.length).toBeGreaterThan(0);
    for (const m of ahead) expect(lie(m.geometry)).toBe(lie(drawn[0]!.geometry));
  });

  it('and there are such programs, of which nothing is drawn, nor read by the near field', () => {
    expect(laid.size, 'programs the coasts are drawn with').toBeGreaterThan(0);
    scene().traverse((o) => {
      if ((o as THREE.Mesh).isMesh && materialsOf(o).some((m) => 'LAID_GROUND' in ((m as THREE.ShaderMaterial).defines ?? {}))) expect([o.visible, o.position.y < -WORLD.chunk]).toEqual([false, true]);
    });
  });
});
