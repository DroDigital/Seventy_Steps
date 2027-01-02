/**
 * The bodiless plan's ribbons in the world's material (`CREATURE_FORM` beside `CREATURE_MODEL`; render/models/formRibbons.ts lays
 * them out, data/formTuning.ts holds their numbers). A ribbon is skinned as a body is (shaders/skin.ts); before that, where a blade
 * has just passed (the row's wound texels, written by render/models/formViews.ts: where in the rest pose, how wide the gap is now,
 * which way the blade went), the rest point is pushed off the blade's line, so the veils part and close again. After it, its
 * normal is turned to the eye (a veil has two faces) and it shimmers along that normal, more toward its tip and in the lantern's
 * light: the form's distortion, with no pass of the screen's own. In the fragment stage a ribbon is there by its veil, laid over what
 * is behind it (render/blend.ts VEILED; 2027-01-02: the 4 x 4 dither made a mesh of bright dots of it), ragged toward
 * its tip by the texel, and thinned, flickering, where the lantern falls on it.
 */

import { FORM_FX } from '../../data/formTuning';
import { SOFT_GLSL } from '../softParticles';
import { SKIN_WOUNDS } from './skin';

/** How much of a strip there is that is no veil (a slab of a tomb): it is as much there from every side. */
export const VEIL_SOLID = 0.98;

const glf = (n: number): string => n.toFixed(4);

export const FORM_VERT = /* glsl */ `
attribute vec3 aForm; // its veil, how far along its strip, a seed of its own
varying vec3 vForm;
uniform vec3 uLanternPos;

/** A rest point pushed off the line of each blade that has just passed through (formViews.ts), as far as its gap is open now. */
vec3 formParted(vec3 p, int row) {
  for (int i = 0; i < ${SKIN_WOUNDS.most}; i++) {
    vec4 w = texelFetch(uBones, ivec2(${SKIN_WOUNDS.at} + i * 2, row), 0);
    if (w.w <= 0.0) continue;
    vec4 d = texelFetch(uBones, ivec2(${SKIN_WOUNDS.at + 1} + i * 2, row), 0);
    vec3 r = p - w.xyz;
    float along = dot(r, d.xyz);
    vec3 off = r - d.xyz * along;
    float dist = length(off);
    float k = (1.0 - smoothstep(0.0, 2.2 * w.w, dist)) * (1.0 - smoothstep(0.6 * ${glf(FORM_FX.part.along)}, ${glf(FORM_FX.part.along)}, abs(along)));
    p += off / max(dist, 1e-4) * w.w * k;
  }
  return p;
}

/** Its normal turned to the eye, and the shimmer of a veil along it. */
void formShimmer(inout vec3 wp, inout vec3 wn) {
  if (dot(wn, uCamPos - wp) < 0.0) wn = -wn;
  float lamp = 1.0 + ${glf(FORM_FX.shimmer.lantern)} * clamp(1.0 - distance(wp, uLanternPos) / 5.0, 0.0, 1.0);
  float wave = sin(uTime * ${glf(FORM_FX.shimmer.hertz * 6.2832)} + vForm.y * 9.0 + vForm.z * 23.0 + wp.y * 3.0) + 0.5 * sin(uTime * ${glf(FORM_FX.shimmer.hertz * 6.2832 * 2.3)} - vForm.y * 15.0);
  wp += wn * wave * ${glf(FORM_FX.shimmer.metres)} * vForm.y * lamp;
}
`;

const VEIL_THERE = /* glsl */ `
/** A ribbon's veil here, little where it is seen edge on (so that a fold of it has no outline). */
float veilThere() {
  return vForm.x * (vForm.x < ${glf(VEIL_SOLID)} ? 0.25 + 0.75 * smoothstep(0.05, 0.6, abs(dot(normalize(vNormal), normalize(cameraPosition - vWorld)))) : 1.0);
}
`;

export const FORM_FRAG = /* glsl */ `
varying vec3 vForm;
#define VEIL_THINS ${glf(FORM_FX.veil.thins)}
float formHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
${VEIL_THERE}
/** How much of this point of a ribbon is there: its veil, frayed toward its tip, thinned in the lantern's light. */
float formVeil(vec2 uv, float lanternLuma) {
  float keep = veilThere();
  float fray = smoothstep(0.62, 1.0, vForm.y) * ${glf(FORM_FX.veil.fray)};
  keep -= fray * formHash(floor(uv * vec2(textureSize(uMap, 0))) * 0.73 + vForm.z * 17.0);
  float troubled = smoothstep(${glf(FORM_FX.veil.reveal[0])}, ${glf(FORM_FX.veil.reveal[1])}, lanternLuma);
  keep *= 1.0 - ${glf(FORM_FX.veil.lantern)} * troubled * (1.0 - ${glf(FORM_FX.veil.flicker)} * (0.5 + 0.5 * sin(uTime * 13.0 + vForm.y * 20.0 + vForm.z * 40.0)));
  keep = clamp(keep, 0.0, 1.0);
#ifdef VEIL_SIEVED // (a picture on a page, which is drawn many times finer and has no ground behind it: render/beastStage.ts)
  vec2 cell = mod(gl_FragCoord.xy + floor(vForm.z * 16.0) * vec2(1.0, 3.0), 4.0);
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  if (keep < (m[int(cell.x) + int(cell.y) * 4] + 0.5) / 16.0) discard;
  return 1.0;
#else
  return keep;
#endif
}
`;

/**
 * `depthBetween`: the depth of a place between what is `mine` metres off and what is `behind` it, where the mist that lies before it is as thick as the two
 * mists together, each by its share of what is seen. The mist is taken as it is without its banks (as the rain does: shaders/rain.ts).
 * Needs `#include <packing>` and `vWorld` before it, and brings `SOFT_GLSL`.
 */
export const DEPTH_BETWEEN = /* glsl */ `
uniform vec4 uFog;
uniform vec4 uFogAir;
uniform vec2 uFogStart;
uniform vec2 uVeilLens; // the two numbers of the lens that make a depth of metres
${SOFT_GLSL}
float clearTo(vec3 way, float metres) {
  float low = exp(-max(cameraPosition.y - uFog.z, 0.0) / uFog.y) + exp(-max(cameraPosition.y + way.y * metres - uFog.z, 0.0) / uFog.y);
  return exp(-(0.5 * uFog.x * low + uFogAir.x + ${glf(FORM_FX.veil.air)}) * max(metres - 0.5 * (uFogStart.x + uFogStart.y), 0.02 * metres));
}
float depthBetween(float mine, float behind, float share) {
  vec3 way = (vWorld - cameraPosition) / mine; // (for each metre straight ahead)
  float clear = mix(clearTo(way, behind), clearTo(way, mine), share);
  float from = mine, to = behind;
  for (int i = 0; i < 12; i++) {
    float mid = 0.5 * (from + to);
    if (clearTo(way, mid) > clear) from = mid;
    else to = mid;
  }
  return 0.5 * (uVeilLens.y / (0.5 * (from + to)) - uVeilLens.x) + 0.5;
}
`;

/** The depth a veil lays once the world is drawn (render/veilDepth.ts). */
export const VEIL_DEPTH_FRAG = /* glsl */ `
#include <packing>
varying vec3 vForm;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec4 vBody;
${DEPTH_BETWEEN}
${VEIL_THERE}
void main() {
  if (uSoft <= 0.0) discard; // (a mirror's picture, and a page's: nothing there can be read behind it)
  float there = clamp(veilThere(), 0.0, 1.0) * (1.0 - vBody.y); // (and of one only half there, or going, so much)
  float mine = -(viewMatrix * vec4(vWorld, 1.0)).z;
  float behind = sceneMetres();
  if (there < 0.01 || behind < mine) discard;
  gl_FragDepth = depthBetween(mine, behind, 1.0 - pow(1.0 - there, ${glf(FORM_FX.veil.deep)}));
}
`;

/** What of a form is no veil, as depth alone (render/veilDepth.ts). */
export const VEIL_WHOLE_FRAG = /* glsl */ `
varying vec3 vForm;
varying vec4 vBody;
void main() {
  if (vForm.x < ${glf(VEIL_SOLID)} || vBody.y > 0.985) discard;
  gl_FragColor = vec4(0.0);
}
`;
