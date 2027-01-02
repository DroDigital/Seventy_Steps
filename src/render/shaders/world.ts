import { CART_ROAD_GLSL } from './cartRoad';
import { PATCHES_GLSL } from './patches';
import { FIGURE_SKIN_PLACE, FIGURE_SKIN_VERT, PLAYER_EYES_FRAG, UNDER_COAT_PLACE } from './figureSkin';
/**
 * World material GLSL (spec §2): Gouraud vertex lighting (ambient, moon, glow), the player's lantern
 * and the world's nearest lamps per pixel with a smooth falloff, PS1 vertex snapping, affine texture wobble (uv·w passed through,
 * divided per fragment, held within a few texels of the true mapping), world-space texture variation (so no ground repeats), fog fading to
 * near-black, sanity-driven non-Euclidean vertex displacement, and the eldritch bodies' wrongness
 * (shaders/eldritch.ts).
 */

import { FIGURE_LIFE, GLOW_FORM, GLYPH_WAKE, HDR, MATERIAL } from '../../data/fxTuning';
import { WIND } from '../../data/windTuning';
import { HALF_RIM } from '../../data/creatureFx';
import { BODY_PUSH, FOOT_RINGS } from '../../data/groundSkin';
import { MOSS } from '../../data/groundSkin';
import { PUDDLE, RAIN } from '../../data/rainTuning';
import { PANE_GLSL } from '../paneLife';
import { SHUT_PANE_GLSL } from '../shutPane';
import { LAMPS_GLOSS_GLSL, LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, OWN_MARK, SPACE_GLSL } from './common';
import { ELDRITCH_FRAG, ELDRITCH_VERT } from './eldritch';
import { PARALLAX_GLSL } from './parallax';
import { RELIEF_GLSL, RELIEF_VIEW_GLSL, RELIEF_VIEW_SPLIT_GLSL } from './relief';
import { SURFACE_RELIEF } from '../../data/surfaceRelief';
import { PLAYER_SHADE_FRAG } from './playerShade';
import { SHADOW_GLSL } from './shadow';
import { SNOW } from '../../data/snowTuning';
import { SNOW_APPLY_GLSL, SNOW_FRAG, SNOW_GLINT_GLSL } from './snow';
import { FORM_FRAG, FORM_VERT } from './formRibbon';
import { GLOBE_FRAG, GLOBE_ORB, GLOBE_ORB_HEAD } from './globes';
import { SKIN_FRAG_APPLY, SKIN_FRAG_HEAD, SKIN_FRAG_LINED, SKIN_FRAG_TURN, SKIN_VERT } from './skin';
import { WHIRL_FRAG } from './whirl';
import { BEYOND_FRAG, BEYOND_FRAG_GATE, BEYOND_VERT, BEYOND_VERT_LAID } from './beyond';
import { GLEAM_FRAG, GLEAM_VERT, GLEAM_VERT_LAID } from './gleam';
import { CARVED_FRAG, EMBER_FRAG, EMBER_FRAG_HEAD, EMBER_VERT, EMBER_VERT_HEAD } from './emberLight';
import { FIGURE_STAIN_FRAG, FIGURE_STAIN_HEAD, FIGURE_STAIN_PLACE, FIGURE_STAIN_VARY } from './figureStain';
import { FIGURE_STONE_FRAG, FIGURE_STONE_HEAD, FIGURE_STONE_LIT } from './figureStone';
import { AILED_FIGURE_FRAG, AILED_FIGURE_HEAD, AILED_GLSL } from './ailed';
import { FIGURE_WOUNDS_FRAG, FIGURE_WOUNDS_HEAD } from './figureWounds';
import { SPRITE_GRADE_GLSL } from './spriteGrade';
import { WADE_GLSL } from './bodyMatter';
import { SURFACE_APPLY, SURFACE_UNIFORMS } from './surfaces';
import { BLAST_BEND_GLSL, BLAST_GLSL } from './blast';
import { MOON_DISC_GLSL, MOON_FALLS_GLSL } from './moonFalls';
import { FOLIAGE_FRAG, FOLIAGE_VERT, LEAF_MARK } from './foliage';
import { PLANTED_FRAG, PLANTED_VERT } from './planted';
import { WAYS_HEAD } from './ways';
import { WIND_GLSL } from './wind';
import { TWITCH_GLSL } from './twitch';
import { FILL_VERT, MATERIAL_FRAG, MATERIAL_UNIFORMS } from './material';
import { PUDDLE_DROWNS_GLSL, PUDDLE_FACE_GLSL, PUDDLE_LEVEL_GLSL, RAIN_RINGS_GLSL } from './puddle';
import { SHELTER_GLSL } from './shelter';
import { MOVE_APPLY_GLSL, MOVE_GLSL } from '../motion';
import { TONE_GLSL } from './tone';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { LANTERN } from '../../data/tuning';
import { LANTERN_CAST } from '../../data/lanternLook';
import { SCULPTED_FRAG } from './sculpted';
import { LANTERN_PAINT_GLSL } from './lanternCast';
import { LANTERN_MARCH_GLSL } from './lanternMarch';
import { LANTERN_OVER, LANTERN_POOL_GLSL } from './lanternPool';
import { BAYER_GLSL, NEAR_CUT_FRAG, NEAR_CUT_VERT, NEAR_LEFT_GLSL, NEAR_SHADE_GLSL, NEAR_SOFT_GLSL, NEAR_UNIFORMS, NEAR_VERT, TILE_GLSL } from './displace';

export { LAMP_SLOTS, LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './common';

/** What lights a point whoever lights it: the vertex stage a face's corners, the near field each of its pixels (shaders/displace.ts nearResolve). */
const GOURAUD_UNIFORMS = /* glsl */ `
uniform vec3 uAmbient;
uniform vec2 uHemi;
uniform vec3 uGlowPos;
uniform vec3 uGlowColor;
uniform float uGlowRange;
uniform float uFogNear;
uniform float uFogFar;
uniform vec2 uUvScale;
uniform vec2 uUvScroll;
`;
/** The light on a point at \`at\` that faces \`wn\`, the moon's share of it \`moon\`, by its own colour: vLight, vMoon, vGlow and vTint. */
const GOURAUD_GLSL = /* glsl */ `
void gouraud(vec3 wn, vec3 at, vec3 moon, vec3 tint) {
#ifdef CREATURE_MODEL
  vec3 light = (uAmbient + uNightSky) * (0.82 + 0.34 * (0.5 + 0.5 * wn.y)) + moon; // a creature's own ambient, as its picture took it: nearly whole below, a little more above (data/bodyLight.ts: sky)
#else
  vec3 light = uAmbient * mix(uHemi.x, uHemi.y, 0.5 + 0.5 * wn.y) + moon + moonFill(wn); // (the fill: the moon's light out of the lit mist, on every face, cooler; shaders/material.ts) // a hemisphere's ambient: the sky's on what faces up, the dark ground's on what faces down (round 39)
#endif
  vec3 toGlow = uGlowPos - at;
  float gd = length(toGlow);
  float fall = clamp(1.0 - gd / uGlowRange, 0.0, 1.0);
  vec3 glow = uGlowColor * fall * fall * (0.35 + 0.65 * max(dot(wn, toGlow / max(gd, 0.001)), 0.0));
  light += glow;
#ifndef TINT_GIVEN
  vTint = tint;
#endif
  vLight = mix(light, vec3(1.0), uEmissive) * tint;
  vMoon = moon * (1.0 - uEmissive) * tint;
  vGlow = glow * (1.0 - uEmissive) * tint;
}
`;

export const WORLD_VERT = /* glsl */ `
#ifdef BLADE_OIL
varying vec3 vBlade; // where on the weapon, for the oil on its steel (shaders/ailed.ts)
uniform vec2 uOilSpan; // where its steel begins and ends, in its own frame
#endif
${SPACE_GLSL}
uniform vec3 uLightDir;
uniform vec3 uLightColor;
#ifndef CREATURE_MODEL
uniform float uEmissive;
#else
uniform vec3 uNightSky; // what it takes of the night's sky and of its moon over what the stones do (render/nightRead.ts)
uniform vec3 uNightMoon;
#endif
uniform float uMoonRound; // (the share of the moon's light that what is not told from its side takes)
uniform vec4 uShadowFar; // (of it, how much of the moon is out: shaders/moonFalls.ts)
${MOON_DISC_GLSL}
${MOON_FALLS_GLSL}
${GOURAUD_UNIFORMS}
${MATERIAL_UNIFORMS}
${FILL_VERT}

attribute float aSplat; // the second ground texture's share (roads, paths); 0 where a mesh has none
attribute float aEdge; // the share of the region beside's ground, toward the border between two regions; 0 where a mesh has none (round 55)
${NEAR_UNIFORMS}
${NEAR_CUT_VERT}
#if defined(SWAY) || defined(TREAD)
uniform vec4 uBodies[${BODY_PUSH.slots}]; // round 80: x, feet y, z and radius of the bodies the grass parts for (render/bodyPush.ts)
uniform sampler2D uTrample; // and the lane of stems laid down where one has gone, 64 x 64 texels wrapped (render/trample.ts)
uniform vec4 uTrampleBox; // its centre cell, 1 / a cell's metres, the half-width in cells (0: none)
/** How far the ground at \`p\` is laid down where a body has gone (0..1), and not overhead of the investigator's feet. */
float laidAt(vec3 p) {
  vec2 tc = p.xz * uTrampleBox.z;
  vec2 off = abs(floor(tc) - uTrampleBox.xy);
  float edge = max(off.x, off.y);
  if (edge >= uTrampleBox.w) return 0.0;
  return textureLod(uTrample, tc / 64.0, 0.0).r * (1.0 - smoothstep(uTrampleBox.w - 5.0, uTrampleBox.w - 1.0, edge)) * (1.0 - smoothstep(1.4, 2.4, p.y - uBodies[0].y));
}
#endif
#ifdef SWAY
attribute float aSway; // metres this vertex is blown at the height of a gust: nothing at a trunk's foot, most at the tip of a bough or a blade (round 34)
uniform float uWind;
#ifdef PLANTED
${WAYS_HEAD}
#endif
${WIND_GLSL}
${TWITCH_GLSL}
${BLAST_GLSL}
// Where the wind has a point of what sways that stands at \`at\`: \`from\` is its place in its own mesh, \`sway\` how far it leans at a gust's
// height, \`wind\` its own (shaders/wind.ts), \`facing\` its normal; the gust on it is told back.
vec3 swayed(vec3 at, vec3 from, float sway, vec4 wind, vec3 facing, out float gust) {
  vec4 wp = vec4(at, 1.0);
  wp.xyz += windMove(wp.xyz, sway, wind, facing, uWind, gust); // round 125: gust fronts down the realm's wind, the trunk's lean and swing, each bough's own sway, each leaf's shiver (shaders/wind.ts)
  wp.xyz += twitchMove(wp.xyz, sway, wind); // 2026-12-06: the boughs of the Colour's yard, which move with no wind (shaders/twitch.ts)
  if (sway > 0.002) { // round 80: the grass parts for a body going through it, and lies where one has gone (a trunk's foot and a stone have no sway: they stand)
    float blade = sway * 6.25; // the height of this vertex above its foot, near enough (a blade's tip is blown 0.16 of its length)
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
        float a = fract(sin(dot(from.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
        vec2 dir = normalize(-grad * 5.0 + 0.45 * vec2(cos(a), sin(a)) + 1e-4); // away from the lane's middle, and where it has none, every which way
        wp.xz += dir * min(blade, 0.9) * 0.85 * f;
        laid = f;
      }
    }
    wp.y -= blade * min(0.5 * bent + 0.7 * laid, 0.85);
  }
${BLAST_BEND_GLSL}
  return wp.xyz;
}
#ifdef PLANTED
${PLANTED_VERT}
#endif
#endif
${NEAR_VERT}
#if defined(SWAY) && defined(FOLIAGE)
uniform float uWet;
uniform float uDamp;
${NOISE_GLSL}
${PUDDLE_DROWNS_GLSL}#ifdef NEAR_FIELD
attribute vec2 aLie; // 2026-12-31: how level the ground under a clump lies (the upright share of its normal), and how much water it holds (render/nearGrass.ts)
#endif
#endif
#ifdef TREAD
attribute vec4 aTread; // 2026-12-15: a cushion of moss's height at this point (x; w 2) (render/dungeonGreeble.ts)
#endif
#ifdef MOVE
${MOVE_GLSL}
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
#ifdef CREATURE_FORM
${FORM_VERT}
#endif

varying vec2 vUv;
varying vec3 vUvw;
varying vec3 vLight;
varying vec3 vMoon; // the moon's share of vLight, which a shadow takes (shaders/shadow.ts; round 34)
varying vec3 vGlow; // 2026-12-20: the anomaly glow's share of vLight, a light of its own that a hollow does not take (shaders/relief.ts)
varying vec3 vTint;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vFog;
varying float vSplat;
varying float vEdge;
#ifdef FOLIAGE
varying float vCard; // 2026-12-23: 1 on a crown's leaf cards, which thin out as they turn edge on (shaders/foliage.ts)
#endif
${GOURAUD_GLSL}
#ifdef FIGURE_SKIN
${FIGURE_SKIN_VERT}
#endif
${FIGURE_STAIN_VARY}
#ifdef NEAR_RELIEF
void main() { // 2026-12-21: a point of the near field's patch, displaced, and carried as its flat face is blown and warped (shaders/displace.ts)
  nearSetup();
  gl_Position = projectionMatrix * (viewMatrix * vec4(nearPosition + nearCarried(), 1.0));
}
#else
void main() {
  vLocal = position / max(uBodyScale, 0.001);
${FIGURE_STAIN_PLACE}#ifdef CREATURE_MODEL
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
${FIGURE_SKIN_PLACE}
#elif defined(MOVE)
  vec3 pos = position;
  vec3 nrm = normal;
${MOVE_APPLY_GLSL}
  vec4 wp = modelMatrix * vec4(uEldritch > 0.0 ? writhe(pos, nrm) : pos, 1.0);
  vec3 wn = normalize(mat3(modelMatrix) * nrm);
#else
  vec4 wp = modelMatrix * vec4(uEldritch > 0.0 ? writhe(position, normal) : position, 1.0);
  vec3 wn = normalize(mat3(modelMatrix) * normal);
#endif
#if defined(USE_INSTANCING) && defined(WORLD_INSTANCED)
  vLocal = (instanceMatrix * vec4(position, 1.0)).xyz / max(uBodyScale, 0.001); // round 116: a mesh whose instances the shader places (the near field's grass, render/nearGrass.ts; a flask in flight, flaskFx.ts; 2026-12-23: a horse's bones, mountKit.ts, which rewrote this text for themselves)
  wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  mat3 im = mat3(instanceMatrix);
  wn = normalize(mat3(modelMatrix) * (im * (normal / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]))))); // (a bone is stretched along its length alone)
#endif
#ifdef PLANTED
  wayTurn(wp.xyz, wn, (modelMatrix * vec4(aRoot.xyz, 1.0)).xyz, abs(aRoot.w) * 0.001); // 2027-01-02: what turns after one is lit and shadowed as it stands now (shaders/ways.ts)
#endif
  vWorld = wp.xyz;
#ifdef BLADE_OIL
  vBlade = vec3((uOilSpan.x - position.y) / max(uOilSpan.x - uOilSpan.y, 0.01), uOilSpan.x - position.y, position.z);
#endif
#ifdef NEAR_CUT
  vNearCut = aNearCut;
#endif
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
#ifdef PLANTED
  if (!plantedAt(wp.xyz, wn, gusted)) { // 2027-01-01: a planted realm's growth, each plant as one (shaders/planted.ts); and one that is not there is drawn nowhere
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    return;
  }
#else
  wp.xyz = swayed(wp.xyz, position, abs(aSway), aWind, wn, gusted); // after vWorld: lit and shadowed where it stands, drawn where the wind has it
#ifdef FOLIAGE
#ifdef NEAR_FIELD
  wp.y -= drowns(root.xz, aSway, aWind.x, aLie.x, aLie.y); // 2026-12-31: a puddle stands over the grass, and not under it (shaders/puddle.ts)
#else
  if (aSway < 0.0) wp.y -= drowns(vWorld.xz, aSway, aWind.x, 1.0, PUDDLE_TURF); // (the land's own low cover, where it lies level: render/groundCover.ts)
#endif
#endif
#endif
#endif
  float treadDark = 0.0;
#ifdef TREAD
  { // a cushion of moss: pressed down and spread under a foot, leaning from a body beside it, darker where crushed
    float press = 0.0;
    vec2 away = vec2(0.0);
    for (int i = 0; i < ${BODY_PUSH.slots}; i++) {
      vec4 b = uBodies[i];
      vec2 d = wp.xz - b.xz;
      float r = length(d);
      float low = 1.0 - smoothstep(0.4, 0.9, abs(wp.y - b.y)); // at its feet, not a floor above or below
      press = max(press, (1.0 - smoothstep(b.w * 0.35, b.w * 1.1 + 0.01, r)) * low);
      away += d / max(r, 0.05) * (1.0 - smoothstep(b.w * 0.6, b.w * 1.9 + 0.01, r)) * low;
    }
    press = max(press, 0.85 * laidAt(wp.xyz) * (1.0 - smoothstep(0.6, 1.2, uBodies[0].y - wp.y))); // and where one has gone, rising again over the trample's seconds (on its own floor: not under a bridge it crossed)
    float h = aTread.x;
    wp.y -= h * press * ${MOSS.press.toFixed(3)};
    wp.xz += wn.xz * h * press * ${MOSS.spread.toFixed(3)} + away * h * ${MOSS.lean.toFixed(3)}; // (outward by its side's own facing: a flat top only sinks)
    treadDark = press * ${MOSS.dark.toFixed(3)};
  }
  vWorld = wp.xyz;
#endif
#ifdef FOLIAGE
#ifdef SWAY
  vCard = aWind.y > 0.0 && aWind.z > 0.25 ? 1.0 : 0.0; // (what hangs on a bough and flutters: render/floraKit.ts)
#else
  vCard = 0.0;
#endif
  vWorld = wp.xyz; // round 125: a leaf is lit and shadowed where the wind has it, as its shadow is cast (render/foliageShadow.ts)
#endif
  wp.xyz = displace(wp.xyz);

  vec4 vp = viewMatrix * wp;
  vec4 clip = projectionMatrix * vp;
${UNDER_COAT_PLACE}
#ifndef NO_VERTEX_SNAP
  clip = snap(clip);
#endif
  gl_Position = clip;

  vec2 uv0 = uv * uUvScale + uUvScroll * uTime;
  vUv = uv0;
  vUvw = vec3(uv0 * clip.w, clip.w);

#ifdef FOLIAGE
  vec3 moon = foliageMoon(wn, wp.xyz); // round 125: wrapped about the crown, and through it against the moon (shaders/foliage.ts)
#elif defined(CREATURE_MODEL)
  float sidelong = 0.58 * moonFalls(wn);
  vec3 moon = (uLightColor * (0.42 * uMoonRound + sidelong) + uNightMoon * (0.42 + sidelong)) * 0.85; // a creature is read by the moon from any side, as its picture was (shaders/bodyLight.ts), with the form the moon's side gives it
#else
  vec3 moon = uLightColor * moonFalls(wn);
#endif
  vec3 tint = vec3(1.0);
#ifdef USE_COLOR
  tint = color;
#ifdef PLANTED
  tint *= PLANT_TINT * wayPale(aWind, (modelMatrix * vec4(aRoot.xyz, 1.0)).xyz); // (written at a share of itself: render/planting/stamp.ts)
#endif
#endif
#ifdef USE_INSTANCING_COLOR
  tint *= instanceColor; // (round 116: each clump of the near field its own green)
#endif
  tint *= 1.0 - treadDark; // (2026-12-15: crushed moss shows darker)
  gouraud(wn, wp.xyz, moon, tint);
#ifdef SWAY
  vLight *= 1.0 + ${WIND.sheen.toFixed(3)} * gusted * aWind.z; // round 125: a leaf or a blade bowed by a gust catches the moon (a silver wave over a field)
#endif
  vNormal = wn;
${EMBER_VERT}
  vSplat = aSplat;
  vEdge = aEdge;
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
#endif
`;

export const WORLD_FRAG = /* glsl */ `
#ifdef FIGURE_BIND
varying vec3 vBind;
#endif
#ifdef FIGURE_EYES
uniform vec4 uEyes;
uniform float uBlink;
#ifdef PLAYER_EYES
uniform vec2 uGaze;
#endif
#endif
${FIGURE_STAIN_HEAD}
${FIGURE_WOUNDS_HEAD}
${FIGURE_STONE_HEAD}
${AILED_FIGURE_HEAD}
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
#define uLanternSelf ${LANTERN.self.toFixed(3)} // the investigator's share of their own lantern (two numbers that never change: the land has no vector over for them)
#define uSelfMax ${LANTERN.selfMax.toFixed(3)} // the brightest anything lights the investigator
uniform float uLanternFacing;
uniform float uWakeGlow;
#ifdef CREATURE_MODEL
${SKIN_FRAG_HEAD}
#else
uniform float uEmissive;
#endif
${GLOBE_ORB_HEAD}
uniform float uVary; // world-space tone variation (0: none)
uniform float uBomb; // 1: organic ground never repeats (sampleMap)
#ifdef LAID_GROUND
uniform vec2 uLaid; // 2026-12-22: what uMap2 and uMap5 are here is no road but a ground laid over this one by vSplat (a beach, a realm across a corner): 1, it never repeats; and how this ground's patches give way to it: below 0 as to a beach, 0 or 1 as uPatchFade does toward a border
#endif
uniform vec2 uPatternOffset; // shift in texture repeats that keeps the pattern's joints aligned
uniform float uHasMap2; // 1: uMap2 blends in by vSplat (roads)
uniform float uSeaLevel;
uniform float uWet; // how soaked the ground is, 0..1 (weather.ts; round 34)
uniform float uDamp; // round 113: how wet a drowned hall's floor stands, 0..1 (render/wetSheen.ts)
uniform vec3 uLightColor;
uniform vec3 uSheen; // damp stone's streak: its strength and its tightness; and uMoonRound (worldMaterial.ts), which has no vector of its own here: the near land's program holds all 224 that a device need give
#define uMoonRound uSheen.z
uniform float uCoatOn; // how much of the realm's coat this material takes: 1 all, less what is walked on, 0 none (render/worldMaterial.ts: what is a prop of stone, wood or cloth)
uniform vec3 uCoatCol; // round 80: what lies on the stones of the realm (data/coats.ts, render/coat.ts): the matter on what faces up and into the wind...
uniform vec3 uCoatStain; // ...what a stained surface's colour is multiplied by...
uniform vec4 uCoatA; // ...how much of what faces up, what faces the wind and what lies below the line it covers; and how much of it there is now (0: none)
uniform vec4 uCoatLine; // ...the stain's line (metres), how it thins above it, how it wanders, how pale the salt on it is
uniform vec4 uStep[${FOOT_RINGS.slots}]; // round 80: where and when a boot last landed (x, z, the time, its strength): a ring in a puddle (render/bodyPush.ts)

#ifdef NEAR_SHADE
#define FROM_VERTEX // (2026-12-22: the near field's pixels find these themselves: shaders/displace.ts nearResolve)
#else
#define FROM_VERTEX varying
#endif
FROM_VERTEX vec2 vUv;
FROM_VERTEX vec3 vUvw;
#ifndef FIGURE_LIT
FROM_VERTEX vec3 vLight;
FROM_VERTEX vec3 vMoon;
FROM_VERTEX vec3 vGlow;
#endif
FROM_VERTEX vec3 vTint;
FROM_VERTEX vec3 vWorld;
FROM_VERTEX vec3 vNormal;
FROM_VERTEX float vFog;
FROM_VERTEX float vSplat;
FROM_VERTEX float vEdge;
#ifdef FOLIAGE
FROM_VERTEX float vCard;
#endif
uniform vec3 uLightDir;
${LANTERN_GLSL}
${LANTERN_POOL_GLSL}
${PLAYER_SHADE_FRAG}
${LAMPS_GLSL}
${LAMPS_GLOSS_GLSL}
${NOISE_GLSL}
${SHADOW_GLSL}
${MOON_FALLS_GLSL}
${PARALLAX_GLSL}
${NEAR_SOFT_GLSL}
${RELIEF_GLSL}
${TILE_GLSL}
${PATCHES_GLSL}
${NEAR_UNIFORMS}
${NEAR_CUT_FRAG}
${ELDRITCH_FRAG}
#if defined(CREATURE_MODEL) || defined(FIGURE_STONE)
${AILED_GLSL}
#endif
${LANTERN_PAINT_GLSL}
${LANTERN_MARCH_GLSL}
${SNOW_FRAG}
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
${PANE_GLSL}${SHUT_PANE_GLSL}#endif
#ifdef SHORE
// The walls between the bubbles of foam at p (bubbles of one unit): 1 on a wall, 0 in a bubble's middle. The sea's own lace by the same rule (render/waterWaves.ts foamLace), which this program has no sampler for.
float foamCells(vec2 p) {
  vec2 i = floor(p), f = p - i;
  float first = 9.0, second = 9.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 c = vec2(float(x), float(y));
      vec2 to = c + vec2(hash12(i + c), hash12(i + c + 57.0)) - f;
      float d = length(to);
      second = min(second, max(d, first));
      first = min(first, d);
    }
  }
  return max(0.0, 1.0 - (second - first) / 0.55);
}
#endif
// a picture's texel, of its one tile or of the one of two that \`tileRow\` says (shaders/patches.ts): the two never run
// together: what is blended at the one's edge is its own
vec3 tileTexel(sampler2D map, vec2 uv, vec2 gx, vec2 gy) {
  if (tileRow < -0.5) return texelAt(map, uv, gx, gy).rgb;
  return textureGrad(map, inRow(uv, gx, gy), gx * vec2(1.0, 0.5), gy * vec2(1.0, 0.5)).rgb;
}

// Mip levels come from the true mapping's gradients (gx, gy), so none jumps along a face's diagonal.
// One of eight copies of a tile, each shifted and turned its own way (2026-11-29: the ground's texture, two metres a repeat, showed its grid
// across every field and court, the one turned second sample that was laid over it in patches doing little to hide it).
// 2026-12-20: its relief (shaders/relief.ts) at the same place, the slope turned back into the face's own u and v; 2026-12-21: the key
// light's ray turned with it to march its own form's shadow; \`form\` (the review): its form there, -1 where it has none. The copies' shifts
// are a table the near field's vertices read alike (shaders/displace.ts TILE_GLSL)
vec3 tileCopy(sampler2D map, vec2 uv, vec2 gx, vec2 gy, float i, vec4 slot, vec2 key, out vec4 rel, out float form) {
  mat2 turn = tileTurn(i);
  vec2 tgx = turn * gx, tgy = turn * gy;
  vec3 m = reliefMarch(slot, turn * uv + tileOff(i), tgx, tgy, turn * key);
  rel = RELIEF_NONE;
  form = -1.0;
  if (slot.x > -0.5 && reliefK > 0.0) {
    rel = reliefTap(slot, m.xy, tgx, tgy);
    rel.xy = rel.xy * turn;
    form = rel.w;
  }
  rel.w = m.z;
  return tileTexel(map, m.xy, tgx, tgy);
}

// \`rel\`: the slot's relief, sampled and blended as the colour is: its slope and cavity (none where the slot has no layer or reliefK is 0)
// and the key light's share its form lets through (2026-12-21: all of it where the form's shadow does not reach); \`key\`: the key light's
// ray (shaders/relief.ts reliefRays) in this slot's uv; \`form\` (2026-12-21, the review): the form the eye sees, -1 where the slot has none. Two copies
// blended are parted by their forms (heightShare): the higher shows, so the two are never seen at once, each moved its own way
vec3 sampleMap(sampler2D map, vec2 uv, vec2 gx, vec2 gy, vec4 slot, vec2 key, out vec4 rel, out float form) {
  rel = RELIEF_NONE;
  form = -1.0;
#ifdef SNOW
  if (slot.x < -1.5) return texelAt(map, uv, gx, gy).rgb; // (snow is no picture: one look, and its shape is the field's and the wind's)
#endif
  bool bump = slot.x > -0.5 && reliefK > 0.0;
  if (bombed < 0.5) {
    vec3 m = reliefMarch(slot, uv, gx, gy, key);
    vec3 base = texelAt(map, m.xy, gx, gy).rgb;
    if (bump) {
      rel = reliefTap(slot, m.xy, gx, gy);
      form = rel.w;
    }
    rel.w = m.z;
    if (uPatternOffset == vec2(0.0)) return base;
    // Both samples keep the pattern's orientation. Blend by position, including height for walls,
    // to carry weathering smoothly across UV repeats.
    vec2 p = vWorld.xz * 0.27 + vWorld.y * vec2(0.17, 0.21);
    float blend = smoothstep(0.25, 0.75, vnoise(p + 13.0));
    vec3 mo = reliefMarch(slot, uv + uPatternOffset, gx, gy, key); // (the offset copy has its own form under it)
    vec4 relo = bump ? reliefTap(slot, mo.xy, gx, gy) : RELIEF_NONE;
    float formo = bump ? relo.w : -1.0;
    relo.w = mo.z;
    blend = heightShare(blend, form, formo);
    rel = mix(rel, relo, blend);
    form = formMix(form, formo, blend);
    return mix(base, texelAt(map, mo.xy, gx, gy).rgb, blend);
  }
  // organic ground never repeats: slow noise of the world picks which copy lies where, and the two copies either side of it are blended
  // softly, weighted by how unlike they are, so no seam and no grid shows (after Inigo Quilez's "texture repetition")
  float k = 0.6 * vnoise(vWorld.xz * 0.11 + 11.0) + 0.4 * vnoise(vWorld.xz * 0.31 + 3.0);
  float idx = k * 8.0;
  float i = floor(idx);
  float f = fract(idx);
  vec4 ra, rb;
  float fa, fb;
  vec3 a = tileCopy(map, uv, gx, gy, i, slot, key, ra, fa);
  vec3 b = tileCopy(map, uv, gx, gy, i + 1.0, slot, key, rb, fb);
  float w = heightShare(smoothstep(0.2, 0.8, f - 0.1 * dot(a - b, vec3(1.0))), fa, fb);
  rel = mix(ra, rb, w);
  form = formMix(fa, fb, w);
  return mix(a, b, w);
}

// The PS1's affine mapping (WebGL2 has no noperspective: uv·w / w interpolates affinely), held
// within uAffine texels of the true mapping: far faces keep their wobble, but a large face up close
// only shivers instead of shearing and swelling as the view turns.
vec2 affineUv(vec2 texels) {
#ifdef NEAR_SHADE
  return vUv; // (the near field's fine patches are mapped truly)
#endif
  vec2 off = (vUvw.xy / vUvw.z - vUv) * texels;
  float len = length(off);
  float allow = uAffine;
#ifdef NEAR_CUT
  // 2026-12-21: true where the near field's fine patches meet the face (they are mapped truly), the wobble whole two metres on
  float cut = uNearRelief.w * uNearReach;
  if (vNearCut > 0.5 && cut > 0.0) allow *= smoothstep(cut, cut + 2.0, distance(vWorld, uNearRelief.xyz));
#endif
  return vUv + off * (min(len, allow) / max(len, 1e-4)) / texels;
}

// Rings spreading from where boots have landed, a double ring that thins as it widens and dies in ${FOOT_RINGS.life} s (round 80; 2026-12-31: as the slope of the water's face, which shows them by what it mirrors).
vec2 footRings(vec2 p) {
  vec2 sum = vec2(0.0);
  for (int i = 0; i < ${FOOT_RINGS.slots}; i++) {
    vec4 s = uStep[i];
    float age = uTime - s.z;
    if (age > 0.0 && age < ${FOOT_RINGS.life.toFixed(2)}) {
      vec2 to = p - s.xy;
      float r = length(to);
      float rad = 0.12 + age * 0.9;
      float w = 0.07 + 0.05 * age;
      float fade = 1.0 - age / ${FOOT_RINGS.life.toFixed(2)};
      vec2 x = (vec2(r) - rad * vec2(1.0, 0.55)) / w;
      vec2 wave = sin(3.1416 * x) * exp(-x * x);
      sum += to / max(r, 0.001) * s.w * fade * fade * (wave.x + 0.55 * wave.y) * ${PUDDLE.boot.toFixed(3)};
    }
  }
  return sum;
}

uniform float uClipY;
uniform vec4 uGone; // what is past this plane is in another land (render/stepThrough.ts)
uniform vec2 uWindDir; // round 125: where the wind blows to (render/windField.ts)
uniform vec3 uNearFade; // within .y metres of the eye a freestanding prop dithers away, gone within .x; nothing facing up more than .z (2026-11-03)
uniform float uNearOn;
${BAYER_GLSL}
#ifdef FOLIAGE
${FOLIAGE_FRAG}
#endif
#ifdef PLANTED
${PLANTED_FRAG}
#endif
${SURFACE_UNIFORMS}
${MATERIAL_UNIFORMS}
${MATERIAL_FRAG}${CART_ROAD_GLSL}${TONE_GLSL}
#ifndef CREATURE_MODEL
${LIGHT_KEEP_GLSL}
#endif
uniform vec2 uGlossVariation[5];
// Let lighter, worn parts catch a slightly tighter glint. Read each map
// before tint and weather, using the same sample and blend as its colour.
float glossShift(vec3 tex, vec2 profile) {
  float value = dot(tex, vec3(1.0 / 3.0));
  return profile.y * clamp((value - profile.x) * 10.0, -1.0, 1.0);
}

#if defined(NEAR_SHADE) || defined(FIGURE_LIT)
${GOURAUD_UNIFORMS}
${FILL_VERT}
${GOURAUD_GLSL}
#endif
${NEAR_LEFT_GLSL}
${NEAR_SHADE_GLSL}
#if !defined(CREATURE_MODEL) && !defined(FOLIAGE)
const vec2 PUDDLE_OPEN = vec2(${PUDDLE.open.map((x) => x.toFixed(3)).join(', ')});
const float PUDDLE_STILL = ${PUDDLE.still.toFixed(5)};
const vec3 PUDDLE_MIRROR = vec3(${[PUDDLE.mirror.least, PUDDLE.mirror.power, PUDDLE.mirror.sky].map((x) => x.toFixed(3)).join(', ')});
const vec4 PUDDLE_GLINT = vec4(${[PUDDLE.moon, PUDDLE.lamp, ...PUDDLE.most].map((x) => x.toFixed(3)).join(', ')});
#if !defined(NEAR_SHADE) && !defined(FIGURE_LIT) // (those have it with the light they reckon themselves)
uniform vec3 uAmbient;
#endif
#ifndef SNOW // (shaders/snow.ts has it)
uniform float uWind;
#endif
#ifndef FIGURE_LIT // (a person is no floor, and has no room for these: tests/lanternShafts.test.ts)
${SHELTER_GLSL}uniform float uRain; // how hard it is raining now, 0..1 and over (weather.ts; uWet is what it has soaked)
#else
const float uRain = 0.0;
float openSky(vec3 p) { return 1.0; }
#endif
${PUDDLE_LEVEL_GLSL}${RAIN_RINGS_GLSL}${PUDDLE_FACE_GLSL}#endif

#if defined(NEAR_SHADE) || defined(NEAR_CUT)
void lit();
void main() {
#ifdef NEAR_SHADE
  bool left = !nearResolve() || nearLeft();
#else
  bool left = nearLeft();
#endif
  if (left) discard;
  else lit();
}
void lit() {
#else
void main() {
#endif
${BEYOND_FRAG_GATE}  if (vWorld.y < uClipY || dot(vWorld, uGone.xyz) > uGone.w) discard; // under the sea's surface, in the mirrored scene (reflection.ts; round 35); or gone through a gate
#ifndef NEAR_SHADE
  if (uNearOn > 0.5 && vNormal.y < uNearFade.z) { // a prop right before the lens: an ordered dither, thinner the nearer (NEAR_FADE)
    float keep = (distance(cameraPosition, vWorld) - uNearFade.x) / (uNearFade.y - uNearFade.x);
    if (keep < 1.0 && keep < bayerAt(gl_FragCoord.xy)) discard;
  }
#endif
  vec2 uv = affineUv(vec2(textureSize(uMap, 0)));
#if defined(NEAR_SHADE) || defined(NEAR_CUT)
  vec2 gx = nearUvX, gy = nearUvY; // (shaders/displace.ts)
  vec3 dpx = nearWorldX, dpy = nearWorldY;
  vec2 splatBy = nearSplatBy;
#ifdef NEAR_SHADE
  nearFlank(dpx, dpy, nearSinks); // on a form's flank a texel is blended into those beside it
#endif
#else
  vec2 gx = dFdx(vUv);
  vec2 gy = dFdy(vUv);
  vec3 dpx = dFdx(vWorld), dpy = dFdy(vWorld); // (for the relief's gradient: taken here, in uniform flow, as gx and gy are)
  vec2 splatBy = vec2(dFdx(vSplat), dFdy(vSplat));
#endif
  bombed = uBomb;
  vec2 ray = vec2(0.0);
  vec4 rel = RELIEF_NONE, slotRel; // 2026-12-20: the relief the colour's slots blend to (shaders/relief.ts): slope, cavity, the key light's share (2026-12-21)
  float relH = -1.0, slotH; // 2026-12-21, the review: and the form the eye sees there (-1: none), by which the slots meet and water stands
  float relMean = 1.0, relPool = 0.0; // (the review) the mean of the form so blended, about which the next layer meets it (relief.ts heightShareAbout), and the share of the wettest level its hollows hold water to (data/surfaceRelief.ts pool)
  bool relief = false, oldRoad = false;
#ifdef SNOW
  float snow = float(uReliefSlot[0].x < -1.5), snowFirm = 0.0; // 2026-12-23: how much of what is seen here is snow, and how trodden a road of it is (shaders/snow.ts)
#endif
#ifdef FOLIAGE
  vec4 leaf = textureGrad(uMap, uv, gx, gy);
#ifdef PLANTED
  leaf.a = plantCover(leaf.a);
#endif
  foliageCut(leaf.a * foliageEdge(dpx, dpy, vWorld, vCard));
#endif
  // 2026-12-21 (the review's second look): what of each light the solid between lets reach this point, looked up once and here, before the
  // relief's key light weighs the lights by it (shaders/relief.ts reliefKeyLight) and the lighting below takes them
  vec3 toLamp = uLanternPos - vWorld;
  float ld = length(toLamp);
  vec3 n = normalize(vNormal);
${SKIN_FRAG_LINED}  float self = uCharacter > 1.5 ? 1.0 : 0.0;
  float character = min(uCharacter, 1.0);
  vec3 fn = n; // which way a lit point looks: the face's own way, but the investigator's by the page of his forms (shaders/playerShade.ts)
#ifdef FIGURE_LIT
  vec2 sheen; // (how glossy he is there, and how tight the gloss)
#ifdef MOUNT_FORM
  fn = mountForm(n, uv, gx, gy, dpx, dpy, sheen);
#else
  fn = figureForm(n, uv, gx, gy, sheen);
#endif
  gouraud(fn, vWorld, uLightColor * moonFalls(fn), vTint);
#endif
  float falloff = lanternFalloff(ld);
  float lanternVis = 1.0;
  vec3 through = vec3(1.0); // and what the oil makes of the light that comes down through it
  vec3 painted = vec3(0.0); // and the light of what an oil's paints on a wall
  if (falloff > 0.0) lanternVis = mix(1.0, lanternLit(vWorld, n), uLShadow.x * (1.0 - self)) * lanternSlab(vWorld); // what stands between a point and the lantern takes its light (round 34), the seat back of a rig among it (round 57)
  if (falloff > 0.0 && uCage.x + uCage.w > 0.0) { // 2026-12-28: the lantern's own brass takes some, his legs, and what an oil's light shows (shaders/lanternCast.ts); of a body met there only a part, that no foe is lost in a bar of shade
    vec2 caged = cageLets(vWorld - uLanternPos);
#ifdef CREATURE_MODEL
    lanternVis *= mix(1.0, caged.x, ${LANTERN_CAST.onBodies.toFixed(3)});
#else
    if (self > 0.5) lanternVis *= mix(1.0, caged.x, ${LANTERN_CAST.onHim.toFixed(3)});
    else if (uCharacter > 0.5) lanternVis *= mix(1.0, caged.x * legsLet(uLanternPos, vWorld), ${LANTERN_CAST.onBodies.toFixed(3)});
    else {
      lanternVis *= caged.x * legsLet(uLanternPos, vWorld);
#if !defined(FOLIAGE) && !defined(FIGURE_LIT)
      vec4 march = marchShows(vWorld - uLanternPos, n, sqrt(length(dpx) * length(dpy)));
      painted = marchPaint(march, lanternVis * smoothstep(0.0, 0.25, dot(n, toLamp / max(ld, 0.001))));
      lanternVis *= march.x;
#endif
      through = mix(vec3(1.0), uFontGlow, ${LANTERN_CAST.oil.toFixed(3)} * caged.y);
    }
#endif
  }
  float moonVis = dot(n, uLightDir) > 0.0 || vMoon.r + vMoon.g + vMoon.b > 0.003 ? 1.0 - uShadow.x * (1.0 - moonLit(vWorld, n, max(dot(n, uLightDir), 0.0))) : 0.0; // shared by diffuse light and gloss (2026-12-31: what faces away from a low moon hides it from itself, and its maps are not asked)
  lampShades(vWorld, n); // and the lamps' (shaders/common.ts)
#ifdef FOLIAGE
  vec3 tex = uBomb < 0.5 && uPatternOffset == vec2(0.0) ? leaf.rgb : sampleMap(uMap, uv, gx, gy, vec4(-1.0, 0.0, 0.0, 0.0), vec2(0.0), slotRel, slotH);
#elif defined(CREATURE_MODEL)
  vec4 tex4 = textureGrad(uMap, uv, gx, gy); // a creature's own page (its alpha: how far a texel is lit of itself): no form beside it, and nothing laid over it
#ifdef SKIN_TURN
  if (skinTurned(floor(uv * vec2(textureSize(uMap, 0))))) tex4 = textureGrad(uTurn, uv, gx, gy);
#endif
  if (vBody.z != 0.0) deathSet(tex4, vRest, floor(uv * vec2(textureSize(uMap, 0))), vBody.z, uBodyScale); // dying: some set into stone (shaders/deathModel.ts deathSet)
  vec3 tex = tex4.rgb;
#elif defined(SNOW_ALONE)
  vec3 tex = texelAt(uMap, uv, gx, gy).rgb; // 2026-12-23: all of it is snow, whatever is laid over what: one look, and none of the relief's work or of its layers' meetings (they are not in this shader at all)
#else
  relief = uReliefOn.x > 0.0 && max(max(max(uReliefSlot[0].x, uReliefSlot[1].x), max(uReliefSlot[2].x, uReliefSlot[3].x)), uReliefSlot[4].x) > -0.5;
  if (relief) {
    reliefK = reliefShare(gx, gy);
    if (max(max(max(uReliefSlot[0].z, uReliefSlot[1].z), max(uReliefSlot[2].z, uReliefSlot[3].z)), uReliefSlot[4].z) > 0.0) // 2026-12-21: the form's own shadow
      reliefRays(gx, gy, dpx, dpy, reliefKeyLight(n, lanternVis, moonVis, 0.92 * (1.0 - character))); // (each light as the lighting below takes it)
  }
  // the colour's alpha as a height (render/relief.ts), the parallax of before the surface relief: only while that is switched off
  bool oldBase = uRelief.x > 0.0 && uReliefOn.x <= 0.0;
  oldRoad = uRelief.y > 0.0 && uReliefOn.x <= 0.0;
  if (oldBase || oldRoad) ray = reliefRay(gx, gy) * (1.0 - vEdge);
  vec2 baseUv = oldBase ? parallaxUv(uMap, uv, ray * uRelief.x, gx, gy) : uv;
  vec3 tex = sampleMap(uMap, baseUv, gx, gy, uReliefSlot[0], reliefKey, rel, relH);
  if (reliefK > 0.0) relMean = reliefMean(uReliefSlot[0]);
  relPool = uReliefSlot[0].w;
#endif
#ifdef FIGURE_LIT
  tex = plainMetal(tex);
#endif
#ifdef PLAYER_EYES
  ${PLAYER_EYES_FRAG}
#elif defined(FIGURE_EYES)
  if (uBlink > 0.0 && vBind.z > 0.015) {
    vec2 eye = vBind.x < 0.0 ? uEyes.xy : uEyes.zw;
    vec2 lid = (vBind.xy - eye) / vec2(0.022, 0.009);
    float cover = (1.0 - smoothstep(0.72, 1.0, length(lid))) * smoothstep(0.0, 0.22, uBlink * 2.2 + lid.y - 1.0);
    float crease = smoothstep(0.0, 0.45, abs(lid.y + 0.47));
    tex = mix(tex, mix(tex, vec3(0.46, 0.30, 0.22), 0.75) * (0.50 + 0.50 * crease), cover);
  }
#endif
${FIGURE_STAIN_FRAG}
${FIGURE_WOUNDS_FRAG}
${FIGURE_STONE_FRAG}
  float shift = glossShift(tex, uGlossVariation[0]);
#ifdef CREATURE_MODEL
  float rut = 0.0;
#elif defined(SNOW_ALONE)
  float rut = 0.0;
  if (uSnowRoad > 0.5 && vSplat > 0.01) snowFirm = smoothstep(0.3, 0.8, vSplat + 0.35 * (vnoise(vWorld.xz * 0.9) - 0.5)); // (a road of it is only trodden)
#else
  if (uHasMap4 > 0.5 && vEdge > 0.003) {
    vec3 beside = sampleMap(uMap4, uv, gx, gy, uReliefSlot[3], reliefKey, slotRel, slotH);
    float besideMean = reliefK > 0.0 ? reliefMean(uReliefSlot[3]) : 1.0;
    float e = heightShareAbout(vEdge, relH, relMean, slotH, besideMean); // (2026-12-21, the review: the two grounds meet by their forms, the same from either side)
    tex = mix(tex, beside, e);
    if (relief) rel = mix(rel, slotRel, e);
    relH = formMix(relH, slotH, e);
    relMean = mix(relMean, besideMean, e);
    relPool = mix(relPool, uReliefSlot[3].w, e);
    shift = mix(shift, glossShift(beside, uGlossVariation[3]), e);
#ifdef SNOW
    snow = mix(snow, float(uReliefSlot[3].x < -1.5), e);
#endif
  }
  float rut = 0.0; // water standing in a road's hollows (uRoad.z), rain or no rain
#ifndef LAID_GROUND
  Cart cart = Cart(0.0, 0.0, 0.0, 0.0);
#endif
#ifdef LAID_GROUND
  if (vSplat > 0.003) { // 2026-12-22: a ground laid over this one, met by their forms as the grounds of two regions are (and the same where each comes to nothing)
    bombed = uLaid.x;
    vec4 overRel, besideRel;
    float overH, besideH;
    vec3 over = sampleMap(uMap2, uv, gx, gy, uReliefSlot[1], reliefKey, overRel, overH);
#ifdef SNOW
    float overSnow = float(uReliefSlot[1].x < -1.5);
#endif
    float overMean = reliefK > 0.0 ? reliefMean(uReliefSlot[1]) : 1.0, overPool = uReliefSlot[1].w, overShift = glossShift(over, uGlossVariation[1]);
    if (uHasMap5 > 0.5 && vEdge > 0.003) {
      vec3 beside = sampleMap(uMap5, uv, gx, gy, uReliefSlot[4], reliefKey, besideRel, besideH);
      float besideMean = reliefK > 0.0 ? reliefMean(uReliefSlot[4]) : 1.0;
      float e = heightShareAbout(vEdge, overH, overMean, besideH, besideMean);
      over = mix(over, beside, e);
      if (relief) overRel = mix(overRel, besideRel, e);
      overH = formMix(overH, besideH, e);
      overMean = mix(overMean, besideMean, e);
      overPool = mix(overPool, uReliefSlot[4].w, e);
      overShift = mix(overShift, glossShift(beside, uGlossVariation[4]), e);
#ifdef SNOW
      overSnow = mix(overSnow, float(uReliefSlot[4].x < -1.5), e);
#endif
    }
    float lay = heightShareAbout(vSplat, relH, relMean, overH, overMean);
    tex = mix(tex, over, lay);
    if (relief) rel = mix(rel, overRel, lay);
    relH = formMix(relH, overH, lay);
    relMean = mix(relMean, overMean, lay);
    relPool = mix(relPool, overPool, lay);
    shift = mix(shift, overShift, lay);
#ifdef SNOW
    snow = mix(snow, overSnow, lay);
#endif
    bombed = uBomb;
  }
  float underPatch = uLaid.y < 0.0 ? 1.0 - smoothstep(0.1, 0.5, vSplat) : 1.0 - uLaid.y * 4.0 * vSplat * (1.0 - vSplat);
#else
  float splat = roadHere(vSplat);
  float underPatch = 1.0 - smoothstep(0.1, 0.5, splat);
#ifdef SNOW
  if (uSnowRoad > 0.5 && vSplat > 0.01) snowFirm = smoothstep(0.3, 0.8, vSplat + 0.35 * (vnoise(vWorld.xz * 0.9) - 0.5)); // (a road of the land's own snow is only trodden)
#endif
  if (uHasMap2 > 0.5 && splat > 0.01) {
    float edge = splat + 0.35 * (vnoise(vWorld.xz * 0.9) - 0.5) + roadRagged() * (vnoise(vWorld.xz * 2.9 + 4.0) - 0.5) * (1.0 - smoothstep(0.6, 1.0, splat)); // a ragged edge: bays of turf into the paving, tongues of it out
    vec3 roadAt = oldRoad ? vec3(parallaxUv(uMap2, uv, ray * uRelief.y, gx, gy), 1.0) : reliefMarch(uReliefSlot[1], uv, gx, gy, reliefKey);
    vec2 roadUv = roadAt.xy;
    vec3 road = texelAt(uMap2, roadUv, gx, gy).rgb;
    vec4 roadRel = RELIEF_NONE;
    float roadH = -1.0;
    if (reliefK > 0.0 && uReliefSlot[1].x > -0.5) {
      roadRel = reliefTap(uReliefSlot[1], roadUv, gx, gy);
      roadH = roadRel.w;
    }
    roadRel.w = roadAt.z;
    float roadMean = reliefK > 0.0 ? reliefMean(uReliefSlot[1]) : 1.0, roadPool = uReliefSlot[1].w;
    float roadShift = glossShift(road, uGlossVariation[1]);
#ifdef SNOW
    float roadSnow = float(uReliefSlot[1].x < -1.5);
#endif
    if (uHasMap5 > 0.5 && vEdge > 0.003) {
      vec3 besideAt = reliefMarch(uReliefSlot[4], uv, gx, gy, reliefKey);
      vec3 beside = texelAt(uMap5, besideAt.xy, gx, gy).rgb;
      float besideH = -1.0;
      vec4 besideRel = RELIEF_NONE;
      if (reliefK > 0.0 && uReliefSlot[4].x > -0.5) {
        besideRel = reliefTap(uReliefSlot[4], besideAt.xy, gx, gy);
        besideH = besideRel.w;
      }
      besideRel.w = besideAt.z;
      float besideMean = reliefK > 0.0 ? reliefMean(uReliefSlot[4]) : 1.0;
      float e = heightShareAbout(vEdge, roadH, roadMean, besideH, besideMean);
      if (relief) roadRel = mix(roadRel, besideRel, e);
      roadH = formMix(roadH, besideH, e);
      roadMean = mix(roadMean, besideMean, e);
      roadPool = mix(roadPool, uReliefSlot[4].w, e);
      road = mix(road, beside, e);
      roadShift = mix(roadShift, glossShift(beside, uGlossVariation[4]), e);
#ifdef SNOW
      roadSnow = mix(roadSnow, float(uReliefSlot[4].x < -1.5), e);
#endif
    }
    float on = smoothstep(0.35, 0.65, edge);
    float worn = 0.6 * vnoise(vWorld.xz * 0.31 + 51.0) + 0.4 * vnoise(vWorld.xz * 1.7 + 8.0);
    bool carts = uRoad.w > 1.0; // 2027-01-01: a road of earth, and what carts have made of it (shaders/cartRoad.ts)
    if (carts) cart = cartAt(vWorld.xz, vSplat, 1.0 - uHasMap5 * smoothstep(0.1, 0.45, vEdge));
    float gone = carts ? cart.crown : uRoad.x * smoothstep(0.6, 0.68, worn) * on; // cobbles gone: the earth shows through, a little sunk and darker; or the growth left between the ruts
    float dirt = uRoad.y * on * max(1.0 - smoothstep(0.45, 0.95, edge), carts ? 0.0 : smoothstep(0.42, 0.6, worn) * 0.6); // dirt drifted in from the verges and lying about the holes
    float dirtW = dirt * 0.6;
    if (roadH >= 0.0) dirtW = mix(dirtW, fillShare(dirt * ${SURFACE_RELIEF.dirt.toFixed(3)}, roadH), reliefK); // (2026-12-21, the review: in the joints first, the setts' tops clean)
    road = mix(road, tex * 0.78, dirtW);
    float lay = heightShareAbout(on * (1.0 - gone), relH, relMean, roadH, roadMean); // (the review: at its ragged edge the setts stand out of the turf, and the turf fills between them)
    tex = mix(tex, road, lay);
    if (relief) rel = mix(rel, mix(roadRel, rel, dirtW), lay); // (where the setts are gone, the earth's own)
    relH = formMix(relH, roadH, lay);
    relMean = mix(relMean, roadMean, lay);
    relPool = mix(relPool, roadPool, lay);
    shift = mix(shift, roadShift, lay * (1.0 - dirtW));
    if (!carts) tex *= 1.0 - 0.22 * gone;
    else {
      float trod = max(cart.deep, 0.0) * on, deep = uReliefSlot[1].z + ${MATERIAL.cart.deep.toFixed(4)} * on;
      tex *= mix(vec3(1.0), vec3(${MATERIAL.cart.dark.map((x) => x.toFixed(3)).join(', ')}), trod);
      if (relH >= 0.0) relH = 1.0 - (uReliefSlot[1].z * (1.0 - relH) * (1.0 - 0.7 * trod) + ${MATERIAL.cart.deep.toFixed(4)} * cart.deep * on) / deep; // (its form goes as deep as the ruts do, and is pressed smooth in them)
      if (relief) rel = mix(rel, vec4(0.0, 0.0, 1.0, rel.w), 0.7 * trod);
      cart.deep *= on;
      cart.slope *= on;
    }
#ifdef SNOW
    snow = mix(snow, mix(roadSnow, snow, dirtW), lay);
#endif
    rut = carts ? cart.water * on : uRoad.z * on * smoothstep(0.66, 0.74, 0.55 * worn + 0.45 * vnoise(vWorld.xz * 0.6 + 77.0));
  }
#endif
  if (patched()) { // uMap3 laid over the ground in patches of the land's own noise (shaders/patches.ts; round 32: a field is not one ground)
    float pm = patchShare(vWorld, n.y, tileRow) * underPatch * (1.0 - uPatchFade * 4.0 * vEdge * (1.0 - vEdge)); // never over a road; and fading out toward a border (the same in whichever region's chunk: vEdge and its complement give one 4e(1-e))
    if (pm > 0.01) {
      bool second = tileRow > 0.5;
      vec4 slot = second ? uReliefSlot[5] : uReliefSlot[2];
      bombed = tileRow > -0.5 ? patchCombed() : -2.0 - uPatch.z; // (the two of a pair are the land's own matter: they never repeat)
      vec3 patchTex = sampleMap(uMap3, uv * 0.9 + vec2(0.31, 0.57), gx * 0.9, gy * 0.9, slot, reliefKey * 0.9, slotRel, slotH);
      pm = heightShareAbout(pm, relH, relMean, slotH, reliefK > 0.0 ? reliefMean(slot) : 1.0); // (2026-12-21, the review: a patch lies in the ground's hollows first)
      tex = mix(tex, patchTex, pm);
      if (relief) rel = mix(rel, slotRel, pm);
      relH = formMix(relH, slotH, pm);
      relPool = mix(relPool, slot.w, pm);
      shift = mix(shift, glossShift(patchTex, uGlossVariation[2]), pm);
#ifdef SNOW
      snow = mix(snow, float(slot.x < -1.5), pm);
#endif
    }
    tileRow = -1.0;
  }
#endif
  if (uVary > 0.0) {
    float vn = 0.45 * vnoise(vWorld.xz * 0.018 + 2.0) + 0.35 * vnoise(vWorld.xz * 0.06) + 0.2 * vnoise(vWorld.xz * 0.3 + 5.0);
    float light = uVary * (vn - 0.5) * 0.9;
    vec3 hue = uVary * vec3(0.16, 0.02, -0.18) * (vnoise(vWorld.xz * 0.012 + 40.0) - 0.5); // drier and warmer here, damper and cooler there: no field is one colour
#ifdef SNOW
    light *= mix(1.0, ${SNOW.look.spare.toFixed(3)}, snow); // (2026-12-23: but snow is one white: warm here and cool there it was pink and violet)
    hue *= 1.0 - snow;
#endif
    tex *= 1.0 + light;
    tex *= 1.0 + hue;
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
${CARVED_FRAG}  vec3 nl = fn, nh = fn; // 2026-12-20: the relief's facet (shaders/relief.ts): its normal unnormalised, n less the slope, which the lantern, the lamps and the moon light it by (a tile keeps its mean; 2026-12-21, the review: each light's share bounded, common.ts turnedShare), and normalised, which their highlights fall by
  float cav = 1.0;
  vec3 grad = vec3(0.0); // (the slope as a gradient on the face: nl is n less it)
  float keyLit = rel.w; // 2026-12-21: the share of the key light the form lets reach this point (shaders/relief.ts reliefMarch)
  float level = -1.0; // 2026-12-31 (docs/RAIN.md): how high water stands here up the ground's own form (shaders/puddle.ts)...
  float pud = 0.0; // ...how much of this point is under it: the joints first, then all but the crests, then everything (each joint had been a puddle by itself, its waves cut up by the stones)...
  float sheet = 0.0; // ...and how much of it is one sheet: what moves on it is seen there alone
  float open = 1.0; // the share of the falling rain that comes to this point: less under an eave
  bool floored = uEmissive < 0.5 && uCharacter < 0.5;
#if !defined(CREATURE_MODEL) && !defined(FOLIAGE)
  if (floored && max(uRain, uWet) > 0.01) open = openSky(vWorld);
  bool rim = floored && relPool > 1.5 && n.y > 0.5 && n.y <= 0.9; // the worn edge of a stone that stands by itself (worldMaterial.ts STONES): the water in the joint beside it rises over it, or a pool on such a floor was cut up by its dry edges
  relPool = min(relPool, 1.0);
  if (floored && (n.y > 0.9 || rim)) {
    level = puddleLevel(vWorld.xz, rim ? 1.0 : n.y, relPool, rut);
    pud = rim ? smoothstep(0.25, 0.7, level) : puddleCover(level, relief ? relH : -1.0);
    sheet = pud * smoothstep(PUDDLE_OPEN.x, PUDDLE_OPEN.y, level);
  }
#endif
  float formGloss = 1.0; // and how much of a highlight the form lets this point take: none at a hollow's floor (grit and dust lie there), all on a crest
${SCULPTED_FRAG}#if !defined(SNOW_ALONE) && !defined(CREATURE_MODEL)
  if (reliefK > 0.0) {
    if (relH >= 0.0 && floored) formGloss = max(mix(1.0, smoothstep(${SURFACE_RELIEF.gloss[0].toFixed(3)}, ${SURFACE_RELIEF.gloss[1].toFixed(3)}, relH), reliefK), pud);
    grad = reliefGradient(n, gx, gy, dpx, dpy, rel.xy * reliefK * (1.0 - pud));
    cav = mix(1.0, rel.z, reliefK);
    keyLit = mix(keyLit, 1.0, pud);
${import.meta.env.DEV ? RELIEF_VIEW_SPLIT_GLSL : ''}
    nl = n - grad;
    nh = normalize(nl);
  }
#endif
  bool hollowed = reliefK > 0.0;
#ifdef SCULPTED
  hollowed = true;
#endif
#if !defined(CREATURE_MODEL) && !defined(SNOW_ALONE) && !defined(LAID_GROUND)
  if (abs(cart.slope) > 0.001) { // a cart road's ruts, which the light finds as it does a form
    vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);
    float det = dot(dpx, r1);
    vec3 out_ = abs(det) < 1e-12 ? vec3(0.0) : (r1 * splatBy.x + r2 * splatBy.y) / det * ${(MATERIAL.cart.reach * MATERIAL.cart.deep * MATERIAL.cart.light).toFixed(4)}; // (toward the middle: the vertices' share grows that way)
    grad += out_ * cart.slope * (1.0 - pud);
    nl = n - grad;
    nh = normalize(nl);
    hollowed = true;
  }
  cav *= 1.0 - ${MATERIAL.cart.shut.toFixed(4)} * max(cart.deep, 0.0) * (1.0 - pud);
#endif
${SNOW_APPLY_GLSL}  float wet = max(uWet * mix(${RAIN.dryer.toFixed(3)}, 1.0, open), uSoak); // (2026-12-31: what stands under a roof, or on a wall's lee side, has little of it)
  float shine = 0.0; // round 113: how much of a mirror what faces up is, rain-soaked or in a drowned hall: told to the post pass in the alpha (shaders/wetReflect.ts)
  if (wet + uDamp + rut > 0.01 && floored) { // the rain has soaked the ground: all that stands under the sky is darker for it (round 34), a joint more, and what a puddle has drawn back from; under one, darker the deeper it lies
    float flat0 = smoothstep(0.86, 0.97, n.y);
    float joint = reliefK > 0.0 && relH >= 0.0 ? reliefK * fillShare(0.3, relH) : 0.0;
    tex *= 1.0 - wet * (0.1 + 0.16 * n.y + ${PUDDLE.joints.toFixed(3)} * joint * flat0) - ${PUDDLE.damp.toFixed(3)} * wet * smoothstep(-0.8, 0.0, level) * flat0;
    float deep = clamp(level - max(relief ? relH : 0.4, 0.0) * reliefK, 0.0, 1.0);
    tex *= mix(vec3(1.0), mix(vec3(${PUDDLE.bed.shallow.toFixed(3)}), vec3(${PUDDLE.bed.deep.toFixed(3)}) * vec3(0.94, 1.0, 1.02), smoothstep(0.0, 0.9, deep)), pud);
    float pool = uDamp > 0.0 ? smoothstep(0.42, 0.68, vnoise(vWorld.xz * 0.31 + 3.0)) : 0.0;
    shine = max(flat0 * max(wet * 0.3, uDamp * (0.35 + 0.65 * pool)), pud);
  }
  if (uEmissive < 0.5 && uCharacter < 0.5) { // rain's streaks down what stands upright, moss on its ledges (shaders/material.ts)
    vec4 grime = grimeOf(vWorld, n);
    tex *= grime.rgb;
  }
  float coated = 0.0; // how much of what a pixel shows is the realm's matter: snow and salt hold the sky's light a little, as the pale things of a night do
  if (uCoatOn * uCoatA.w > 0.01 && uEmissive < 0.5 && uCharacter < 0.5) { // round 80: the realm's matter lies on its stones: a cap on what faces up, a film on what faces the wind, a stain below a line (data/coats.ts)
    float cn = 0.6 * vnoise(vWorld.xz * 0.8 + vWorld.y * 0.37 + 23.0) + 0.4 * vnoise(vWorld.xz * 2.3 - vWorld.y * 0.9 + 5.0);
    float cap = uCoatA.x * smoothstep(0.4, 0.75, n.y + (cn - 0.5) * 0.7);
    float windward = max(dot(n.xz, -uWindDir), 0.0) * (1.0 - n.y); // faces turned into the wind the grass leans from (round 125: the realm's own)
    float film = uCoatA.y * smoothstep(0.2, 0.55, windward + (cn - 0.5) * 0.8);
    float cover = clamp(max(cap, film), 0.0, 1.0) * uCoatA.w * uCoatOn;
    if (relH >= 0.0) cover = mix(cover, fillShare(min(cover * ${SURFACE_RELIEF.coat.level.toFixed(3)}, ${(1 + SURFACE_RELIEF.blend).toFixed(3)}), relH), reliefK * ${SURFACE_RELIEF.coat.share.toFixed(3)}); // (2026-12-21, the review: it lies in the relief's hollows first, the crests showing through: shaders/relief.ts fillShare)
    tex = mix(tex, uCoatCol * (0.95 + 0.7 * dot(tex, vec3(0.333))), cover); // (the stone's own light and dark still show through a little)
    float above = vWorld.y + (cn - 0.5) * uCoatLine.z - uCoatLine.x; // metres above the stain's line, wandering
    float stain = uCoatA.z * (1.0 - smoothstep(0.0, uCoatLine.y, above)) * uCoatA.w * uCoatOn;
    float crust = uCoatLine.w * smoothstep(-0.2, 0.05, above) * (1.0 - smoothstep(0.1, 0.6, above)) * step(0.01, uCoatA.z) * uCoatA.w * uCoatOn; // salt dried along the line (2027-01-02: and no more of it on what takes a part of the coat)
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
  if (relief) facing *= reliefLight(n, nl, toLamp / max(ld, 0.001), 1.0 / max(facing, 0.001), keyLit); // 2026-12-21: the relief at the lantern's full weight, its slopes and its shadows (the review: no facet past a face turned full to it)
#endif
  // The lantern, per pixel: a smooth pool, brightest at the investigator. Characters take a fixed
  // share of it (no N·L, like sprites), so their values hold as they turn; the investigator takes less
  // of their own, which hangs at their hip, and whatever lights them is held below uSelfMax, so their
  // face never outshines the flame they carry (its own light is emissive, so never held).
  float share = uCharacterLight * mix(1.0, uLanternSelf, self);
#ifdef CREATURE_MODEL
  float took = uCharacterLight * (0.36 + 0.64 * max(dot(n, toLamp / max(ld, 0.001)), 0.0)); // a body with depth takes the lantern by the way each face turns, where a picture took one share
  vec3 lamp = uLanternColor * falloff * took * lanternVis;
  float lanternLuma = dot(uLanternColor * falloff * lanternVis, vec3(0.2126, 0.7152, 0.0722));
#elif defined(FIGURE_LIT)
  vec3 lamp = lanternHue(ld) * share * (self > 0.5 ? ownShare(fn, vWorld) : falloff * figureShare(fn, toLamp / max(ld, 0.001), vec2(PLAYER_LAMPS))) * lanternVis;
#else
  vec3 lamp = lanternHue(ld) * through * falloff * mix(facing, share, character) * lanternVis;
#endif
  float floorish = smoothstep(0.55, 0.9, n.y) * (1.0 - uEmissive) * (1.0 - character); // damp stone, up where the light falls on it, catches it in a streak (round 39)
  vec3 streak = vec3(0.0);
  vec3 toEye = normalize(cameraPosition - vWorld);
  // Roughness affects only highlight width. A covering layer hides the finish.
  float tightness = 1.0 + shift * (1.0 - max(pud, shine)) * (1.0 - coated) * (1.0 - uEmissive);
#ifdef FIGURE_LIT
  float finish = sheen.y;
#else
  float finish = (uGloss.x > 0.004 ? uGloss.y : uSheen.y) * tightness;
#endif
#ifdef CREATURE_MODEL
  lamp += lampLightGloss(vWorld, n, nl, nh, 0.7, toEye, finish, streak) * uCharacterLight * 1.2;
  lamp = mix(vec3(dot(lamp, vec3(0.2126, 0.7152, 0.0722))), lamp, uSpriteWarm); // all of a light's brightness and a share of its hue, as the drawn creatures took it (round 87)
  lamp *= min(1.0, 1.15 / max(max(lamp.r, lamp.g), max(lamp.b, 0.001))); // a limb held against the lantern's glass does not burn white: a body's own colours are kept
#else
#ifdef PLANTED
  vec3 flame = lampOnLeaf(lamp, tex) * (1.0 - uEmissive) * vTint;
#else
  vec3 flame = lamp * (1.0 - uEmissive) * vTint; // the lantern's own, on this
#endif
  lamp += painted * paintOn(tex * vTint) * (1.0 - character); // what an oil paints on the walls
  float lampShare = mix(1.0, uCharacterLight, character) * keyLit;
  lamp += lampLightGloss(vWorld, n, nl, nh, 0.92 * (1.0 - character), toEye, finish, streak) * lampShare; // the world's lamps, fires and windows: a face turned from a lamp takes little of it (round 36: half, so a torch on the inside of a wall lit the wall's outside)
#ifdef PLANTED
  lamp = lampOnLeaf(lamp, tex);
#endif
#endif
  if (floorish > 0.01 && falloff > 0.0) streak += 0.4 * lanternHue(ld) * falloff * lanternVis * pow(max(dot(nh, normalize(toLamp / max(ld, 0.001) + toEye)), 0.0), uSheen.y * tightness);
  streak *= keyLit * formGloss; // (a hollow in a crest's shadow catches no highlight; the review: nor a joint's floor)
  lamp *= (1.0 - uEmissive) * vTint;
  vec3 lit = vLight - vMoon * (1.0 - moonVis) + lamp; // what stands between a point and the moon takes the moon's light
  if (relief) lit += vMoon * moonVis * (reliefLight(n, nl, uLightDir, 1.0 / max(dot(n, uLightDir), 0.05), keyLit) - 1.0) * max(moonDisc(), smoothstep(0.0, 0.3, dot(n, uLightDir))); // 2026-12-21: and its relief takes the moon's as the lantern's (2026-12-31: a face turned from a hidden moon has light without a side)
  if (hollowed) lit -= (vLight - vMoon - vGlow) * (1.0 - cav); // a hollow keeps less of the sky's and the mist's light, a crest a little more (shaders/relief.ts)
#ifndef CREATURE_MODEL
${LANTERN_OVER}
#endif
  lit += uCoatCol * coated * 0.14;
${EMBER_FRAG}
  if (character > 0.5 && uEmissive < 0.5) {
    // 2026-12-25 (asked for): moonlight along the edge the moon is on, and the sky's on what faces up. It ran the whole way round him by how
    // aslant he was seen, moon or no moon, and drew a thin pale line about him.
    float aslant = pow(1.0 - max(dot(fn, toEye), 0.0), 2.4);
    lit += uLightColor * 0.4 * aslant * smoothstep(0.1, 0.8, dot(fn, uLightDir)) * moonVis * moonDisc();
    lit += uFogColor * 0.2 * aslant * smoothstep(0.35, 0.95, fn.y);
#ifdef FIGURE_LIT
    lit += uLanternColor * falloff * PLAYER_BOUNCE * (0.5 - 0.5 * fn.y) * self; // (the pool he stands in, thrown back up at him)
#else
    float upBounce = (0.35 + 0.65 * max(-n.y, 0.0)) * falloff;
    lit += uLanternColor * upBounce * 0.16 * self;
#endif
  } else if (uEmissive < 0.5) {
    // Faint moonlit grazing lift on exterior walls/eaves so unlit buildings read as architectural silhouettes rather than flat black polygons.
    float archRim = pow(1.0 - max(dot(n, toEye), 0.0), 3.0) * smoothstep(-0.1, 0.65, n.y);
    lit += (uFogColor * 0.16 + uLightColor * uMoonRound * 0.08) * archRim;
  }
${FIGURE_STONE_LIT}
  float peak = max(max(lit.r, lit.g), max(lit.b, 0.001));
#ifdef FIGURE_LIT
  float most = peak < PLAYER_SHOULDER ? peak : PLAYER_SHOULDER + (uSelfMax - PLAYER_SHOULDER) * (1.0 - exp((PLAYER_SHOULDER - peak) / (uSelfMax - PLAYER_SHOULDER))); // (softly: his brightest side keeps its shape)
  float held = mix(1.0, most / peak, self * max(1.0 - uEmissive, 0.0));
#else
  float held = mix(1.0, min(1.0, uSelfMax / peak), self * max(1.0 - uEmissive, 0.0));
#endif
  lit *= held;
  tex = mix(tex, vec3(1.0), 0.6 * uEmissive); // a lit thing shines through its texture
#ifdef MOUNT_FORM
  tex = mountMirror(tex, fn, toEye, sheen.x);
#endif
  vec3 col = eldritch(tex * lit);
#ifdef CREATURE_FORM
  float veiled = formVeil(uv, lanternLuma); // a ribbon is there by its veil (shaders/formRibbon.ts)
  if (veiled < 0.02) discard;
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
#if !defined(CREATURE_MODEL) && !defined(GLOBE_ORB) // (a creature is shown in its own colours by the lantern's reveal of them: shaders/skin.ts; an orb has its film's)
  if (uEldritch <= 0.0 && uEmissive < 0.5) { // 2026-12-12: what the lantern and the lamps lit keeps its own colour through the realm's grade (shaders/lightKeep.ts): warm against cold
    vec3 warm = tex * max(lamp - lampMoon * lampShare * (1.0 - uEmissive) * vTint, 0.0) * held; // (the moon over a scene is moonlight: with what the sky lit; its share as it is in lamp, on the thing's own colour)
    col = keepWhole(max(col - warm, 0.0), warm, character);
  }
#endif
${AILED_FIGURE_FRAG}
#if defined(CREATURE_MODEL)
  // (what a body has of its own light is on its page: a blow's flash is no lamp)
#elif defined(PANES)
  col *= 1.0 + ${(HDR.emit.pane - 1).toFixed(3)} * smoothstep(0.7, 1.0, uEmissive); // a lit window is brighter than the wall it shines on (the picture holds more than white: HDR)
#else
  col *= 1.0 + ${(HDR.emit.lit - 1).toFixed(3)} * smoothstep(0.7, 1.0, uEmissive); // and whatever else shines of itself: a lamp's glass, a rune, a flame's wick
  if (uEmissive > 0.7 && uCharacter < 0.5) { // 2026-12-23: and has a body (GLOW_FORM): every face of it was as bright as the next, and a ball of light a disc of one colour
    float into = max(abs(dot(n, normalize(cameraPosition - vWorld))), ${GLOW_FORM.lies.toFixed(3)} * n.y);
    col *= mix(1.0, mix(${GLOW_FORM.rim.toFixed(3)}, 1.0, smoothstep(0.0, ${GLOW_FORM.whole.toFixed(3)}, into)), smoothstep(0.7, 1.0, uEmissive));
  }
#endif
#ifdef WAKE
  { // 2026-12-14: a carved glyph wakes as the lantern nears and pulses, a wave climbing it, in its own hue (data/fxTuning GLYPH_WAKE)
    float near = smoothstep(${GLYPH_WAKE.far.toFixed(2)}, ${GLYPH_WAKE.near.toFixed(2)}, distance(vWorld, uLanternPos));
    float pulse = 1.0 - ${GLYPH_WAKE.swell.toFixed(3)} * (0.5 + 0.5 * sin(uTime * ${GLYPH_WAKE.rate.toFixed(3)} - vWorld.y * ${GLYPH_WAKE.climb.toFixed(3)} + (vWorld.x + vWorld.z) * 0.37));
    col *= mix(${GLYPH_WAKE.floor.toFixed(3)}, 1.0, near) * mix(1.0, pulse, near);
    col += vTint * uWakeGlow * ${GLYPH_WAKE.glow.toFixed(3)} * near * pulse * clamp(uEmissive * 2.0, 0.0, 1.0); // as lit as its own state lets it be: a house gate with none of its acts done stays quiet
  }
#endif
#ifdef PLANTED
  col += heartOn(tex * vTint) * heartLight(vWorld);
#elif defined(FOLIAGE)
  col += tex * vTint * uLeafGlow * (0.7 + 0.3 * sin(uTime * 0.6 + vWorld.x * 0.21 + vWorld.z * 0.17 + vWorld.y * 0.4)); // 2026-12-12: a realm's leaves lit of themselves, breathing slowly
#endif
  if (floorish > 0.01) { // a streak of the lights across damp stone: stronger where the stone is pale and the ground wet, broken up so it glints
    float gloss = uSheen.x * step(0.5, uGloss.y) * (0.35 + 0.65 * vnoise(vWorld.xz * 2.3 + 4.0)) * (0.4 + 1.2 * dot(tex, vec3(0.33))) + 0.6 * wet; // (none on what is woven, dry: MATERIAL.woven)
#ifdef SNOW
    gloss *= 1.0 - 0.8 * snow; // (powder throws no streak)
#endif
    col += streak * gloss * floorish * min(vTint.r + vTint.g + vTint.b, 1.5) * 0.45;
  }
  float glossSnow = 0.0;
#ifdef SNOW
  glossSnow = ${SNOW.look.glaze.polish.toFixed(3)} * snowIce;
#endif
  float glossy = (uGloss.x + glossSnow + 0.3 * wet * (1.0 - character)) * (1.0 - uEmissive); // 2026-12-12: a highlight on any face by what it is made of, and on every face in the wet (shaders/material.ts)
  float glint = 1.0 - self; // the investigator's own cloth keeps no glint of the flame they carry
${SNOW_GLINT_GLSL}  if (glossy > 0.004) {
    float power = (uGloss.x > 0.004 ? uGloss.y : 26.0) * tightness;
    vec3 spec = uLightColor * glossAt(nh, uLightDir, toEye, power) * moonVis * moonDisc() * 1.4 * formGloss * keyLit; // (2026-12-21, the review: the moon's glint on the facets too; its second look: none where a crest keeps the light from them, as the lamps' and the floor's streak)
    if (falloff > 0.0) spec += uLanternColor * falloff * lanternVis * glossAt(nh, toLamp / max(ld, 0.001), toEye, power) * glint * formGloss * keyLit;
    spec += streak * (1.0 - floorish); // the lamps' (a floor has its streak above)
    col += spec * glossy * mix(vec3(1.0), tex * vTint * 2.4, uGloss.z);
  }
#ifdef FIGURE_LIT
  if (sheen.x > 0.02) { // 2026-12-23: leather, brass and steel catch the moon and the flames (shaders/playerShade.ts)
    vec3 spec = uLightColor * glossAt(fn, uLightDir, toEye, sheen.y) * moonVis * moonDisc() * 1.4 + streak;
    vec3 toFlame = (self > 0.5 ? uFlamePos : uLanternPos) - vWorld;
    spec += uLanternColor * falloff * lanternVis * glossAt(fn, normalize(toFlame), toEye, sheen.y) * mix(1.0, PLAYER_GLINT, self);
    col += spec * PLAYER_GLOSS * sheen.x * sheen.x * (1.0 - uEmissive) * mix(vec3(1.0), tex * vTint * 2.4, smoothstep(PLAYER_METAL, sheen.x));
  }
#endif
#if !defined(CREATURE_MODEL) && !defined(FOLIAGE)
  if (pud > 0.01) { // a puddle: a dark mirror of the sky's haze, with the lamps, the lantern and the moon in it as they lie in any water (docs/WATER.md), all of it turned by what moves on its face
    vec3 v = toEye;
    float s2;
    vec2 slope = vec2(0.0);
    float foot = max(length(dpx.xz), length(dpy.xz));
    if (sheet > 0.01) {
      slope = puddleFace(vWorld.xz, foot, uRain * open, s2) + footRings(vWorld.xz); // (rings on one sheet only: soaked ground does not ring, 2026-12-11, nor a joint)
      slope *= sheet;
    } else s2 = PUDDLE_STILL;
    vec3 face = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 back = reflect(-v, face);
    float mirror = PUDDLE_MIRROR.x + (1.0 - PUDDLE_MIRROR.x) * pow(1.0 - max(dot(v, face), 0.0), PUDDLE_MIRROR.y);
    vec3 haze = mix(uFogColor * ${PUDDLE.haze.low[0].toFixed(3)} + uAmbient * ${PUDDLE.haze.low[1].toFixed(3)}, uFogColor * ${PUDDLE.haze.high[0].toFixed(3)} + uAmbient * ${PUDDLE.haze.high[1].toFixed(3)}, pow(clamp(abs(back.y), 0.0, 1.0), 0.45)) * PUDDLE_MIRROR.z;
    col = mix(col, haze, mirror * pud);
    vec3 low = (uFogColor * ${PUDDLE.haze.low[0].toFixed(3)} + uAmbient * ${PUDDLE.haze.low[1].toFixed(3)}) * PUDDLE_MIRROR.z;
    col += low * ${PUDDLE.crest.sky.toFixed(3)} * max(dot(slope, v.xz), 0.0) * pud;
    if (falloff > 0.0) col += uLanternColor * falloff * lanternVis * ${PUDDLE.crest.lantern.toFixed(3)} * max(-dot(slope, toLamp.xz) / max(ld, 0.01), 0.0) * pud;
    float glit = glitter(v, face, uLightDir, s2) * moonVis * moonDisc();
    col += heldGlitter(uLightColor * glit * PUDDLE_GLINT.x, PUDDLE_GLINT.z) * pud;
    vec3 flames = lampsInWater(vWorld, v, face, s2);
    if (falloff > 0.0) flames += uLanternColor * lanternVis * lampImage(v, face, toLamp, ld, s2);
    col += keepWhole(vec3(0.0), heldGlitter(flames * PUDDLE_GLINT.y, PUDDLE_GLINT.w), 0.0) * pud;
  }
#endif
#ifdef PANES
  if (vPane > 1.5) col = keepWhole(vec3(0.0), shutPane(vPane, vPaneUv, vTint, uTime) * 1.4, character); // drawn curtains with a lamp beyond them, whose colour they keep as all does that a lamp lights, and nobody to be seen (render/shutPane.ts)
  else col *= paneLit(vPane, uTime) * paneFigure(vPane, uTime, vPaneUv) * paneFrame(vPaneUv); // lived behind: mullions, dimming, passing silhouettes
#endif
#ifdef SHORE
  // The highest surge is 0.49 m. Wet sand and foam both end below 1.05 m.
  if (vWorld.y - uSeaLevel < 1.05) {
    float h = vWorld.y - uSeaLevel;
    // The water runs up the shore and slips back: the waterline breathes about a quarter of a metre.
    float phase = uTime * 0.55 + vWorld.x * 0.07 + vWorld.z * 0.05;
    float surge = 0.22 + 0.2 * sin(phase) + 0.07 * sin(uTime * 1.3 + vWorld.z * 0.2);
    float wet = 1.0 - smoothstep(surge, surge + 0.55, h); // the ground the water has just left, darker
    col *= mix(1.0, 0.6, wet * step(-0.8, h));
    // Its foam (2027-01-01: two noises filled in at a height made white blots metres wide, blown out under the lantern): a brim of froth where the water's edge is now, the web of the bubbles behind it,
    // and above it, as it slips back, the web it leaves on the sand, whose walls wear thin and part until the next one comes. All of it by metres along the ground, so that a flat shore has no more than a steep.
    float steep = clamp(length(n.xz) / max(n.y, 0.2), 0.06, 0.8);
    float breath = vnoise(vWorld.xz * 0.37 + vec2(uTime * 0.11, 3.0));
    float past = (h - surge) / steep - 0.5 * (breath - 0.5) - 0.16 * (vnoise(vWorld.xz * 2.9 + 9.0) - 0.5); // metres up the ground from the water's edge
    if (past > -2.4 && h < 0.62) {
      float since = mod(phase - 1.5708, 6.2832); // since it stood highest here, in turns of its breath
      float width = length(dpx.xz) + length(dpy.xz);
      float lace = mix(0.62 * foamCells(vWorld.xz * 3.1 + 0.25 * breath) + 0.38 * foamCells(vWorld.xz * 7.7 + 5.0), 0.3, smoothstep(0.05, 0.22, width)); // (finer than a pixel: its mean)
      float age = past < 0.0 ? -past / (1.1 + 1.3 * breath) : 0.3 + 0.5 * since / 2.4 + 0.12 * past;
      float web = smoothstep(0.15 + 0.6 * age, 0.4 + 0.68 * age, lace) * (1.0 - smoothstep(0.55, 1.1, age));
      float stranded = past < 0.0 ? 1.0 : (1.0 - smoothstep(0.36, 0.46, h)) * smoothstep(0.0, 0.35, since) * 0.75;
      float brim = (1.0 - smoothstep(0.01, 0.02 + 0.12 * breath * breath + width, abs(past + 0.03))) * smoothstep(0.12, 0.5, lace + 0.5 * breath); // (thin and broken where the water came up gently)
      float foam = max(0.9 * brim, 0.85 * web * stranded) * smoothstep(0.25, 0.55, breath + 0.12 * brim);
      col = mix(col, min(lit, vec3(0.85)) * vec3(0.72, 0.78, 0.76), clamp(foam, 0.0, 0.78));
    }
  }
#endif
  float alpha = uCharacter > 0.5 && uMarkCharacters > 0.5 && uOpacity > 0.99 ? 0.75 : uOpacity; // (a character's mark is for what is solid: a lamp's clear glass on a rig was three quarters solid by it, 2026-12-23)
${SURFACE_APPLY}
${import.meta.env.DEV ? RELIEF_VIEW_GLSL : ''}
  if (alpha > 0.999) {
    alpha = mix(alpha - 0.08 * clamp(shine, 0.0, 1.0), ${(1 + OWN_MARK).toFixed(2)}, smoothstep(0.3, 0.9, uEmissive)); // (0.92..1: a surface, over 1: one that shines of itself; below 0.9 a character, below 0.5 the Colour)
#ifdef FOLIAGE
    alpha += ${LEAF_MARK.toFixed(2)};
#endif
  }
#if defined(CREATURE_FORM) && !defined(VEIL_SIEVED)
  alpha = pow(veiled, VEIL_THINS) * (1.0 - uGhost); // (laid over what is behind it: render/blend.ts VEILED)
#elif defined(HALF_SEEN)
  float turned = 1.0 - abs(dot(n, toEye));
  alpha = min(1.0, (1.0 - uGhost) * (1.0 + ${HALF_RIM.toFixed(2)} * uGhost * turned * turned)); // (so is a body that is half there, and the more where it turns from the eye, as of a jelly or a film one sees more there: render/halfSeen.ts)
#endif
#ifdef SKIN_BEYOND
  gl_FragColor = vec4(mix(col, uFogColor, beyondFog * uFogAmount), alpha);
#else
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), alpha);
#endif
}
`;
