import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ADDED } from '../src/render/blend';
import { createDebrisSparks } from '../src/render/debrisSparks';

// 2026-12-23: what shines adds its light to the picture and leaves its alpha, which says what each pixel is (render/blend.ts). tests/hygiene.test.ts holds the source to
// it; the sparks of a shattered stone are drawn by a library (three.quarks) that makes a material of its own from theirs, and takes the blend of the colours over but not the alpha's.
describe('light added to the picture', () => {
  it('leaves what each pixel is', () => {
    expect([ADDED.blendDst, ADDED.blendSrcAlpha, ADDED.blendDstAlpha]).toEqual([THREE.OneFactor, THREE.ZeroFactor, THREE.OneFactor]);
  });

  it("so do the sparks', in the material the library draws them with", () => {
    const scene = new THREE.Scene();
    createDebrisSparks(scene, 2);
    const drawn: THREE.Material[] = [];
    scene.traverse((o) => { if (o instanceof THREE.Mesh) drawn.push(...[o.material].flat()); });
    expect(drawn.length).toBeGreaterThan(0);
    for (const m of drawn) expect([m.blending, m.blendDst, m.blendSrcAlpha, m.blendDstAlpha]).toEqual([THREE.CustomBlending, THREE.OneFactor, THREE.ZeroFactor, THREE.OneFactor]);
  });
});
