/**
 * A window by night, as a film sees it (2026-12-26, asked for: "the reflections pop in instantly"; render/film/filmPane.ts): over what goes by beyond it, the room before it, which the glass throws
 * back all the time. How much of the room is seen is only how dark it is outside, and how used to that the eye has grown. Pure GLSL.
 */

import { LIGHT_GLSL } from './filmView';

export const PANE_VERT = /* glsl */ `
varying vec3 vAt;
varying vec3 vWay;
varying vec2 vLens; // how the lens lays metres in its depth
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  vWay = mat3(modelMatrix) * normal;
  vLens = vec2(projectionMatrix[2][2], projectionMatrix[3][2]);
  gl_Position = projectionMatrix * viewMatrix * at;
}
`;

export const PANE_FRAG = /* glsl */ `
${LIGHT_GLSL}
uniform float uDepthOnly;
uniform sampler2D tRoom; // the room, seen from as far behind the glass as the lens is before it...
uniform sampler2D tDeep; // ...and how far off all of that is
uniform mat4 uInto; // from the world into that picture...
uniform mat4 uFrom; // ...and from it to where a thing is before that lens
uniform vec4 uPane; // of the light that falls straight on it the glass throws back so much; how much the lens looks at what is in it and not beyond it; how misted it is; its foot, metres
uniform vec4 uBounds; // its middle along the wall and its half breadth; its middle's height and its half height
varying vec3 vAt;
varying vec3 vWay;
varying vec2 vLens;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}

void main() {
  gl_FragDepth = gl_FragCoord.z;
  if (uDepthOnly < 0.0) discard; // (nothing is seen in it that is itself seen in something)
  vec2 warp = 0.0016 * (vec2(soft(vAt.zy * 5.0), soft(vAt.yz * 4.0 + 9.0)) - 0.5); // (drawn glass, nowhere quite flat)
  vec4 q = uInto * vec4(vAt, 1.0);
  vec2 uv = q.xy / q.w + warp;
  // what is sharp in it is as far off as it seems to be: the way to the glass and on from it
  vec4 v = uFrom * vec4(uv, texture(tDeep, uv).r, 1.0);
  float metres = 1.0 / mix(1.0 / 180.0, 1.0 / clamp(-v.z / v.w, 0.1, 180.0), uPane.y);
  gl_FragDepth = clamp(0.5 - 0.5 * vLens.x + 0.5 * vLens.y / metres, 0.0, 1.0);
  if (uDepthOnly > 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec3 to = normalize(cameraPosition - vAt), n = normalize(vWay);
  float at = abs(dot(n, to));
  float share = uPane.x + (1.0 - uPane.x) * pow(1.0 - at, 5.0);
  vec2 far = vec2(0.0021, 0.0008) * (1.4 - at);
  vec3 room = 0.62 * lightOf(max(texture(tRoom, uv).rgb, 0.0)) + 0.38 * lightOf(max(texture(tRoom, uv + far).rgb, 0.0)); // (from its near face, and from its far one)
  // breath and cold: misted along its edges, most at its foot
  vec2 e = abs(vec2(vAt.z + vAt.x, vAt.y) - uBounds.xz) / uBounds.yw;
  float rim = max(smoothstep(0.62, 1.05, max(e.x, e.y)), smoothstep(0.42, 0.0, vAt.y - uPane.w));
  float mist = uPane.z * rim * (0.35 + 0.65 * soft(vAt.zy * 9.0)) * (0.7 + 0.3 * soft(vAt.zy * 70.0));
  vec3 lit = lightOf(textureLod(tRoom, vec2(0.5), 6.0).rgb);
  vec3 back = room * share * (1.0 - 0.6 * mist) + (lit * 0.05 + vec3(0.0011, 0.0013, 0.0017)) * mist;
  vec3 c = min(shownOf(back), vec3(1.5));
  gl_FragColor = vec4(c, clamp(max(max(c.r, c.g), c.b) + 0.45 * mist, 0.0, 1.0));
}
`;
