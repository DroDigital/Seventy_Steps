/**
 * Creature billboards (spec §2): instanced quads that turn about the vertical axis to face the
 * camera, Doom-style, sampling the sprite atlas. They share the world's vertex snapping, light
 * (ambient, moon and lantern, without normals; the lantern's and the lamps' light as a creature takes it:
 * its own colour with a little of theirs, `creatureWarmth`) and fog. Atlas alpha marks lit pixels (1) and
 * self-lit pixels (glow markings ~0.63, eye glints ~0.82); transparency is dithered. Self-lit eyes and
 * markings fade into the dark beyond a short distance, so a creature is not spotted from afar by its
 * eyes. Output alpha can mark (the Colour Out of Space) a hue outside the palette that the post pass
 * leaves alone (see post.ts). The higher a creature stands in the Mythos, the less its body holds
 * together: rows slip, its darkest parts open onto a starry void, a faint double lags beside it.
 */

import { VOID_GLSL } from './eldritch';
import { LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL } from './common';
import { SHADOW_GLSL } from './shadow';
import { GORE_FX } from '../../data/gore';
import { CREATURE_FX, MIND_SLIP } from '../../data/creatureFx';
import { SPRITE_FX_GLSL } from './spriteFx';
import { BODY_LIGHT_GLSL } from './bodyLight';
import { BODY_MATTER_GLSL } from './bodyMatter';
import { PROTOPLASM_GLSL } from './protoplasm';
import { SPRITE_GRADE_GLSL } from './spriteGrade';
import { SELF_LIT } from '../../data/bodyLight';

const glf = (n: number): string => n.toFixed(4);

export const SPRITE_VERT = /* glsl */ `
uniform vec2 uRes;
uniform float uSnap;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uLightDir; // toward the moon

attribute vec4 aCell; // u0, v0 (top), u1, v1 (bottom)
attribute vec4 aInfo; // flash, opacity, flip, outside the palette (1) + a horror's form, whose body the Relight setting lights over its folds (2) (render/creatureRelight.ts)
attribute vec4 aFx; // how far gone, in what style, how worn, a seed (spriteFx.ts)
attribute vec4 aWound; // where the last blow fell, its flash; w: 0..1 how far it refuses to hold its shape (eldritch.ts; round 113: it had an attribute of its own, and the blow's reach, a constant, had this one)
attribute vec4 aGlint; // the colour of the marks of this form that keep their light in the dark, and how far
attribute vec4 aCut; // a killing cut's line in the frame, and which side of it this billboard is (spriteFx.ts; round 113)
attribute vec4 aPiece; // a severed piece's middle in the frame and how far it has turned, and the blood
attribute vec4 aGround; // the sea's surface it wades in (+10000; 0 none), metres its feet sink, into what, its feet's height (render/bodyGround.ts; round 113)
attribute vec4 aTone; // the form's recolour to the realm it stands in: a turn of hue (cos, sin), a lift of colour, a cast for a grey (render/spriteTone.ts)

varying vec2 vUv;
varying vec3 vWorld; // where this corner is: the light is laid at each pixel (round 83: it was found at the four corners and carried across, so the lantern's pool never climbed a colossus's legs and a lamp's light was the same ramp from foot to head)
varying vec2 vShade; // what stands between it and the moon, and the lantern, at its middle
varying float vFog;
varying float vDist;
varying float vFlash;
varying float vOpacity;
varying float vOutside;
varying float vWeird;
varying vec4 vCell;
varying vec4 vFx;
varying vec4 vWound;
varying vec4 vGlint;
varying vec4 vTone;
varying float vRelit;
varying float vEldritch;
varying float vAmorphous;
varying float vSelfLit; // a form whose light is its own (data/bodyLight.ts SELF_LIT; 2026-11-29)
varying vec2 vQuad;
varying vec2 vSize;
varying vec4 vCut;
varying float vBlood;
varying vec4 vGround;
#define SOFT_STILL
${LANTERN_GLSL}
${SHADOW_GLSL}
void main() {
  vec3 origin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float w = length(instanceMatrix[0].xyz);
  float h = length(instanceMatrix[1].xyz);
  vec2 q = uv; // where on the body's picture this corner is, as the screen sees it
  vec2 body = vec2(w, h);
  if (aCut.z < -0.5) { // a severed piece (round 113): its billboard is larger about the piece, which turns in it as it flies
    body /= ${GORE_FX.pad.toFixed(3)};
    vec2 m = (uv - 0.5) * vec2(w, h);
    float c = cos(aPiece.z), s = sin(aPiece.z);
    m = vec2(c * m.x + s * m.y, -s * m.x + c * m.y);
    q = vec2(aInfo.z > 0.5 ? 1.0 - aPiece.x : aPiece.x, 1.0 - aPiece.y) + m / body;
  }
  vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
  vec3 wp = origin + right * position.x * w + vec3(0.0, position.y * h, 0.0);
  vec4 vp = viewMatrix * vec4(wp, 1.0);
  vec4 clip = projectionMatrix * vp;
  if (uSnap > 0.0 && clip.w > 0.0) { // the quad as a whole, by where it stands (round 83: its four corners were each snapped, so as it moved its size, and which of its texel rows were two pixels tall, crawled)
    vec4 foot = projectionMatrix * (viewMatrix * vec4(origin, 1.0));
    vec2 grid = uRes * 0.5 / uSnap;
    clip.xy += floor(foot.xy / foot.w * grid + 0.5) / grid * foot.w - foot.xy;
  }
  gl_Position = clip;
  float u = aInfo.z > 0.5 ? 1.0 - q.x : q.x;
  vUv = vec2(mix(aCell.x, aCell.z, u), mix(aCell.y, aCell.w, 1.0 - q.y));
  vec2 toMoon = uLightDir.xz;
  toMoon = length(toMoon) > 1e-3 ? normalize(toMoon) : vec2(1.0, 0.0);
  float moon = mix(1.0, moonLit(origin + vec3(toMoon.x, 0.0, toMoon.y) * (0.32 * w + 0.3) + vec3(0.0, 0.8, 0.0), vec3(0.0, 1.0, 0.0), 1.0), uShadow.x); // what stands between it and the moon (round 34), at a point beside the creature's middle, toward it along the ground (a high moon would lead a point drawn straight at it back inside the body): its own shadow's cut-out (render/silhouetteCasters.ts) stands across the light from the body, away from the moon, so it is never in the way of the middle itself
  float lamp = mix(1.0, lanternLit(origin + vec3(0.0, 0.8, 0.0), vec3(0.0, 1.0, 0.0)), uLShadow.x) * lanternSlab(origin + vec3(0.0, 0.8, 0.0)); // and the lantern's, the seat back of a rig among them
  vWorld = wp;
  vShade = vec2(moon, lamp);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  vDist = -vp.z;
  vFlash = aInfo.x;
  vOpacity = aInfo.y;
  float bits = floor(aInfo.w + 0.01);
  vOutside = mod(bits, 2.0);
  vRelit = floor(aInfo.w / 2.0 + 0.01);
  vRelit = mod(vRelit, 2.0);
  vEldritch = mod(floor(bits / 4.0), 2.0);
  vAmorphous = mod(floor(bits / 8.0), 2.0);
  vSelfLit = mod(floor(bits / 16.0), 2.0);
  vWeird = aWound.w;
  vCell = aCell;
  vFx = aFx;
  vWound = vec4(aWound.xyz, ${CREATURE_FX.woundMetres.toFixed(3)});
  vGlint = aGlint;
  vCut = aCut;
  vBlood = aPiece.w;
  vGround = vec4(aGround.x > 0.5 ? aGround.x - 10000.0 : -1e9, aGround.yzw);
  vTone = aTone.z > 0.01 ? aTone : vec4(1.0, 0.0, 1.0, 0.0); // (a form with none is drawn as it is)
  vQuad = q;
  vSize = body;
}
`;

export const SPRITE_FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uReviewed; // authored PNG alpha is transparency, never a glow marker
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uMarkCharacters;
uniform float uTime;
uniform vec2 uEyeRange; // metres over which self-lit eyes and markings sink into the dark
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform float uMoonRound; // (worldMaterial.ts)
uniform float uCharacterLight;
uniform float uSpriteWarm; // how much of the hue of the lantern's and the lamps' light a creature takes: 0 their brightness only, 1 the whole colour (FX.spriteWarm)
uniform vec2 uSpriteReveal; // the lantern's light on a creature (its luma) at which its own colours begin to show, and at which they are whole (FX.spriteReveal)
uniform float uSpriteRevealMost; // the most of its realm's tint the lantern's light takes back (FX.spriteRevealMost, round 95)
uniform float uMind; // 0..1: how far a failing mind slips what it sees
uniform float uWet; // how soaked the world is, 0..1 (weather.ts)
uniform float uRelight; // 0..1: the Relight setting
uniform vec3 uLightDir; // toward the moon

varying vec2 vUv;
varying vec3 vWorld;
varying vec2 vShade;
varying float vFog;
varying float vDist;
varying float vFlash;
varying float vOpacity;
varying float vOutside;
varying float vWeird;
varying vec4 vCell;
varying vec4 vGlint;
varying vec4 vTone;
varying float vRelit;
varying float vEldritch;
varying float vAmorphous;
varying float vSelfLit; // a form whose light is its own (data/bodyLight.ts SELF_LIT; 2026-11-29)
${LANTERN_GLSL}
${LAMPS_GLSL}
${SHADOW_GLSL}
${NOISE_GLSL}
${VOID_GLSL}
${SPRITE_GRADE_GLSL}
${SPRITE_FX_GLSL}

float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}

/** Rows of a body that will not hold its shape slip sideways now and then (the higher, the more often). */
vec2 slip(vec2 uv) {
  float w = vCell.z - vCell.x;
  float band = floor((uv.y - vCell.y) / (vCell.w - vCell.y) * 12.0);
  float beat = floor(uTime * (2.0 + 6.0 * vWeird));
  float on = step(1.0 - 0.2 * vWeird, hash12(vec2(band, beat)));
  uv.x += on * (hash12(vec2(beat, band + 7.0)) - 0.5) * 0.3 * w * vWeird;
  return vec2(clamp(uv.x, vCell.x, vCell.z), uv.y);
}

/** A failing mind sees a creature's rows slide a texel or two now and then, never more, and always whole texels (so nothing shimmers): the more, the less it holds (data/creatureFx.ts MIND_SLIP; a model's: shaders/skin.ts). */
vec2 mindSlip(vec2 uv) {
  float rows = floor((uv.y - vCell.y) / (vCell.w - vCell.y) * ${glf(MIND_SLIP.bands)});
  float beat = floor(uTime * (${glf(MIND_SLIP.beat[0])} + ${glf(MIND_SLIP.beat[1])} * uMind) + vFx.w * 13.0);
  float on = step(1.0 - ${glf(MIND_SLIP.chance)} * uMind, hash12(vec2(rows + vFx.w * 31.0, beat)));
  float shift = clamp(floor((hash12(vec2(beat + 3.0, rows)) - 0.5) * (${glf(MIND_SLIP.spread[0])} + ${glf(MIND_SLIP.spread[1])} * uMind) + 0.5), -${glf(MIND_SLIP.most)}, ${glf(MIND_SLIP.most)});
  return vec2(clamp(uv.x + on * shift / float(textureSize(uAtlas, 0).x), vCell.x, vCell.z), uv.y);
}

float relitLuma(vec2 uv, float centre) {
  vec4 s = texture(uAtlas, clamp(uv, vCell.xy, vCell.zw));
  return s.a < 0.3 ? centre : dot(s.rgb, vec3(0.299, 0.587, 0.114)); // (beyond its edge it is as flat as the pixel itself: no rim)
}

/** The normal the painted light and dark make over reach screen pixels about uv: brighter is nearer, and the slope across it tilts the face. */
vec3 relitNormal(vec2 uv, float reach, float centre) {
  vec2 step = max(vec2(abs(dFdx(vUv.x)), abs(dFdy(vUv.y))) * reach, vec2(reach) / vec2(textureSize(uAtlas, 0)));
  vec2 sgn = vec2(dFdx(vUv.x) < 0.0 ? -1.0 : 1.0, dFdy(vUv.y) < 0.0 ? -1.0 : 1.0); // which way on the page is right, and up, on the screen
  float slopeX = relitLuma(uv + vec2(sgn.x * step.x, 0.0), centre) - relitLuma(uv - vec2(sgn.x * step.x, 0.0), centre);
  float slopeY = relitLuma(uv + vec2(0.0, sgn.y * step.y), centre) - relitLuma(uv - vec2(0.0, sgn.y * step.y), centre);
  return normalize(vec3(-slopeX * 3.0, -slopeY * 3.0, 1.0));
}

/**
 * A horror's body relit (round 83, the Relight setting, off by default): the light of the lantern and the moon, laid where each is, on the
 * folds the painted light and dark make, against the smooth shape they make about them. The answer is a ratio about 1, so what is painted
 * stays as bright as it was on the whole, and only the light moves across its folds as the light, or the horror, moves.
 */
float relight(vec2 uv, float centre) {
  vec3 toLamp = uLanternPos - vWorld;
  float wLamp = dot(uLanternColor * lanternAt(toLamp) * vShade.y, vec3(0.3333));
  float wMoon = dot(uLightColor * uMoonRound * vShade.x, vec3(0.3333));
  vec3 l = normalize(normalize(mat3(viewMatrix) * toLamp) * wLamp + normalize(mat3(viewMatrix) * uLightDir) * wMoon + vec3(0.0, 0.0, 0.0001));
  float fine = 0.7 + max(dot(relitNormal(uv, 1.5, centre), l), 0.0);
  float shape = 0.7 + max(dot(relitNormal(uv, 6.0, centre), l), 0.0);
  return clamp(fine / shape, 0.6, 1.45);
}

/**
 * A light as a drawn creature takes it (round 87): all of its brightness and a share of its hue. The lantern is a strong orange (red to blue
 * 1.7) and, within a few metres, most of what lights a creature, so laid on whole it replaced the creature's colours with its own, and the
 * recolour that follows (spriteGrade.ts) multiplies a cast's colour again. The luma is the one that recolour keeps.
 */
vec3 creatureWarmth(vec3 c) {
  return mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uSpriteWarm);
}
${BODY_LIGHT_GLSL}
${BODY_MATTER_GLSL}

/** A shifting film of colour over the picture, with its painted light and dark still visible. */
vec3 outsideColour(vec2 uv, vec3 painted) {
  vec2 p = fxCell(uv);
  float flow = vnoise(p * 4.0 + vec2(uTime * 0.14, -uTime * 0.1));
  float bands = sin(p.y * 11.0 + p.x * 5.0 + flow * 4.0 - uTime * 1.1);
  float phase = uTime * 0.12 + p.x * 0.55 + p.y * 0.36 + flow * 0.35 + bands * 0.12;
  vec3 hue = 0.5 + 0.5 * cos(6.2832 * (phase + vec3(0.0, 0.33, 0.67)));
  float form = dot(painted, vec3(0.299, 0.587, 0.114));
  return (vec3(0.16) + hue * 0.84) * (0.35 + 0.65 * sqrt(form));
}

${PROTOPLASM_GLSL}

void main() {
  bodyDx = dFdx(vUv); // (before any pixel is discarded: round 113)
  bodyDy = dFdy(vUv);
  gl_FragDepth = gl_FragCoord.z;
  vec2 uv = vWeird > 0.2 ? slip(vUv) : (uMind > 0.0 && uReviewed > 0.5 ? mindSlip(vUv) : vUv);
  if (vAmorphous > 0.5) {
    vec2 span = vCell.zw - vCell.xy;
    vec2 cu = (uv - vCell.xy) / max(span, vec2(1e-4));
    vec2 warp = vec2(vnoise(cu * 5.5 + vec2(uTime * 0.4, 1.7)) - 0.5, vnoise(cu * 5.5 + vec2(7.3, -uTime * 0.35)) - 0.5);
    uv = clamp(uv + warp * span * 0.032, vCell.xy, vCell.zw);
  }
  uv = bodyWaver(uv); // below the sea's surface it wavers (bodyMatter.ts)
  vec3 src = fxSource(uv); // a body that is going or forming has its texels moved (spriteFx.ts)
  if (src.z < 0.5) discard;
  vec4 t = bodySample(src.xy); // far, the average of what a screen pixel covers (bodyMatter.ts)
  if (vWeird >= 0.6 && t.a < 0.3) { // a faint double of it, lagging to one side
    vec2 lag = vec2(clamp(uv.x + sin(uTime * 1.3) * 0.08 * (vCell.z - vCell.x), vCell.x, vCell.z), uv.y);
    if (texture(uAtlas, lag).a < 0.3 || 0.3 * vOpacity < bayer4(gl_FragCoord.xy)) discard;
    gl_FragColor = vec4(mix(voidAt(gl_FragCoord.xy, uTime) + vec3(0.12, 0.0, 0.18), uFogColor, vFog * uFogAmount), 1.0);
    return;
  }
  float shownAs = vOpacity * (uReviewed > 0.5 ? t.a : 1.0);
  if (t.a < 0.3 || (shownAs >= 0.0 ? shownAs < bayer4(gl_FragCoord.xy) : -shownAs > bayer4(gl_FragCoord.xy))) discard; // (a picture going out as the next comes in is told its share as less than nothing, and keeps the very pixels the next leaves: round 113)
  bool glow = uReviewed < 0.5 && t.a < 0.9;
  vec3 light = bodyLightAt(src.xy, glow); // the world's own light, here (round 83), at each pixel, by its side and shape (round 113: shaders/bodyLight.ts); the lantern's and the lamps' as a creature takes them: its own colour with a little of theirs (round 87)
  if (vSelfLit > 0.5) light = max(light, vec3(${glf(SELF_LIT.light)})); // its light is its own: no dark, moon or lantern makes it less (2026-11-29)
  if (vRelit > 0.5 && uRelight > 0.0 && !glow) light *= mix(1.0, relight(uv, dot(t.rgb, vec3(0.299, 0.587, 0.114))), uRelight * 0.8); // the Relight setting (round 83)
  vec3 col = glow ? t.rgb : t.rgb * light;
  if (uReviewed > 0.5 && vOutside < 0.5) { // the realm's colours on the older art, brightness kept (round 83: spriteGrade.ts); in the lantern's light a creature shows the colours it was drawn in (round 93), most of the way (round 95)
    float shown = smoothstep(uSpriteReveal.x, uSpriteReveal.y, dot(uLanternColor * bodyLantern, vec3(0.2126, 0.7152, 0.0722)));
    col = spriteGraded(col, spriteToneBack(vTone, 1.0 - shown * uSpriteRevealMost)); // in the light the realm's tint is taken back along the wheel, up to a share of it (round 95): its own hue, its colour whole, the light's colour on it
  }
  if (!glow) col = bodyCoat(bodyGrain(col, src.xy), light); // a coarse form's grain, and the realm's matter on what of it faces up (bodyMatter.ts; round 113)
  if (vAmorphous > 0.5 && !glow) {
    vec2 cellUv = (src.xy - vCell.xy) / max(vCell.zw - vCell.xy, vec2(1e-4));
    col = protoplasmSurface(cellUv, col, t.rgb, light);
  }
  if (!glow && uWet > 0.02) col = mix(col, col * col, 0.35 * uWet); // soaked by the rain: darker in its mid-tones, deeper in its colour, the hide and cloth heavy with water (round 83)
  if (vWeird >= 0.5 && !glow) col = mix(col, voidAt(gl_FragCoord.xy, uTime), smoothstep(0.24, 0.12, dot(t.rgb, vec3(0.3333))) * vWeird); // its darkest parts open onto nothing
  if (vOutside > 0.5) col = outsideColour(src.xy, t.rgb);
  col = fxWear(col, vFlash); // its wounds, and the flash of the blow about where it fell
  if (vGlint.w > 0.0 && vAmorphous < 0.5) { // the marks this form's eyes and lamps are drawn in keep their light in the dark, in the colour they were drawn in, until the eye can no longer pick them out (round 83: reviewedLook.ts)
    float lit = 1.0 - smoothstep(0.012, 0.05, distance(t.rgb, vGlint.rgb));
    col = mix(col, t.rgb * (1.0 + 0.25 * vGlint.w), lit * (1.0 - smoothstep(uEyeRange.x, uEyeRange.y, vDist)));
  }
  if (vEldritch > 0.5 && !glow) {
    // Subtle grimdark cosmic-horror read: faint creeping cold-violet / corpse-teal miasma clinging to outer silhouette edges.
    float drift = vnoise(vQuad * 7.5 + vec2(sin(uTime * 0.3), -uTime * 0.45));
    float breath = 0.72 + 0.28 * sin(uTime * 1.9 + vFx.w * 11.0);
    float rim = smoothstep(0.56, 0.96, bodyRim.z) * (0.42 + 0.58 * drift);
    vec3 auraCol = mix(vec3(0.22, 0.10, 0.32), vec3(0.10, 0.26, 0.22), smoothstep(0.25, 0.85, drift));
    col = col * vec3(0.90, 0.89, 0.94) + auraCol * rim * breath * 0.46;
  }
  if (!fxCut(src.xy, col)) discard; // the side of a killing cut that is not this billboard's (round 113)
  if (!fxKeep(src.xy, col)) discard; // and the texels that are gone, with their rim
  if (!bodyGround(col, light)) discard; // the sea it wades in, the snow or mud its feet sink into (bodyMatter.ts)
  gl_FragDepth = bodyDepth(src.xy); // as deep as a rounded body (bodyMatter.ts)
  float fog = vFog * uFogAmount;
  if (vSelfLit > 0.5) fog *= ${glf(SELF_LIT.fog)}; // and it burns through the mist
  if (vOutside > 0.5) {
    gl_FragColor = vec4(mix(col, uFogColor, fog), uMarkCharacters > 0.5 ? 0.31 : 1.0);
    return;
  }
  if (glow) fog = max(fog, smoothstep(uEyeRange.x, uEyeRange.y, vDist));
  gl_FragColor = vec4(mix(col, uFogColor, fog), uMarkCharacters > 0.5 ? 0.75 : 1.0); // alpha 0.75 marks a character for the post pass, which lets it keep its colour (round 34)
}
`;
