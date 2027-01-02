/**
 * A creature's model in the world's material (docs/CREATURE_MODELS.md §7; `CREATURE_MODEL` in shaders/world.ts): GPU skinning
 * from a float texture that holds, for each creature drawn, a row of its own state and its bones' places in the world, and
 * the treatments a creature's picture has, carried to a body: its realm's tone and the lantern's reveal of its own colours
 * (shaders/spriteGrade.ts), the texels that are lit of themselves (eyes), the texels that go as it dies, the bands that slip
 * for what was never there, the cold rim of an eldritch form; and (2026-12-02) a failing mind's small slips of a real body and the
 * sea it wades in, wavering under its surface, coloured by it and foaming at its line, as its picture had them (shaders/bodyMatter.ts).
 *
 * A row of `uBones`: four texels of state, then two texels a bone (render/models/modelPose.ts `skinTexels`): its turn as a
 * quaternion, then where it carries the model's origin, from the body's place, and the body's size. A vertex's bones are blended
 * as dual quaternions (`uSkinDual` of the way: a folded elbow keeps its girth, where matrices blended half and half draw it at
 * the cosine of half the fold), the rest as the matrices would be.
 *   state 0: how lit of itself (a blow's flash), how far dithered away (1 - opacity), how far gone texel by texel, how far it slips (below
 *     zero: how far its eyes have gone out, for one that lies dead: render/models/modelFallen.ts)
 *   state 1: its realm tone (render/spriteTone.ts: cos, sin, lift, fill)
 *   state 2: its height in metres, its feet's height in the world, a seed of its own, a texel of the art it was drawn in (metres:
 *     what its slips and its wavering step by, render/models/modelWeather.ts)
 *   state 3: its place in the world, and the sea's surface it wades in + 10000 (0: it does not; render/bodyGround.ts)
 *   texels 4..19: for each of its parts (sixty-four at most; twenty until 2026-12-12), 0, or 1 + the part whose joint it is cut
 *     away at: a part cut away is drawn at that joint, so what joined it closes over the stump (render/models/modelSever.ts); a
 *     severed piece is the same mesh with every other part drawn at the joint it was cut from; or, below zero, -1 - how opaque that
 *     part alone is drawn (`skinGhost`: a body never seen whole, render/models/modelShows.ts)
 *   texels 20..31: six wounds, two texels each: where in the rest pose and how wide; which way the blow went and what made it (its
 *     fraction, 0 to 0.45: how far the blood of it has run down: render/models/modelBleed.ts)
 *   texels 32..35: a soft body's morph weights, four a texel (sixteen at most; four until 2026-12-12: render/models/modelMorphs.ts;
 *     0 for a body with none), added before its bones carry the vertex, with the jelly's own quiver laid over its first
 *     (`SOFT_QUIVER`, data/creatureFx.ts), under `SKIN_MORPHS`: the first four from the vertex's own attributes, the rest from a
 *     texture of their offsets (`uMorphs`, under `SKIN_MORPHS_MORE`, the vertex's place in it `aMorphAt`)
 *   texels 36, 37: the light a body carries in a thing of its own: its colour at its brightness and how far its nimbus is up; where it is from the
 *     body's place, and how big (`SKIN_GLEAM`: shaders/gleam.ts, 2026-12-24)
 *   texels 38..41: how far each of the five afflictions has it, and what its body does by them (`SKIN_AIL`: shaders/skinRow.ts, 2026-12-29)
 * A bone whose clip swells it (a track of kind `scale`: tools/creatures/scales.py; under `SKIN_SCALES`) has two texels more: its swell
 * along the rest axes, and where that swell leaves its joint ((1 - swell) x its joint), so the point it carries is swollen about its
 * joint before it is turned (2026-12-12; a bone was a turn and a place, its size the body's).
 */

import { MIND_SLIP, MORPH_SHADE, SOFT_QUIVER } from '../../data/creatureFx';
import { WAVER_GLSL } from './bodyMatter';
import { DEATH_MODEL_FRAG, DEATH_MODEL_VERT } from './deathModel';
import { GLOBE_FRAG_HEAD, GLOBE_VERT, GLOBE_VERT_HEAD } from './globes';
import { WHIRL_FRAG_HEAD, WHIRL_VERT, WHIRL_VERT_HEAD } from './whirl';
import { PRISM_FRAG_HEAD } from './prism';
import { SKIN_AIL, SKIN_HEADER, SKIN_PARTS, SKIN_WOUNDS } from './skinRow';

const glf = (n: number): string => n.toFixed(4);

export { SKIN_HEADER, SKIN_PARTS, SKIN_WOUNDS };
/** The first texel of a row's morph weights, and how many it holds, four a texel (4 until 2026-12-12); the first four are the vertex's own. */
export const SKIN_MORPH = { at: 32, most: 16, own: 4 };
/** The first of the two texels of a row that tell of the light it carries (shaders/gleam.ts). */
export const SKIN_GLEAM = 36;
/** Texels a bone: its turn, its place and size; and with a swell (`SKIN_SCALES`), the swell and where it leaves the joint. */
export const SKIN_BONE = { plain: 2, swollen: 4 };
/** The width of a morph texture's rows (`uMorphs`): a vertex's offset of one morph a texel. */
export const MORPH_ROW = 1024;

/** A vertex blended from its bones, shared by the picture's and the shadow maps' vertex stages. */
export const SKIN_BLEND = /* glsl */ `
vec3 skinTurn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }

/** One bone's share of a vertex: as a matrix would carry it (lp, ln), and into the dual quaternion (b0 its turn, be its place). */
#ifdef SKIN_SCALES
#define SKIN_STEP ${SKIN_BONE.swollen}
#else
#define SKIN_STEP ${SKIN_BONE.plain}
#endif
void skinBone(float bone, int row, float w, vec3 p, vec3 n, inout vec4 b0, inout vec4 be, inout vec3 lp, inout vec3 ln, inout float size, inout vec4 sp, inout vec3 sn) {
  int x = ${SKIN_HEADER} + int(bone + 0.5) * SKIN_STEP;
  vec4 q = texelFetch(uBones, ivec2(x, row), 0);
  vec4 t = texelFetch(uBones, ivec2(x + 1, row), 0);
  size = t.w;
#ifdef SKIN_SCALES
  vec3 sw = texelFetch(uBones, ivec2(x + 2, row), 0).xyz; // its swell about its joint, along the rest axes
#ifdef SKIN_GLOBE
  sw = sw.xxx; // (a globe's other two are its light and what stands in it: shaders/globes.ts)
#endif
  p = sw * p + texelFetch(uBones, ivec2(x + 3, row), 0).xyz;
  n = n / max(abs(sw), vec3(1e-3)); // (a normal goes by the swell's inverse)
  sp += vec4(w * p, w);
  sn += w * n;
#endif
  lp += w * (t.w * skinTurn(q, p) + t.xyz);
  ln += w * skinTurn(q, n);
  if (dot(q, b0) < 0.0) q = -q; // the same turn by its nearer sign
  vec3 at = t.xyz / t.w;
  b0 += w * q;
  be += w * 0.5 * vec4(at * q.w + cross(at, q.xyz), -dot(at, q.xyz));
}

/** Whether this vertex's part is cut away in this row, and the joint it is drawn at if so (from the body's place). */
bool skinCut(int row, float part, out vec3 at) {
  int k = int(part + 0.5);
  float cut = texelFetch(uBones, ivec2(${SKIN_PARTS.at} + k / 4, row), 0)[k % 4];
  if (cut < 0.5) return false;
  vec4 joint = uJoint[int(cut - 0.5)];
  int x = ${SKIN_HEADER} + int(joint.w + 0.5) * SKIN_STEP;
  vec4 t = texelFetch(uBones, ivec2(x + 1, row), 0);
  at = t.w * skinTurn(texelFetch(uBones, ivec2(x, row), 0), joint.xyz) + t.xyz;
  return true;
}

/** How far this vertex is dithered away: its row's (ghost), or its part's own where the part's entry is below zero: -1 - how opaque
 * the part shows (a body never seen whole, each part of it shown as it strikes: render/models/modelShows.ts). */
float skinGhost(int row, float part, float ghost) {
  int k = int(part + 0.5);
  float own = texelFetch(uBones, ivec2(${SKIN_PARTS.at} + k / 4, row), 0)[k % 4];
  return own < -0.5 ? clamp(2.0 + own, 0.0, 1.0) : ghost;
}

/** A soft body's surface before its bones carry it: its row's morph weights, and its first morph (its quiver) run on by a ripple of
 * its own that never stops, so it is never still (SOFT_QUIVER, data/creatureFx.ts; SKIN_QUIVER, only where that first morph is a
 * quiver: 2026-12-13, a morph that puts a part away was rippled with it out through what hid it). Nothing for a body without morphs. */
#ifdef SKIN_MORPHS
attribute vec3 aMorph0;
attribute vec3 aMorph1;
attribute vec3 aMorph2;
attribute vec3 aMorph3;
#ifdef SKIN_MORPHS_MORE
uniform highp sampler2D uMorphs; // the offsets of its morphs past the fourth: a vertex's of one morph a texel, rows of MORPH_ROW
uniform float uMorphVerts; // texels of one morph: every level's vertices
attribute float aMorphAt; // this vertex's texel in each morph's run
#endif
vec3 skinMorph(vec3 p, int row, float seed, float time) {
  vec4 w = texelFetch(uBones, ivec2(${SKIN_MORPH.at}, row), 0);
#ifdef SKIN_QUIVER
  float ripple = sin(time * ${glf(SOFT_QUIVER.rate)} + dot(p, vec3(0.6, 0.64, 0.48)) * ${glf(SOFT_QUIVER.wave)} + seed) * ${glf(SOFT_QUIVER.size)};
#else
  float ripple = 0.0;
#endif
  vec3 out3 = p + (w.x + ripple) * aMorph0 + w.y * aMorph1 + w.z * aMorph2 + w.w * aMorph3;
#ifdef SKIN_MORPHS_MORE
  for (int k = 0; k < SKIN_MORPHS_MORE; k++) { // (each its own weight: a texel of four from the second on)
    float wk = texelFetch(uBones, ivec2(${SKIN_MORPH.at + 1} + k / 4, row), 0)[k % 4];
    if (wk == 0.0) continue;
    int at = int(aMorphAt + 0.5) + k * int(uMorphVerts + 0.5);
    out3 += wk * texelFetch(uMorphs, ivec2(at % ${MORPH_ROW}, at / ${MORPH_ROW}), 0).xyz;
  }
#endif
  return out3;
}
#else
vec3 skinMorph(vec3 p, int row, float seed, float time) { return p; }
#endif

#ifdef FIGURE_FORM
vec4 skinnedTurn; // the turn its bones came to, for the page of forms (shaders/playerShade.ts)
#endif
/** A vertex from its bones, measured from the body's place: dual of the way by dual quaternions. */
void skinBlend(vec3 p, vec3 n, int row, vec4 index, vec4 weight, float dual, out vec3 at, out vec3 nrm) {
  vec4 b0 = vec4(0.0), be = vec4(0.0);
  vec3 lp = vec3(0.0), ln = vec3(0.0);
  float size = 1.0;
  vec4 sp = vec4(0.0);
  vec3 sn = vec3(0.0);
  skinBone(index.x, row, weight.x, p, n, b0, be, lp, ln, size, sp, sn);
  if (weight.y > 0.0) skinBone(index.y, row, weight.y, p, n, b0, be, lp, ln, size, sp, sn);
  if (weight.z > 0.0) skinBone(index.z, row, weight.z, p, n, b0, be, lp, ln, size, sp, sn);
  if (weight.w > 0.0) skinBone(index.w, row, weight.w, p, n, b0, be, lp, ln, size, sp, sn);
  float len = max(length(b0), 1e-5);
  b0 /= len; be /= len;
#ifdef FIGURE_FORM
  skinnedTurn = b0;
#endif
#ifdef SKIN_SCALES
  p = sp.xyz / max(sp.w, 1e-5); // (the dual quaternions turn the point swollen as its bones swell it, blended: tools/creatures/scales.py pre)
  n = sn;
#endif
  vec3 dp = size * (skinTurn(b0, p) + 2.0 * (b0.w * be.xyz - be.w * b0.xyz + cross(b0.xyz, be.xyz)));
  at = mix(lp, dp, dual);
  nrm = normalize(mix(ln, skinTurn(b0, n), dual));
}
`;

export const SKIN_VERT = /* glsl */ `
uniform highp sampler2D uBones;
uniform float uSkinDual;
uniform vec4 uJoint[${SKIN_PARTS.most}]; // each part's joint in the rest pose, and the bone that carries it
uniform float uMind; // 0..1: a failing mind's hold on what it sees of the creatures (render/fx.ts: mind)
uniform vec3 uBreath; // the parts whose colour changes as it breathes, as bits by part: the tinged, the ringed; and its breaths a second (data/creatureFx.ts BREATH)
#ifdef COLOSSUS_FUR
uniform highp sampler2D uFurMotion;
attribute vec3 aLock; // length, share along the strand, lean
#endif
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
attribute float aPart;
attribute float aRow; // an instance's row of uBones
varying vec4 vBody;
varying vec4 vTone;
varying vec3 vRest; // where it is in the rest pose: a wound stays there
varying float vCut; // 1 at a joint something was cut away at, 0 on the skin about it
varying float vSea; // the sea's surface it wades in, world y (far below: none)
flat varying float vRow;
varying vec2 vBreath; // how far this is of a part tinged, of a part ringed, as it breathes (BREATH)
#ifdef SKIN_SIGHT
uniform float uSightParts; // the parts whose colour is not certain, as bits by part (data/creatureFx.ts SIGHT)
varying vec3 vSight; // how far this is of one, and the way it faces the eye round its own upright, as a sine and a cosine
#endif
#ifdef SKIN_PRISM
uniform vec2 uPrism; // the parts that are of cloth that splits the light, as bits by part (shaders/prism.ts)
varying float vPrism;
#endif
#ifdef SKIN_SHADE
uniform vec4 uMorphShade; // how far each of its first four morphs darkens the skin, a metre of its offset (render/models/modelMorphs.ts morphShades)
varying float vShade; // how far this vertex is darkened by its morphs
#endif
${GLOBE_VERT_HEAD}
${WHIRL_VERT_HEAD}
#ifdef SKIN_BEND
attribute vec3 aBend; // what one of its first four morphs (SKIN_BEND, its index) adds to its normal at full weight (render/models/modelMorphs.ts morphBend)
#endif
float bodyLit; // the instance's own light, where a material has uEmissive
#define uEmissive bodyLit

${SKIN_BLEND}
${WAVER_GLSL}
${DEATH_MODEL_VERT}
/** The ground shader's hash (shaders/common.ts hash12), which the picture's slips are drawn by. */
float skinHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

/** The vertex as its bones have it, in the world; its state is read on the way. */
void skinBody(vec3 p, vec3 n, out vec3 wp, out vec3 wn) {
  int row = int(aRow + 0.5);
  vBody = texelFetch(uBones, ivec2(0, row), 0);
  vBody.y = skinGhost(row, aPart, vBody.y);
  vTone = texelFetch(uBones, ivec2(1, row), 0);
  vec4 own = texelFetch(uBones, ivec2(2, row), 0);
  vec4 place = texelFetch(uBones, ivec2(3, row), 0);
  bodyLit = vBody.x;
#ifdef SKIN_BEND
  n = normalize(n + aBend * texelFetch(uBones, ivec2(${SKIN_MORPH.at}, row), 0)[SKIN_BEND]); // the shape a morph presses in it is lit as one
#endif
  skinBlend(skinMorph(p, row, own.z, uTime), n, row, aSkinIndex, aSkinWeight, uSkinDual, wp, wn);
#ifdef SKIN_SHADE
  { // a morph that darkens what it moves, by how far it moves it: a skin going dark as it slackens
    vec4 w = texelFetch(uBones, ivec2(${SKIN_MORPH.at}, row), 0);
    vShade = clamp(w.x * length(aMorph0) * uMorphShade.x + w.y * length(aMorph1) * uMorphShade.y + w.z * length(aMorph2) * uMorphShade.z + w.w * length(aMorph3) * uMorphShade.w, 0.0, 1.0);
  }
#endif
#ifdef COLOSSUS_FUR
  float along = aLock.y;
  vec3 lag = texelFetch(uFurMotion, ivec2(int(aSkinIndex.x), row), 0).xyz;
  if (aSkinWeight.y > 0.) lag = mix(lag, texelFetch(uFurMotion, ivec2(int(aSkinIndex.y), row), 0).xyz,
                                    aSkinWeight.y / (aSkinWeight.x + aSkinWeight.y));
  vec3 back = skinTurn(texelFetch(uBones, ivec2(${SKIN_HEADER}, row), 0), vec3(0., 0., -1.));
  vec3 down = vec3(0., -1., 0.);
  vec3 side = cross(wn, down);
  vec3 bend = down * (0.50 + along * 0.75) + lag * along * 1.65 + side * aLock.z;
  bend += back * smoothstep(0.35, 0.98, wn.y) * along;
  // Tangential drag lets the lock trail over the hide, never turn through it.
  bend -= wn * dot(bend, wn);
  vec3 lockDir = normalize(wn * (1.0 - 0.48 * along) + bend);
  float furScale = texelFetch(uBones, ivec2(${SKIN_HEADER} + 1, row), 0).w;
  wp += furScale * (lockDir * (aLock.x * along) - wn * .025);
#endif
  vRest = aPart > ${SKIN_PARTS.most - 1.5} ? vec3(1e4) : p; // (raw flesh where a blade went is no skin: no wound is laid on it. render/models/flesh.ts RAW_PART)
  vRow = aRow; vCut = 0.0;
  float partBit = exp2(floor(aPart + 0.5));
  vBreath = vec2(mod(floor(uBreath.x / partBit), 2.0), mod(floor(uBreath.y / partBit), 2.0));
#ifdef SKIN_PRISM
  vPrism = mod(floor(uPrism.x / partBit), 2.0);
#endif
#ifdef SKIN_SIGHT
  { // the eye's way round it, against the way the bone it hangs on faces
    vec3 ahead = skinTurn(texelFetch(uBones, ivec2(${SKIN_HEADER}, row), 0), vec3(0.0, 0.0, 1.0));
    vec2 eye = normalize(uCamPos.xz - place.xz + vec2(1e-4, 0.0));
    vec2 face = normalize(ahead.xz + vec2(1e-5, 0.0));
    vSight = vec3(mod(floor(uSightParts / partBit), 2.0), eye.x * face.y - eye.y * face.x, dot(eye, face));
  }
#endif
${GLOBE_VERT}
${WHIRL_VERT}
  vec3 stump;
  if (skinCut(row, aPart, stump)) { wp = stump; vCut = 1.0; }
  if (vBody.z > 0.0) wp = deathMoved(wp, p, vBody.z, own.x, uBodyScale, normalize(vec3(uCamPos.z - place.z, 0.0, place.x - uCamPos.x) + vec3(1e-4, 0.0, 0.0)), own.z, uTime); // a horror's own death moves it (shaders/deathModel.ts)
  wp += place.xyz;
  vSea = place.w > 0.5 ? place.w - 10000.0 : -1e9;
  vec3 across = normalize(vec3(uCamPos.z - wp.z, 0.0, wp.x - uCamPos.x) + vec3(1e-4, 0.0, 0.0)); // across the lens: what slips goes aside on the screen, as the picture's rows did
  float weird = vBody.w;
  if (weird > 0.0) { // what was never there will not hold its shape: bands of it slip aside and snap back, as the picture's rows did
    float band = floor((wp.y - own.y) / max(own.x, 0.01) * 12.0);
    float beat = floor(uTime * (2.0 + 6.0 * weird));
    float on = step(1.0 - 0.2 * weird, fract(sin(band * 12.9898 + beat * 78.233 + own.z) * 43758.5453));
    float side = (fract(sin(beat * 39.3468 + band * 11.135 + own.z) * 24634.6345) - 0.5) * 0.3 * own.x * weird;
    wp += across * on * side;
  } else if (uMind > 0.0) { // a failing mind sees a real body's bands slide aside a texel or two of its art now and then, whole texels, never more (data/creatureFx.ts MIND_SLIP, as shaders/sprite.ts mindSlip)
    float seed = own.z * 0.159155; // (its own beat: 0..1)
    float band = floor((wp.y - own.y) / max(own.x, 0.01) * ${glf(MIND_SLIP.bands)});
    float beat = floor(uTime * (${glf(MIND_SLIP.beat[0])} + ${glf(MIND_SLIP.beat[1])} * uMind) + seed * 13.0);
    float on = step(1.0 - ${glf(MIND_SLIP.chance)} * uMind, skinHash(vec2(band + seed * 31.0, beat)));
    float shift = clamp(floor((skinHash(vec2(beat + 3.0, band)) - 0.5) * (${glf(MIND_SLIP.spread[0])} + ${glf(MIND_SLIP.spread[1])} * uMind) + 0.5), -${glf(MIND_SLIP.most)}, ${glf(MIND_SLIP.most)});
    wp += across * on * shift * own.w;
  }
  if (wp.y < vSea) wp += across * bodyWaverTexels(wp.y) * own.w; // under the sea's surface it wavers, a texel of its art either way (shaders/bodyMatter.ts)
}
`;

/** Declarations for the fragment stage: the state, and what replaces the material's uniforms for a body drawn many at once. */
export const SKIN_FRAG_HEAD = /* glsl */ `
varying vec4 vBody; // how lit of itself, how far dithered away, how far gone, how far it slips
varying vec4 vTone;
varying vec3 vRest;
varying float vCut;
varying float vSea; // the sea's surface it wades in (far below: none)
flat varying float vRow;
varying vec2 vBreath; // how far this is of a part whose colour changes as it breathes: tinged, ringed (data/creatureFx.ts BREATH)
#ifdef SKIN_SIGHT
varying vec3 vSight;
uniform vec3 uSightTints[3];
uniform float uSightPatch;
#endif
#ifdef SKIN_SHADE
varying float vShade; // how far its morphs have darkened it (SKIN_VERT)
#endif
uniform highp sampler2D uBones;
uniform vec3 uBreath; // (its .z: breaths a second)
uniform vec3 uGore; // what it bleeds (data/gore.ts)
#define uEmissive vBody.x
#define uGhost vBody.y
uniform float uModelRim; // an eldritch form's cold rim
uniform float uSmoke; // how far its edge goes to smoke (data/creatureFx.ts SMOKE_EDGE; 0: none)
uniform vec4 uFarRead; // how it still reads far off: from, to (metres), the sheen on its back and edges (data/creatureFx.ts FAR_READ)
uniform float uFarMarks; // metres out to which its lit texels keep their light (0: LIGHT.eyes')
uniform vec3 uFarGlow; // its lights' colour, by how far they glow (FAR_READ: glow and halos.rgb)
uniform vec2 uSpriteReveal;
uniform float uSpriteRevealMost;
uniform float uSpriteWarm;
uniform vec2 uEyeRange;
uniform float uBodyScale; // its height in the rest pose
${DEATH_MODEL_FRAG}
${GLOBE_FRAG_HEAD}
${WHIRL_FRAG_HEAD}
${PRISM_FRAG_HEAD}
`;

/** A second page the skin goes over to as a morph is weighed (`SKIN_TURN`, the morph's index; tools/creatures/build.py `TURN`,
 * render/models/modelMorphs.ts morphTurn): from one place on either side of it outward, lock by lock and texel by texel, till at the
 * morph's full weight all of it is that page (Hypnos, whose hair and beard whiten before the eye). After NOISE_GLSL. */
export const SKIN_FRAG_TURN = /* glsl */ `
#ifdef SKIN_TURN
uniform sampler2D uTurn;
uniform vec4 uTurnFrom; // where it begins in the rest pose (either side alike), and how far it has to run
bool skinTurned(vec2 texel) {
  float w = texelFetch(uBones, ivec2(${SKIN_MORPH.at} + SKIN_TURN / 4, int(vRow + 0.5)), 0)[SKIN_TURN % 4];
  if (w <= 0.0 || w >= 0.999) return w > 0.5;
  float far = min(distance(vec3(abs(vRest.x), vRest.yz), uTurnFrom.xyz) / uTurnFrom.w, 1.0);
  float lock = vnoise(vec2(atan(vRest.z, vRest.x) * 9.0, vRest.y * 14.0));
  return 0.6 * far + 0.28 * lock + 0.12 * hash12(texel * 0.47 + 2.7) < w;
}
#endif
`;

/** The inside of a garment nobody is seen in (`SKIN_LINED`; tools/creatures/build.py `LINED`), once `n` is made: it faces the other way.
 * Without it the far side of an empty robe was not there, and the sky showed through every slit of the near one. */
export const SKIN_FRAG_LINED = /* glsl */ `
#ifdef SKIN_LINED
  if (!gl_FrontFacing) n = -n;
#endif
`;
const LINING = 0.35; // how much of its light reaches in there
const THIN = 0.72; // and through a cloth the light is behind (shaders/gleam.ts)

/** After the lit colour `col` is made: `tex4` is the texel with its alpha (how far it is lit of itself), `lit` the light on it, `lanternLuma` the lantern's light there, `n` the normal, `toEye`; WADE_GLSL before it. */
export const SKIN_FRAG_APPLY = /* glsl */ `
#ifdef SKIN_LINED
#ifdef SKIN_GLEAM
  if (!gl_FrontFacing) col *= ${THIN.toFixed(2)}; // (one thin cloth, and all of it folds: a dark lining stood in every crease as a speck)
#else
  if (!gl_FrontFacing) col *= ${LINING.toFixed(2)};
#endif
#endif
  {
    float lightOn = clamp(dot(col, vec3(0.333)) / max(dot(tex4.rgb, vec3(0.333)), 0.04), 0.1, 1.0); // how lit this texel is, for what is laid over it after its realm's tone (blood keeps its own colour: never an anomaly hue)
    int woundRow = int(vRow + 0.5);
    if (vBreath.x + vBreath.y > 0.01) { // as it breathes its feelers' greenish tinge deepens, and its trunk's spaces between the purple rings go yellowish, then a sickly greyish-white (BREATH)
      float breath = 0.5 + 0.5 * sin(uTime * 6.2832 * uBreath.z + texelFetch(uBones, ivec2(2, woundRow), 0).z);
      float luma = dot(col, vec3(0.333));
      col = mix(col, col * vec3(0.62, 1.0, 0.66), vBreath.x * breath * 0.75);
      float between = 1.0 - smoothstep(0.015, 0.06, min(tex4.r, tex4.b) - tex4.g); // (not the purple of a ring)
      col = mix(col, mix(vec3(luma * 1.2) * vec3(0.96, 0.98, 1.0), luma * vec3(1.45, 1.25, 0.5), breath), vBreath.y * between * 0.8);
    }
#ifdef SKIN_SIGHT
    if (vSight.x > 0.5) { // a colour that is not certain: which of three it is goes with the way it is seen from, patch by patch (data/creatureFx.ts SIGHT)
      float way = atan(vSight.y, vSight.z) * 0.4775 + 3.0; // three to the round
      way += (0.6 * vnoise(vec2(vRest.x + vRest.z, vRest.y) * uSightPatch) + 0.4 * vnoise(vec2(vRest.x - vRest.z, vRest.y + 7.0) * uSightPatch * 2.7) - 0.5) * 1.5;
      float at = mod(way, 3.0), into = smoothstep(0.3, 0.7, fract(at));
      int a = int(at), b = (a + 1) % 3;
      col *= mix(uSightTints[a], uSightTints[b], into);
    }
#endif
    float shown = smoothstep(uSpriteReveal.x, uSpriteReveal.y, lanternLuma);
    col = spriteGraded(col, spriteToneBack(vTone, 1.0 - shown * uSpriteRevealMost)); // its realm's colours; its own in the lantern's light (shaders/spriteGrade.ts)
#ifdef SKIN_PRISM
    if (vPrism > 0.5) col = prismed(col, tex4.rgb, n, toEye);
#endif
    float grit = hash12(floor(uv * vec2(textureSize(uMap, 0))) * 0.61 + 7.3);
#ifdef SKIN_SHADE
    col = mix(col, col * vec3(${MORPH_SHADE.to.map(glf).join(', ')}), vShade); // darkened where its morphs have moved it (never an anomaly hue: a dull dark brown)
#endif
#ifndef CREATURE_FORM
    for (int i = 0; i < ${SKIN_WOUNDS.most}; i++) { // what has struck it stays where it struck (render/models/modelGore.ts); a form's texels hold the gap a blade parted instead (shaders/formRibbon.ts)
      vec4 w = texelFetch(uBones, ivec2(${SKIN_WOUNDS.at} + i * 2, woundRow), 0);
      if (w.w <= 0.0) continue;
      vec4 d = texelFetch(uBones, ivec2(${SKIN_WOUNDS.at + 1} + i * 2, woundRow), 0);
      vec3 r = vRest - w.xyz;
      float far = length(r) / w.w;
      float ran = d.w < 3.5 ? fract(d.w) / 0.45 : 0.0; // its blood runs down, in threads of their own lengths
      if (ran > 0.0 && r.y < 0.0) {
        float column = hash12(floor(vRest.xz / (0.16 * w.w)) + float(i) * 7.0);
        float reach = (1.0 - smoothstep(0.35, 1.0, length(r.xz) / w.w)) * ran * (0.8 + 5.0 * column * column);
        col = mix(col, uGore * (0.55 + 0.4 * column) * lightOn, 0.88 * (1.0 - smoothstep(reach - 0.3, reach, -r.y / w.w)) * step(0.05, reach));
      }
      if (far > 2.2) continue;
#ifdef SKIN_GLEAM
      if (d.w > 3.5) { // cloth with a light behind it, and the cut closes (shaders/gleam.ts)
        col = gleamCut(col, r, d.xyz, w.w, d.w - 4.0, grit);
        continue;
      }
#endif
      if (d.w < 0.5) { // a cut: a dark line the way the blade went, wet at its lips
        float along = dot(r, d.xyz);
        float across = length(r - d.xyz * along) / w.w;
        float run = 1.0 - smoothstep(1.3, 2.0, abs(along) / w.w + grit * 0.3);
        col = mix(col, uGore * 1.5 * lightOn, run * (1.0 - smoothstep(0.25, 0.6, across)) * 0.8);
        col = mix(col, uGore * 0.3, run * (1.0 - smoothstep(0.1, 0.25, across)));
      } else if (d.w < 1.5) { // a crushing blow: a bruise, mottled
        col = mix(col, col * vec3(0.5, 0.36, 0.36), (1.0 - smoothstep(0.45, 1.0, far + grit * 0.25)) * 0.85); // (darkened toward a dull red: no purple, which is an anomaly's)
      } else if (d.w < 2.5) { // a shot: a small black hole in a red ring
        col = mix(col, uGore * 1.4 * lightOn, (1.0 - smoothstep(0.3, 0.62, far + grit * 0.12)) * 0.8);
        col = mix(col, vec3(0.015), 1.0 - smoothstep(0.16, 0.3, far));
      } else { // fire: charred, its rim still alight
        float burnt = 1.0 - smoothstep(0.5, 1.0, far + grit * 0.35);
        col = mix(col, vec3(0.03, 0.026, 0.022), burnt * 0.92);
        col += vec3(0.9, 0.34, 0.07) * smoothstep(0.55, 0.8, far + grit * 0.35) * (1.0 - smoothstep(0.8, 1.05, far + grit * 0.35)) * (0.55 + 0.45 * sin(uTime * 7.0 + grit * 40.0)) * 0.5;
      }
    }
    if (vCut > 0.02) { // a stump: raw meat closing on a pale core
      vec3 meat = mix(uGore * (1.1 + 0.6 * grit) + vec3(0.05, 0.0, 0.0), vec3(0.5, 0.45, 0.37), smoothstep(0.66, 0.88, vCut + grit * 0.1));
      col = mix(col, meat * lightOn, smoothstep(0.02, 0.22, vCut));
    }
#endif
    vec4 ailA = texelFetch(uBones, ivec2(${SKIN_AIL}, woundRow), 0); // what ails it (shaders/ailed.ts)
    vec4 ailB = texelFetch(uBones, ivec2(${SKIN_AIL + 1}, woundRow), 0);
    if (ailA.x + ailA.y + ailA.z + ailA.w + ailB.x + ailB.y + ailB.z > 0.004) {
      ailBeat = texelFetch(uBones, ivec2(${SKIN_AIL + 2}, woundRow), 0).w;
      ailCold = texelFetch(uBones, ivec2(${SKIN_AIL + 3}, woundRow), 0).xy;
      ailDead = ailB.yz;
      col = ailed(col, lit, n, toEye, vRest, uBodyScale, ailA, ailB.x, uGore);
    }
    if (uModelRim > 0.0) { // an eldritch form: a cold violet and corpse-teal clinging to its edges, breathing
      float drift = vnoise(vWorld.xy * 3.1 + vec2(sin(uTime * 0.3), -uTime * 0.45));
      float rim = smoothstep(0.45, 0.95, 1.0 - max(dot(n, toEye), 0.0)) * (0.42 + 0.58 * drift);
      col = col * vec3(0.90, 0.89, 0.94) + mix(vec3(0.22, 0.10, 0.32), vec3(0.10, 0.26, 0.22), smoothstep(0.25, 0.85, drift)) * rim * (0.72 + 0.28 * sin(uTime * 1.9)) * 0.46 * uModelRim;
    }
    if (uSmoke > 0.0 && tex4.a < 0.1) { // an edge of smoke (SMOKE_EDGE): torn away where it turns from the eye and where it is painted as smoke, streaming up, the more in the lantern's light
      float graze = 1.0 - abs(dot(n, toEye));
      float smoke = smoothstep(0.06, 0.1, dot(tex4.rgb, vec3(0.333)));
      float wisp = 0.6 * vnoise(vWorld.xz * 2.3 + vec2(0.0, vWorld.y * 1.7 - uTime * 0.6)) + 0.4 * vnoise(vWorld.xy * 6.1 + vec2(uTime * 0.2, -uTime * 1.1));
      if (wisp < (smoothstep(0.15, 0.95, graze) + 0.7 * smoke) * uSmoke * (1.0 + 0.6 * clamp(lanternLuma, 0.0, 1.0))) discard;
    }
    float seen = distance(cameraPosition, vWorld);
    float far = smoothstep(uFarRead.x, uFarRead.y, seen); // far off, a body the night would swallow keeps what the eye takes of it there (FAR_READ)
    if (far > 0.0) {
      float back = 0.65 * smoothstep(0.15, 0.85, n.y) + 0.35 * pow(1.0 - max(dot(n, toEye), 0.0), 2.0); // its back and its edges...
      col += lit * vec3(0.62, 0.62, 0.66) * back * uFarRead.z * far; // ...catch the light on it, as a coat's pale tips do
      col += uFarGlow * far * (0.4 + 0.6 * max(dot(n, toEye), 0.0)); // its points of light, too small to see, blurred into a glow: most where the eye looks deepest into it
    }
    vec2 markRange = uFarMarks > 0.0 ? vec2(uFarMarks * 0.6, uFarMarks) : uEyeRange;
    col = mix(col, tex4.rgb * 1.15, (1.0 - clamp(-vBody.w, 0.0, 1.0)) * tex4.a * (1.0 - smoothstep(markRange.x, markRange.y, seen))); // eyes and marks keep their light in the dark, until too far to pick out
    if (vBody.z > 0.0) { // dying: it goes texel by texel, a rim of its matter's light about what is going
      vec2 texel = floor(uv * vec2(textureSize(uMap, 0)));
      if (uDeath >= 0.0) { // a horror's own death: its order, its tint and its rim (shaders/deathModel.ts)
        vec4 own = texelFetch(uBones, ivec2(2, woundRow), 0);
        if (!deathModelKeep(col, vRest, texel, vBody.z, uBodyScale, own.w, own.z, uTime)) discard;
      } else {
        float go = hash12(texel * 0.37 + 3.1);
        if (go < vBody.z) discard;
        col += vec3(0.5, 0.42, 0.3) * smoothstep(vBody.z + 0.08, vBody.z, go) * 0.5;
      }
    }
    col = wadeColour(col, lit, vSea, vWorld); // the sea it wades in: darker and its colour below the surface, foam at its line (shaders/bodyMatter.ts WADE_GLSL)
  }
`;
