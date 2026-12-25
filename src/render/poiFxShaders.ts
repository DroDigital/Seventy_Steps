/**
 * How the phenomena of the points of interest are drawn (render/poiFx.ts lays them; 2026-12-25: each was a flat card with bars across it, cut
 * hard by whatever stood in it). A column has a core that sways, smoke climbing round it and three threads wound about it, near ones bright and
 * far ones dim; a curtain's rays fold and part; a ring stands a low veil on its outer line; what any of them stands on is lit in patches that
 * turn. Each is thinned where the world stands close behind it (softParticles.ts). All in one hue, paler where it is hottest.
 */

import { NOISE_GLSL } from './shaders/common';
import { SOFT_GLSL } from './softParticles';

/**
 * Value noise on a lattice that closes on itself every `period` cells across (0: never), so what goes round has no seam. By the world's own
 * hash (2026-12-25): the one it had multiplied a cell's number by hundreds, and these cells go by with the time, so an hour into a game too
 * few of a float's digits were left to tell one from the next, and the smoke stood still.
 */
export const NOISE = /* glsl */ `
${NOISE_GLSL}
float cellAt(vec2 i, float period) { return hash12(vec2(period > 0.0 ? mod(i.x, period) : i.x, i.y)); }
float vnoise(vec2 p, float period) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cellAt(i, period), cellAt(i + vec2(1.0, 0.0), period), f.x), mix(cellAt(i + vec2(0.0, 1.0), period), cellAt(i + vec2(1.0, 1.0), period), f.x), f.y);
}
`;

const HEAD = /* glsl */ `
#include <packing>
uniform vec3 uColor;
uniform float uAlpha;
uniform float uTime;
varying vec2 vUv;
varying vec3 vAt; // metres from its foot
varying float vDepth; // metres from the lens
${SOFT_GLSL}
${NOISE}
/** The hue at \`a\` of its strength, paler by \`hot\`, thinned before what stands behind it. */
void lay(float a, float hot) {
  gl_FragColor = vec4(mix(uColor, vec3(1.0), clamp(hot, 0.0, 0.7)), clamp(uAlpha * a, 0.0, 1.0) * softShare(vDepth));
}
`;

/** Its geometry as it lies, `uFore` metres nearer the lens than it is: a card through the middle of a stone lies over the near half of it. */
export const PHENOMENON_VERT = /* glsl */ `
uniform float uFore;
varying vec2 vUv;
varying vec3 vAt;
varying float vDepth;
void main() {
  vUv = uv;
  vAt = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  mv.z += min(uFore, max(0.0, -mv.z - 0.5));
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

/** A curtain's: its folds come and go, wider the higher they hang. */
export const CURTAIN_VERT = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying vec3 vAt;
varying float vDepth;
void main() {
  vUv = uv;
  vAt = position;
  float round = uv.x * 6.283185;
  float fold = sin(round * 3.0 + uTime * 0.31) * 0.07 + sin(round * 7.0 - uTime * 0.47 + uv.y * 2.0) * 0.045 + sin(round * 13.0 + uTime * 0.6) * 0.02;
  vec3 p = position;
  p.xz *= 1.0 + fold * (0.45 + 0.9 * uv.y);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const FORMS = {
  /** A card `vAt` metres across and high, kept turned to the eye. */
  column: HEAD + /* glsl */ `
void main() {
  float v = vAt.y;
  float up = smoothstep(0.0, 4.0, v);
  float x = vAt.x - up * (0.26 * sin(v * 0.23 + uTime * 0.5) + 0.12 * sin(v * 0.71 - uTime * 0.8));
  float wide = 0.3 + 1.0 * exp(-v * 0.55) + 0.022 * v;
  float smoke = vnoise(vec2(x * 1.9 + 3.0, v * 0.5 - uTime * 1.5), 0.0) * 0.6 + vnoise(vec2(x * 4.1, v * 1.1 - uTime * 2.3), 0.0) * 0.4;
  float drift = vnoise(vec2(x * 0.8 + 11.0, v * 0.22 - uTime * 0.7), 0.0);
  float core = exp(-(x * x) / (wide * wide));
  float skirt = exp(-abs(x) / (0.9 + 0.045 * v)) * drift * drift;
  float threads = 0.0;
  for (int k = 0; k < 3; k++) {
    float turn = v * 0.95 - uTime * 1.25 + float(k) * 2.0944;
    float off = x - sin(turn) * (0.62 + 0.3 * sin(v * 0.21 + float(k)) + 0.02 * v);
    threads += exp(-(off * off) / 0.0085) * (0.18 + 0.82 * smoothstep(-0.7, 1.0, cos(turn)));
  }
  float knots = pow(0.5 + 0.5 * sin(v * 0.62 - uTime * 2.4), 10.0);
  float rise = smoothstep(0.0, 0.35, v) * pow(max(0.0, 1.0 - vUv.y), 1.5) * smoothstep(0.5, 0.3, abs(vUv.x - 0.5));
  float a = (core * (0.16 + 0.62 * smoke) + core * knots * 0.3 + skirt * 0.42 + threads * 0.6) * rise;
  lay(a, core * smoke * 0.6 + threads * 0.35);
}`,
  /** Thin lines and rays turning on the ground, and the faint light they shed on it. */
  ring: HEAD + /* glsl */ `
float line(float off, float wide) { return 1.0 - smoothstep(0.0, wide, abs(off)); }
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float turn = atan(p.y, p.x) / 6.283185; // (a whole number of dashes and rays to the turn, so none is cut at its seam)
  float outer = line(r - 0.9, 0.035) * step(0.45, fract(turn * 15.0 + uTime * 0.22));
  float inner = line(r - 0.62, 0.03) * step(0.5, fract(turn * 23.0 - uTime * 0.3));
  float spokes = line(0.5 - abs(fract(turn * 6.0 + uTime * 0.05) - 0.5), 0.02) * step(0.62, r) * step(r, 0.9);
  float shed = (exp(-abs(r - 0.9) * 26.0) + exp(-abs(r - 0.62) * 30.0)) * 0.13 * smoothstep(0.94, 0.91, r) * smoothstep(0.58, 0.61, r);
  float pulse = 0.7 + 0.3 * sin(uTime * 1.6);
  lay(0.85 * pulse * clamp(outer + inner + spokes * 0.6, 0.0, 1.0) + shed, (outer + inner) * 0.3);
}`,
  /** The veil on a ring's outer line: low flames of light that run round it. */
  veil: HEAD + /* glsl */ `
void main() {
  float x = vUv.x;
  float tongue = vnoise(vec2(x * 60.0 - uTime * 0.9, uTime * 0.7), 60.0) * 0.65 + vnoise(vec2(x * 160.0 + uTime * 1.6, uTime * 1.3), 160.0) * 0.35;
  float a = smoothstep(tongue, tongue * 0.15, vUv.y) * (1.0 - vUv.y) * smoothstep(0.0, 0.05, vUv.y);
  float gaps = 0.35 + 0.65 * vnoise(vec2(x * 9.0 + uTime * 0.16, 3.0), 9.0);
  lay(a * gaps * 0.62, 0.3 * (1.0 - vUv.y) * tongue);
}`,
  /** One of a curtain's sheets: long rays from a bright hem, folding, and open in places. */
  curtain: HEAD + /* glsl */ `
uniform float uShift;
void main() {
  float x = vUv.x;
  float lean = vnoise(vec2(x * 12.0 + uTime * 0.12, uTime * 0.09 + uShift), 12.0) * 0.35;
  float rays = vnoise(vec2((x + lean * vUv.y * 0.06) * 46.0 + uShift, uTime * 0.35), 46.0);
  float fine = vnoise(vec2((x + lean * vUv.y * 0.05) * 170.0, uTime * 0.8 + uShift), 170.0);
  float open = smoothstep(0.3, 0.72, vnoise(vec2(x * 5.0 + uTime * 0.045 + uShift, uTime * 0.05), 5.0));
  float tall = 0.35 + 0.65 * rays;
  float hem = smoothstep(0.0, 0.05 + 0.06 * fine, vUv.y);
  float a = hem * exp(-vUv.y * 2.6 / tall) * smoothstep(1.0, 0.7, vUv.y) * (0.2 + 0.8 * rays * rays) * (0.45 + 0.55 * fine) * open;
  lay(a * 0.95, 0.4 * exp(-vUv.y * 9.0) * rays);
}`,
  /** What it stands on, lit in patches that turn about its middle. */
  pool: HEAD + /* glsl */ `
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float turn = atan(p.y, p.x) / 6.283185;
  float swirl = vnoise(vec2(turn * 7.0 + r * 2.4 - uTime * 0.12, r * 5.0 - uTime * 0.35), 0.0) * smoothstep(0.5, 0.42, abs(turn)) + vnoise(vec2(p.x * 3.0 + uTime * 0.1, p.y * 3.0), 0.0) * 0.6;
  float a = smoothstep(1.0, 0.0, r) * smoothstep(1.0, 0.0, r) * (0.3 + 0.7 * swirl);
  lay(a * 0.5, 0.2 * (1.0 - r));
}`,
} as const;

export const MOTE_VERT = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uHeight;
uniform float uSize;
varying float vTw;
varying float vHot;
void main() {
  vec3 p = position;
  float own = fract(aSeed * 7.0);
  float t = fract(aSeed + uTime * (0.02 + 0.035 * own));
  p.y += t * uHeight * (0.35 + 0.65 * fract(aSeed * 13.0));
  float wind = uTime * (0.3 + 0.4 * own) + aSeed * 40.0;
  p.x += sin(wind) * (0.3 + 0.9 * t);
  p.z += cos(wind * 0.86) * (0.3 + 0.9 * t);
  vTw = sin(t * 3.14159) * (0.45 + 0.55 * sin(uTime * (2.0 + 3.0 * own) + aSeed * 90.0));
  vHot = own;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = clamp(uSize * (0.45 + 1.1 * own * own) * 260.0 / max(1.0, -mv.z), 1.5, 14.0);
  gl_Position = projectionMatrix * mv;
}
`;
/** A spark: a hot point in a soft glow of its own. */
export const MOTE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uAlpha;
varying float vTw;
varying float vHot;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float point = smoothstep(0.42, 0.1, d);
  float glow = smoothstep(1.0, 0.1, d);
  gl_FragColor = vec4(mix(uColor, vec3(1.0), point * (0.25 + 0.35 * vHot)), uAlpha * max(0.0, vTw) * (point * 0.9 + glow * glow * 0.4));
}
`;
