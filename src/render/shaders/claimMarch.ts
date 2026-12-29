/**
 * The square of the sky that the thing in it is drawn into (render/claimSky.ts): a flat patch that touches the sphere at its bearing. This
 * is the frame about the painting (shaders/claimLook.ts, whose header says what each of these numbers is): it hands it a direction and the
 * moment's numbers, and keeps what comes back within its bounds. The colour is stored multiplied by its presence, so that the sky can read
 * between two texels without a dark seam.
 */

import { CLAIM } from '../../data/claimScene';
import { CLAIM_LOOK_GLSL } from './claimLook';

export const CLAIM_MARCH_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const CLAIM_MARCH_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uClaimSpan; // the tangent of the square's half reach
uniform float uClaimTime;
uniform float uClaimSize;
uniform float uClaimDark;
uniform float uClaimDust;
uniform float uClaimOpen;
uniform float uClaimTurn;
uniform float uClaimBlend;
uniform float uClaimNear;
uniform float uClaimRoll;
uniform vec2 uClaimGaze;
uniform float uClaimPetal[${CLAIM.petals}];
uniform float uClaimMinutes;
uniform float uClaimFigure;
uniform float uClaimHead;
uniform float uClaimShaft;
uniform sampler2D uClaimTiles;
uniform vec4 uClaimTilesAt; // which was laid last (below 0: none), how many, one across, one down

vec3 claimPast(float ago, vec2 at) {
  if (uClaimTilesAt.x < 0.0) return vec3(0.0);
  float k = mod(uClaimTilesAt.x - floor(ago + 0.5) + 4.0 * uClaimTilesAt.y, uClaimTilesAt.y);
  vec2 cell = vec2(mod(k, 1.0 / uClaimTilesAt.z), floor(k * uClaimTilesAt.z + 0.001));
  return textureLod(uClaimTiles, (cell + clamp(at, 0.01, 0.99)) * uClaimTilesAt.zw, 0.0).rgb;
}

${CLAIM_LOOK_GLSL}

void main() {
  vec2 q = vUv * 2.0 - 1.0;
  float out2 = dot(q, q);
  if (out2 >= 1.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec4 seen = claimLook(normalize(vec3(q * uClaimSpan, 1.0)));
  float a = clamp(seen.a, 0.0, 1.0) * (1.0 - smoothstep(0.9, 1.0, sqrt(out2)));
  gl_FragColor = vec4(clamp(seen.rgb, 0.0, 0.94) * a, a);
}
`;
