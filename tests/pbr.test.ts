import { describe, expect, it } from 'vitest';
import { DOOR_LOOKS } from '../src/data/doors';
import { doorParts } from '../src/render/doorShapes';
import { propMaterial } from '../src/render/propMeshes';
import { material as siteMaterial } from '../src/render/siteMaterials';
import { groundMaterial } from '../src/render/terrainMesh';
import { createTexture, createWorldMaterial, worldUniforms, type WorldMaterialOptions } from '../src/render/worldMaterial';

describe('procedural world surfaces', () => {
  it('selects one grain from the existing prop, room and door materials', () => {
    const door = (kit: keyof typeof DOOR_LOOKS) => doorParts(DOOR_LOOKS[kit]!, 2, 3).solid;
    const groups = {
      STONE: [propMaterial('stone'), propMaterial('rock'), siteMaterial('brick'), siteMaterial('slab+')],
      WOOD: [propMaterial('wood'), propMaterial('trim'), siteMaterial('panel'), door('mine')],
      METAL: [propMaterial('metal'), door('crypt'), door('tsath')],
      FABRIC: [propMaterial('cloth'), siteMaterial('libraryRunner+'), door('dream')],
    };
    for (const [family, materials] of Object.entries(groups)) {
      for (const m of materials) {
        expect(m.defines).toHaveProperty('PBR');
        expect(Object.keys(m.defines).filter((k) => k.startsWith('GRAIN_'))).toEqual([`GRAIN_${family}`]);
        expect(m.uniforms.uGrainLayers.value).toEqual([1, 0, 0, 0, 0]);
        expect(m.uniforms.uLamps).toBe(worldUniforms.uLamps);
      }
    }
    expect(propMaterial('clapboard').defines).toHaveProperty('GRAIN_ACROSS');
    expect(propMaterial('wood').defines).not.toHaveProperty('GRAIN_ACROSS');
  });

  it('keeps the original base colours, seeds and parallax heights under each finish', () => {
    expect(propMaterial('metal').uniforms.uMap.value).toBe(createTexture('cloth', 8, false));
    expect(propMaterial('cloth').uniforms.uMap.value).toBe(createTexture('cloth', 2));
    expect(doorParts(DOOR_LOOKS.crypt!, 2, 3).solid.uniforms.uMap.value).toBe(createTexture('stone', 8));
    expect(doorParts(DOOR_LOOKS.tsath!, 2, 3).solid.uniforms.uMap.value).toBe(createTexture('wood', 8));
    for (const texture of ['stone', 'slab', 'wood'] as const) {
      const m = createWorldMaterial({ texture });
      const base = m.uniforms.uMap.value;
      expect(base).toBe(createWorldMaterial({ texture, uvScale: [3, 5] }).uniforms.uMap.value);
      expect(base).toBe(createTexture(texture, 1));
      expect(createWorldMaterial({ texture, gloss: [0.8, 60, 0] }).uniforms.uMap.value).toBe(createTexture(texture, 1));
      if (texture === 'wood') continue;
      expect(m.uniforms.uRelief.value.x).toBeGreaterThan(0);
      const heights = (base.image.data as Uint8Array).filter((_, i) => i % 4 === 3);
      expect(Math.min(...heights)).toBeLessThan(80);
      expect(Math.max(...heights)).toBeGreaterThan(180);
    }
  });

  it('puts grain only on the matching base, road, patch and neighbouring layers', () => {
    const ground = groundMaterial('grass', 'cobble', 'gravel', { texture: 'slab', road: 'snow' });
    expect(ground.defines).toHaveProperty('GRAIN_STONE');
    expect(ground.uniforms.uGrainLayers.value).toEqual([0, 1, 1, 1, 0]);
    const edge = groundMaterial('stone', 'mud', 'water', { texture: 'grass', road: 'slab' });
    expect(edge.uniforms.uGrainLayers.value).toEqual([1, 0, 0, 0, 1]);
    expect(groundMaterial('dirt', 'mud', 'grass').defines).not.toHaveProperty('PBR');
  });

  it('compiles out grain for smooth finishes, specials, bodies, light and neutral stand-ins', () => {
    const protectedMaterials: WorldMaterialOptions[] = [
      { texture: 'water' }, { texture: 'tile' }, { texture: 'parquet' }, { texture: 'libraryCrest' },
      { texture: 'cloth', finish: 'polished', neutralCloth: true }, { texture: 'wood', finish: 'polished' },
      { texture: 'stone', gloss: [0.5, 90, 0] }, { texture: 'cloth', neutralCloth: true },
      { texture: 'cloth', opacity: 0.9 }, { texture: 'stone', emissive: 0.1 }, { texture: 'stone', wake: 1 },
      { texture: 'cloth', figure: true }, { texture: 'cloth', character: 'player' }, { texture: 'stone', eldritch: 1 },
    ];
    const props = ['glass', 'glassware', 'liquid', 'wax', 'pane', 'mirror', 'glow', 'rune', 'foliage'] as const;
    const lacquer = doorParts(DOOR_LOOKS.marble!, 2, 3).solid;
    const original = createWorldMaterial({ texture: 'wood', vertexColors: true, vary: 0.4, seed: 8, finish: 'polished' });
    expect(lacquer.uniforms.uMap.value).toBe(createTexture('wood', 8));
    expect(lacquer.uniforms.uGloss.value).toEqual(propMaterial('wood').uniforms.uGloss.value);
    expect(lacquer.uniforms.uGrime.value).toEqual(propMaterial('wood').uniforms.uGrime.value);
    for (const m of [lacquer, original, ...props.map((p) => propMaterial(p)), ...protectedMaterials.map(createWorldMaterial)]) {
      expect(m.defines).not.toHaveProperty('PBR');
      expect(m.uniforms.uGrainLayers).toBeUndefined();
    }
  });
});
