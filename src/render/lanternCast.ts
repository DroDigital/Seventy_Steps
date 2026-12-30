/**
 * What stands in the light of the investigator's lantern, told to the world's shader (2026-12-28; shaders/lanternCast.ts): which way the lantern hangs, for the shadows of its own
 * brass; where his legs are, for theirs; and what a special oil's light shows that no other does, Dothur's kings and armies.
 */
import * as THREE from 'three';
import { LANTERN_CAST, LANTERN_LIGHTS } from '../data/lanternLook';
import type { Figure } from './figures';
import type { LanternState } from './lanternView';
import { luma, type Rgb } from './palette';
import { worldUniforms as u } from './worldMaterial';

const { hip, knee, foot } = LANTERN_CAST.legs;
const at = new THREE.Vector3();
const turned = new THREE.Matrix4();

/** Where his legs are, as they are drawn now: hip, knee and ankle, the right and then the left. */
export function standLegs(f: Partial<Pick<Figure, 'legR' | 'kneeR' | 'footR' | 'legL' | 'kneeL' | 'footL'>>, legs: readonly THREE.Vector4[]): void {
  const joints = [f.legR, f.kneeR, f.footR, f.legL, f.kneeL, f.footL];
  const thick = [hip, knee, foot];
  joints.forEach((j, i) => {
    if (!j) return;
    at.setFromMatrixPosition(j.matrixWorld);
    legs[i]!.set(at.x, at.y, at.z, thick[i % 3]!);
  });
}

/** Lays the lantern's own shadows. `walks`: he is on his feet (astride a mount his legs are not what stands in the light). */
export function castLantern(lamp: LanternState, walks: boolean): void {
  const { casts, soft, frieze } = lamp.light;
  u.uCageWay.value.setFromMatrix4(turned.makeRotationFromQuaternion(lamp.way)).transpose(); // (a turn's other way is its columns laid as rows)
  u.uCage.value.set(Math.min(1, casts), soft, walks ? Math.min(1, LANTERN_CAST.legs.deep * casts) : 0, frieze);
  u.uMarchTurned.value = lamp.turned;
  const oil = LANTERN_LIGHTS[lamp.oil ?? 'plain'].oil as Rgb, lift = 1 / Math.max(luma(oil), 0.12);
  u.uFontGlow.value.set(oil[0] * lift, oil[1] * lift, oil[2] * lift);
  lamp.legs.forEach((j, i) => u.uCastLegs.value[i]!.copy(j));
}

/** Where no lantern is drawn, nothing of one stands in the light. */
export function castNothing(): void {
  u.uCage.value.set(0, 1, 0, 0);
}
