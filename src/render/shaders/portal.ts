/**
 * The veil of a gate where it stands in the world (2026-12-24; docs/PORTALS.md). It was a flat pane of swirled colour; it is a window now, onto the land the gate opens
 * on (gateWindow.ts, which the water between two places draws too, when one has gone through).
 * It is written as a thing that keeps its own colours (alpha 0.75, and proof against the realm's grade): it is another realm's light. It is opaque: the mist
 * before it lies over it, and its edge is cut, not faded.
 */

import { OWN_MARK, SPACE_GLSL } from './common';
import { WINDOW_GLSL } from './gateWindow';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

export const PORTAL_VERT = /* glsl */ `
${SPACE_GLSL}
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vAt; // metres on the pane, across and up
varying vec3 vEye; // the eye, in the gate's own frame
varying float vFog;
void main() {
  vAt = position.xy;
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec4 vp = viewMatrix * vec4(displace(wp.xyz), 1.0);
  gl_Position = projectionMatrix * vp;
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

export const PORTAL_FRAG = /* glsl */ `
uniform vec3 uFogColor;
varying vec2 vAt;
varying vec3 vEye;
varying float vFog;
${WINDOW_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}

void main() {
  float d = inside(vAt), lick = lickAt(vAt);
  if (d + lick < 0.015) discard;
  vec3 look = normalize(vec3(vAt, 0.0) - vEye);
  vec3 col = windowAt(vAt, look, look.z < 0.0 ? 1.0 : -1.0, d, lick, 1.0, 1.0, 0.0);
  col = mix(col, uFogColor, vFog * 0.45);
  gl_FragColor = vec4(keepWhole(vec3(0.0), col, 1.0), ${(0.75 - OWN_MARK).toFixed(2)}); // (0.75: it keeps its colour through the realm's grade, as a body does)
}
`;
