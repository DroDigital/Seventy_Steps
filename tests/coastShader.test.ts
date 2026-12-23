import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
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
  it('has the program of every realm\'s coast in the scene from the start, unseen, where the rest are compiled behind the veil', () => {
    const { scene } = createWorldScene();
    const ready = new Set(materialsOf(scene).map(program));
    const seen = new Map<string, string>();
    for (const r of REGIONS) {
      if (LANDLESS.has(r.id)) continue;
      const q = regionRect(r);
      const [mx, mz] = [chunkOf((q.x0 + q.x1) / 2), chunkOf((q.z0 + q.z1) / 2)];
      for (const [cx, cz] of [[chunkOf(q.x0) - 1, mz], [chunkOf(q.x1), mz], [mx, chunkOf(q.z0) - 1], [mx, chunkOf(q.z1)]] as const) {
        const job = terrainJob(cx, cz, (m) => m && materialsOf(m).forEach((x) => 'LAID_GROUND' in ((x as THREE.ShaderMaterial).defines ?? {}) && seen.set(program(x), `${r.id} ${cx},${cz}`)));
        while (!job.next().done);
      }
    }
    expect(seen.size, 'programs the coasts are drawn with').toBeGreaterThan(0);
    for (const [p, where] of seen) expect(ready.has(p), `${where}: ${p}`).toBe(true);
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && materialsOf(o).some((m) => 'LAID_GROUND' in ((m as THREE.ShaderMaterial).defines ?? {}))) expect([o.visible, o.position.y < -WORLD.chunk], 'nothing of it is drawn, nor read by the near field').toEqual([false, true]);
    });
  });
});
