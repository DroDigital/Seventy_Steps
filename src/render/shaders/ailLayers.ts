/**
 * What the afflictions draw over a body, from its own skin (2027-01-02, docs/AFFLICTION_LOOKS.md §3; render/ails/layers.ts lays them, shaders/ailed.ts is what they do to the skin itself): the same vertices, placed
 * by the same bones, so that whatever it is goes where the body goes, and only for a body that has the affliction.
 *   A mantle is the skin drawn again in layers, each farther out than the last, of which only so much stands as a noise leaves: fire that wraps the whole of a body and climbs off it, hoarfrost that bristles from it.
 * For creatures and for figures alike: `AIL_FIGURE` tells the two apart. `aLayer`: the body's row, how far out this layer lies (0..1), how much of the affliction there is, how far its farthest layer stands out (metres).
 */

import { FLAME_HIDES_GLSL, FLAME_RAMP_GLSL } from '../flameRamp';
import { NOISE_GLSL } from './common';
import { HOLLOW_PLACE, LOOSE_COAT_PLACE, LOOSE_COAT_VERT } from './looseCoat';
import { SKIN_BLEND, SKIN_PARTS } from './skin';

/** `ailPlace`: where this vertex is in the world and which way it faces, where the body stands and how tall it is, and how much of it is there (0 for a part cut away, a body gone). */
export const AIL_PLACE = /* glsl */ `
uniform highp sampler2D uBones;
uniform vec4 uJoint[${SKIN_PARTS.most}];
uniform float uTime;
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
#ifdef AIL_FIGURE
${SKIN_BLEND}
${LOOSE_COAT_VERT}
float ailPlace(int row, out vec3 wp, out vec3 wn, out vec4 foot) {
  vec3 at, n;
${LOOSE_COAT_PLACE}
  skinBlend(loose, normal + cross(looseLeans, normal), 0, aSkinIndex, aSkinWeight, 1.0, at, n);
${HOLLOW_PLACE('at')}
  wp = (modelMatrix * vec4(at, 1.0)).xyz;
  wn = normalize(mat3(modelMatrix) * n);
  foot = vec4(modelMatrix[3].xyz, 1.8);
  return 1.0;
}
#else
uniform float uSkinDual;
attribute float aPart;
${SKIN_BLEND}
float ailPlace(int row, out vec3 wp, out vec3 wn, out vec4 foot) {
  vec4 state = texelFetch(uBones, ivec2(0, row), 0);
  vec4 own = texelFetch(uBones, ivec2(2, row), 0);
  vec4 place = texelFetch(uBones, ivec2(3, row), 0);
  skinBlend(skinMorph(position, row, own.z, uTime), normal, row, aSkinIndex, aSkinWeight, uSkinDual, wp, wn);
  vec3 stump;
  float there = (1.0 - skinGhost(row, aPart, state.y)) * (1.0 - clamp(state.z * 2.5, 0.0, 1.0));
  if (skinCut(row, aPart, stump)) { wp = stump; there = 0.0; }
  wp += place.xyz;
  foot = vec4(place.x, own.y, place.z, own.x);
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
uniform float uClipY;
uniform vec4 uGone;
${AIL_PLACE}
varying vec3 vAt; // from where the body stands: aside as one looks at it, up, and toward the eye
varying vec4 vFire; // how far out, how much of it, a metre of it in the noise's own measure, its seed
varying vec2 vFront; // how far before the body it is, as one sees it, where the body stands behind it; and how this layer faces the eye
varying float vFog;
varying float vKept; // below zero: past what is drawn (the mirrored scene under the sea's surface, whoever has gone into a gate)
void main() {
  vec3 wp, wn;
  vec4 foot;
  float there = ailPlace(int(aLayer.x + 0.5), wp, wn, foot);
  float k = aLayer.y, size = aLayer.w * (1.0 + aLag.z) * mix(0.34, 1.0, smoothstep(0.0, 0.9, aLayer.z)); // (a fire that takes or goes is a small one, and not a tall one that is cold)
  float high = clamp((wp.y - foot.y) / foot.w, 0.0, 1.0);
  float toward = dot(normalize(cameraPosition - wp), wn);
  // It burns tallest from what faces up, from the upper parts, and behind the body: one sees it dark within its fire.
  float rises = size * k * (0.42 + 0.9 * high) * (0.22 + 0.78 * smoothstep(-0.75, 0.55, wn.y)) * (1.0 + 0.45 * max(-toward, 0.0));
  vec3 off = wn * size * (0.035 + 0.09 * k);
  off.y += rises * (1.0 + 0.10 * sin(wp.x * 9.0 / max(size, 0.2) + k * 41.0) * sin(wp.z * 9.0 / max(size, 0.2) + k * 67.0 + uTime * 3.0)); // (no two layers end alike, or their edges would lie over one another like ripples)
  off.xz -= (wp.xz - foot.xz) * 0.42 * k * k * high; // what burns on both shoulders is one fire over the head
  off.xz += (aLag.xy + uWindDir * clamp((uWind - 0.75) * 0.16, 0.0, 0.4)) * size * k * k;
  float t = uTime * 2.3 + aLag.w * 40.0;
  off.xz += size * 0.11 * k * vec2(sin(t * 1.7 + wp.y * 5.1), cos(t * 1.9 + wp.y * 4.7));
  wp += off;
  vAt = wp - foot.xyz;
  vKept = min(wp.y - uClipY, uGone.w - dot(wp, uGone.xyz));
  vFire = vec4(k, aLayer.z * there, 1.0 / max(aLayer.w, 0.05), aLag.w);
  vec2 eye = normalize(cameraPosition.xz - foot.xz + 1e-4);
  float near = dot(vAt.xz, eye);
  #ifdef AIL_FIGURE
    float over = smoothstep(0.98, 1.16, vAt.y / foot.w); // (of one in clothes the face and the hat are seen as well)
    float before = smoothstep(-0.25, 0.75, near * vFire.z); // (and a coat is cut in pieces that stand out one over another: by steeper a rule each had its own edge in the fire)
  #else
    float over = smoothstep(0.75, 1.05, vAt.y / foot.w);
    float before = smoothstep(-0.05, 0.5, near * vFire.z);
  #endif
  vFront = vec2(before * (1.0 - over), toward);
  vAt.xz = vec2(dot(vAt.xz, vec2(-eye.y, eye.x)), near * 0.25); // (its tongues are as deep as they are seen through: what lies behind another burns as that does, and no gap is seen between two layers)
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
varying vec2 vFront; // how far before the body it is, as one sees it, where the body stands behind it; and how this layer faces the eye
varying float vFog;
varying float vKept;
float fireHeat() {
  if (vKept < 0.0) return 0.0;
  float k = vFire.x, much = vFire.y;
  vec3 p = vAt * vFire.z + vFire.w * 17.0;
  float t = uTime * 1.5;
  vec2 warp = (vec2(ailNoise(vec3(p.x * 2.2, p.y * 1.7 - t * 1.9, p.z * 2.2)), ailNoise(vec3(p.z * 2.2 + 7.0, p.y * 1.7 - t * 1.9, p.x * 2.2 + 3.0))) - 0.5) * (0.16 + 0.34 * k);
  p.xz += warp + (ailNoise(vec3(p.x * 6.0, p.y * 4.0 - t * 3.6, p.z * 6.0 + 4.0)) - 0.5) * 0.10 * (0.3 + k);
  // Its tongues run along the ridges of a noise, not over its hills: a ridge comes to a point where it gives out, and is hottest along its middle, as a flame does and is.
  float ridge = 2.0 * ailNoise(vec3(p.x * 3.7, p.y * 0.46 - t * 0.98, p.z * 3.7)) - 1.0;
  float tongues = 1.0 - (ridge > 0.0 ? 0.48 * ridge : -ridge); // (a ridge closes upon itself round a hill: what it goes round burns too, or the tips would be rings)
  float licks = 1.0 - abs(2.0 * ailNoise(vec3(p.x * 8.6, p.y * 1.7 - t * 2.6, p.z * 8.6) + 9.0) - 1.0);
  float mass = ailNoise(vec3(p.x * 2.0, p.y * 0.46 - t * 0.9, p.z * 2.0) + 21.0); // where there is more of it, and less
  float heat = (tongues * sqrt(tongues) * 0.41 + licks * 0.28 + mass * 0.31) * 2.0 - 0.64 - 0.72 * k; // (from skin that is all alight to tips that are few)
  float stands = ailNoise(vec3(p.x * 1.7 + 3.0, p.y * 1.15 - t * 0.55, p.z * 1.7 + 31.0)); // before the body it stands in licks, here and there, and not in a curtain
  heat -= (0.35 + 0.42 * smoothstep(0.66, 0.38, stands)) * vFront.x;
  heat -= 0.10 * smoothstep(0.55, 0.0, abs(vFront.y)); // (where a layer turns away it gives out before the next one does: none of their edges is seen)
  heat -= (1.0 - much) * (0.75 + 0.26 * (1.0 - much)); // (a quarter of a gauge: one lick of it here or there)
  #ifdef AIL_FIGURE
    heat -= 0.30 * vFront.x; // (one plays him: what he does has to be seen through it)
  #endif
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
  float seen = clamp(0.15 + heat * 0.88 * mix(1.0, 1.0 / max(0.98 - (1.0 - vFire.y) * (1.01 - 0.26 * vFire.y), 0.24), 0.7), 0.0, 0.95); // (what there is of a small fire is as hot as of a great one)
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
