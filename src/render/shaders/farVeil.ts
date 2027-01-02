/**
 * The banks of cloud that stand among the far bodies, and the lights that shine over them (2026-12-31; docs/HORIZON.md; render/far/farVeils.ts,
 * render/far/farLights.ts). A bank is a card facing its realm, its cloud rolled along by the realm's wind, thick at its middle and torn at its
 * edges, lit by the moon from over it, silver along its top; it takes the depth of the far land, so a summit stands out of it and what is behind
 * is dimmed. A town's glow lies over its roofs; a lamp turns. All of it premultiplied: a light has no alpha, and adds.
 */

import { BEAM } from '../../data/horizonLife';
import { FAR_PLACE_GLSL } from './farPlace';
import { OVER_SKY_GLSL } from './overSky';
import { FAR_AIR_GLSL, FAR_AIR_UNIFORMS, FAR_NOISE_GLSL } from './skylineFar';

export const FAR_VEIL_VERT = /* glsl */ `
varying vec2 vAt; // metres across it from its middle, and up from its foot
varying vec2 vUnit; // -1..1 across, 0..1 up
varying vec3 vView;
varying float vOver;
uniform vec2 uSize;
uniform float uFoot;
${FAR_PLACE_GLSL}
void main() {
  vUnit = vec2(position.x * 2.0, position.y + 0.5);
  vAt = vec2(position.x * uSize.x, (position.y + 0.5) * uSize.y);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vOver = world.y - uFoot;
  world = farPlace(world);
  vView = world.xyz - cameraPosition;
  gl_Position = farClip(world);
}`;

export const FAR_VEIL_FRAG = /* glsl */ `
uniform vec2 uSize; uniform float uThick; uniform float uSeed; uniform float uAlpha; uniform float uWink; uniform float uWind;
uniform vec3 uLightColor; uniform float uMoonRound; uniform vec3 uMoonRef;
uniform vec4 uHeap; // cumulus: the light of the city in it, and whether it is that
varying vec2 vAt; varying vec2 vUnit; varying vec3 vView; varying float vOver;
${FAR_AIR_UNIFORMS}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
${FAR_NOISE_GLSL}
${FAR_AIR_GLSL}
${OVER_SKY_GLSL}
float billow(vec2 p) { // wisps drawn out along the wind, turning over slowly
  vec2 q = vec2(p.x - uWink * uWind, p.y);
  float t = uWink * 0.02 + uSeed * 7.0;
  float s = uSize.y;
  float warp = vn2(q / (s * 2.2) + t);
  float a = vn2(vec2(q.x / (s * 1.9), q.y / (s * 0.75)) + vec2(uSeed * 3.1, t + warp * 1.2));
  a = a * 0.55 + 0.3 * vn2(vec2(q.x / (s * 0.8), q.y / (s * 0.34)) + vec2(-t, uSeed + warp)) + 0.15 * vn2(vec2(q.x / (s * 0.33), q.y / (s * 0.16)) + t * 2.0);
  return a;
}
float puffs(vec2 p) { // round above and creased between, smaller and smaller
  float s = 0.0;
  float k = 0.56;
  p = mat2(0.87, 0.5, -0.5, 0.87) * p;
  for (int i = 0; i < 4; i++) {
    s += k * sqrt(abs(2.0 * vn2(p) - 1.0) + 0.02);
    p = mat2(0.6, 0.8, -0.8, 0.6) * p * 2.07 + 3.7; // (turned each time, or the noise's squares show)
    k *= 0.52;
  }
  return s;
}
/** How deep in a heap of cloud a place is (shares of its height; under 0: out of it): towers of it side by side, its foot torn. */
float heap(vec2 at) {
  vec2 q = at / uSize.y;
  float x = at.x / uSize.x * 2.0;
  float span = pow(max(1.0 - x * x, 0.0), 0.7);
  float mid = exp(-x * x * 7.0); // (the city lies in the middle of it: there is always cloud there, however it turns over)
  float top = mix(0.3 + 0.68 * smoothstep(0.2, 0.8, vn2(vec2(q.x * 1.7 + uSeed * 5.3, uSeed + uWink * 0.004))), 0.86, mid * 0.85) * span;
  float under = mix(0.1 + 0.2 * vn2(vec2(q.x * 1.3 - uSeed * 2.9, 4.0)), 0.1, mid) + 0.35 * (1.0 - span);
  float lump = puffs(q * 1.9 + vec2(uSeed * 1.7 - uWink * 0.006, uSeed - uWink * 0.009)) - 0.62;
  return min(top - q.y, (q.y - under) * 1.1) + lump * 0.5;
}
void heaped() {
  float d = heap(vAt);
  float y = vUnit.y;
  float a = smoothstep(0.0, mix(0.3, 0.05, smoothstep(0.1, 0.5, y)), d) * uThick * (1.0 - smoothstep(0.9, 1.0, y)) * smoothstep(0.0, 0.12, y) * (1.0 - smoothstep(0.85, 1.0, abs(vUnit.x)));
  if (a < 0.004) discard;
  vec3 v = normalize(vView);
  vec3 L = normalize(uMoonDir);
  float moonK = clamp(luma(uLightColor) * uMoonRound / max(luma(uMoonRef), 1e-4), 0.0, 2.5);
  vec2 side = normalize(vec2(dot(L.xz, normalize(vec2(-v.z, v.x) + 1e-5)) * 0.9, max(L.y, 0.25) + 0.45)); // whence the moon falls on it, across the view and up
  float lit = clamp(0.5 + (d - heap(vAt + side * uSize.y * 0.07)) * 5.0, 0.0, 1.0);
  float fine = clamp(0.5 + (d - heap(vAt + side * uSize.y * 0.025)) * 9.0, 0.0, 1.0);
  float thin = exp(-max(d, 0.0) * 9.0);
  float toward = pow(max(dot(v, L), 0.0), 4.0);
  vec3 sky = mix(uHorizon, uZenith, 0.35);
  vec3 hue = mix(vec3(1.0), uLightColor / max(luma(uLightColor), 1e-4), 0.45);
  float l = luma(sky);
  vec3 col = sky * (0.8 + 0.7 * y) + hue * l * moonK * (0.2 + 4.2 * lit * fine * (0.3 + 0.7 * y) + 0.9 * thin * toward);
  vec2 from = vec2(vUnit.x * uSize.x / uSize.y * 0.5, y - 0.5); // the lamps of the city within it
  col += uHeap.rgb * l * 5.0 * exp(-dot(from, from) * 2.6) * (0.25 + 0.75 * fine * fine);
  col += vec3(0.8, 0.85, 1.0) * uFlash * 0.7;
  col = mix(col, airAt(v), airShare(length(vView.xz), vOver) * 0.55);
  a *= uAlpha;
  gl_FragColor = overSky(vec4(col * a, a));
}
void main() {
  if (uHeap.w > 0.5) { heaped(); return; }
  float ends = 1.0 - smoothstep(0.55, 1.0, abs(vUnit.x));
  float up = smoothstep(0.0, 0.3, vUnit.y) * (1.0 - smoothstep(0.35, 1.0, vUnit.y));
  float body = billow(vAt);
  float a = smoothstep(0.62 - 0.42 * up, 1.0 - 0.42 * up, body + 0.12 * up) * ends * uThick;
  if (a < 0.004) discard;
  vec3 v = normalize(vView);
  float moonK = clamp(luma(uLightColor) * uMoonRound / max(luma(uMoonRef), 1e-4), 0.0, 2.5);
  vec3 L = normalize(uMoonDir);
  float crown = clamp((body - billow(vAt + vec2(sign(dot(L.xz, vec2(1.0, 0.0))) * 0.0, uSize.y * 0.09))) * 7.0, 0.0, 1.0); // thinner over it: the moon lies along its top
  float toward = pow(max(dot(v, L), 0.0), 6.0);
  vec3 sky = mix(uHorizon, uZenith, 0.35);
  vec3 hue = mix(vec3(1.0), uLightColor / max(luma(uLightColor), 1e-4), 0.5);
  vec3 col = sky * 0.7 + hue * luma(sky) * moonK * (0.1 + 0.55 * crown + 0.7 * toward * (1.0 - a));
  col += vec3(0.8, 0.85, 1.0) * uFlash * 0.7;
  float k = airShare(length(vView.xz), vOver) * 0.8;
  col = mix(col, airAt(v), k);
  a *= uAlpha;
  gl_FragColor = overSky(vec4(col * a, a));
}`;

/** A quad turned to the eye about a place on a body: a town's glow (`uKind` 0) or a lamp (1). */
export const FAR_LIGHT_VERT = /* glsl */ `
uniform vec3 uAt; // where it stands
uniform vec2 uHalf; // its half breadth and height, metres there
uniform vec2 uShift; // and how much higher than its place its middle is, and how much nearer the eye it is drawn
varying vec2 vUnit;
${FAR_PLACE_GLSL}
void main() {
  vUnit = position.xy * 2.0;
  vec3 to = uAt - cameraPosition;
  vec3 side = normalize(vec3(-to.z, 0.0, to.x));
  vec3 at = uAt - normalize(to) * uShift.y + side * vUnit.x * uHalf.x + vec3(0.0, uShift.x + vUnit.y * uHalf.y, 0.0);
  gl_Position = farClip(farPlace(vec4(at, 1.0)));
}`;

export const FAR_LIGHT_FRAG = /* glsl */ `
uniform float uKind; uniform vec3 uCol; uniform float uAlpha;
uniform vec4 uBeam; // a lamp: the flash, which side the shaft stands to and how far, how bright the shaft is
varying vec2 vUnit;
void main() {
  if (uKind < 0.5) { // the glow over a town: widest and brightest at its roofs, rising and thinning
    float across = exp(-vUnit.x * vUnit.x * 5.0) * (1.0 - smoothstep(0.7, 1.0, abs(vUnit.x)));
    float y = vUnit.y * 0.5 + 0.5;
    float up = exp(-max(y - 0.16, 0.0) * 4.2) * smoothstep(0.0, 0.16, y) * (1.0 - smoothstep(0.7, 1.0, y));
    gl_FragColor = vec4(uCol * (uBeam.x * across * up * uAlpha), 0.0);
    return;
  }
  vec2 m = vUnit * vec2(${BEAM.box[0].toFixed(1)}, ${BEAM.box[1].toFixed(1)});
  float r2 = dot(m, m);
  float i = ${BEAM.pilot.toFixed(2)} * exp(-r2 / 0.45) + uBeam.x * ${BEAM.flash.toFixed(2)} * (exp(-r2 / 2.6) + 0.45 * exp(-r2 / 16.0));
  float side = uBeam.y < 0.0 ? -1.0 : 1.0;
  float along = m.x * side;
  float len = abs(uBeam.y) * ${BEAM.reach.toFixed(1)};
  float wide = ${BEAM.thick.toFixed(2)} * (0.55 + ${BEAM.spread.toFixed(3)} * max(along, 0.0)); // it opens as it goes, and is the fainter for it
  float shaft = step(0.0, along) * smoothstep(0.6, 3.0, along) * (1.0 - smoothstep(0.35 * len, len, along)) * smoothstep(0.0, 2.0, len) * exp(-m.y * m.y / (wide * wide)) * ${(BEAM.thick * 0.9).toFixed(3)} / wide;
  i += shaft * uBeam.z;
  gl_FragColor = vec4(uCol * i * uAlpha, 0.0);
}`;
