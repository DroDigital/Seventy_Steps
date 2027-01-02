/**
 * The shaders of the second exposure (render/secondSight.ts; data/ailPicture.ts `SECOND_SIGHT`): the one that keeps a picture and how near what it shows stood, and the one that lays two of those kept over the
 * picture as it is. Pure GLSL.
 */

import { SECOND_SIGHT as S } from '../../data/ailPicture';

const f = (n: number): string => n.toFixed(4);

/** How near what a pixel shows stands: 1 at the eye, half at six metres, nothing in the sky. Kept in a picture's alpha. */
const NEARNESS = /* glsl */ `
uniform sampler2D tDepth;
uniform mat4 uProjInv;
float nearness(vec2 uv) {
  vec4 p = uProjInv * vec4(uv * 2.0 - 1.0, texture(tDepth, uv).r * 2.0 - 1.0, 1.0);
  return 6.0 / (6.0 + max(-p.z / p.w, 0.0));
}
`;

export const KEEP_FRAG = /* glsl */ `
uniform sampler2D tPicture;
uniform vec2 uRes;
${NEARNESS}
void main() {
  vec2 uv = (floor(gl_FragCoord.xy) + 0.5) / uRes;
  gl_FragColor = vec4(texture(tPicture, uv).rgb, nearness(uv));
}
`;

export const SECOND_FRAG = /* glsl */ `
uniform sampler2D tThen; // the picture as it was a moment ago...
uniform sampler2D tSince; // ...and the next one kept
uniform float uBetween; // how far between the two it is
uniform vec2 uRes;
uniform vec4 uAside; // xy how far aside the second stands (UV), z how far it leans, w how much of it there is
uniform float uDark; // how far the picture has gone black (a death's fade)
${NEARNESS}
vec4 kept(vec2 uv) {
  return mix(texture(tThen, uv), texture(tSince, uv), uBetween);
}
void main() {
  vec2 uv = (floor(gl_FragCoord.xy) + 0.5) / uRes;
  vec2 ca = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  vec2 at = uv - uAside.xy - vec2(ca.y * uAside.z, 0.0);
  float k = uAside.w * (0.2 + 0.8 * smoothstep(0.12, 0.5, length(ca))) * (1.0 - uDark);
  k *= smoothstep(0.0, 0.13, min(at.x, 1.0 - at.x)); // (past its own edge a plate has nothing)
  vec4 then = kept(at);
  k *= 1.0 - smoothstep(0.012, 0.06, nearness(uv) - then.a); // what stands nearer hides it: it is in the place, and not on the glass
  if (k < 0.004) discard;
  vec3 c = mix(then.rgb, vec3(dot(then.rgb, vec3(0.2126, 0.7152, 0.0722))), ${f(S.grey)});
  c = max(c - ${f(S.floor)}, 0.0);
  gl_FragColor = vec4(c * k * ${f(S.light)}, k * ${f(S.dims)}); // laid as light is on a plate: most where the first has none (the blending: secondSight.ts)
}
`;
