import { describe, expect, it } from 'vitest';
import type { ShaderMaterial } from 'three';
import { DOOR_LOOKS } from '../src/data/doors';
import { doorParts } from '../src/render/doorShapes';
import { propMaterial } from '../src/render/propMeshes';
import { groundMaterial } from '../src/render/terrainMesh';
import { createTexture, createWorldMaterial, type WorldMaterialOptions } from '../src/render/worldMaterial';

const profile = (m: ShaderMaterial): Float32Array => m.uniforms.uGlossVariation.value;

describe('roughness in the original world lighting', () => {
  it('centres subtle highlight variation on each existing texture and keeps the original gloss', () => {
    for (const kind of ['stone', 'wood', 'metal', 'cloth'] as const) {
      const m = propMaterial(kind);
      const [mean, amplitude] = profile(m);
      const pixels = m.uniforms.uMap.value.image.data as Uint8Array;
      const rgb = pixels.filter((_, i) => i % 4 !== 3);
      expect(mean).toBeCloseTo(rgb.reduce((sum, v) => sum + v, 0) / (255 * rgb.length), 6);
      expect(amplitude).toBeGreaterThan(0);
      expect(amplitude).toBeLessThanOrEqual(Math.fround(0.10));
      expect(m.uniforms.uGloss.value.x).toBe({ stone: 0, wood: 0.1, metal: 0.85, cloth: 0 }[kind]);
    }
    expect(new Set((['stone', 'wood', 'metal', 'cloth'] as const).map(k => profile(propMaterial(k))[1])).size).toBe(4);
    expect(propMaterial('metal').uniforms.uMap.value).toBe(createTexture('cloth', 8, false));
    expect(propMaterial('wood').uniforms.uMap.value).toBe(createTexture('wood', 6));
  });

  it('keeps ground, paving, patches and both sides of a border independent', () => {
    const m = groundMaterial('water', 'cobble', 'gravel', { texture: 'stone', road: 'snow' });
    expect(Array.from(profile(m).filter((_, i) => i % 2 === 1), Boolean)).toEqual([false, true, true, true, false]);
  });

  it('leaves smooth, special and unclassified finishes alone', () => {
    const options: WorldMaterialOptions[] = [
      { texture: 'water' }, { texture: 'parquet' }, { texture: 'tile' }, { texture: 'wood', finish: 'polished' },
      { texture: 'cloth', neutralCloth: true }, { texture: 'cloth', opacity: 0.8 }, { texture: 'cloth', character: 'player' },
      { texture: 'wood', gloss: [0.8, 70, 0] }, { texture: 'stone', emissive: 0.2 },
    ];
    const props = ['glass', 'glassware', 'liquid', 'mirror', 'pane', 'wax'] as const;
    for (const m of [...options.map(createWorldMaterial), ...props.map(k => propMaterial(k)), doorParts(DOOR_LOOKS.marble!, 2, 3).solid]) {
      expect(profile(m).every(x => x === 0)).toBe(true);
    }
  });
});
