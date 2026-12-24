import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { lightDirection } from '../src/render/audio/hearthSpatial';
import { debrisSurface } from '../src/render/debrisSurface';
import { createPostPass } from '../src/render/postPass';
import { createRealmLook } from '../src/render/realmLook';
import { createSky } from '../src/render/sky';
import { generateTexture, TEXTURE_SIZE } from '../src/render/textures';
import { createTexture, createWorldMaterial, worldUniforms } from '../src/render/worldMaterial';
import { allowedFile } from '../tools/demo/leak/allowed';

describe('the illuminated world', () => {
  it('the sky and the mist share a wrapping 3D noise field and the air reads both live shadow maps', () => {
    const post = createPostPass(new THREE.Texture());
    const sky = createSky(createRealmLook(post));
    const t = post.uniforms.tMist.value;
    expect((sky.mesh.material as THREE.ShaderMaterial).uniforms.tMist.value).toBe(t);
    expect(t.isData3DTexture).toBe(true);
    expect(t.image.depth).toBeGreaterThan(1);
    expect([t.wrapS, t.wrapT, t.wrapR]).toEqual(Array(3).fill(THREE.RepeatWrapping));
    // Standalone views such as the bestiary never initialise the shadow pass.
    expect(worldUniforms.uShadowMap.value.compareFunction).toBe(THREE.LessEqualCompare);
    expect(worldUniforms.uShadowFarMap.value.compareFunction).toBe(THREE.LessEqualCompare);
    expect(post.uniforms.uShadowFarMap).toBe(worldUniforms.uShadowFarMap);
    expect(post.uniforms.uShadowFarMat).toBe(worldUniforms.uShadowFarMat);
    expect(post.uniforms.uShadowFar).toBe(worldUniforms.uShadowFar);
    expect(post.uniforms.uGi.value.x).toBeGreaterThan(0);
  });

  it('packs heights without recolouring the masonry, with the pale mortar below the brick', () => {
    for (const kind of ['brick', 'cobble', 'stone', 'slab'] as const) {
      const base = generateTexture(kind, 1);
      const packed = createTexture(kind, 1).image.data as Uint8Array;
      const heights = packed.filter((_, i) => i % 4 === 3);
      expect(Math.min(...heights)).toBeLessThan(80);
      expect(Math.max(...heights)).toBeGreaterThan(180);
      expect(packed.every((v, i) => i % 4 === 3 || v === base[i])).toBe(true);
    }
    const brick = createTexture('brick', 1).image.data!;
    const row = 4 * TEXTURE_SIZE;
    expect(brick[row * 4 + 3]).toBeLessThan(brick[(row + 8) * 4 + 3]);
  });

  it('traces paving separately from the rotated ground and leaves people and panes alone', () => {
    const ground = createWorldMaterial({ texture: 'grass', bomb: true, texture2: 'cobble' });
    expect(ground.uniforms.uRelief.value.x).toBe(0);
    expect(ground.uniforms.uRelief.value.y).toBeGreaterThan(0);
    expect(createWorldMaterial({ texture: 'stone', character: 'player' }).uniforms.uRelief.value.x).toBe(0);
    expect(createWorldMaterial({ texture: 'slab', panes: true }).uniforms.uRelief.value.x).toBe(0);
    const figure = createWorldMaterial({ texture: 'stone', figure: true });
    expect(figure.uniforms.uBones).toBeDefined();
    expect(figure.uniforms.uRelief.value.x).toBe(0);
  });
});

describe('effects outside the simulation', () => {
  it('extracts a local surface across a chunk edge without reordering either live mesh', () => {
    const left = new THREE.PlaneGeometry(10, 10, 10, 10).rotateX(-Math.PI / 2).translate(95, 4, 10);
    const right = left.clone().translate(10, 0, 0);
    const original = left.index!.array.slice();
    const surfaces = new Set([left, right]);
    const patch = debrisSurface(surfaces, { x: 100, y: 4, z: 10 }, 1.5);
    expect(patch.floor).toBe(true);
    expect(patch.indices.length).toBeLessThan(original.length);
    const x = patch.vertices.filter((_, i) => i % 3 === 0);
    expect(Math.min(...x)).toBeLessThan(0);
    expect(Math.max(...x)).toBeGreaterThan(0);
    expect(left.index!.array).toEqual(original);
    expect(right.index!.array).toEqual(original);
    surfaces.clear();
    const missing = debrisSurface(surfaces, { x: 100, y: 4, z: 10 }, 1.5);
    expect(missing.floor).toBe(false);
    expect(missing.indices).toHaveLength(0);
  });

  it('tracks left, right, elevation and front/back in the listener frame, including a coincident light', () => {
    const ear = { x: 2, y: 1, z: 3 };
    const facingEast = { x: 0, y: 0, z: 1 };
    const dir = (x: number, y: number, z: number) => lightDirection({ x, y, z }, ear, facingEast);
    expect(dir(2, 1, 12).x).toBe(1);
    expect(dir(2, 1, 0).x).toBe(-1);
    expect(dir(2, 8, 3).y).toBe(1);
    expect(dir(7, 1, 3).z).toBe(-1);
    expect(dir(0, 1, 3).z).toBe(1);
    expect(dir(2, 1, 3)).toEqual({ x: 0, y: 0, z: -1 });
  });

  it('the demo ships the hashed Rapier binary without admitting unrelated modules', () => {
    expect(allowedFile('assets/rapier_wasm3d_bg-DGz1_up.wasm', new Set())).toBe(true);
    expect(allowedFile('assets/other.wasm', new Set())).toBe(false);
  });
});
