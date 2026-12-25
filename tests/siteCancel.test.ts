/**
 * A dungeon whose building is cut short leaves nothing behind (2026-12-25, a review's finding: riding on before one stood left its boss
 * hall's roof on the list walked every frame, and its water on the one the mist and the mirror ask, for the rest of the session). It is
 * built a step at a time and cancelled where it has got to as its chunks go (render/worldScene.ts, core/slicer.ts): so what is told of it
 * anywhere is told as it is handed over whole, and let go as its meshes are.
 */

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createSlicer } from '../src/core/slicer';
import { dungeonJob } from '../src/render/siteMeshes';
import { roofsStanding } from '../src/render/vaults/vaultView';
import { allSheets } from '../src/render/waterSheets';
import { worldLayout } from '../src/world/placements';

const told = (): { roofs: number; waters: number } => ({ roofs: roofsStanding(), waters: allSheets().length });
const dungeon = (id: string) => worldLayout().dungeons.find((d) => d.layout.def.id === id)!;

describe('a dungeon cut short in its building', () => {
  it.each([
    ['sculptor_studio', { roofs: 1, waters: 4 }],
    ['swamp_tomb', { roofs: 1, waters: 9 }],
    ['red_hook_vaults', { roofs: 1, waters: 1 }],
    ['risen_rlyeh', { roofs: 0, waters: 1 }],
    ['rue_dauseil', { roofs: 1, waters: 0 }],
  ] as const)('%s: nothing of it is told before it stands, all of it then, and none once it is gone', (id, whole) => {
    const before = told();
    const scene = new THREE.Scene();
    let stands = false;
    let steps = 0;
    for (const _ of dungeonJob(dungeon(id), (meshes) => (meshes.forEach((m) => scene.add(m)), (stands = true)))) {
      steps++;
      if (!stands) expect(told(), `cut short after step ${steps}`).toEqual(before);
    }
    expect(steps).toBeGreaterThan(50);
    expect(told()).toEqual({ roofs: before.roofs + whole.roofs, waters: before.waters + whole.waters });
    for (const m of [...scene.children] as THREE.Mesh[]) { // (as the world's scene lets go of a site)
      scene.remove(m);
      m.geometry.dispose();
    }
    expect(told()).toEqual(before);
  }, 60_000);

  it('cancelled as the world does it, at its last step but one', () => {
    const before = told();
    const steps = [...dungeonJob(dungeon('sculptor_studio'), () => undefined)].length;
    const whole = told(); // (that one was never put in a scene: it is what is told from here on)
    const slicer = createSlicer(() => 0);
    const job = dungeonJob(dungeon('sculptor_studio'), () => expect.unreachable('it was cancelled'));
    slicer.add(-1, job);
    for (let k = 1; k < steps; k++) job.next();
    slicer.cancel(-1);
    slicer.run(1);
    expect(slicer.pending).toBe(0);
    expect(told()).toEqual(whole);
    expect(whole.roofs).toBe(before.roofs + 1);
  }, 60_000);
});
