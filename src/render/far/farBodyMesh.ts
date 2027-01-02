/**
 * One body in the air of the far land (2026-12-31; docs/HORIZON.md): the mesh of a form of public/far with the far land's own shader over it
 * (shaders/farBody.ts), and all that shader reads of it. The skyline stands them at the horizon (render/skyline.ts), the sea's sights sail them
 * (render/sights/ships.ts). Render only.
 */

import * as THREE from 'three';
import { FAR, MATTER, matterOf } from '../../data/farLooks';
import { looseOf } from '../../data/farMotion';
import { GLOWS, type FarBody } from '../../data/skylines';
import { FAR_BODY_FRAG, FAR_BODY_VERT, FAR_CAST_FRAG, FAR_CAST_VERT, FAR_JOINTS } from '../shaders/farBody';
import { worldUniforms } from '../worldMaterial';
import { FAR_ORDER } from './curtain';
import { OVER_SKY } from './farLights';
import { drawFaces, type FarShape } from './farLibrary';
import { restPose } from './farPose';
import { farShared } from './farShared';

export interface FarBodyMesh {
  mesh: THREE.Mesh;
  u: Record<string, THREE.IUniform>;
  pose: Float32Array | null; // its joints as they stand, sixteen numbers to each
  /** What the moon's map draws of it (its places and its joints): shaders/farBody.ts FAR_CAST_VERT. */
  cast: { defines: Record<string, string>; uniforms: Record<string, THREE.IUniform> };
}

/** The light as one realm's far land has it: the side it rakes from, and whether the moon's map is of it. */
export type FarLit = Pick<typeof farShared, 'uKey' | 'uFarShadow'>;

/** What the moon sees of it: its shape and how its joints stand. */
export function farCaster(shape: FarShape, seen: FarBodyMesh['cast']): THREE.Mesh {
  const mesh = new THREE.Mesh(shape.geometry, new THREE.ShaderMaterial({ ...seen, vertexShader: FAR_CAST_VERT, fragmentShader: FAR_CAST_FRAG, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  mesh.onBeforeRender = () => drawFaces(shape, false);
  return mesh;
}

/** How far the mind has gone, for every far window (it is one mind). */
export const FAR_NERVES = { value: 0 };

export const tonesOf = (region: string): THREE.Vector4[] => MATTER.map((m) => {
  const l = matterOf(region, m);
  return new THREE.Vector4(...l.tone, l.sheen);
});

/** The body `def`, as `region` sees it, standing nowhere yet: over ground at the height `foot`, in the low mist `mist` says, `alpha` of it there. `light`: what its realm has of its own in place of the shared (the light's side, the moon's map). */
export function farBodyMesh(region: string, foot: number, mist: { value: THREE.Vector4 }, def: FarBody, shape: FarShape, alpha: { value: number }, light?: FarLit): FarBodyMesh {
  const { model, geometry } = shape;
  const [x0, y0, z0, x1, y1, z1] = model.box;
  const pose = model.joints ? restPose(FAR_JOINTS) : null;
  const placed: Record<string, THREE.IUniform> = {
    uBoxLo: { value: new THREE.Vector3(x0, y0, z0) }, uBoxSize: { value: new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0) }, ...(pose && { uBones: { value: pose } }),
  };
  const u: Record<string, THREE.IUniform> = {
    ...farShared, ...light, ...placed,
    uTones: { value: tonesOf(region) }, uMist: mist, uFoot: { value: foot }, uAlpha: alpha, uHandoff: { value: new THREE.Vector2(...(def.town ? FAR.handoff : [0, 0])) },
    uNerves: FAR_NERVES, uHurried: worldUniforms.uHurried, uGlow: { value: new THREE.Vector3(...GLOWS[def.glow ?? 'amber']) }, uKindle: { value: 1 }, uClear: { value: def.clear ?? 1 }, uStark: { value: def.stark ? 1 : 0 },
    uLit: { value: def.lit ?? 1 }, uLight: { value: def.light ?? 1 }, uShine: { value: 1 }, uWithin: { value: new THREE.Vector4(...(def.within ?? [0, 0, 0, 0])) }, uRoof: { value: new THREE.Vector2(...(def.roof ?? [0, 0])) },
    ...(shape.page && { uPage: { value: shape.page }, uWink: farShared.uWink, uLoose: { value: new THREE.Vector3(...looseOf(def.id)) } }),
  };
  const defines: Record<string, string> = pose ? { JOINTED: '' } : {};
  const painted: Record<string, string> = shape.page ? { PAINTED: '' } : {};
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: u, defines: { ...defines, ...painted, ...(def.film ? { FILM: '' } : {}) }, vertexShader: FAR_BODY_VERT, fragmentShader: FAR_BODY_FRAG, ...OVER_SKY, depthTest: true,
    ...(def.film ? { depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true } : { depthWrite: true }), // (a globe is seen through, its far side and the globes behind it)
  }));
  mesh.name = def.id;
  mesh.renderOrder = FAR_ORDER.body;
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.onBeforeRender = () => drawFaces(shape, worldUniforms.uClipY.value > -1e8); // (a mirror cuts away what lies under its water: reflection.ts)
  return { mesh, u, pose, cast: { defines, uniforms: placed } };
}
