/**
 * What every far thing's shader reads (2026-12-31; docs/HORIZON.md): the sky's light, the air of the realm, the moon and its map of the far land. One
 * set, as the world's materials have theirs (worldMaterial.ts `worldUniforms`): the skyline keeps it true (render/skyline.ts), the sea that runs
 * out among the far bodies reads the same (render/sea.ts). Render only.
 */

import * as THREE from 'three';
import { FAR } from '../../data/farLooks';
import { LIGHT } from '../../data/tuning';
import { night } from '../realmLook';
import { blankMoonMap, worldUniforms } from '../worldMaterial';

const v3 = (): THREE.IUniform<THREE.Vector3> => ({ value: new THREE.Vector3() });

export const farShared = {
  // the sky's (sky.ts), copied from it as each frame is drawn
  uHorizon: v3(), uZenith: v3(), uSkyMid: { value: new THREE.Vector4(0, 0, 0, 0.3) }, uSide: { value: new THREE.Vector4() }, uSideShape: { value: new THREE.Vector2(6, 2) }, uMoonColor: v3(), uMoonDir: { value: new THREE.Vector3(...LIGHT.nightMoonDir).normalize() }, uSkyFog: v3(),
  uHour: { value: new THREE.Vector4() }, uHourGlow: v3(), uHourDawn: v3(),
  uHaze: { value: 1 }, uFlash: { value: 0 }, uOver: { value: 0 },
  // the air's
  uAir: { value: new THREE.Vector4(0.0035 * FAR.air, FAR.ground, FAR.groundRise, 0) },
  uFogNear: worldUniforms.uFogNear, uFogFar: worldUniforms.uFogFar, uFogAmount: worldUniforms.uFogAmount,
  // the light on it (farKey.ts), and that light's map of the far land (farShadow.ts)
  uKey: v3(), uLightColor: worldUniforms.uLightColor, uMoonRound: worldUniforms.uMoonRound, uMoonRef: { value: night.moon },
  uFarShadowMap: { value: blankMoonMap } as THREE.IUniform<THREE.DepthTexture>, uFarShadow: { value: new THREE.Vector2(0, 1 / FAR.shadow.size) }, uFarShadowMat: { value: new THREE.Matrix4() },
  uClipY: worldUniforms.uClipY, // what lies under a mirror's water is not in it (reflection.ts)
  uWink: { value: 0 }, // the game's seconds
};

/** Whether the sea runs out to the horizon here (render/sea.ts draws it; render/skyline.ts says so). */
export const FAR_SEA = { on: false };

/** Takes the sky's own light into it: `sky` is the sky's uniforms (sky.ts). */
export function takeSky(sky: Record<string, THREE.IUniform>): void {
  for (const k of ['uHorizon', 'uZenith', 'uMoonColor', 'uMoonDir', 'uHour', 'uHourGlow', 'uHourDawn'] as const) (farShared[k].value as THREE.Vector3).copy(sky[k]!.value as THREE.Vector3);
  for (const k of ['uSkyMid', 'uSide'] as const) farShared[k].value.copy(sky[k]!.value as THREE.Vector4);
  farShared.uSideShape.value.copy(sky.uSideShape!.value as THREE.Vector2);
  farShared.uSkyFog.value.copy(sky.uFogColor!.value as THREE.Vector3);
  for (const k of ['uHaze', 'uFlash', 'uOver'] as const) farShared[k].value = sky[k]!.value as number;
}
