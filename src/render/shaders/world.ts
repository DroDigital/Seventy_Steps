/**
 * World material GLSL (spec §2): Gouraud vertex lighting (ambient, moon, glow), the player's lantern
 * and the world's nearest lamps per pixel with a smooth falloff, PS1 vertex snapping, affine texture wobble (uv·w passed through,
 * divided per fragment, held within a few texels of the true mapping), world-space texture variation (so no ground repeats), fog fading to
 * near-black, sanity-driven non-Euclidean vertex displacement, and the eldritch bodies' wrongness
 * (shaders/eldritch.ts).
 */

import { FIGURE_LIFE } from '../../data/fxTuning';
import { WIND } from '../../data/windTuning';
import { BODY_PUSH, FOOT_RINGS } from '../../data/groundSkin';
import { PANE_GLSL } from '../paneLife';
import { LAMPS_GLOSS_GLSL, LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './common';
import { ELDRITCH_FRAG, ELDRITCH_VERT } from './eldritch';
import { SHADOW_GLSL } from './shadow';
import { FORM_FRAG, FORM_VERT } from './formRibbon';
import { GLOBE_FRAG, GLOBE_ORB, GLOBE_ORB_HEAD } from './globes';
import { SKIN_FRAG_APPLY, SKIN_FRAG_HEAD, SKIN_FRAG_LINED, SKIN_FRAG_TURN, SKIN_VERT } from './skin';
import { WHIRL_FRAG } from './whirl';
import { BEYOND_FRAG, BEYOND_FRAG_GATE, BEYOND_VERT, BEYOND_VERT_LAID } from './beyond';
import { GLEAM_FRAG, GLEAM_VERT, GLEAM_VERT_LAID } from './gleam';
import { FIGURE_SKIN_PLACE, FIGURE_SKIN_VERT } from './figureSkin';
import { CARVED_FRAG, EMBER_FRAG, EMBER_FRAG_HEAD, EMBER_VERT, EMBER_VERT_HEAD } from './emberLight';
import { FIGURE_STONE_FRAG, FIGURE_STONE_HEAD, FIGURE_STONE_LIT } from './figureStone';
import { SPRITE_GRADE_GLSL } from './spriteGrade';
import { WADE_GLSL } from './bodyMatter';
import { SURFACE_APPLY, SURFACE_UNIFORMS } from './surfaces';
import { BLAST_BEND_GLSL, BLAST_GLSL } from './blast';
import { FOLIAGE_FRAG, FOLIAGE_VERT } from './foliage';
import { WIND_GLSL } from './wind';
import { TWITCH_GLSL } from './twitch';

export { LAMP_SLOTS, LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './common';

export const WORLD_VERT = /* glsl */ `
${SPACE_GLSL}
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uAmbient;
uniform vec2 uHemi;
uniform vec3 uGlowPos;
uniform vec3 uGlowColor;
uniform float uGlowRange;
uniform float uFogNear;
uniform float uFogFar;
#ifndef CREATURE_MODEL
uniform float uEmissive;
#else
uniform vec3 uNightSky; // what it takes of the night's sky and of its moon over what the stones do (render/nightRead.ts)
uniform vec3 uNightMoon;
#endif
uniform vec2 uUvScale;
uniform vec2 uUvScroll;

attribute float aSplat; // the second ground texture's share (roads, paths); 0 where a mesh has none
attribute float aEdge; // the share of the region beside's ground, toward the border between two regions; 0 where a mesh has none (round 55)
#ifdef SWAY
attribute float aSway; // metres this vertex is blown at the height of a gust: nothing at a trunk's foot, most at the tip of a bough or a blade (round 34)
uniform float uWind;
${WIND_GLSL}
${TWITCH_GLSL}
uniform vec4 uBodies[${BODY_PUSH.slots}]; // round 80: x, feet y, z and radius of the bodies the grass parts for (render/bodyPush.ts)
uniform sampler2D uTrample; // and the lane of stems laid down where one has gone, 64 x 64 texels wrapped (render/trample.ts)
uniform vec4 uTrampleBox; // its centre cell, 1 / a cell's metres, the half-width in cells (0: none)
${BLAST_GLSL}
#endif
#ifdef PANES
attribute float aPane; // a lit window's seed (paneLife.ts; round 18)
attribute vec2 aPaneUv; // and where on its glass a point is, 0..1 (round 35)
varying vec2 vPaneUv;
varying float vPane;
#endif
${EMBER_VERT_HEAD}
${ELDRITCH_VERT}
#ifdef FOLIAGE
${FOLIAGE_VERT}
#endif
#ifdef CREATURE_MODEL
${SKIN_VERT}
${BEYOND_VERT}
${GLEAM_VERT}
#endif
#ifdef FIGURE_SKIN
${FIGURE_SKIN_VERT}
#endif
#ifdef CREATURE_FORM
${FORM_VERT}
#endif

varying vec2 vUv;
varying vec3 vUvw;
varying vec3 vLight;
varying vec3 vMoon; // the moon's share of vLight, which a shadow takes (shaders/shadow.ts; round 34)
varying vec3 vTint;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vFog;
varying float vSplat;
varying float vEdge;

void main() {
  vLocal = position / max(uBodyScale, 0.001);
#ifdef CREATURE_MODEL
  vec4 wp = vec4(0.0, 0.0, 0.0, 1.0); // a creature's model: placed in the world by its bones (shaders/skin.ts; docs/CREATURE_MODELS.md)
  vec3 wn;
#ifdef CREATURE_FORM
  vForm = aForm;
  skinBody(formParted(position, int(aRow + 0.5)), normal, wp.xyz, wn); // the bodiless: its ribbons parted where a blade passed, then shimmering (shaders/formRibbon.ts)
  formShimmer(wp.xyz, wn);
#else
  skinBody(uEldritch > 0.0 ? writhe(position, normal) : position, normal, wp.xyz, wn);
#endif
#elif defined(FIGURE_SKIN)
${FIGURE_SKIN_PLACE} // 2026-12-06: the investigator and the people, one skin on their joints (shaders/figureSkin.ts): the vertex stage only
#else
  vec4 wp = modelMatrix * vec4(uEldritch > 0.0 ? writhe(position, normal) : position, 1.0);
  vec3 wn = normalize(mat3(modelMatrix) * normal);
#endif
#if defined(USE_INSTANCING) && defined(WORLD_INSTANCED)
  wp = modelMatrix * instanceMatrix * vec4(position, 1.0); // round 116: a mesh whose instances the shader places (the near field's grass, render/nearGrass.ts; a flask in flight, flaskFx.ts); a horse's instanced bones apply their own (mountKit.ts)
  wn = normalize(mat3(modelMatrix * instanceMatrix) * normal);
#endif
  vWorld = wp.xyz;
${BEYOND_VERT_LAID}${GLEAM_VERT_LAID}  float gusted = 0.0; // the gust on this point (shaders/wind.ts), which a bowed leaf or blade shows as a sheen
#ifdef PANES
  vPane = aPane;
  vPaneUv = aPaneUv;
#endif
#ifdef SWAY
#ifdef NEAR_FIELD
  vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; // round 116: the near field's clumps sink into the ground toward its edge, where the chunks' own cover goes on (render/nearGrass.ts)
  wp.xyz = root + (wp.xyz - root) * (1.0 - smoothstep(NEAR_FIELD * 0.7, NEAR_FIELD, length(root.xz - uBodies[0].xz)));
#endif
  wp.xyz += windMove(wp.xyz, aSway, aWind, wn, uWind, gusted); // round 125: gust fronts down the realm's wind, the trunk's lean and swing, each bough's own sway, each leaf's shiver (shaders/wind.ts); after vWorld: lit and shadowed where it stands, drawn where the wind has it
  wp.xyz += twitchMove(wp.xyz, aSway, aWind); // 2026-12-06: the boughs of the Colour's yard, which move with no wind (shaders/twitch.ts)
  if (aSway > 0.002) { // round 80: the grass parts for a body going through it, and lies where one has gone (a trunk's foot and a stone have no sway: they stand)
    float blade = aSway * 6.25; // the height of this vertex above its foot, near enough (a blade's tip is blown 0.16 of its length)
    vec2 away = vec2(0.0);
    float bent = 0.0;
    for (int i = 0; i < ${BODY_PUSH.slots}; i++) {
      vec4 b = uBodies[i];
      vec2 d = wp.xz - b.xz;
      float r = length(d);
      float k = (1.0 - smoothstep(b.w * 0.5, b.w * 2.2 + 0.01, r)) * (1.0 - smoothstep(0.9, 1.7, wp.y - b.y)); // near the body, and low: the boughs above its head stand still
      away += d / max(r, 0.05) * k;
      bent = max(bent, k);
    }
    wp.xz += away * min(blade * 0.8, 0.55);
    float laid = 0.0;
    vec2 tc = wp.xz * uTrampleBox.z;
    vec2 off = abs(floor(tc) - uTrampleBox.xy);
    float edge = max(off.x, off.y);
    if (edge < uTrampleBox.w) {
      vec2 tu = tc / 64.0;
      float f = textureLod(uTrample, tu, 0.0).r * (1.0 - smoothstep(uTrampleBox.w - 5.0, uTrampleBox.w - 1.0, edge)) * (1.0 - smoothstep(1.4, 2.4, wp.y - uBodies[0].y)); // (not a tree's crown or a banner overhead: only what grows near the ground the investigator stands on)
      if (f > 0.02) {
        vec2 grad = vec2(textureLod(uTrample, tu + vec2(1.0 / 64.0, 0.0), 0.0).r - textureLod(uTrample, tu - vec2(1.0 / 64.0, 0.0), 0.0).r, textureLod(uTrample, tu + vec2(0.0, 1.0 / 64.0), 0.0).r - textureLod(uTrample, tu - vec2(0.0, 1.0 / 64.0), 0.0).r);
        float a = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
        vec2 dir = normalize(-grad * 5.0 + 0.45 * vec2(cos(a), sin(a)) + 1e-4); // away from the lane's middle, and where it has none, every which way
        wp.xz += dir * min(blade, 0.9) * 0.85 * f;
        laid = f;
      }
    }
    wp.y -= blade * min(0.5 * bent + 0.7 * laid, 0.85);
  }
${BLAST_BEND_GLSL}
#endif
#ifdef FOLIAGE
  vWorld = wp.xyz; // round 125: a leaf is lit and shadowed where the wind has it, as its shadow is cast (render/foliageShadow.ts)
#endif
  wp.xyz = displace(wp.xyz);

  vec4 vp = viewMatrix * wp;
  vec4 clip = snap(projectionMatrix * vp);
  gl_Position = clip;

  vec2 uv0 = uv * uUvScale + uUvScroll * uTime;
  vUv = uv0;
  vUvw = vec3(uv0 * clip.w, clip.w);

#ifdef FOLIAGE
  vec3 moon = foliageMoon(wn, wp.xyz); // round 125: wrapped about the crown, and through it against the moon (shaders/foliage.ts)
#elif defined(CREATURE_MODEL)
  vec3 moon = (uLightColor + uNightMoon) * (0.42 + 0.58 * max(dot(wn, uLightDir), 0.0)) * 0.85; // a creature is read by the moon from any side, as its picture was (shaders/bodyLight.ts), with the form the moon's side gives it
#else
  vec3 moon = uLightColor * max(dot(wn, uLightDir), 0.0);
#endif
#ifdef CREATURE_MODEL
  vec3 light = (uAmbient + uNightSky) * (0.82 + 0.34 * (0.5 + 0.5 * wn.y)) + moon; // a creature's own ambient, as its picture took it: nearly whole below, a little more above (data/bodyLight.ts: sky)
#else
  vec3 light = uAmbient * mix(uHemi.x, uHemi.y, 0.5 + 0.5 * wn.y) + moon; // a hemisphere's ambient: the sky's on what faces up, the dark ground's on what faces down (round 39)
#endif
  vec3 toGlow = uGlowPos - wp.xyz;
  float gd = length(toGlow);
  float fall = clamp(1.0 - gd / uGlowRange, 0.0, 1.0);
  light += uGlowColor * fall * fall * (0.35 + 0.65 * max(dot(wn, toGlow / max(gd, 0.001)), 0.0));
  vec3 tint = vec3(1.0);
#ifdef USE_COLOR
  tint = color;
#endif
#ifdef USE_INSTANCING_COLOR
  tint *= instanceColor; // (round 116: each clump of the near field its own green)
#endif
  vTint = tint;
  vLight = mix(light, vec3(1.0), uEmissive) * tint;
#ifdef SWAY
  vLight *= 1.0 + ${WIND.sheen.toFixed(3)} * gusted * aWind.z; // round 125: a leaf or a blade bowed by a gust catches the moon (a silver wave over a field)
#endif
  vMoon = moon * (1.0 - uEmissive) * tint;
  vNormal = wn;
${EMBER_VERT}
  vSplat = aSplat;
  vEdge = aEdge;
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

export const WORLD_FRAG = /* glsl */ `
#ifdef FIGURE_BIND
varying vec3 vBind;
#endif
#ifdef FIGURE_EYES
uniform vec4 uEyes;
uniform float uBlink;
#endif
${FIGURE_STONE_HEAD}
uniform sampler2D uMap;
uniform sampler2D uMap2;
uniform sampler2D uMap3;
uniform sampler2D uMap4;
uniform float uHasMap4; // 1: uMap4 (the region beside's ground) blends in by vEdge
uniform sampler2D uMap5;
uniform float uHasMap5; // 1: uMap5 (its road's) cross-fades with uMap2 by vEdge
uniform float uPatchFade; // 1: the patches (uMap3) fade out toward the border, where vEdge is a half either side
uniform float uAffine;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uCharacter;
uniform float uMarkCharacters; // 1: a character's pixels carry alpha 0.75, which the post pass keeps the colour of (round 34)
uniform float uOpacity;
uniform float uCharacterLight;
uniform float uLanternSelf; // the investigator's share of their own lantern
uniform float uSelfMax; // the brightest anything lights the investigator
uniform float uLanternFacing;
#ifdef CREATURE_MODEL
${SKIN_FRAG_HEAD}
#else
uniform float uEmissive;
#endif
${GLOBE_ORB_HEAD}
uniform float uVary; // world-space tone variation (0: none)
uniform float uBomb; // 1: organic ground never repeats (sampleMap)
uniform float uMirror; // 1: each repeat of a patterned texture mirrored at random (sampleMap)
uniform float uHasMap2; // 1: uMap2 blends in by vSplat (roads)
uniform float uSeaLevel;
uniform float uWet; // how soaked the ground is, 0..1 (weather.ts; round 34)
uniform float uDamp; // round 113: how wet a drowned hall's floor stands, 0..1 (render/wetSheen.ts)
uniform vec3 uLightColor;
uniform vec2 uSheen;
uniform float uCoatOn; // 1: this material takes the realm's coat (render/worldMaterial.ts: what is a prop of stone, wood or cloth)
uniform vec3 uCoatCol; // round 80: what lies on the stones of the realm (data/coats.ts, render/coat.ts): the matter on what faces up and into the wind...
uniform vec3 uCoatStain; // ...what a stained surface's colour is multiplied by...
uniform vec4 uCoatA; // ...how much of what faces up, what faces the wind and what lies below the line it covers; and how much of it there is now (0: none)
uniform vec4 uCoatLine; // ...the stain's line (metres), how it thins above it, how it wanders, how pale the salt on it is
uniform vec4 uStep[${FOOT_RINGS.slots}]; // round 80: where and when a boot last landed (x, z, the time, its strength): a ring in a puddle (render/bodyPush.ts)
uniform float uHasMap3; uniform vec2 uPatch; // 1: uMap3 is laid over the ground in patches of the land's own noise, from uPatch.x, softly over uPatch.y (round 32: a field is not one ground)

varying vec2 vUv;
varying vec3 vUvw;
varying vec3 vLight;
varying vec3 vMoon;
varying vec3 vTint;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vFog;
varying float vSplat;
varying float vEdge;
uniform vec3 uLightDir;
${LANTERN_GLSL}
${LAMPS_GLSL}
${LAMPS_GLOSS_GLSL}
${NOISE_GLSL}
${SHADOW_GLSL}
${ELDRITCH_FRAG}
${EMBER_FRAG_HEAD}
#ifdef CREATURE_MODEL
${SPRITE_GRADE_GLSL}
${WADE_GLSL}
${SKIN_FRAG_TURN}
${BEYOND_FRAG}
${GLEAM_FRAG}
#ifdef CREATURE_FORM
${FORM_FRAG}
#endif
#endif
#ifdef PANES
varying float vPane;
varying vec2 vPaneUv;
${PANE_GLSL}
#endif
// Mip levels come from the true mapping's gradients (gx, gy), so none jumps along a face's diagonal.
// One of eight copies of a tile, each shifted and turned its own way (2026-11-29: the ground's texture, two metres a repeat, showed its grid
// across every field and court, the one turned second sample that was laid over it in patches doing little to hide it).
vec3 tileCopy(sampler2D map, vec2 uv, vec2 gx, vec2 gy, float i) {
  vec2 off = fract(sin(vec2(3.1, 7.7) * (i + 1.0)) * 43758.5453);
  float r = mod(i, 4.0);
  mat2 turn = r < 1.0 ? mat2(1.0, 0.0, 0.0, 1.0) : r < 2.0 ? mat2(0.0, 1.0, -1.0, 0.0) : r < 3.0 ? mat2(-1.0, 0.0, 0.0, -1.0) : mat2(0.0, -1.0, 1.0, 0.0);
  return textureGrad(map, turn * uv + off, turn * gx, turn * gy).rgb;
}

vec3 sampleMap(sampler2D map, vec2 uv, vec2 gx, vec2 gy) {
  if (uBomb < 0.5) {
    if (uMirror < 0.5) return textureGrad(map, uv, gx, gy).rgb;
    // a pattern mirrored at random a whole repeat at a time: where a mirrored repeat meets a plain one the same row of texels meets itself,
    // so there is no seam, and a flagstone's or a board's joints stay on their lines, but the one tile is no longer seen over and over
    vec2 cell = floor(uv);
    vec2 flip = step(0.5, fract(sin(vec2(dot(cell, vec2(12.9898, 78.233)), dot(cell, vec2(39.346, 11.135)))) * 43758.5453));
    vec2 f = fract(uv);
    vec2 m = mix(f, 1.0 - f, flip);
    vec2 s = 1.0 - 2.0 * flip;
    return textureGrad(map, cell + m, gx * s, gy * s).rgb;
  }
  // organic ground never repeats: slow noise of the world picks which copy lies where, and the two copies either side of it are blended
  // softly, weighted by how unlike they are, so no seam and no grid shows (after Inigo Quilez's "texture repetition")
  float k = 0.6 * vnoise(vWorld.xz * 0.11 + 11.0) + 0.4 * vnoise(vWorld.xz * 0.31 + 3.0);
  float idx = k * 8.0;
  float i = floor(idx);
  float f = fract(idx);
  vec3 a = tileCopy(map, uv, gx, gy, i);
  vec3 b = tileCopy(map, uv, gx, gy, i + 1.0);
  return mix(a, b, smoothstep(0.2, 0.8, f - 0.1 * dot(a - b, vec3(1.0))));
}

// The PS1's affine mapping (WebGL2 has no noperspective: uv·w / w interpolates affinely), held
// within uAffine texels of the true mapping: far faces keep their wobble, but a large face up close
// only shivers instead of shearing and swelling as the view turns.
vec2 affineUv(vec2 texels) {
  vec2 off = (vUvw.xy / vUvw.z - vUv) * texels;
  float len = length(off);
  return vUv + off * (min(len, uAffine) / max(len, 1e-4)) / texels;
}

// Rings spreading from where boots have landed, a double ring that thins as it widens and dies in ${FOOT_RINGS.life} s (round 80).
float footRings(vec2 p) {
  float sum = 0.0;
  for (int i = 0; i < ${FOOT_RINGS.slots}; i++) {
    vec4 s = uStep[i];
    float age = uTime - s.z;
    if (age > 0.0 && age < ${FOOT_RINGS.life.toFixed(2)}) {
      float r = length(p - s.xy);
      float rad = 0.12 + age * 0.9;
      float w = 0.06 + 0.05 * age;
      float fade = 1.0 - age / ${FOOT_RINGS.life.toFixed(2)};
      sum += s.w * fade * fade * (smoothstep(w, 0.0, abs(r - rad)) + 0.55 * smoothstep(w, 0.0, abs(r - rad * 0.55)));
    }
  }
  return sum;
}

uniform float uClipY;
uniform vec2 uWindDir; // round 125: where the wind blows to (render/windField.ts)
uniform vec3 uNearFade; // within .y metres of the eye a freestanding prop dithers away, gone within .x; nothing facing up more than .z (2026-11-03)
uniform float uNearOn;
const float BAYER4[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
#ifdef FOLIAGE
${FOLIAGE_FRAG}
#endif
${SURFACE_UNIFORMS}
void main() {
${BEYOND_FRAG_GATE}  if (vWorld.y < uClipY) discard; // under the sea's surface, in the mirrored scene (reflection.ts; round 35)
  if (uNearOn > 0.5 && vNormal.y < uNearFade.z) { // a prop right before the lens: an ordered dither, thinner the nearer (NEAR_FADE)
    float keep = (distance(cameraPosition, vWorld) - uNearFade.x) / (uNearFade.y - uNearFade.x);
    ivec2 cell = ivec2(mod(gl_FragCoord.xy, 4.0));
    if (keep < 1.0 && keep < (BAYER4[cell.x + cell.y * 4] + 0.5) / 16.0) discard;
  }
  vec2 uv = affineUv(vec2(textureSize(uMap, 0)));
  vec2 gx = dFdx(vUv);
  vec2 gy = dFdy(vUv);
#ifdef FOLIAGE
  foliageCut(uv, gx, gy); // round 125: a leaf card cut out where the mist shows through (shaders/foliage.ts)
#endif
  vec3 tex = sampleMap(uMap, uv, gx, gy);
#ifdef FIGURE_EYES
  if (uBlink > 0.0 && vBind.z > 0.015) {
    vec2 eye = vBind.x < 0.0 ? uEyes.xy : uEyes.zw;
    vec2 lid = (vBind.xy - eye) / vec2(0.022, 0.009);
    float cover = (1.0 - smoothstep(0.72, 1.0, length(lid))) * smoothstep(0.0, 0.22, uBlink * 2.2 + lid.y - 1.0);
    float crease = smoothstep(0.0, 0.45, abs(lid.y + 0.47));
    tex = mix(tex, mix(tex, vec3(0.46, 0.30, 0.22), 0.75) * (0.50 + 0.50 * crease), cover);
  }
#endif
${FIGURE_STONE_FRAG}
#ifdef CREATURE_MODEL
  vec4 tex4 = textureGrad(uMap, uv, gx, gy); // (its alpha: how far a texel is lit of itself)
#ifdef SKIN_TURN
  if (skinTurned(floor(uv * vec2(textureSize(uMap, 0))))) {
    tex4 = textureGrad(uTurn, uv, gx, gy);
    tex = tex4.rgb;
  }
#endif
  if (vBody.z != 0.0) { // dying: some set into stone (shaders/deathModel.ts deathSet)
    deathSet(tex4, vRest, floor(uv * vec2(textureSize(uMap, 0))), vBody.z, uBodyScale);
    tex = tex4.rgb;
  }
#endif
  if (uHasMap4 > 0.5 && vEdge > 0.003) tex = mix(tex, sampleMap(uMap4, uv, gx, gy), vEdge);
  if (uHasMap2 > 0.5 && vSplat > 0.01) {
    float edge = vSplat + 0.35 * (vnoise(vWorld.xz * 0.9) - 0.5);
    vec3 road = textureGrad(uMap2, uv, gx, gy).rgb;
    if (uHasMap5 > 0.5 && vEdge > 0.003) road = mix(road, textureGrad(uMap5, uv, gx, gy).rgb, vEdge); // (the road's style, as the ground's, changes over the band and not along a line)
    tex = mix(tex, road, smoothstep(0.35, 0.65, edge));
  }
  if (uHasMap3 > 0.5) {
    float pn = 0.5 * vnoise(vWorld.xz * 0.045 + 17.0) + 0.3 * vnoise(vWorld.xz * 0.13 + 3.0) + 0.2 * vnoise(vWorld.xz * 0.5), pm = smoothstep(uPatch.x, uPatch.x + uPatch.y, pn) * (1.0 - smoothstep(0.1, 0.5, vSplat)) * (1.0 - uPatchFade * 4.0 * vEdge * (1.0 - vEdge)); // never over a road; and fading out toward a border (the same in whichever region's chunk: vEdge and its complement give one 4e(1-e))
    if (pm > 0.01) tex = mix(tex, sampleMap(uMap3, uv * 0.9 + vec2(0.31, 0.57), gx * 0.9, gy * 0.9), pm);
  }
  if (uVary > 0.0) {
    float n = 0.45 * vnoise(vWorld.xz * 0.018 + 2.0) + 0.35 * vnoise(vWorld.xz * 0.06) + 0.2 * vnoise(vWorld.xz * 0.3 + 5.0);
    tex *= 1.0 + uVary * (n - 0.5) * 0.9;
    tex *= 1.0 + uVary * vec3(0.16, 0.02, -0.18) * (vnoise(vWorld.xz * 0.012 + 40.0) - 0.5); // drier and warmer here, damper and cooler there: no field is one colour
  }
#ifdef SHORE
  { // Ground under the sea (round 55): the red of the light goes first, so the bed is green and then dark, and the swell lays its light on it in moving nets.
    float under = uSeaLevel - vWorld.y;
    if (under > -0.05) {
      float d = max(under, 0.0);
      float k = smoothstep(-0.05, 0.12, under);
      tex *= mix(vec3(1.0), exp(-d * vec3(1.15, 0.45, 0.36)) * vec3(0.95, 1.0, 1.0), k);
      float c1 = vnoise(vWorld.xz * 0.9 + vec2(uTime * 0.31, -uTime * 0.2));
      float c2 = vnoise(vWorld.xz * 1.5 - vec2(uTime * 0.23, uTime * 0.34));
      float caustic = pow(max(1.0 - abs(c1 - c2) * 3.2, 0.0), 3.0);
      tex += tex * caustic * 1.6 * exp(-d * 0.75) * k;
    }
  }
#endif
  // The lantern, per pixel: a smooth pool, brightest at the investigator. Characters take a fixed
  // share of it (no N·L, like sprites), so their values hold as they turn; the investigator takes less
  // of their own, which hangs at their hip, and whatever lights them is held below uSelfMax, so their
  // face never outshines the flame they carry (its own light is emissive, so never held).
  vec3 toLamp = uLanternPos - vWorld;
  float ld = length(toLamp);
  vec3 n = normalize(vNormal);
${CARVED_FRAG}
${SKIN_FRAG_LINED}  float pud = 0.0; // rain has soaked the ground: all that stands under the sky is darker for it, and flat ground holds puddles in the heaviest (round 34)
  if (uWet > 0.01 && uEmissive < 0.5 && uCharacter < 0.5) {
    float pn = 0.55 * vnoise(vWorld.xz * 0.19 + 7.0) + 0.3 * vnoise(vWorld.xz * 0.55 + 1.0) + 0.15 * vnoise(vWorld.xz * 1.7);
    float thr = 0.78 - 0.17 * uWet; // they shrink as the ground dries, and are not there in a light rain
    pud = smoothstep(thr, thr + 0.06, pn) * smoothstep(0.86, 0.97, n.y);
    tex *= 1.0 - uWet * (0.1 + 0.16 * n.y) - 0.3 * pud;
  }
  float shine = 0.0; // round 113: how much of a mirror what faces up is, rain-soaked or in a drowned hall: told to the post pass in the alpha (shaders/wetReflect.ts)
  if (uWet + uDamp > 0.01 && uEmissive < 0.5 && uCharacter < 0.5) {
    float level = smoothstep(0.86, 0.97, n.y);
    float pool = smoothstep(0.42, 0.68, vnoise(vWorld.xz * 0.31 + 3.0));
    shine = level * max(uWet * (0.3 + 0.7 * pud), uDamp * (0.35 + 0.65 * pool));
  }
  float coated = 0.0; // how much of what a pixel shows is the realm's matter: snow and salt hold the sky's light a little, as the pale things of a night do
  if (uCoatOn * uCoatA.w > 0.01 && uEmissive < 0.5 && uCharacter < 0.5) { // round 80: the realm's matter lies on its stones: a cap on what faces up, a film on what faces the wind, a stain below a line (data/coats.ts)
    float cn = 0.6 * vnoise(vWorld.xz * 0.8 + vWorld.y * 0.37 + 23.0) + 0.4 * vnoise(vWorld.xz * 2.3 - vWorld.y * 0.9 + 5.0);
    float cap = uCoatA.x * smoothstep(0.4, 0.75, n.y + (cn - 0.5) * 0.7);
    float windward = max(dot(n.xz, -uWindDir), 0.0) * (1.0 - n.y); // faces turned into the wind the grass leans from (round 125: the realm's own)
    float film = uCoatA.y * smoothstep(0.2, 0.55, windward + (cn - 0.5) * 0.8);
    float cover = clamp(max(cap, film), 0.0, 1.0) * uCoatA.w;
    tex = mix(tex, uCoatCol * (0.95 + 0.7 * dot(tex, vec3(0.333))), cover); // (the stone's own light and dark still show through a little)
    float above = vWorld.y + (cn - 0.5) * uCoatLine.z - uCoatLine.x; // metres above the stain's line, wandering
    float stain = uCoatA.z * (1.0 - smoothstep(0.0, uCoatLine.y, above)) * uCoatA.w;
    float crust = uCoatLine.w * smoothstep(-0.2, 0.05, above) * (1.0 - smoothstep(0.1, 0.6, above)) * step(0.01, uCoatA.z) * uCoatA.w; // salt dried along the line
    tex = mix(tex * mix(vec3(1.0), uCoatStain, stain), vec3(0.8, 0.82, 0.78), crust * 0.85);
    coated = max(cover, crust);
  }
  if (uWet > 0.01 && uEmissive < 0.5 && uCharacter > 0.5) tex *= 1.0 - uWet * (${FIGURE_LIFE.wet[0].toFixed(3)} + ${FIGURE_LIFE.wet[1].toFixed(3)} * max(n.y, 0.0)); // a character's cloth in the rain (the people's, the investigator's, a mount's, a built colossus's): darker, most where it faces the sky (shoulders, hat; round 83, as the sprites are darker wet)
  if (uCoatOn * uCoatA.w > 0.01 && uEmissive < 0.5 && uCharacter > 0.5 && uCharacter < 1.5) { // a person met out of doors wears the realm's matter on whatever of them faces up (their hat, shoulders, the tops of their boots): snow, drifted sand, soot (data/coats.ts; round 83: the people only, not the investigator; there is no height cut)
    float dust = clamp(uCoatA.x * smoothstep(0.55, 0.9, n.y) * ${FIGURE_LIFE.dust.toFixed(2)}, 0.0, 1.0) * uCoatA.w;
    tex = mix(tex, uCoatCol * (0.95 + 0.7 * dot(tex, vec3(0.333))), dust);
    coated = max(coated, dust);
  }
#ifdef FOLIAGE
  float facing = mix(1.0, foliageFacing(n, toLamp / max(ld, 0.001)), uLanternFacing);
#else
  float facing = mix(1.0, max(dot(n, toLamp / max(ld, 0.001)), 0.0), uLanternFacing);
#endif
  float self = uCharacter > 1.5 ? 1.0 : 0.0;
  float share = uCharacterLight * mix(1.0, uLanternSelf, self);
  float character = min(uCharacter, 1.0);
  float lanternVis = mix(1.0, lanternLit(vWorld, n), uLShadow.x * (1.0 - self)) * lanternSlab(vWorld); // what stands between a point and the lantern takes its light (round 34), the seat back of a rig among it (round 57)
#ifdef CREATURE_MODEL
  float took = uCharacterLight * (0.36 + 0.64 * max(dot(n, toLamp / max(ld, 0.001)), 0.0)); // a body with depth takes the lantern by the way each face turns, where a picture took one share
  vec3 lamp = uLanternColor * lanternFalloff(ld) * took * lanternVis;
  float lanternLuma = dot(uLanternColor * lanternFalloff(ld) * lanternVis, vec3(0.2126, 0.7152, 0.0722));
#else
  vec3 lamp = uLanternColor * lanternFalloff(ld) * mix(facing, share, character) * lanternVis;
#endif
  float floorish = smoothstep(0.55, 0.9, n.y) * (1.0 - uEmissive) * (1.0 - character); // damp stone, up where the light falls on it, catches it in a streak (round 39)
  vec3 streak = vec3(0.0);
  vec3 toEye = normalize(cameraPosition - vWorld);
#ifdef CREATURE_MODEL
  lamp += lampLightGloss(vWorld, n, 0.7, toEye, uSheen.y, streak) * uCharacterLight * 1.2;
  lamp = mix(vec3(dot(lamp, vec3(0.2126, 0.7152, 0.0722))), lamp, uSpriteWarm); // all of a light's brightness and a share of its hue, as the drawn creatures took it (round 87)
  lamp *= min(1.0, 1.15 / max(max(lamp.r, lamp.g), max(lamp.b, 0.001))); // a limb held against the lantern's glass does not burn white: a body's own colours are kept
#else
  lamp += lampLightGloss(vWorld, n, 0.92 * (1.0 - character), toEye, uSheen.y, streak) * mix(1.0, uCharacterLight, character);
#endif // the world's lamps, fires and windows: a face turned from a lamp takes little of it (round 36: half, so a torch on the inside of a wall lit the wall's outside)
  if (floorish > 0.01) streak += 0.4 * uLanternColor * lanternFalloff(ld) * lanternVis * pow(max(dot(n, normalize(toLamp / max(ld, 0.001) + toEye)), 0.0), uSheen.y);
  lamp *= (1.0 - uEmissive) * vTint;
  vec3 lit = vLight - vMoon * (1.0 - moonLit(vWorld, n, max(dot(n, uLightDir), 0.0))) * uShadow.x + lamp; // what stands between a point and the moon takes the moon's light
  lit += uCoatCol * coated * 0.14;
${EMBER_FRAG}
  if (character > 0.5 && uEmissive < 0.5) {
    // Cool moonlight rim on shoulders/hat brim + warm hip-lantern up-bounce on coat folds so the investigator never merges into dark houses.
    float rim = pow(1.0 - max(dot(n, toEye), 0.0), 2.4) * (0.45 + 0.55 * max(n.y, 0.0));
    lit += (uLightColor * 0.36 + uFogColor * 0.28) * rim;
    float upBounce = (0.35 + 0.65 * max(-n.y, 0.0)) * lanternFalloff(ld);
    lit += uLanternColor * upBounce * 0.16 * self;
  } else if (uEmissive < 0.5) {
    // Faint moonlit grazing lift on exterior walls/eaves so unlit buildings read as architectural silhouettes rather than flat black polygons.
    float archRim = pow(1.0 - max(dot(n, toEye), 0.0), 3.0) * smoothstep(-0.1, 0.65, n.y);
    lit += (uFogColor * 0.16 + uLightColor * 0.08) * archRim;
  }
${FIGURE_STONE_LIT}
  float peak = max(max(lit.r, lit.g), max(lit.b, 0.001));
  lit *= mix(1.0, min(1.0, uSelfMax / peak), self * max(1.0 - uEmissive, 0.0));
  tex = mix(tex, vec3(1.0), 0.6 * uEmissive); // a lit thing shines through its texture
  vec3 col = eldritch(tex * lit);
#ifdef CREATURE_FORM
  formVeil(uv, lanternLuma); // a ribbon is there by its veil (shaders/formRibbon.ts)
#endif
#ifdef SKIN_GLOBE
${GLOBE_FRAG}
#elif defined(CREATURE_MODEL)
${SKIN_FRAG_APPLY}
${WHIRL_FRAG}
#elif defined(GLOBE_ORB)
${GLOBE_ORB}
#endif
#ifdef CREATURE_FORM
  col = mix(col, tex4.rgb * 1.2, tex4.a); // its own light keeps at any distance: where a face would be, and its fingertips
#endif
#ifdef SKIN_GLEAM
  col = gleamed(col, tex, lit, n, toEye); // the light in a thing it carries (shaders/gleam.ts)
#endif
#ifdef SKIN_BEYOND
  col = beyondColour(col, tex4); // an opening on somewhere else, and what stands in it (shaders/beyond.ts)
#endif
  if (floorish > 0.01) { // a streak of the lights across damp stone: stronger where the stone is pale and the ground wet, broken up so it glints
    float gloss = uSheen.x * (0.35 + 0.65 * vnoise(vWorld.xz * 2.3 + 4.0)) * (0.4 + 1.2 * dot(tex, vec3(0.33))) + 0.6 * uWet;
    col += streak * gloss * floorish * min(vTint.r + vTint.g + vTint.b, 1.5) * 0.45;
  }
  if (pud > 0.01) { // a puddle throws back the lamps, the sky and the moon at a glancing look, and rings where the drops fall
    vec3 v = normalize(cameraPosition - vWorld);
    float mirror = (0.1 + 0.9 * pow(1.0 - max(v.y, 0.0), 4.0)) * 0.6;
    float glint = pow(max(dot(reflect(-v, vec3(0.0, 1.0, 0.0)), uLightDir), 0.0), 24.0);
    vec2 cell = floor(vWorld.xz * 1.6);
    float t = uTime * 0.8 + hash12(cell) * 3.0, beat = floor(t), age = fract(t); // a drop in a cell's turn, not in every turn, and each time elsewhere in it
    vec2 drop = (cell + 0.2 + 0.6 * vec2(hash12(cell + beat * 7.3), hash12(cell + beat * 3.7 + 9.0))) / 1.6;
    float ring = step(0.4, hash12(cell * 1.7 + beat * 5.1)) * smoothstep(0.1, 0.0, abs(length(vWorld.xz - drop) * 1.6 - age * 0.5)) * (1.0 - age);
    col = mix(col, uFogColor * vec3(0.8, 0.9, 1.0) + uLightColor * glint * 1.5, mirror * pud);
    col += (lamp * 1.1 + vec3(0.2, 0.22, 0.25) * ring) * pud;
    col += (vec3(0.18, 0.2, 0.23) + lamp * 2.2) * footRings(vWorld.xz) * pud; // round 80: the puddle rings where a boot has landed, lit by the lantern it stands in
  } else if (uWet > 0.5 && uEmissive < 0.5 && uCharacter < 0.5 && n.y > 0.86) { // and the soaked ground about a boot gives back a fainter ring of the same light
    float ringed = footRings(vWorld.xz);
    if (ringed > 0.01) col += (vec3(0.06, 0.07, 0.09) + lamp * 0.8) * ringed * (uWet - 0.3);
  }
#ifdef PANES
  col *= paneLit(vPane, uTime) * paneFigure(vPane, uTime, vPaneUv) * paneFrame(vPaneUv); // lived behind: mullions, dimming, passing silhouettes
#endif
#ifdef SHORE
  {
    float h = vWorld.y - uSeaLevel;
    // The water runs up the shore and slips back: the waterline breathes about a quarter of a metre.
    float surge = 0.22 + 0.2 * sin(uTime * 0.55 + vWorld.x * 0.07 + vWorld.z * 0.05) + 0.07 * sin(uTime * 1.3 + vWorld.z * 0.2);
    float wet = 1.0 - smoothstep(surge, surge + 0.55, h); // the ground the water has just left, darker
    col *= mix(1.0, 0.6, wet * step(-0.8, h));
    float lace = vnoise(vWorld.xz * 1.8 + vec2(uTime * 0.15, 0.0)) * 0.65 + vnoise(vWorld.xz * 5.0 - uTime * 0.3) * 0.35;
    float line = 1.0 - smoothstep(0.0, 0.22, abs(h - surge - 0.08));
    float foam = line * smoothstep(0.42, 0.7, lace) * step(-0.4, h);
    col = mix(col, min(lit, vec3(1.2)) * vec3(0.9, 0.95, 0.93) * 1.1, clamp(foam, 0.0, 0.7));
  }
#endif
  float alpha = uCharacter > 0.5 && uMarkCharacters > 0.5 ? 0.75 : uOpacity;
${SURFACE_APPLY}
  if (alpha > 0.999) alpha -= 0.08 * clamp(shine, 0.0, 1.0); // (0.92..1: a surface; below 0.9 a character, below 0.5 the Colour)
#ifdef SKIN_BEYOND
  gl_FragColor = vec4(mix(col, uFogColor, beyondFog * uFogAmount), alpha);
#else
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), alpha);
#endif
}
`;
