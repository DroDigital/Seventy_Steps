/**
 * The true stars, each a point drawn over the dome (2026-12-31; docs/SKIES.md; render/starField.ts): where it stands in the sky, as bright as it is and of its own colour, the bright ones with
 * a small cross of light. Each asks the sky itself, once, how much cloud lies before it, and whether the moon, a globe or an arch does (shaders/skyParts.ts).
 */

import { HOURS } from '../../data/hours';
import { FACE_AT_GLSL } from './skyFace';
import { SKY_PARTS_GLSL } from './skyParts';

const F = (n: number): string => n.toFixed(4);
const POLE = HOURS.pole.map((x) => x / Math.hypot(...HOURS.pole));

export const STAR_VERT = /* glsl */ `
attribute vec3 odd; // the same star thrown elsewhere: a dream's sky
attribute vec4 star; // its magnitude, its colour index, a chance of its own, and what it is: 0 a star, 1 and 2 of a figure that hangs over a place, 3 the new star
uniform mat3 uSkyFrame; // from the heavens' own frame to this land's, at the start of the night
uniform float uOdd; // 0..1: whether the sky is a dream's
uniform vec4 uStarLook; // how bright, how large, how much of the field shows, and the new star's magnitude
uniform vec4 uFigure; // which figure hangs over the place, its flaring, and the place's bearing and height
uniform vec3 uFigureTint;
uniform float uTurn;
uniform float uCrawl;
uniform float uTrail;
uniform float uOpen;
uniform float uOrbs;
uniform float uOmen; // the figure the stars fall into (shaders/skyOmen.ts): round it they go out, so that it is read
uniform vec3 uOmenAt;
uniform float uOmenSize;
uniform float uTall; // rows of the picture
varying vec3 vTint;
varying vec2 vSize; // its point's pixels across, and how bright its cross is
${SKY_PARTS_GLSL}
${FACE_AT_GLSL}
vec3 carried(vec3 v, float ang) { // about the pole the night wheels on
  vec3 k = vec3(${POLE.map(F).join(', ')});
  return v * cos(ang) + cross(k, v) * sin(ang) + k * dot(k, v) * (1.0 - cos(ang));
}
vec3 warmth(float bv) {
  vec3 c = mix(vec3(0.62, 0.75, 1.0), vec3(0.86, 0.91, 1.0), smoothstep(-0.3, 0.1, bv));
  c = mix(c, vec3(1.0, 0.95, 0.84), smoothstep(0.2, 0.7, bv));
  c = mix(c, vec3(1.0, 0.78, 0.52), smoothstep(0.7, 1.35, bv));
  return mix(c, vec3(1.0, 0.56, 0.34), smoothstep(1.35, 1.9, bv));
}
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // (not seen, until it is found to be)
  gl_PointSize = 1.0;
  vTint = vec3(0.0);
  vSize = vec2(1.0, 0.0);
  float kind = star.w;
  float mag = star.x;
  vec3 tint = warmth(star.y);
  vec3 d;
  float shown = uStarLook.z * uOpen;
  if (kind > 0.5 && kind < 2.5) {
    if (abs(uFigure.x - kind) > 0.5) return;
    float up = uFigure.w + position.y;
    float az = uFigure.z - position.x / max(cos(up), 0.3); // to the right is toward a lesser bearing
    d = vec3(sin(az) * cos(up), sin(up), cos(az) * cos(up));
    tint = uFigureTint;
    if (uFigure.y > 0.0) mag -= 1.1 * uFigure.y * smoothstep(0.55, 1.0, sn(vec2(uTime * 0.33 + star.z * 31.0, 4.0), star.z * 9.0)); // it flares
  } else {
    d = carried(uSkyFrame * normalize(mix(position, odd, uOdd)), uCrawl - uTurn);
    if (kind > 2.5) mag = uStarLook.w;
    shown *= 1.0 - smoothstep(0.004, 0.03, uTrail); // (a failing mind's stars streak: the dome draws those)
  }
  if (shown <= 0.001 || d.y < 0.01 || mag > 6.0) return;
  vec2 cut;
  float pane;
  vec3 true1 = trueWay(d, cut, pane); // where the sky is broken it is seen to one side
  vec3 at = normalize(2.0 * d - true1);
  vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * at * 60.0, 1.0);
  if (clip.w <= 0.0 || abs(clip.x) > clip.w * 1.02 || abs(clip.y) > clip.w * 1.02) return;
  vec3 m = normalize(uMoonDir);
  float a = acos(clamp(dot(d, m), -1.0, 1.0));
  float dimmed = 1.0;
  if (uMoon > 0.0) {
    if (a < uMoon * (1.0 + uMoonSwell) * 1.05) return;
    dimmed *= 1.0 - 0.75 * exp(-a * 3.2);
    if (uWorldA.w > 0.001) for (int i = 0; i < 2; i++) if (distance(d, falseMoon(i, m)) < uMoon * FALSE_MOONS[i].w * 1.25) return;
  }
  if (uWorldA.y > 0.001) dimmed *= 1.0 - globeHides(d) * uWorldA.y;
  if (uWorldA.z > 0.001) dimmed *= 1.0 - gateHides(d) * uWorldA.z;
  if (uOrbs > 0.001) for (int i = 0; i < GLOBES; i++) { vec4 O = globeAt(i, uTime); if (dot(d, O.xyz) > cos(O.w)) dimmed *= 1.0 - uOrbs; }
  if (uFaceIn > 0.001) { // and none stands where the face in the stars has its eyes (shaders/skyFace.ts)
    vec2 p = faceAt(at);
    if (length(p) < 1.0) dimmed *= 1.0 - 0.9 * min(1.0, 1.6 * faceHides(p, faceSoft(p)) * uFaceIn);
  }
  if (uOmen > 0.001) dimmed *= 1.0 - 0.85 * uOmen * (1.0 - smoothstep(0.85, 1.45, acos(clamp(dot(at, normalize(uOmenAt)), -1.0, 1.0)) / uOmenSize));
  if (dimmed <= 0.01) return;
  vec3 tone = skyTone(d);
  float ov = clamp(uOver * 1.7 - 0.7 * smoothstep(0.0, 0.9, d.y), 0.0, 1.0);
  if (ov >= 1.0) return; // (not through a storm's ceiling, however thin it is there)
  float cloud = 1.0 - (1.0 - skyWeather(d, m, a, vec3(0.0)).a) * (1.0 - skyCover(d, m, tone, uMoonColor, a).a * (1.0 - 0.9 * ov));
  float through = pow(max(1.0 - cloud, 0.0), 1.6) * (1.0 - ov);
  float low = smoothstep(0.02, 0.34, d.y); // the thick air near the horizon dims and reddens it, and it twinkles there the more
  float light = pow(2.512, -0.54 * (mag - 1.9)) * uStarLook.x; // (as the eye has it: not by the light but by its root)
  float beat = sin(uTime * (2.3 + 3.1 * star.z) + star.z * 60.0) * 0.6 + sin(uTime * (5.1 + 2.0 * star.z) + star.z * 23.0) * 0.4;
  light *= (1.0 + (0.32 - 0.2 * low) * beat) * (0.1 + 0.9 * low) * dimmed * through;
  tint = mix(tint * vec3(1.0, 0.72, 0.5), tint, 0.3 + 0.7 * low);
  if (light < 0.012) return;
  float rows = uTall / 360.0 * uStarLook.y; // (its size keeps its share of the picture)
  float wide = 1.0;
  float glint = 0.0;
  if (light > 0.8) { wide = 3.0; glint = 0.3 + 0.2 * min(light, 2.0); }
  if (light > 1.75) wide = 5.0;
  wide = max(1.0, floor(wide * rows + 0.5));
  if (wide > 1.0) wide += 1.0 - mod(wide, 2.0); // odd, so that it has a middle
  vTint = tint * min(light, 1.0) * shown;
  vSize = vec2(wide, glint);
  gl_PointSize = wide;
  vec2 px = vec2(uTall * projectionMatrix[1][1] / projectionMatrix[0][0], uTall); // set on the middle of a pixel, so that it does not break in two
  vec2 on = (floor((clip.xy / clip.w * 0.5 + 0.5) * px) + 0.5) / px * 2.0 - 1.0;
  gl_Position = vec4(on * clip.w, 0.0, clip.w);
}
`;

export const STAR_FRAG = /* glsl */ `
varying vec3 vTint;
varying vec2 vSize;
void main() {
  vec2 p = floor(gl_PointCoord * vSize.x) - floor(vSize.x * 0.5); // whole pixels from its middle
  float r = max(abs(p.x), abs(p.y));
  float k = 1.0;
  if (vSize.x > 1.5) {
    float half1 = floor(vSize.x * 0.5);
    float core = 1.0 - smoothstep(0.0, max(half1 * 0.6, 0.8), length(p));
    float arm = min(abs(p.x), abs(p.y)) < 0.5 ? vSize.y * (1.0 - r / (half1 + 1.0)) : 0.0;
    k = max(core, arm);
  }
  if (k <= 0.004) discard;
  gl_FragColor = vec4(vTint * k, 1.0);
}
`;
