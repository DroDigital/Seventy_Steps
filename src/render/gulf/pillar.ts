/** The cavern's "pillar of flame" (2027-01-02; data/gulf.ts, shaders/pillar.ts): it stands out of the rift at the middle of the cavern and goes up to where the smoke is. Render only. */

import * as THREE from 'three';
import { GULF } from '../../data/gulf';
import { flameRampValues } from '../flameRamp';
import { FLAME_MARK } from '../flames';
import { PILLAR_FRAG, PILLAR_VERT } from '../shaders/pillar';
import type { GulfFrame, GulfUniforms } from './index';
import type { GulfPlan } from './places';

export function createPillar(group: THREE.Object3D, shared: GulfUniforms, plan: GulfPlan): { update(f: GulfFrame): void } {
  const { tall, girth, card, steps } = GULF.pillar;
  const { x, z, level } = plan.cavern;
  const uniforms = { ...shared, uFoot: { value: new THREE.Vector4(x, level + 0.1, z, tall) }, uGirth: { value: new THREE.Vector2(girth, card) }, uFlameRamp: { value: flameRampValues() } };
  const common = { vertexShader: PILLAR_VERT, fragmentShader: PILLAR_FRAG(steps), side: THREE.DoubleSide, transparent: true } as const;
  // as the game's other flames: its light first, which the picture takes, and then its depth and what it is (render/flames.ts)
  const light = new THREE.ShaderMaterial({
    ...common, uniforms: { ...uniforms, uMark: { value: -1 } }, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const body = new THREE.ShaderMaterial({
    ...common, uniforms: { ...uniforms, uMark: { value: FLAME_MARK } }, depthWrite: true, depthFunc: THREE.LessEqualDepth,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor,
  });
  const quad = new THREE.PlaneGeometry(1, 1);
  [light, body].forEach((m, i) => {
    const mesh = new THREE.Mesh(quad, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3 + i;
    group.add(mesh);
  });
  return { update() { /* (all of it is the clock's) */ } };
}
