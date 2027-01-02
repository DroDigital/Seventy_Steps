/** The emptiness about the stair: its slow billowing, the crumbling moon over the world's edge, and the rift that opens before one (2027-01-02; shaders/gulf.ts, data/gulf.ts). Drawn behind all else. Render only. */

import * as THREE from 'three';
import { along, GULF, riftOpen, shownAt } from '../../data/gulf';
import { worldUniforms } from '../worldMaterial';
import { VOID_FRAG, VOID_VERT } from '../shaders/gulf';
import type { GulfFrame, GulfUniforms } from './index';
import type { GulfPlan } from './places';

export function createVoid(group: THREE.Object3D, shared: GulfUniforms, plan: GulfPlan): { update(f: GulfFrame): void } {
  const { rift, moon, dark, cosmos, wheel } = GULF;
  const vec = (c: readonly [number, number, number]): THREE.IUniform<THREE.Vector3> => ({ value: new THREE.Vector3(...c) });
  const [mx, my, mz] = moon.at;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uSpriteTints: worldUniforms.uSpriteTints, uGradeShare: worldUniforms.uGradeShare,
      uBillow: { value: dark.billow }, uCosmos: { value: 0 }, uCold: vec(cosmos.cold), uWarm: vec(cosmos.warm), uPearl: vec(cosmos.pearl), uStar: vec(cosmos.star),
      uWheel: { value: new THREE.Vector4(plan.wheel.x, plan.wheel.y, plan.wheel.z, wheel.size) }, uWheelN: { value: new THREE.Vector3(...wheel.tilt).normalize() },
      uHub: vec(wheel.hub), uArms: vec(wheel.arms), uWheelTurn: { value: new THREE.Vector2() },
      uMoonWide: { value: new THREE.Vector2(moon.size / Math.hypot(mx, my, mz), 0) },
      uRift: { value: new THREE.Vector4(plan.gate.x, plan.gate.z - plan.gate.half - rift.beyond, plan.gate.level + 8, 0) },
      uRiftForm: { value: new THREE.Vector4(rift.wide, rift.down, rift.up, plan.gate.level) },
      uRiftSky: { value: new THREE.Vector3(...rift.sky) }, uRiftHigh: { value: new THREE.Vector3(...rift.high) }, uRiftLow: { value: new THREE.Vector3(...rift.low) }, uRiftHills: { value: new THREE.Vector3(...rift.hills) },
    },
    vertexShader: VOID_VERT, fragmentShader: VOID_FRAG, side: THREE.BackSide, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2, 6, 6, 6), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -50;
  group.add(mesh);
  let open = 0;
  return {
    update({ share, dt, time, wants }) {
      wants(mesh); // (it is in every picture: by it the others' turns are told)
      const u = material.uniforms;
      u.uCosmos!.value = along(cosmos.seen, share);
      (u.uMoonWide!.value as THREE.Vector2).y = share * moon.crumbles;
      (u.uWheelTurn!.value as THREE.Vector2).set((time / wheel.round) * Math.PI * 2, shownAt(wheel.shown, share));
      const want = riftOpen(share);
      open = dt === 0 ? want : open + (want - open) * Math.min(1, dt * 0.6);
      (material.uniforms.uRift!.value as THREE.Vector4).w = open;
    },
  };
}
