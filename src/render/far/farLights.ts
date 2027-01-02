/**
 * The lights over the far land (round 80; 2026-12-31: over solid bodies): the glow a town's windows lay on the sky above it, drawn before the town, and
 * the lamps that turn, drawn after everything a far body may hide them behind. Each is a quad turned to the eye (shaders/farVeil.ts). Render only.
 */

import * as THREE from 'three';
import { BEAM, DOME, type LampDef } from '../../data/horizonLife';
import { beamAt } from '../horizonGlow';
import { FAR_LIGHT_FRAG, FAR_LIGHT_VERT } from '../shaders/farVeil';
import { FAR_ORDER } from './curtain';

const QUAD = new THREE.PlaneGeometry(1, 1);
const SPOT = 98; // metres off at which a lamp's quad is as large as BEAM.box says: it is as large on the sky however far it stands

/** The blend of everything over the sky that is not a whole face: premultiplied, the sky's own alpha kept (a light, a film one sees through). */
export const OVER_SKY = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
/** ...and of what hides it (2026-12-29): its own alpha where that is more, for what hangs in the sky may be marked there as no realm's, and the land before it is not. Its shader ends in `overSky` (shaders/overSky.ts). */
export const COVERS_SKY = { ...OVER_SKY, blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor } as const;

export interface FarLight {
  readonly mesh: THREE.Mesh;
  /** Where it stands, how far off, and how strong it is (a glow), or the clock (a lamp). */
  set(at: THREE.Vector3, distance: number, value: number): void;
}

function light(kind: 0 | 1, colour: readonly number[], alpha: { value: number }, order: number): { mesh: THREE.Mesh; u: Record<string, THREE.IUniform> } {
  const u = { uKind: { value: kind }, uCol: { value: new THREE.Vector3(colour[0], colour[1], colour[2]) }, uAlpha: alpha, uBeam: { value: new THREE.Vector4() }, uAt: { value: new THREE.Vector3() }, uHalf: { value: new THREE.Vector2(1, 1) }, uShift: { value: new THREE.Vector2() } };
  const mesh = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ uniforms: u, vertexShader: FAR_LIGHT_VERT, fragmentShader: FAR_LIGHT_FRAG, ...OVER_SKY, depthTest: kind === 1, depthWrite: false, side: THREE.DoubleSide }));
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  return { mesh, u };
}

/** The glow over a town `breadth` metres wide and `height` high. */
export function domeLight(colour: readonly number[], breadth: number, height: number, alpha: { value: number }): FarLight {
  const { mesh, u } = light(0, colour, alpha, FAR_ORDER.body - 0.5);
  const up = height * DOME.up;
  u.uHalf!.value.set((breadth / 2) * DOME.across, up / 2);
  u.uShift!.value.set(up * 0.42, 0);
  return { mesh, set: (at, _distance, value) => (u.uAt!.value.copy(at), u.uBeam!.value.set(value, 0, 0, 0), undefined) };
}

/** The glow a thing out on the sea stands in: `behind` metres past it, so that it is black against it, and what lies farther is veiled by it. */
export function glowBehind(colour: readonly number[], breadth: number, height: number, behind: number, alpha: { value: number }): FarLight {
  const { mesh, u } = light(0, colour, alpha, FAR_ORDER.light - 3);
  (mesh.material as THREE.ShaderMaterial).depthTest = true;
  u.uHalf!.value.set(breadth / 2, height / 2);
  u.uShift!.value.set(height * 0.42, -behind);
  return { mesh, set: (at, _distance, value) => (u.uAt!.value.copy(at), u.uBeam!.value.set(value, 0, 0, 0), undefined) };
}

export function lampLight(lamp: LampDef, alpha: { value: number }): FarLight {
  const { mesh, u } = light(1, lamp.colour, alpha, FAR_ORDER.light);
  return {
    mesh,
    set(at, distance, time) {
      const b = beamAt(lamp, time);
      const k = (distance / SPOT) * lamp.size;
      u.uAt!.value.copy(at);
      u.uHalf!.value.set(BEAM.box[0] * k, BEAM.box[1] * k);
      u.uShift!.value.set(0, 14);
      u.uBeam!.value.set(b.flash, b.sweep, b.shaft, 0);
    },
  };
}
