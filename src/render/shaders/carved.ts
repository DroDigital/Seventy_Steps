/**
 * The sculptures of the Stairs of Slumber (2027-01-02; render/gulf/statues.ts): each in Tripo Studio's own picture, lit as whatever is solid among the wonders is (wonderLit.ts), by a fire of its own where the
 * game's lamps do not reach it. What stands on the stair is lit as the step under it is, and no otherwise (2027-01-02, asked: "never look out of place because of different lighting"); what hangs in the gulf by
 * itself goes over into the emptiness with the distance, and what stands in the deep comes out of it from its foot up.
 */

import { VOID } from './gulf';
import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const CARVED_VERT = /* glsl */ `
attribute float aAo;
attribute vec4 aFire; // a fire that lights it, and how strong
attribute vec4 aMore; // how light its stone is (less than nothing: it hangs out there by itself, and the emptiness takes it with the distance), the height its foot is at and the metres in which it comes out of the dark, and the z behind which it is cut away
varying vec3 vN;
varying vec2 vUv;
varying float vAo;
varying vec4 vFire;
varying vec4 vMore;
varying vec3 vOwn; // the point in metres of its own, and the way it faces there: the stone's grain goes with it when it turns
varying vec3 vFace;
${WONDER_VERT_GLSL}
void main() {
  vec4 at = instanceMatrix * vec4(position, 1.0);
  vN = mat3(instanceMatrix) * (normal / max(vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)), 1e-6));
  vUv = uv;
  vOwn = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vFace = normal;
  vAo = aAo;
  vFire = aFire;
  vMore = aMore;
  wonderLight(at.xyz);
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99998);
}
`;

export const CARVED_FRAG = /* glsl */ `
uniform sampler2D uSkin;
uniform vec4 uStony; // the stone it is cut of, and how far its own colours are drawn to that (its light and dark stay)
uniform sampler2D uGrain; // what it is cut of, in the world's own picture of it (its height in the alpha), for the eye that is near
uniform vec4 uGrainOf; // one over the metres a tile of it is laid over, one over how bright it is, how much of it is seen, and how deep it is cut, in metres
uniform float uFade;
uniform vec3 uFireTone;
uniform float uTime;
varying vec3 vN;
varying vec2 vUv;
varying float vAo;
varying vec4 vFire;
varying vec4 vMore;
varying vec3 vOwn;
varying vec3 vFace;
${WONDER_FRAG_GLSL}${VOID}
// Tripo's picture of a thing of ten metres has nothing in it for an eye at two: there it has the grain of the stone it is cut of, the same that the steps have, and the light catches in it
vec3 grained(vec3 skin, inout vec3 N, float d) {
  float near = uGrainOf.z * (1.0 - smoothstep(7.0, 19.0, d)) * (1.0 - 0.85 * smoothstep(0.34, 0.5, dot(skin, vec3(0.3, 0.59, 0.11)))); // (not on what is pale of it: the fungi on the oaks are no bark)
  vec3 w = pow(abs(normalize(vFace)), vec3(4.0));
  w /= w.x + w.y + w.z;
  vec3 p = vOwn * uGrainOf.x;
  vec4 g = texture2D(uGrain, p.zy) * w.x + texture2D(uGrain, p.xz) * w.y + texture2D(uGrain, p.xy) * w.z;
  vec3 sx = dFdx(vWorld), sy = dFdy(vWorld), rx = cross(sy, N), ry = cross(N, sx);
  float det = dot(sx, rx);
  vec3 slope = sign(det) * (dFdx(g.a) * rx + dFdy(g.a) * ry) * uGrainOf.w;
  if (near <= 0.0) return skin;
  N = normalize(mix(N, normalize(abs(det) * N - slope), near * step(1e-9, abs(det))));
  return skin * mix(1.0, clamp(dot(g.rgb, vec3(0.3, 0.59, 0.11)) * uGrainOf.y, 0.4, 1.7), near);
}
void main() {
  if (vWorld.z > vMore.w) discard;
  vec3 to = vWorld - cameraPosition;
  float d = length(to);
  float doorway = vMore.w < 1.0e5 ? 2.1 : 1.0; // (what is built about a way through lets the lens go through with who walks there)
  if (smoothstep(0.9, 1.7, d / doorway) < bayer4(gl_FragCoord.xy)) discard; // (it does not fill the lens)
  vec3 dir = to / d, N = normalize(vN), there = voidAt(dir);
  vec3 skin = texture2D(uSkin, vUv).rgb * abs(vMore.x);
  float out_ = vMore.x < 0.0 || vMore.z > 0.0 ? 1.0 : 0.0;
  skin = grained(skin, N, d);
  skin = mix(skin, uStony.rgb * dot(skin, vec3(0.3, 0.59, 0.11)), uStony.a);
  skin *= 0.3 + 0.7 * vAo;
  vec3 own = vec3(0.0);
  if (vFire.w > 0.0) {
    vec3 f = vFire.xyz - vWorld;
    float f2 = dot(f, f);
    float beat = 0.9 + 0.1 * sin(uTime * 7.3 + vFire.x) * sin(uTime * 4.1 + vFire.z);
    own += skin * uFireTone * vFire.w * beat * (0.12 + 0.88 * max(dot(N, f / sqrt(f2)), 0.0)) / (4.0 + f2 * 0.11);
  }
  own += there * out_ * (0.55 + 0.45 * vAo) * 0.6 * pow(1.0 - abs(dot(N, dir)), 3.2); // (what hangs there by itself has an edge from what is behind it; what stands on the stair has the stair's light and no other)
  vec3 c = wonderShade(skin, N, 0.0, own).rgb;
  float seen = mix(1.0, exp(-max(d - 10.0, 0.0) / uFade), out_) * smoothstep(0.0, max(vMore.z, 0.01), vWorld.y - vMore.y + (vMore.z > 0.0 ? 0.0 : 1.0));
  gl_FragColor = vec4(mix(there, c, seen), 1.0);
}
`;
