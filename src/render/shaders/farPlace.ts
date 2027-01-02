/**
 * Where a far thing is drawn (round 117, asked: "make sure every background keeps correct distance perception and parallax when moving,
 * especially close walking the shore"): where it truly stands, at its true size, in true perspective, so every part of it has its own parallax
 * and a nearer body crosses a farther one. Two things keep it drawable: past the world's far plane it is drawn all the same (2026-12-31: with
 * a depth of its own that has no far end, wiped before the world is drawn: render/far/curtain.ts), and its height over the eye is eased from
 * SKY.farKnee toward SKY.farAngle, so a mountain grows as it is neared but never walls the sky.
 */

import { FAR } from '../../data/farLooks';
import { SKY } from '../../data/tuning';

const RAD = Math.PI / 180;
const KNEE = SKY.farKnee * RAD;
const ROOM = (SKY.farAngle - SKY.farKnee) * RAD;

/** The elevation (radians) a far point `e` radians over the eye is drawn at: itself below the knee, eased toward SKY.farAngle above it. */
export function shownElevation(e: number): number {
  return e <= KNEE ? e : KNEE + ROOM * Math.tanh((e - KNEE) / ROOM);
}

export const FAR_PLACE_GLSL = /* glsl */ `
// a far point where it is drawn (shaders/farPlace.ts): where it truly stands, its height over the eye eased from the knee toward the most
vec4 farPlace(vec4 world) {
  vec3 d = world.xyz - cameraPosition;
  float across = max(length(d.xz), 1e-3);
  float e = atan(d.y, across);
  if (e > ${KNEE.toFixed(5)}) world.y = cameraPosition.y + tan(${KNEE.toFixed(5)} + ${ROOM.toFixed(5)} * tanh((e - ${KNEE.toFixed(5)}) / ${ROOM.toFixed(5)})) * across;
  return world;
}
// and on the screen, in a depth that begins ${FAR.near} m off and never ends
vec4 farClip(vec4 world) {
  vec4 c = projectionMatrix * viewMatrix * world;
  c.z = c.w - ${(2 * FAR.near).toFixed(1)};
  return c;
}
`;
