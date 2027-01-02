/**
 * The brass of the investigator's lantern (2026-12-28; docs/LANTERN.md "The body"; render/lanternBody.ts): its frame, its chain and the shutter in its chimney. A program
 * of its own beside the world's, for it burns within itself: its flame, a hand's breadth from all of it, is the strongest light on it and is no point. Its page says how much
 * of the flame each place sees past the rest of the lantern, how open it lies, and what the lit metal throws on it (tools/lantern/light.py). It mirrors what stands
 * about it: the mist over the land's edge, the ground in its own light, and the dark coat it hangs beside. The moon, the lamps, the mist and the rain are the world's.
 *
 * From afar, where its page would run together, what its points carry stands for it; a wire that must be seen is kept a pixel wide, and one of the cage about the
 * glass, which would come and go in dots, is let go.
 */
import { LANTERN_METAL as M, LANTERN_POUR as P } from '../../data/lanternLook';
import { LAMPS_GLOSS_GLSL, LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './common';
import { BAYER_GLSL } from './displace';
import { FIGURE_STONE_HEAD } from './figureStone';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { SHADOW_GLSL } from './shadow';
import { TONE_GLSL } from './tone';
import { STONE_GAZE } from '../../data/stoneGaze';

const f = (n: number): string => n.toFixed(4);
const v3 = (c: readonly number[]): string => `vec3(${c.map(f).join(', ')})`;

/** What every part of the lantern is told: where in its own frame the eye is, and the flame. */
export const LANTERN_HEAD = /* glsl */ `
uniform vec3 uWick; // the flame's foot, in the lantern's own frame
uniform vec3 uTip; // and its head, as it leans now
uniform vec3 uFire; // its light: colour and strength
`;

export const LANTERN_METAL_VERT = /* glsl */ `
${SPACE_GLSL}
${LANTERN_HEAD}
attribute float aWire; // the radius of the wire a point is on (over 0: one that must be seen; under 0: one of the cage's), 0 on a body
attribute vec4 aColour;
attribute vec4 aForm;
attribute vec4 aLit;
uniform float uTurned; // how far the lantern has turned on its chain
uniform float uLong; // the chain's length
uniform float uDrum; // the height of the shutter's foot
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vUv;
varying vec4 vColour;
varying vec4 vForm;
varying vec4 vLit;
varying vec3 vAt; // in the lantern's own frame
varying vec3 vWorld;
varying vec3 vFace;
varying float vFog;
flat varying vec3 vEye; // the eye, in the lantern's own frame
void main() {
  vec3 at = position, n = normal;
#ifdef CHAIN
  float turn = uTurned * clamp(-position.y / uLong, 0.0, 1.0); // (each link a little further than the one it hangs from)
  mat2 m = mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
  at.xz = m * at.xz;
  n.xz = m * n.xz;
#endif
#ifdef SHUTTER
  at.y += uDrum;
#endif
  vec4 wp = modelMatrix * vec4(at, 1.0);
  if (aWire != 0.0) {
    float pixel = -2.0 * (viewMatrix * wp).z / (projectionMatrix[1][1] * uRes.y); // metres a pixel is here
    float r = abs(aWire);
    float drawn = aWire > 0.0 ? max(r, ${f(M.wide / 2)} * pixel) : r * smoothstep(${f(M.thins[0])}, ${f(M.thins[1])}, 2.0 * r / max(pixel, 1e-6));
    at += n * (drawn - r);
    wp = modelMatrix * vec4(at, 1.0);
  }
  vAt = at;
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vUv = uv;
  vColour = aColour;
  vForm = aForm;
  vLit = aLit;
  vFace = mat3(modelMatrix) * n;
  wp.xyz = displace(wp.xyz);
  vWorld = wp.xyz;
  vec4 mv = viewMatrix * wp;
  vFog = clamp((length(mv.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = snap(projectionMatrix * mv);
}
`;

/** What stands about the lantern, as anything on it mirrors it: \`d\` the way the mirror looks, \`rough\` how blurred. Needs the uniforms of LANTERN_ABOUT_HEAD. */
export const LANTERN_ABOUT_HEAD = /* glsl */ `
uniform vec3 uAmbient;
uniform vec2 uHemi;
uniform vec3 uFill;
uniform vec3 uLightColor;
uniform float uMoonRound; // (worldMaterial.ts)
uniform vec3 uLightDir;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform vec4 uHim; // the way to whoever carries it, and whether anyone does (0: it stands alone)
uniform float uHigh; // metres its flame is over the ground
`;
export const LANTERN_ABOUT_GLSL = /* glsl */ `
vec3 aboutIt(vec3 d, float rough) {
  float soft = mix(0.05, 0.75, rough);
  vec3 sky = mix(uFogColor * ${f(M.sky[0])}, uFogColor * ${f(M.sky[1])} + uAmbient * uHemi.y, smoothstep(0.0, 0.85, d.y));
  float near = clamp(-d.y, 0.0, 1.0);
  vec3 ground = uAmbient * uHemi.x + uLightColor * uMoonRound * ${f(M.ground[0] * 0.5)} + uLanternColor * ${f(M.ground[1])} * mix(0.25, 1.0, near * near) / (1.0 + uLanternDecay * uHigh * uHigh);
  vec3 seen = mix(ground, sky, smoothstep(-soft, soft, d.y + 0.04));
  float him = uHim.w * smoothstep(${f(M.him[0])} - 0.5 * soft, ${f(M.him[1])}, dot(d, uHim.xyz));
  return mix(seen, uLanternColor * ${f(M.him[2])} + uAmbient * 0.5, him);
}
`;

export const LANTERN_METAL_FRAG = /* glsl */ `
${LANTERN_HEAD}
${LANTERN_GLSL}
${LAMPS_GLSL}
${BAYER_GLSL}
${LAMPS_GLOSS_GLSL}
${SHADOW_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${NOISE_GLSL}
${LANTERN_ABOUT_HEAD}
${LANTERN_ABOUT_GLSL}
${FIGURE_STONE_HEAD}
uniform mat4 modelMatrix;
uniform sampler2D uPageColour; // its colours, and how rough it is
uniform sampler2D uPageForm; // the way a texel looks in the lantern's own frame, and how much of it is metal
uniform sampler2D uPageLight; // how much of the flame it sees, how open it lies, what the lit metal throws on it (its root), what glows there
uniform float uPageSize;
uniform vec3 uGlow; // what glows there, glows so: the wick's ember, the light in the shutter's stars
uniform float uGlowMark; // the picture's mark of what glows
uniform float uMark; // the picture's mark of a person's things (0.75), where the picture is marked
uniform float uWet;
uniform float uClipY;
uniform vec4 uGone; // what is past this plane is in another land (render/stepThrough.ts)
uniform float uOpen; // how far the cap of its tank is up
varying vec2 vUv;
varying vec4 vColour;
varying vec4 vForm;
varying vec4 vLit;
varying vec3 vAt;
varying vec3 vWorld;
varying vec3 vFace;
varying float vFog;
flat varying vec3 vEye;

// A highlight, by how rough it lies: tighter and stronger the smoother (its light the same).
float glintOf(vec3 n, vec3 l, vec3 v, float rough) {
  float a = rough * rough;
  float power = 2.0 / max(a * a, 1e-4) - 2.0;
  return min(pow(max(dot(n, normalize(l + v)), 1e-4), power) * (power + 2.0) * 0.06, 9.0) * step(0.0, dot(n, l)); // (beside the flame its power is nought, and nought to the power of nought is no number)
}

void main() {
  if (vWorld.y < uClipY || dot(vWorld, uGone.xyz) > uGone.w) discard;
  vec2 gx = dFdx(vUv), gy = dFdy(vUv);
  float lod = 0.5 * log2(max(max(dot(gx, gx), dot(gy, gy)) * uPageSize * uPageSize, 1e-8));
  float afar = smoothstep(${f(M.afar[0])}, ${f(M.afar[1])}, lod);
  vec4 colour = clamp(vColour, 0.0, 1.0), form = clamp(vForm, 0.0, 1.0), lit = clamp(vLit, 0.0, 1.0); // (2027-01-02: a face thinner than a pixel is told numbers thousands out of its page's; one such pixel in what a film's brass mirrors was no number, and the whole room had a blue light on it for as long as it stood there)
  if (afar < 1.0) {
    colour = mix(textureGrad(uPageColour, vUv, gx, gy), colour, afar);
    form = mix(textureGrad(uPageForm, vUv, gx, gy), form, afar);
    lit = mix(textureGrad(uPageLight, vUv, gx, gy), lit, afar);
  }
  vec3 tex = colour.rgb;
  vec3 own = form.xyz * 2.0 - 1.0; // the way it looks, in the lantern's own frame
  float agree = clamp(length(own), 0.2, 1.0);
  own /= agree;
#ifdef CHAIN
  own = normalize(transpose(mat3(modelMatrix)) * vFace); // (its links have turned)
#endif
  vec3 n = normalize(mat3(modelMatrix) * own);
  float metal = form.a;
  vec2 cap = vAt.xz - vec2(${f(P.filler[0])}, ${f(P.filler[2])});
  if (uOpen > 0.01 && vAt.y > ${f(P.filler[1] - 0.0045)} && vAt.y < ${f(P.filler[1] + 0.003)} && dot(cap, cap) < ${(P.open * P.open).toFixed(7)}) { // the mouth of its tank, dark
    tex *= mix(1.0, 0.1, uOpen);
    metal *= 1.0 - 0.9 * uOpen;
  }
  float rough = clamp(max(colour.a, mix(${f(M.tight[1])}, ${f(M.tight[0])}, afar)) + 0.5 * (1.0 - agree), 0.0, 1.0);
  float damp = uWet * mix(0.35, 1.0, clamp(n.y * 0.5 + 0.5, 0.0, 1.0)) * lit.g; // (the rain runs on what looks up and lies open)
  tex *= mix(1.0, ${f(M.wet[0])}, damp);
  rough = mix(rough, rough * ${f(M.wet[1])}, damp);

#ifdef FIGURE_STONE
  float stoned = 0.0;
  if (uStoneBody.x > 0.0) { // with whoever wears it (shaders/figureStone.ts), by where it hangs
    float up = vWorld.y - uStoneBody.y + (vnoise(vAt.xy * 40.0 + vAt.z * 31.0) - 0.5) * ${f(STONE_GAZE.body.ragged * 2)};
    stoned = smoothstep(0.008, -0.008, up - (uStoneBody.x * ${f(STONE_GAZE.body.top + STONE_GAZE.body.ragged * 2.4)} - ${f(STONE_GAZE.body.ragged * 1.2)}));
    tex = mix(tex, ${v3(STONE_GAZE.body.colour)} * (0.42 + 1.9 * dot(tex, vec3(0.2126, 0.7152, 0.0722))), stoned);
    metal *= 1.0 - stoned;
    rough = mix(rough, 0.9, stoned);
  }
#endif

  vec3 eye = normalize(cameraPosition - vWorld), look = normalize(vEye - vAt);
  float open = lit.g;
  // The night's: the sky's light and the mist's on what lies open to it, the moon's past what stands in its way, by the way it looks.
  float moon = moonLit(vWorld, normalize(vFace), max(dot(n, uLightDir), 0.0));
  moon = mix(1.0, moon, uShadow.x);
  vec3 cool = mix(vec3(1.0), vec3(0.7, 0.9, 1.18), uFill.z);
  vec3 cold = uAmbient * mix(uHemi.x, uHemi.y, 0.5 + 0.5 * n.y) * open
    + uLightColor * cool * uFill.x * mix(uFill.y, 1.0, 0.5 + 0.5 * n.y) * open
    + uLightColor * max(dot(n, uLightDir), 0.0) * moon * smoothstep(0.05, 0.6, open);
  // The world's lamps.
  vec3 streak;
  lampShades(vWorld, normalize(vFace));
  float power = min(2.0 / max(rough * rough * rough * rough, 1e-3), 160.0);
  vec3 warm = lampLightGloss(vWorld, n, n, n, 1.0, eye, power, streak) * smoothstep(0.0, 0.5, open);
  // Its own flame, as tall as it stands: the light from its middle, the highlight from wherever on it the mirror looks nearest.
  vec3 along = uTip - uWick;
  vec3 to = mix(uWick, uTip, 0.42) - vAt;
  float away = dot(to, to);
  float wraps = mix(${f(M.wraps[0])}, ${f(M.wraps[1])}, afar);
  float facing = max((dot(own, to) / sqrt(away) + wraps) / (1.0 + wraps), 0.0);
  float near2 = ${f(0.06 * 0.06)};
  vec3 flame = uFire * ${f(M.own)} * (lit.r * facing * facing * near2 * 1.35 / (away + near2 * 0.35) + lit.b * lit.b * ${f(M.thrown)});
  warm += flame;
  warm += uLanternColor * ${f(M.bounce)} * open * (1.0 - smoothstep(-0.9, 0.35, n.y)) / (1.0 + uLanternDecay * uHigh * uHigh * 2.0);

  // What it mirrors.
  float aslant = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 4.0);
  vec3 f0 = mix(vec3(0.045), tex * 1.9, metal);
  f0 = mix(f0, max(f0, vec3(0.6) * (0.3 + dot(tex, vec3(1.0)))), aslant * ${f(M.sheen)} * (1.0 - rough));
  vec3 back = reflect(-eye, n), backOwn = reflect(-look, own);
  vec3 round = aboutIt(back, rough) * ${f(M.mirror)} * mix(0.35, 1.0, open);
  // (Of what it mirrors, what the lantern itself lit is the lantern's colour, and is kept: the ground, his coat.)
  float bright = max(max(round.r, round.g), round.b);
  float s = clamp(dot(vAt + backOwn * dot(mix(uWick, uTip, 0.5) - vAt, backOwn) - uWick, along) / max(dot(along, along), 1e-8), 0.0, 1.0);
  vec3 toFlame = uWick + along * s - vAt;
  float far2 = dot(toFlame, toFlame);
  float spread = clamp(rough + 0.006 / sqrt(far2), 0.0, 1.0); // (the flame is broad where it is near)
  vec3 hot = uFire * ${f(M.glint[0])} * smoothstep(0.02, 0.35, lit.r) * glintOf(own, toFlame / sqrt(far2), look, spread) * near2 / (far2 + near2 * 0.6);
  vec3 moonGlint = uLightColor * ${f(M.glint[1])} * glintOf(n, uLightDir, eye, rough) * moon * moonDisc() * smoothstep(0.1, 0.6, open);

  float shows = mix(1.0, ${f(M.takes)}, metal);
  vec3 coldCol = tex * cold * shows + f0 * (round * smoothstep(0.0, 0.02, bright) + moonGlint);
  vec3 warmCol = tex * warm * shows + f0 * (hot + streak * 1.4 * smoothstep(0.0, 0.5, open));
#ifdef FIGURE_STONE
  coldCol = mix(coldCol, vec3(dot(coldCol, vec3(0.2126, 0.7152, 0.0722))) * 1.12, stoned * 0.6);
#endif
  vec3 col = keepWhole(coldCol, warmCol, 1.0);
  float glows = lit.a;
  col += uGlow * glows;
  float mark = glows * max(max(uGlow.r, uGlow.g), uGlow.b) > 0.5 ? uGlowMark : uMark;
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), mark);
}
`;
