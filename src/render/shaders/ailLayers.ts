/**
 * What the afflictions draw over a body, from its own skin (2027-01-02, docs/AFFLICTIONS.md §2 "The new look"; render/ails/layers.ts lays them, shaders/ailed.ts is what they do to the skin itself): the same vertices, placed
 * by the same bones, so that whatever it is goes where the body goes, and only for a body that has the affliction.
 *   A mantle is the skin drawn again in layers, each farther out than the last, of which only so much stands as a noise leaves: fire that wraps the whole of a body and climbs off it, hoarfrost that bristles from it.
 * For creatures and for figures alike: `AIL_FIGURE` tells the two apart. `aLayer`: the body's row, how far out this layer lies (0..1), how much of the affliction there is, how far its farthest layer stands out (metres).
 */

import { FLAME_HIDES_GLSL, FLAME_RAMP_GLSL } from '../flameRamp';
import { NOISE_GLSL } from './common';
import { HOLLOW_PLACE, LOOSE_COAT_PLACE, LOOSE_COAT_VERT } from './looseCoat';
import { SKIN_BLEND, SKIN_PARTS } from './skin';

/** `ailPlace`: where this vertex is in the world and which way it faces, where the body stands, and how much of it is there (0 for a part cut away, a body gone). */
export const AIL_PLACE = /* glsl */ `
uniform highp sampler2D uBones;
uniform vec4 uJoint[${SKIN_PARTS.most}];
uniform float uTime;
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
#ifdef AIL_FIGURE
${SKIN_BLEND}
${LOOSE_COAT_VERT}
float ailPlace(int row, out vec3 wp, out vec3 wn, out vec3 foot) {
  vec3 at, n;
${LOOSE_COAT_PLACE}
  skinBlend(loose, normal + cross(looseLeans, normal), 0, aSkinIndex, aSkinWeight, 1.0, at, n);
${HOLLOW_PLACE('at')}
  wp = (modelMatrix * vec4(at, 1.0)).xyz;
  wn = normalize(mat3(modelMatrix) * n);
  foot = modelMatrix[3].xyz;
  return 1.0;
}
#else
uniform float uSkinDual;
attribute float aPart;
${SKIN_BLEND}
float ailPlace(int row, out vec3 wp, out vec3 wn, out vec3 foot) {
  vec4 state = texelFetch(uBones, ivec2(0, row), 0);
  vec4 own = texelFetch(uBones, ivec2(2, row), 0);
  vec4 place = texelFetch(uBones, ivec2(3, row), 0);
  skinBlend(skinMorph(position, row, own.z, uTime), normal, row, aSkinIndex, aSkinWeight, uSkinDual, wp, wn);
  vec3 stump;
  float there = (1.0 - skinGhost(row, aPart, state.y)) * (1.0 - clamp(state.z * 2.5, 0.0, 1.0));
  if (skinCut(row, aPart, stump)) { wp = stump; there = 0.0; }
  wp += place.xyz;
  foot = vec3(place.x, own.y, place.z);
  return there;
}
#endif
`;

export const AIL_NOISE = /* glsl */ `
${NOISE_GLSL}
float ailNoise(vec3 p) {
  float z = floor(p.z), f = fract(p.z);
  f = f * f * (3.0 - 2.0 * f);
  return mix(vnoise(p.xy + z * vec2(37.0, 17.0)), vnoise(p.xy + (z + 1.0) * vec2(37.0, 17.0)), f);
}
float bayer4(vec2 p) {
  ivec2 q = ivec2(mod(p, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[q.y * 4 + q.x]) + 0.5) / 16.0;
}
`;

/**
 * Fire. It is one field of heat about the body, that climbs: a layer farther out is a cut through it farther up, so a tongue runs on from the skin to its tip. It clings to what faces up or aside, burns low beneath, leans with the wind and is left
 * behind by a body that moves (`aLag`: metres for each metre of its height squared). Before the body it is thinner, for a fight is read by what stands in the fire.
 */
export const FIRE_VERT = /* glsl */ `
attribute vec4 aLayer;
attribute vec4 aLag; // which way what it burns with is left behind (x, z), how it leaps as it catches, a seed
uniform float uFogNear;
uniform float uFogFar;
uniform float uWind;
uniform vec2 uWindDir;
${AIL_PLACE}
varying vec3 vAt; // from where the body stands
varying vec4 vFire; // how far out, how much of it, a metre of it in the noise's own measure, its seed
varying float vFront;
varying float vFog;
void main() {
  vec3 wp, wn, foot;
  float there = ailPlace(int(aLayer.x + 0.5), wp, wn, foot);
  float k = aLayer.y, size = aLayer.w * (1.0 + aLag.z);
  float clings = smoothstep(-0.9, 0.15, wn.y);
  float rises = size * k * clings * (0.35 + 0.65 * smoothstep(-0.3, 0.8, wn.y));
  vec3 off = wn * size * (0.03 + 0.16 * k * (1.0 - 0.6 * max(wn.y, 0.0)));
  off.y += rises;
  off.xz += (aLag.xy + uWindDir * clamp((uWind - 0.75) * 0.16, 0.0, 0.4)) * size * k * k;
  float t = uTime * 2.3 + aLag.w * 40.0;
  off.xz += size * 0.10 * k * k * vec2(sin(t + wp.y * 3.1), cos(t * 1.13 + wp.y * 2.7));
  wp += off;
  vAt = wp - foot;
  vFire = vec4(k, aLayer.z * there, 1.0 / max(size, 0.05), aLag.w);
  vFront = abs(dot(normalize(cameraPosition - wp), wn));
  vec4 vp = viewMatrix * vec4(wp, 1.0);
  vFog = clamp((length(vp.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = there * aLayer.z > 0.004 ? projectionMatrix * vp : vec4(0.0, 0.0, 2.0, 1.0);
}
`;

const FIRE_HEAT = /* glsl */ `
${AIL_NOISE}
uniform float uTime;
varying vec3 vAt;
varying vec4 vFire;
varying float vFront;
varying float vFog;
float fireHeat() {
  float k = vFire.x, much = vFire.y;
  vec3 p = vAt * vFire.z + vFire.w * 17.0;
  float t = uTime * 1.55;
  vec3 warp = vec3(ailNoise(p * 2.1 - vec3(0.0, t * 1.2, 0.0)), 0.0, ailNoise(p.zyx * 2.1 - vec3(5.0, t * 1.2, 3.0))) - 0.5;
  p += warp * vec3(0.55, 0.0, 0.55) * (0.3 + k);
  float body = ailNoise(vec3(p.x * 2.6, p.y * 1.15 - t * 1.25, p.z * 2.6)); // the tongues...
  float licks = ailNoise(vec3(p.x * 6.1, p.y * 2.7 - t * 2.6, p.z * 6.1) + 9.0); // ...and what runs up them
  float heat = body * 0.72 + licks * 0.40;
  heat = heat * 1.55 - 0.52 - 0.95 * k - 0.34 * vFront * (1.0 - k); 
  heat += (much - 1.0) * 0.55;
  return clamp(heat, 0.0, 0.98) * (1.0 - 0.9 * vFog);
}
${FLAME_HIDES_GLSL}
bool itsOwn(float heat) { return flameHides(heat * 1.4) > flameHides(1.0) * bayer4(gl_FragCoord.xy); }
`;

/** First what stands behind it is put out, and the pixel marked a flame's own (\`FLAME_MARK\`: render/flames.ts)... */
export const FIRE_SHADE = (mark: number): string => /* glsl */ `
${FIRE_HEAT}
void main() {
  if (!itsOwn(fireHeat())) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, ${mark.toFixed(1)});
}
`;
/** ...then of all the layers over a pixel the hottest is seen. */
export const FIRE_LIGHT = /* glsl */ `
${FIRE_HEAT}
${FLAME_RAMP_GLSL}
void main() {
  float heat = fireHeat();
  if (!itsOwn(heat)) discard;
  float seen = clamp(0.16 + heat * 1.15, 0.0, 0.98);
  gl_FragColor = vec4(flameRamp(0, seen) * flameShine(seen), 0.0);
}
`;
/** ...and last its depth, for the mist and for what is drawn after it. */
export const FIRE_DEPTH = /* glsl */ `
${FIRE_HEAT}
void main() {
  if (!itsOwn(fireHeat())) discard;
  gl_FragColor = vec4(0.0);
}
`;
