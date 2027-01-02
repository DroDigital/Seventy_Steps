/**
 * The light on the investigator (2026-12-23, docs/PLAYER.md "The light on him"; `FIGURE_LIT` and `FIGURE_FORM` in shaders/world.ts). Whoever else is met takes an even share
 * of the lantern whichever way they face, as the drawn creatures did (shaders/world.ts); it hangs at his own hip a hand's breadth from him, and lit so he was one flat shape. He
 * is lit by the way he faces it: what looks at a flame takes most of it and what is turned away still a good part, for wool is soft and the mist gives some of the light back, so
 * that the whole of him is about as bright as he was and no side of him is ever black.
 *
 * `FIGURE_LIT`: he and what he carries: the moon's, the sky's and the flames' light found at each pixel, and a glint on what is metal (a face's own, `aSplat`:
 * render/playerParts.ts). `FIGURE_FORM`: his body: which way each texel looks, its folds and seams and stitches with it, and its gloss, from the page of his forms
 * (tools/player/body/surface.py; render/playerBody.ts `formTexture`), which his bones have turned as they turn his skin. `FORM_APART` (2026-12-28): his colours are a picture on a layout
 * of its own (tools/player/body/dressed.py), and each point says besides where it lies on that page.
 * `MOUNT_FORM` (2026-12-27): the horse and the wagon he drives stand in the same light and take it the same way; their page says how each texel leans
 * from its skin, along the page (render/mountPages.ts), and the page's own ways in the world are found from the pixels.
 */

import { MOUNT_LEAN, MOUNT_MIRROR, PLAYER_LIGHT } from '../../data/fxTuning';

const N = (v: number): string => v.toFixed(4);

/** The vertex stage: the bind's own axes, as his bones have them here. */
export const PLAYER_SHADE_VERT = /* glsl */ `
#ifdef FIGURE_FORM
varying vec3 vFormX;
varying vec3 vFormY;
#endif
#ifdef FORM_APART
attribute vec2 aFormUv;
varying vec2 vFormUv;
#endif
`;

/** After \`skinBlend\` (shaders/figureSkin.ts), which leaves its turn in \`skinnedTurn\`. */
export const PLAYER_SHADE_PLACE = /* glsl */ `
#ifdef FIGURE_FORM
  vFormX = mat3(modelMatrix) * skinTurn(skinnedTurn, vec3(1.0, 0.0, 0.0) + cross(looseLeans, vec3(1.0, 0.0, 0.0))); // (and the cloth's own lean: shaders/looseCoat.ts)
  vFormY = mat3(modelMatrix) * skinTurn(skinnedTurn, vec3(0.0, 1.0, 0.0) + cross(looseLeans, vec3(0.0, 1.0, 0.0)));
#endif
#ifdef FORM_APART
  vFormUv = aFormUv;
#endif
`;

export const PLAYER_SHADE_FRAG = /* glsl */ `
#ifdef FIGURE_LIT
#define TINT_GIVEN
#define PLAYER_LAMPS ${N(PLAYER_LIGHT.lamps[0])}, ${N(PLAYER_LIGHT.lamps[1])}
#define PLAYER_SHOULDER ${N(PLAYER_LIGHT.shoulder)}
#define PLAYER_BOUNCE ${N(PLAYER_LIGHT.bounce)}
#define PLAYER_POWER ${N(PLAYER_LIGHT.power[0])}, ${N(PLAYER_LIGHT.power[1])}
#define PLAYER_GLOSS ${N(PLAYER_LIGHT.gloss)}
#define PLAYER_METAL ${N(PLAYER_LIGHT.metal[0])}, ${N(PLAYER_LIGHT.metal[1])}
#define PLAYER_GLINT ${N(PLAYER_LIGHT.glint)}
vec3 vLight;
vec3 vMoon;
vec3 vGlow; // (found at the pixel: gouraud, in lit())
uniform vec3 uFlamePos; // his lantern's flame, where it swings (the light it throws on the land comes from ahead of him: uLanternPos, render/lantern.ts)
#ifdef FIGURE_FORM
varying vec3 vFormX;
varying vec3 vFormY;
#endif
#ifdef FORM_APART
varying vec2 vFormUv;
#endif
#if defined(FIGURE_FORM) || defined(MOUNT_FORM)
#define uForm uMap2 // a texel's way (rgb) and its gloss (a): it comes where the ground has its road's texture, which no body has (WebGL2 promises sixteen, and the shader declares as many)
#endif

// The share of a light toward \`dir\` that he takes where he faces \`n\`: \`reach\` what is turned from it takes, and what looks into it.
float figureShare(vec3 n, vec3 dir, vec2 reach) {
  float w = 0.5 + 0.5 * dot(n, dir);
  return mix(reach.x, reach.y, w * w);
}

// His own lantern's light on him, of what an even share of it would be.
float ownShare(vec3 n, vec3 p) {
  vec3 to = uFlamePos - p;
  float away = length(to);
  float near = mix(${N(PLAYER_LIGHT.near[0])}, ${N(PLAYER_LIGHT.near[1])}, smoothstep(0.1, ${N(PLAYER_LIGHT.near[2])}, away));
  return lanternFalloff(away) * near * figureShare(n, to / max(away, 0.001), vec2(${N(PLAYER_LIGHT.own[0])}, ${N(PLAYER_LIGHT.own[1])}));
}

// Which way he faces at a texel, and how glossy he is there. Far off, where a texel is many of the page's, they disagree and the gloss spreads.
vec3 figureForm(vec3 n, vec2 uv, vec2 gx, vec2 gy, out vec2 gloss) {
#ifdef FIGURE_FORM
#ifdef FORM_APART
  vec4 form = textureGrad(uForm, vFormUv, dFdx(vFormUv), dFdy(vFormUv));
#else
  vec4 form = textureGrad(uForm, uv, gx, gy);
#endif
  vec3 way = form.xyz * 2.0 - 1.0;
  float agree = clamp(length(way), 0.05, 1.0);
  vec3 x = normalize(vFormX), y = normalize(vFormY);
  float power = mix(PLAYER_POWER, form.a * form.a);
  gloss = vec2(form.a, power * agree / (agree + power * (1.0 - agree)));
  return normalize(x * way.x + y * way.y + cross(x, y) * way.z);
#else
  gloss = vec2(vSplat, mix(PLAYER_POWER, vSplat * vSplat));
  return n;
#endif
}

#ifdef MOUNT_FORM
// The same of a mount: its page's right and up as they lie in the world here (\`px\`, \`py\`: the pixel's own steps over it), and the skin leaned along them.
vec3 mountForm(vec3 n, vec2 uv, vec2 gx, vec2 gy, vec3 px, vec3 py, out vec2 gloss) {
  vec4 form = textureGrad(uForm, uv, gx, gy);
  vec2 lean = (form.xy * 2.0 - 1.0) * ${N(MOUNT_LEAN)};
  vec3 a = cross(py, n), b = cross(n, px);
  float way = dot(px, a) < 0.0 ? -1.0 : 1.0;
  vec3 u = a * gx.x + b * gy.x, v = a * gx.y + b * gy.y;
  gloss = vec2(form.a, mix(PLAYER_POWER, form.a * form.a));
  return normalize(n - way * (lean.x * u / max(length(u), 1e-12) + lean.y * v / max(length(v), 1e-12)));
}

// What it shows of the land about it, on its own colour \`tex\`: brass hardly anything else, enamel a film of it, dull cloth none (data/fxTuning.ts MOUNT_MIRROR).
vec3 mountMirror(vec3 tex, vec3 n, vec3 toEye, float gloss) {
  float up = reflect(-toEye, n).y;
  float ground = mix(${N(MOUNT_MIRROR.ground[0])}, ${N(MOUNT_MIRROR.ground[1])}, smoothstep(-1.0, 0.0, up));
  float sky = mix(${N(MOUNT_MIRROR.sky[0])}, ${N(MOUNT_MIRROR.sky[1])}, smoothstep(0.0, 0.9, up));
  float seen = mix(ground, sky, smoothstep(${N(-MOUNT_MIRROR.soft)}, ${N(MOUNT_MIRROR.soft)}, up));
  float metal = smoothstep(PLAYER_METAL, gloss) * ${N(MOUNT_MIRROR.metal)};
  float aslant = pow(1.0 - max(dot(n, toEye), 0.0), 4.0);
  vec3 own = tex * mix(vec3(1.0), tex / max(max(tex.r, tex.g), max(tex.b, 0.001)), metal * ${N(MOUNT_MIRROR.deeper)});
  return own * mix(1.0, seen, metal) + seen * gloss * gloss * (1.0 - metal) * mix(${N(MOUNT_MIRROR.lacquer[0])}, ${N(MOUNT_MIRROR.lacquer[1])}, aslant);
}
#endif

// What he carries shares one drawn pattern to a part, wood's or cloth's: what is lacquered or metal shows none of it.
vec3 plainMetal(vec3 tex) {
#ifdef FORM_APART
  return tex * mix(${N(PLAYER_LIGHT.lift[0])}, 1.0, smoothstep(0.0, ${N(PLAYER_LIGHT.lift[1])}, max(tex.r, max(tex.g, tex.b)))); // (his picture as it was made, its darks lifted: data/fxTuning.ts)
#elif defined(FIGURE_FORM) || defined(MOUNT_FORM)
  return tex;
#else
  return mix(tex, vec3(0.5), smoothstep(${N(PLAYER_LIGHT.plain[0])}, ${N(PLAYER_LIGHT.plain[1])}, vSplat));
#endif
}
#endif
`;
