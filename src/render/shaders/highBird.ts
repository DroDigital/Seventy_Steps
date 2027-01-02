/**
 * A high bird of the world under the world (2027-01-01; render/wonders/highBirds.ts): a long thin body and two long wings that never beat, dark against the light overhead, which slides over them and
 * glints where one lies full to it. Each wing comes out of the body where it is told to, along it and round it: that is what is wrong with them. Far off it is never less than a few points across.
 * Beyond the lens's farthest reach it is drawn nearer and as much smaller, which looks the same. Render only.
 */

import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const HIGH_BIRD_VERT = /* glsl */ `
attribute vec2 aPart; // how far out along its wing (-1..1, right and left), and whether it is of a wing
attribute vec4 aAt; // where it is, and a chance of its own
attribute vec4 aGo; // the way it goes, how far it lies over, how large it is, how much of it shows
attribute vec4 aWings; // where the left wing and the right one come out along its body, and how far round it each is turned
uniform float uLeast; // the fewest points across
uniform vec2 uCatches; // how full it lies to the light as it begins to glint, and as it glints most (the cosine)
uniform vec3 uFrom; // where the light overhead is strongest
varying float vShow;
varying float vCaught;
${WONDER_VERT_GLSL}
void main() {
  vec3 away = aAt.xyz - cameraPosition;
  float d = max(length(away), 0.5), nearer = min(1.0, 112.0 / d);
  vec3 at = cameraPosition + away * nearer;
  float point = d * nearer / (0.5 * uRes.y * projectionMatrix[1][1]); // metres a point of the picture is there
  float size = max(aGo.z * nearer, uLeast * point), broad = max(1.0, 1.15 * point / (0.11 * size)); // (nor is a wing ever thinner than a point)
  vec3 f = vec3(sin(aGo.x), 0.0, cos(aGo.x)), side = vec3(f.z, 0.0, -f.x), over = vec3(0.0, 1.0, 0.0);
  vec3 up = cos(aGo.y) * over + sin(aGo.y) * side, out_ = cos(aGo.y) * side - sin(aGo.y) * over;
  vec3 p = position;
  if (aPart.y > 0.5) {
    float s = abs(aPart.x), way = sign(aPart.x);
    float root = way > 0.0 ? aWings.x : aWings.y, turn = way > 0.0 ? aWings.z : aWings.w;
    float flex = 0.012 * sin(uTime * 1.3 + aAt.w * 40.0) * s * s;
    vec2 q = vec2(way * 0.5 * s, 0.075 * s - 0.1 * s * s + flex);
    q = vec2(q.x * cos(turn) - q.y * sin(turn), q.x * sin(turn) + q.y * cos(turn));
    p = vec3(q, root + position.z * broad - 0.13 * s * s);
  } else p.xy *= broad;
  p = (out_ * p.x + up * p.y + f * p.z) * size;
  vCaught = smoothstep(uCatches.x, uCatches.y, abs(dot(up, normalize(uFrom))));
  vShow = aGo.w;
  wonderLight(at + p);
  vFog *= 0.35; // (against the light it is dark, and not the murk's own blue)
}
`;

export const HIGH_BIRD_FRAG = /* glsl */ `
uniform vec3 uSkin;
uniform vec3 uSheen;
uniform float uCaught;
varying float vShow;
varying float vCaught;
${WONDER_FRAG_GLSL}
void main() {
  if (vShow < 0.999 && bayer4(gl_FragCoord.xy) >= vShow) discard;
  vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)) + vec3(0.0, 1e-6, 0.0));
  vec4 c = wonderShade(uSkin, N, 0.2, uSheen * uCaught * vCaught);
  gl_FragColor = vec4(c.rgb, 0.75);
}
`;
