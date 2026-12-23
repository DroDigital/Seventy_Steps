/** Fires in the colour their tales give them, and fires in a thing that moves (2026-12-23). */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { getRegion } from '../src/data/regions';
import { loadModels } from '../src/render/modelKit';
import { movedPoint, type Move } from '../src/render/motion';
import { propJob } from '../src/render/propMeshes';
import { createWorldLights, type LightSpot } from '../src/render/worldLights';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';

const BURN = new Set(['fire', 'torch', 'lamp']);

/** The lights a court's things give, and the meshes. */
function court(boss: string, pick: (p: Prop) => boolean = () => true): { lights: LightSpot[]; meshes: THREE.Mesh[] } {
  const a = worldLayout().arenas.find((x) => x.bosses[0] === boss)!;
  const out = { lights: [] as LightSpot[], meshes: [] as THREE.Mesh[] };
  for (const _ of propJob(a.decor.filter(pick), getRegion(a.region)!, (meshes, lights) => { [out.meshes, out.lights] = [meshes, lights]; })) void _;
  out.lights = out.lights.filter((l) => BURN.has(l.kind));
  return out;
}

describe('fires in the colour their tales give them', () => {
  beforeAll(async () => void (await loadModels()));

  it('the flame the beings of Ib kindled is green wherever it burns in their court', () => {
    const { lights } = court('bokrug');
    expect(lights.length).toBeGreaterThan(8);
    expect(lights.map((l) => l.hue)).toEqual(lights.map(() => 'sickly'));
  });

  it("Nug's lap burns blue, as K'n-yan's light is, and Yeb's red", () => {
    const { lights } = court('nug', (p) => p.set?.id === 'nug_twin');
    expect(lights.map((l) => l.hue ?? 'warm').sort()).toEqual(['cold', 'warm']);
  });
});

describe('a fire in a thing that moves goes with it', () => {
  beforeAll(async () => void (await loadModels()));

  it('the flame on a being of Ib’s platter stays on the platter as it sways and turns', () => {
    const one = worldLayout().arenas.find((x) => x.bosses[0] === 'bokrug')!.decor.filter((p) => p.set?.id === 'ib_being')[2]!;
    const { lights, meshes } = court('bokrug', (p) => p === one);
    expect(lights).toHaveLength(1);
    // the platter as it is drawn: the metal's middle, and the motion its points were given
    const dish = meshes.find((m) => m.geometry.getAttribute('aMove') && m.geometry.getAttribute('position').count > 0 && metal(m))!.geometry;
    const at = (name: string, i = 0): number[] => { const a = dish.getAttribute(name); return Array.from({ length: a.itemSize }, (_, k) => a.getComponent(i, k)); };
    dish.computeBoundingBox();
    const mid = dish.boundingBox!.getCenter(new THREE.Vector3());
    const [spin, swing, rate, phase] = at('aMove');
    const [bob, bobRate] = at('aBob');
    const move: Move = { pivot: at('aPivot') as [number, number, number], axis: at('aAxis') as [number, number, number], spin, swing, rate, phase, bob, bobRate };
    const all = createWorldLights();
    all.add(1, lights);
    const geo = all.flames.geometry as THREE.InstancedBufferGeometry;
    let far = 0;
    const rest = movedPoint(mid.toArray(), { ...move, swing: 0, bob: 0 }, 0);
    for (let t = 0; t < 24; t += 0.7) {
      all.update(new THREE.Vector3(mid.x + 4, mid.y + 1, mid.z + 4), t, null);
      const dishNow = movedPoint(mid.toArray(), move, t);
      far = Math.max(far, Math.hypot(dishNow[0] - rest[0], dishNow[1] - rest[1], dishNow[2] - rest[2]));
      const f = geo.getAttribute('aFlame');
      expect(geo.instanceCount).toBeGreaterThan(0);
      let [x, y, z] = [0, 0, 0];
      for (let i = 0; i < geo.instanceCount; i++) { x += f.getX(i); y += f.getY(i); z += f.getZ(i); }
      const n = geo.instanceCount;
      expect(Math.hypot(x / n - dishNow[0], z / n - dishNow[2]), `at ${t.toFixed(1)} s`).toBeLessThan(0.25);
      expect(Math.abs(y / n - dishNow[1])).toBeLessThan(0.3);
    }
    expect(far, 'the platter does move').toBeGreaterThan(0.12);
  });
});

/** The platter's mesh among a being's: gold, so redder than it is blue. */
function metal(m: THREE.Mesh): boolean {
  const c = m.geometry.getAttribute('color');
  let [r, b] = [0, 0];
  for (let i = 0; i < c.count; i++) { r += c.getX(i); b += c.getZ(i); }
  return r > b * 1.6;
}
