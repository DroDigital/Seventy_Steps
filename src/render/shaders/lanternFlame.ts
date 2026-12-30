/**
 * The lantern's flame (2026-12-28; docs/LANTERN.md "The flame"; its gas is worked by render/lanternFire.ts). The other fires are pictures on a card (render/flames.ts); this one stands
 * a hand's breadth from the eye in the menus and swings, so it is a body: a pixel follows the eye's ray through the globe and gathers what burns along it, about the line the
 * gas has taken from the wick. A flat wick's flame is a leaf, broad seen from one side and a blade from the other; over the wick stands a dark heart of gas that has found no air yet,
 * its foot burns blue, its hull yellow, its tip orange, and stirred it is ragged. How much burns along a ray is its heat, and the heat's colours are the fires' own
 * (render/flameRamp.ts), so it is one fire with the rest. Three passes, as theirs: what it hides, its light, and its mark and depth.
 */
import { LANTERN_FIRE as F } from '../../data/lanternFire';
import { NOISE_GLSL } from './common';
import { FLAME_HIDES_GLSL, FLAME_RAMP_GLSL } from '../flameRamp';

const f = (n: number): string => n.toFixed(5);

const FIRE_HEAD = /* glsl */ `
uniform vec3 uWick;
uniform vec3 uTip;
uniform vec3 uChain[${F.nodes}]; // how far the gas has gone from the line over the wick at each height (its left, ahead), and how broad it is there
uniform vec4 uShape; // how high it stands (metres), its breadth against its own, how stirred it is (0..1), its strength
`;

/** A card through the flame, turned to the eye, as large as it can be: the rays are the eye's own. */
export const LANTERN_FLAME_VERT = /* glsl */ `
${FIRE_HEAD}
varying vec3 vAt;
varying vec3 vWorld;
flat varying vec3 vEye;
void main() {
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vec3 mid = mix(uWick, uTip, 0.5);
  vec3 to = normalize(vEye - mid);
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), to) + vec3(1e-5, 0.0, 0.0));
  vec3 rise = cross(to, right);
  float tall = length(uTip - uWick) * 0.5 + 0.009;
  vAt = mid + right * position.x * 2.0 * max(${f(F.wide * 1.9)} * uShape.y, tall * 0.55) + rise * position.y * 2.0 * max(tall, ${f(F.wide * 1.6)});
  vWorld = (modelMatrix * vec4(vAt, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0);
}
`;

const HEAT = /* glsl */ `
${FIRE_HEAD}
${NOISE_GLSL}
uniform float uTime;
uniform float uSeed;
uniform vec4 uGone; // what is past this plane is in another land (render/stepThrough.ts)
varying vec3 vAt;
varying vec3 vWorld;
flat varying vec3 vEye;

float bayer4(vec2 p) {
  ivec2 q = ivec2(mod(p, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[q.y * 4 + q.x]) + 0.5) / 16.0;
}

// What burns along this pixel's ray: its heat, and how much of that is the blue at its foot.
vec2 burnsHere() {
  vec3 ray = normalize(vAt - vEye);
  float pixel = length(fwidth(vAt)) * 0.7;
  const int STEPS = 16;
  const float DEEP = 0.030; // metres it can be deep, along a ray
  float ds = DEEP / float(STEPS);
  float sum = 0.0, foot = 0.0;
  vec3 at = vAt + ray * (-0.5 * DEEP + ds * bayer4(gl_FragCoord.xy));
  float t = uTime + uSeed;
  for (int i = 0; i < STEPS; i++, at += ray * ds) {
    float y = (at.y - uWick.y) / uShape.x;
    if (y < -0.12 || y > 1.0) continue;
    float k = clamp(y, 0.0, 1.0) * ${(F.nodes - 1).toFixed(1)};
    int j = int(k);
    vec3 gas = mix(uChain[j], uChain[min(j + 1, ${F.nodes - 1})], k - float(j));
    vec2 q = at.xz - uWick.xz - gas.xy;
    // As broad as the wick at its foot, broadest a quarter up, drawn to its tip; and rounder as it climbs.
    float rises = max(y + 0.12, 0.0);
    float full = pow(rises / 0.37, 0.42) * (y < 0.25 ? 1.0 : pow(max(1.0 - (y - 0.25) / 0.75, 0.0), 0.62)) * step(rises, 2.0);
    full = min(full, 1.0) * gas.z * uShape.y;
    vec2 r = vec2(mix(${f(F.wide)}, ${f(F.wide * 0.74)}, smoothstep(0.2, 0.9, y)), mix(${f(F.thin)}, ${f(F.thin * 1.12)}, smoothstep(0.0, 0.6, y))) * full + pixel * 0.28;
    float d = length(q / r);
    // Its edge is torn as it is stirred, and what is torn from it climbs.
    float tear = mix(0.1, 0.95, uShape.z) * smoothstep(0.1, 0.95, y);
    d += tear * (vnoise(vec2(q.x * 150.0 + q.y * 90.0, at.y * 105.0 - t * 5.4)) - 0.42);
    if (d > 1.0) continue;
    float hull = 1.0 - smoothstep(0.5, 1.0, d);
    float heart = (1.0 - smoothstep(0.1, 0.62, d)) * (1.0 - smoothstep(0.05, 0.36, y)); // gas that has found no air
    float cools = 1.0 - 0.72 * smoothstep(0.42, 1.0, y);
    float burns = hull * (1.0 - 0.86 * heart) * cools;
    sum += burns;
    foot += burns * (1.0 - smoothstep(0.02, 0.2, y));
  }
  float heat = ${F.hot[0].toFixed(3)} * (1.0 - exp(-sum * ds * uShape.w / ${f(F.hot[1])}));
  return vec2(heat, sum > 0.0 ? foot / sum : 0.0);
}
${FLAME_HIDES_GLSL}
bool itsOwn(float heat) { return flameHides(heat) > flameHides(1.0) * bayer4(gl_FragCoord.xy) && dot(vWorld, uGone.xyz) <= uGone.w; }
`;

/** On a page of the menus, where no picture is bloomed: the haze about it, `uHaze` metres to its rim. It adds to what stands there, and stands on an empty page of itself. */
const HAZE = { thick: 26, strong: 0.34 } as const;
export const LANTERN_HAZE_VERT = /* glsl */ `
uniform vec3 uWick;
uniform vec3 uTip;
uniform float uHaze;
varying vec2 vOff;
void main() {
  vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vec3 mid = mix(uWick, uTip, 0.4);
  vec3 to = normalize(eye - mid);
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), to) + vec3(1e-5, 0.0, 0.0));
  vOff = position.xy * 2.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(mid + (right * vOff.x + cross(to, right) * vOff.y) * uHaze, 1.0);
}
`;
export const LANTERN_HAZE_FRAG = /* glsl */ `
uniform vec3 uFire; // its light, by its colour, as strong as it burns; none past a shutter that is down
varying vec2 vOff;
void main() {
  float r2 = dot(vOff, vOff);
  if (r2 > 1.0) discard;
  float rim = 1.0 - r2;
  vec3 haze = uFire * uFire * (${f(HAZE.strong)} * rim * rim / (1.0 + ${f(HAZE.thick)} * r2));
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  haze = max(haze + grain / 128.0 * (1.0 - smoothstep(0.8, 1.0, r2)) * min(max(max(haze.r, haze.g), haze.b) * 100.0, 1.0), 0.0); // (or its last steps to nothing stand about him as rings)
  gl_FragColor = vec4(haze, max(haze.r, max(haze.g, haze.b)));
}
`;

export const LANTERN_FLAME_SHADE = /* glsl */ `
${HEAT}
void main() {
  if (!itsOwn(burnsHere().x)) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, flameHides(1.0));
}
`;

export const LANTERN_FLAME_LIGHT = /* glsl */ `
${HEAT}
${FLAME_RAMP_GLSL}
uniform float uHue;
void main() {
  vec2 burns = burnsHere();
  if (!itsOwn(burns.x)) discard;
  vec3 lit = flameRamp(int(uHue + 0.5), max(burns.x, 0.12)) * flameShine(burns.x);
  lit = mix(lit, vec3(0.05, 0.16, 0.62) * (0.4 + burns.x), smoothstep(0.55, 1.0, burns.y) * 0.75); // the blue it burns with at its foot
  gl_FragColor = vec4(lit, 0.94 * smoothstep(0.03, 0.5, burns.x));
}
`;

export const LANTERN_FLAME_BODY = (mark: number): string => /* glsl */ `
${HEAT}
void main() {
  if (!itsOwn(burnsHere().x)) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, ${mark.toFixed(1)});
}
`;
