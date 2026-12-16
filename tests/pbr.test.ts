import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hangCloth } from '../src/render/curtainCloth';
import { clothGeometry, layCloth } from '../src/render/curtainMesh';
import { alignGrain } from '../src/render/grainAxis';
import { lootSkeleton, put } from '../src/render/lootKit';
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

  it('binds moving materials to rest space and keeps static scenery world anchored', () => {
    const f = lootSkeleton();
    put(f, f.root, new THREE.BoxGeometry(1, 2, 1), 'metal');
    const door = doorParts(DOOR_LOOKS.crypt!, 2, 3);
    for (const mat of [door.solid, propMaterial('wood', true, 'gate'), propMaterial('stone', false, true),
      siteMaterial('wood+~'), createWorldMaterial({ texture: 'wood', instanced: true }), ...f.materials]) {
      expect(mat.defines).toHaveProperty('REST_GRAIN');
    }
    expect(door.left.geo.hasAttribute('aGrainAxis')).toBe(true);
    for (const mat of [propMaterial('wood'), propMaterial('stone'), groundMaterial('slab')]) {
      expect(mat.defines).not.toHaveProperty('REST_GRAIN');
    }
  });

  it('retains the same weave on both faces as a curtain folds', () => {
    const cloth = hangCloth(-1, 0, 3, 1);
    const geo = clothGeometry(cloth, [1, 1, 1], [1, 1, 1]);
    const rest = geo.getAttribute('aClothRest');
    const points = Array.from(rest.array);
    const k = cloth.cols * 2 + 1;
    const before = geo.getAttribute('position').getZ(k);
    cloth.pos[3 * k + 2] += 0.1;
    layCloth(geo, cloth);
    expect(geo.getAttribute('position').getZ(k)).not.toBe(before);
    expect(Array.from(rest.array)).toEqual(points);
    expect(points.slice(0, points.length / 2)).toEqual(points.slice(points.length / 2));
    expect(doorParts(DOOR_LOOKS.dream!, 2, 3).solid.defines).toHaveProperty('REST_CLOTH');
  });

  it('follows long pieces independently in merged timber and metal', () => {
    const rail = new THREE.BoxGeometry(4, 0.2, 0.2, 8).rotateZ(0.7);
    const post = new THREE.BoxGeometry(0.2, 3, 0.2).translate(3, 0, 0);
    const log = new THREE.CylinderGeometry(0.1, 0.1, 4, 12).rotateX(Math.PI / 2);
    const batch = mergeGeometries([rail, post, log]);
    for (const g of [batch, batch.toNonIndexed()]) {
      for (const family of ['wood', 'metal'] as const) {
        const mesh = g.clone();
        if (family === 'metal' && !mesh.index) mesh.setIndex([...Array(mesh.getAttribute('position').count).keys()]);
        alignGrain(mesh, propMaterial(family));
        const axes = mesh.getAttribute('aGrainAxis');
        const along = (i: number, x: number, y: number, z: number) =>
          Math.abs(new THREE.Vector3().fromBufferAttribute(axes, i).dot(new THREE.Vector3(x, y, z)));
        const size = (part: THREE.BufferGeometry) => g.index ? part.getAttribute('position').count : part.index!.count;
        expect(along(size(rail) - 1, Math.cos(0.7), Math.sin(0.7), 0)).toBeCloseTo(1, 3);
        expect(along(size(rail), 0, 1, 0)).toBeCloseTo(1, 3);
        expect(along(size(rail) + size(post), 0, 0, 1)).toBeCloseTo(1, 3);
      }
    }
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
