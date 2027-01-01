/**
 * A bird of the flock that goes up at night (2027-01-01; render/wonders/flock.ts): a slip of a body with a long tail, and two wings of two joints each, whose tips come after as they beat.
 * It lies over into its turns, and where it is turned full to the moon it is pale for that moment, and else dark: so a slow band of light runs through the cloud as it folds. Far off it is
 * never less than a speck. Beyond the lens's farthest reach it is drawn nearer and as much smaller, which looks the same. Render only.
 */

import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const FLOCK_VERT = /* glsl */ `
attribute vec3 aPart; // how far out along its wing (-1..1; 0: its body), what it is of (0 body, 1 wing, 2 the speck it is at the least), how pale it is there
attribute vec4 aAt; // where it is, and a chance of its own
attribute vec4 aGo; // how it goes, m/s, and how far it leans into its turn
attribute vec3 aWing; // where its wings are in their beat, how hard they beat, how much of it shows
uniform vec2 uSize; // metres from tip to tip, and the fewest points across
varying float vPale;
varying float vShow;
varying float vCaught; // how full it is turned to the moon
uniform vec3 uLightDir;
uniform vec2 uCatches; // how full it must be turned to the moon to pale, and to be palest (the cosine)
${WONDER_VERT_GLSL}
void main() {
  vec3 away = aAt.xyz - cameraPosition;
  float d = max(length(away), 0.5), nearer = min(1.0, 112.0 / d);
  vec3 at = cameraPosition + away * nearer;
  float point = d * nearer / (0.5 * uRes.y * projectionMatrix[1][1]); // metres a point of the picture is there
  float size = max(uSize.x * (0.86 + 0.28 * aAt.w) * nearer, uSize.y * point), broad = max(1.0, 1.25 * point / (0.2 * size)); // (nor is a wing ever thinner than a point)
  vec3 f = normalize(aGo.xyz + vec3(0.0, 0.0, 1e-4)), side = normalize(vec3(f.z, 0.0, -f.x)), over = cross(f, side);
  vec3 up = cos(aGo.w) * over + sin(aGo.w) * side, out_ = cos(aGo.w) * side - sin(aGo.w) * over;
  vec3 p = position;
  if (aPart.y > 1.5) { // the speck: it faces the eye
    vec3 look = normalize(away), r = normalize(cross(look, vec3(0.0, 1.0, 0.0)));
    p = (r * position.x + cross(r, look) * position.y) * max(0.045 * size, 0.7 * point);
  } else {
    float s = abs(aPart.x), beat = aWing.x, hard = aWing.y;
    float root = 0.2 * (1.0 - hard) + hard * (0.22 + 0.95 * sin(beat));
    float tip = root - 0.12 + hard * 0.75 * sin(beat - 1.15);
    float in_ = min(s, 0.42) * 0.5, past = max(s - 0.42, 0.0) * 0.5;
    if (aPart.y > 0.5) p = vec3(sign(aPart.x) * (0.03 + in_ * cos(root) + past * cos(tip)), in_ * sin(root) + past * sin(tip), position.z * broad - hard * 0.05 * s * cos(beat));
    p = (out_ * p.x + up * p.y + f * p.z) * size;
  }
  // (the whole bird is turned to the moon or is not, and its neighbours lean as it leans: so the pale runs through the cloud as a band, and no wing beat makes it flicker)
  vCaught = smoothstep(uCatches.x, uCatches.y, abs(dot(up, normalize(uLightDir))));
  vPale = aPart.z;
  vShow = aWing.z;
  wonderLight(at + p);
  vFog *= 0.3; // (against the sky it is dark, and not the mist's own pale)
}
`;

export const FLOCK_FRAG = /* glsl */ `
uniform vec3 uSkin;
uniform vec3 uBar;
uniform float uCaught;
varying float vPale;
varying float vShow;
varying float vCaught;
${WONDER_FRAG_GLSL}
void main() {
  if (vShow < 0.999 && bayer4(gl_FragCoord.xy) >= vShow) discard;
  vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)) + vec3(0.0, 1e-6, 0.0));
  vec3 skin = mix(uSkin, uBar, vPale);
  vec4 c = wonderShade(skin, N, 0.35, skin * uLightColor * uCaught * vCaught);
  gl_FragColor = vec4(c.rgb, 0.75);
}
`;
