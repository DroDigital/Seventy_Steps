/**
 * Whether a far body is in the picture, or in the water's (docs/HORIZON.md): a realm's far land is a million faces all round one, and half of them are behind the
 * eye. What stands high is drawn lower than it stands (shaders/farPlace.ts), so three's own test, which goes by where it is, will not do. Pure but for its vectors.
 */

import * as THREE from 'three';
import { shownElevation } from '../shaders/farPlace';

const ROOM = 0.1; // radians over: the lens breathes and leans, and what is loose on a body goes past its edges

export interface FarEye { at: THREE.Vector3; ahead: THREE.Vector3; half: number }

/** The eye as it stands now: where, which way, and how far from the middle of its picture a corner of it is (radians). */
export function farEye(camera: THREE.Camera, out: FarEye): FarEye {
  camera.getWorldPosition(out.at);
  camera.getWorldDirection(out.ahead);
  const lens = camera as THREE.PerspectiveCamera;
  const up = lens.isPerspectiveCamera ? Math.tan((lens.fov * Math.PI) / 360) : 0.6;
  out.half = Math.atan(up * Math.hypot(1, lens.aspect || 16 / 9)) + ROOM;
  return out;
}

const to = new THREE.Vector3();
const ball = new THREE.Sphere();

/** Whether anything of what lies in `sphere`, carried by `matrix`, can be seen from `eye`, straight or in the water. */
export function farSeen(eye: FarEye, sphere: THREE.Sphere, matrix: THREE.Matrix4): boolean {
  ball.copy(sphere).applyMatrix4(matrix);
  to.subVectors(ball.center, eye.at);
  const away = to.length();
  if (away <= ball.radius) return true;
  const across = Math.hypot(to.x, to.z);
  const e = Math.atan2(to.y, across);
  const room = eye.half + Math.asin(ball.radius / away);
  to.y = Math.tan(shownElevation(e)) * across;
  if (to.angleTo(eye.ahead) < room) return true;
  to.y = -to.y;
  return to.angleTo(eye.ahead) < room;
}
