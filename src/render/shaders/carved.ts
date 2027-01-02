/**
 * The sculptures of the Stairs of Slumber (2027-01-02; render/gulf/statues.ts): each in Tripo Studio's own picture, lit as whatever is solid among the wonders is (wonderLit.ts), by a fire of its own where the
 * game's lamps do not reach it, and by what the gulf gives behind and about it, so that it stands out from the dark by its edge. What is far off goes over into the emptiness, and what stands in the deep comes
 * out of it from its foot up.
 */

import { VOID } from './gulf';
import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const CARVED_VERT = /* glsl */ `
attribute float aAo;
attribute vec4 aFire; // a fire that lights it, and how strong
attribute vec4 aMore; // how light its stone is (less than nothing: it stands under rock, and nothing of the gulf reaches it), the height its foot is at and the metres in which it comes out of the dark, and the z behind which it is cut away
varying vec3 vN;
varying vec2 vUv;
varying float vAo;
varying vec4 vFire;
varying vec4 vMore;
${WONDER_VERT_GLSL}
void main() {
  vec4 at = instanceMatrix * vec4(position, 1.0);
  vN = mat3(instanceMatrix) * (normal / max(vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)), 1e-6));
  vUv = uv;
  vAo = aAo;
  vFire = aFire;
  vMore = aMore;
  wonderLight(at.xyz);
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99998);
}
`;

export const CARVED_FRAG = /* glsl */ `
uniform sampler2D uSkin;
uniform float uFade;
uniform vec3 uFireTone;
uniform float uTime;
varying vec3 vN;
varying vec2 vUv;
varying float vAo;
varying vec4 vFire;
varying vec4 vMore;
${WONDER_FRAG_GLSL}${VOID}
void main() {
  if (vWorld.z > vMore.w) discard;
  vec3 to = vWorld - cameraPosition;
  float d = length(to);
  if (smoothstep(0.9, 1.7, d) < bayer4(gl_FragCoord.xy)) discard; // (it does not fill the lens)
  vec3 dir = to / d, N = normalize(vN), there = voidAt(dir);
  vec3 skin = texture2D(uSkin, vUv).rgb * abs(vMore.x);
  float open_ = vMore.x < 0.0 ? 0.16 : 1.0;
  float ao = 0.3 + 0.7 * vAo;
  vec3 own = skin * ao * (voidAt(N) * 1.2 + 0.3 * uLevel + starlight(N)) * open_;
  if (vFire.w > 0.0) {
    vec3 f = vFire.xyz - vWorld;
    float f2 = dot(f, f);
    float beat = 0.9 + 0.1 * sin(uTime * 7.3 + vFire.x) * sin(uTime * 4.1 + vFire.z);
    own += skin * ao * uFireTone * vFire.w * beat * (0.12 + 0.88 * max(dot(N, f / sqrt(f2)), 0.0)) / (4.0 + f2 * 0.11);
  }
  own += there * open_ * (0.55 + 0.45 * vAo) * 0.95 * pow(1.0 - abs(dot(N, dir)), 3.2);
  vec3 c = wonderShade(skin * ao, N, 0.0, own).rgb;
  float seen = exp(-max(d - 10.0, 0.0) / uFade) * smoothstep(0.0, max(vMore.z, 0.01), vWorld.y - vMore.y + (vMore.z > 0.0 ? 0.0 : 1.0));
  gl_FragColor = vec4(mix(there * open_, c, seen), 1.0);
}
`;
