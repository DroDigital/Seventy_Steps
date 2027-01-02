/**
 * The investigator as stone (2026-12-22; shaders/figureStone.ts draws it, render/stoneGaze.ts says how far it has come). Every material of
 * theirs but the flame's can take it. And the posture they are left in when it has them whole, which is the tale's own ("Out of the
 * Aeons": "cast in a peculiar crouching posture. The face, half shielded by claw-like hands"): down on one knee as at a sign, but
 * shrunk back and turned from what they saw, both hands up before the face with the fingers hooked. Render only.
 */

import * as THREE from 'three';
import type { Figure } from './figures';

/** Lets a material of theirs be turned to stone. */
export function takesStone(m: THREE.ShaderMaterial): void {
  m.defines.FIGURE_STONE = '';
  m.uniforms.uStoneBody = { value: new THREE.Vector4(0, 0, 0, 0) };
}

/** Lays `share` (0..1) of stone on a figure that stands at height `foot`. */
export function layStone(f: Figure, share: number, foot: number): void {
  for (const m of f.materials) (m.uniforms.uStoneBody?.value as THREE.Vector4 | undefined)?.set(share, foot, 0, 0);
}

const [AIM, EULER] = [new THREE.Quaternion(), new THREE.Euler()];
const toward = (j: THREE.Object3D, k: number, x: number, y = 0, z = 0): void => void j.quaternion.slerp(AIM.setFromEuler(EULER.set(x, y, z, 'YXZ')), k);

/** The crouch, `k` of the way there (0..1), over the kneel (poses.ts). */
export function cower(f: Figure, k: number): void {
  f.torso.rotateX(0.1 * k);
  f.torso.rotateY(-0.34 * k); // turned from it
  toward(f.head, k, 0.2, 0.3, 0.08);
  toward(f.armR, k, -1.5, 0.42, 0.1); // the hands before the face
  toward(f.elbowR, k, -2.0);
  toward(f.handR, k, 0.45, 0.2, 0);
  toward(f.armL, k, -1.72, -0.5, -0.1);
  toward(f.elbowL, k, -1.75);
  toward(f.handL, k, 0.5, -0.2, 0);
}
