/**
 * A lit line under the water (2027-01-01; render/wonders/lakeFish.ts): at its head the one that draws it, a long small shape with its light along its side; behind it what the water keeps of it, that
 * frays and goes out. The small waves over it bend it and break it. Render only.
 */

import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

export const LAKE_FISH_VERT = /* glsl */ `
attribute vec4 aLine; // metres back along it, to which side of it, a chance of its own, how bright
attribute vec3 aTint;
uniform float uFogNear;
uniform float uFogFar;
varying vec4 vLine;
varying vec3 vTint;
varying vec2 vAt;
varying float vFog;
void main() {
  vLine = aLine;
  vTint = aTint;
  vAt = position.xz;
  vec4 vp = viewMatrix * vec4(position, 1.0);
  vFog = clamp((length(vp.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = projectionMatrix * vp;
}
`;

export const LAKE_FISH_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uLong; // how long the fish is, how long its line, how broad
varying vec4 vLine;
varying vec3 vTint;
varying vec2 vAt;
varying float vFog;
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
void main() {
  vec2 p = vAt * 3.1;
  float bent = sin(p.x * 2.3 + uTime * 1.3) * cos(p.y * 1.9 - uTime * 1.1), broken = 0.5 + 0.5 * sin(p.x * 4.1 - p.y * 3.3 + uTime * 1.7 + 2.0 * bent);
  float back = vLine.x, side = vLine.y + 0.22 * bent;
  float body = clamp(back / uLong.x, 0.0, 1.0);
  float half_ = 0.62 * pow(sin(3.1416 * pow(body, 0.72)), 0.8) * step(back, uLong.x); // the fish: a spindle
  float fish = smoothstep(half_, half_ * 0.45, abs(side)) * step(0.02, half_);
  float row = fish * (0.45 + 0.75 * smoothstep(0.3, 0.0, abs(abs(side) - half_ * 0.55))); // (its lights are along its sides)
  float gone = clamp((back - uLong.x * 0.7) / (uLong.y - uLong.x * 0.7), 0.0, 1.0);
  float line = exp(-side * side * (5.0 - 3.2 * gone)) * (1.0 - gone) * (1.0 - gone) * step(uLong.x * 0.5, back) * (0.35 + 0.65 * broken);
  float a = (row + 0.72 * line + 0.13 * exp(-side * side * 2.0) * (1.0 - gone)) * vLine.w * smoothstep(1.0, 0.72, abs(vLine.y)) * (1.0 - 0.7 * vFog);
  if (a < 0.01) discard;
  gl_FragColor = vec4(keepWhole(vec3(0.0), vTint * a, 0.0), 1.0);
}
`;
