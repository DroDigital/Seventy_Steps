/**
 * The light on the investigator (2026-12-23, docs/PLAYER.md "The light on him"; `FIGURE_LIT` and `FIGURE_FORM` in shaders/world.ts). Whoever else is met takes an even share
 * of the lantern whichever way they face, as the drawn creatures did (shaders/world.ts); it hangs at his own hip a hand's breadth from him, and lit so he was one flat shape. He
 * is lit by the way he faces it: what looks at a flame takes most of it and what is turned away still a good part, for wool is soft and the mist gives some of the light back, so
 * that the whole of him is about as bright as he was and no side of him is ever black.
 *
 * `FIGURE_LIT`: he and what he carries: the moon's, the sky's and the flames' light found at each pixel, and a glint on what is metal (a face's own, `aSplat`:
 * render/playerParts.ts). `FIGURE_FORM`: his body: which way each texel looks, its folds and seams and stitches with it, and its gloss, from the page of his forms
 * (tools/player/body/surface.py; render/playerBody.ts `formTexture`), which his bones have turned as they turn his skin.
 * `MOUNT_FORM` (2026-12-27): the horse and the wagon he drives stand in the same light and take it the same way; their page says how each texel leans
 * from its skin, along the page (render/mountPages.ts), and the page's own ways in the world are found from the pixels.
 */

import { MOUNT_LEAN, MOUNT_MIRROR, PLAYER_LIGHT } from '../../data/fxTuning';
import { FIGURE_GRAIN, FINE_PEOPLE, FINE_SLOPE, GRAIN, GRAIN_SLOPE, WOOL } from '../../data/filmMatter';
import { COAT_SEAM } from './coatSeam';

const N = (v: number): string => v.toFixed(4);

/** The vertex stage: the bind's own axes, as his bones have them here. */
export const PLAYER_SHADE_VERT = /* glsl */ `
#ifdef FIGURE_FORM
varying vec3 vFormX;
varying vec3 vFormY;
#endif
`;

/** After \`skinBlend\` (shaders/figureSkin.ts), which leaves its turn in \`skinnedTurn\`. */
export const PLAYER_SHADE_PLACE = /* glsl */ `
#ifdef FIGURE_FORM
  vFormX = mat3(modelMatrix) * skinTurn(skinnedTurn, vec3(1.0, 0.0, 0.0) + cross(looseLeans, vec3(1.0, 0.0, 0.0))); // (and the cloth's own lean: shaders/looseCoat.ts)
  vFormY = mat3(modelMatrix) * skinTurn(skinnedTurn, vec3(0.0, 1.0, 0.0) + cross(looseLeans, vec3(0.0, 1.0, 0.0)));
#endif
`;

export const PLAYER_SHADE_FRAG = /* glsl */ `
#if defined(FILM) && defined(FITTED_FIGURE)
// A painted body as a film's lens comes close to it (2026-12-25): its page has a few dozen colours, and a cheek goes from light to dark by four of them. Each place takes the
// mean of what lies about it that is within a step or so of its own colour, so that the steps are lost and the eyes, the seams and the edges of things are not.
#ifdef FIGURE_FINE
// ...or, where their page has been made finer (2026-12-27; tools/film/originals.py), it is that: what it differs by from their page, which may have been painted anew since, is laid on it.
#ifdef FIGURE_FORM
#define uFine uMap5
#else
#define uFine uMap2
#endif
vec3 filmPaint(vec2 uv, vec2 gx, vec2 gy) {
  vec4 page = textureGrad(uMap, uv, gx, gy);
#ifdef FIGURE_WOOL
  float laid = page.a; // (a coat of a wool of its own has nothing painted on it any more)
#else
  const float laid = 1.0;
#endif
  return max(page.rgb + (textureGrad(uFine, uv, gx, gy).rgb - ${N(128 / 255)}) * laid, 0.0);
}
#else
vec3 filmPaint(vec2 uv, vec2 gx, vec2 gy) {
  vec3 own = textureGrad(uMap, uv, gx, gy).rgb;
  vec2 texel = 1.0 / vec2(textureSize(uMap, 0));
  vec4 sum = vec4(own, 1.0);
  for (int i = 0; i < 16; i++) {
    float a = float(i) * 2.399963;
    vec3 c = textureGrad(uMap, uv + vec2(cos(a), sin(a)) * texel * 5.0 * sqrt((float(i) + 0.5) / 16.0), gx, gy).rgb;
    sum += vec4(c, 1.0) * smoothstep(0.27, 0.11, distance(c, own));
  }
  return mix(sum.rgb / sum.a, own, 0.5); // (and half of the brush is left: skin with none of it is wax)
}
#endif
#endif
#ifdef FIGURE_LIT
#define TINT_GIVEN
#ifdef FILM
#define PLAYER_LAMPS ${N(PLAYER_LIGHT.filmed[0])}, ${N(PLAYER_LIGHT.filmed[1])}
#else
#define PLAYER_LAMPS ${N(PLAYER_LIGHT.lamps[0])}, ${N(PLAYER_LIGHT.lamps[1])}
#endif
#define PLAYER_SHOULDER ${N(PLAYER_LIGHT.shoulder)}
#define PLAYER_BOUNCE ${N(PLAYER_LIGHT.bounce)}
#define PLAYER_POWER ${N(PLAYER_LIGHT.power[0])}, ${N(PLAYER_LIGHT.power[1])}
#define PLAYER_GLOSS ${N(PLAYER_LIGHT.gloss)}
#define PLAYER_METAL ${N(PLAYER_LIGHT.metal[0])}, ${N(PLAYER_LIGHT.metal[1])}
#define PLAYER_GLINT ${N(PLAYER_LIGHT.glint)}
#ifdef FIGURE_GRAIN
#define GRAIN_SKIN ${N(1 / GRAIN.skin.metres)}
#define GRAIN_SKIN_LAID ${N(FIGURE_GRAIN.skin[0] * GRAIN_SLOPE)}
#define GRAIN_SKIN_TONE ${N(FIGURE_GRAIN.skin[1])}
#define GRAIN_CLOTH ${N(1 / GRAIN.twill.metres)}
#define GRAIN_CLOTH_LAID ${N(FIGURE_GRAIN.cloth[0] * GRAIN_SLOPE)}
#define GRAIN_CLOTH_TONE ${N(FIGURE_GRAIN.cloth[1])}
#endif
vec3 vLight;
vec3 vMoon;
vec3 vGlow; // (found at the pixel: gouraud, in lit())
uniform vec3 uFlamePos; // his lantern's flame, where it swings (the light it throws on the land comes from ahead of him: uLanternPos, render/lantern.ts)
#ifdef FIGURE_FORM
varying vec3 vFormX;
varying vec3 vFormY;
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
  vec4 form = textureGrad(uForm, uv, gx, gy);
  vec3 way = form.xyz * 2.0 - 1.0;
#ifdef FORM_MIRRORED
  way.x = -way.x; // (a left hand is the right one in a mirror: render/film/filmHands.ts)
#endif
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

#ifdef FILM
vec3 reliefGradient(vec3 n, vec2 gx, vec2 gy, vec3 dpx, vec3 dpy, vec2 s); // (shaders/relief.ts)
#endif
#ifdef FIGURE_FINE
// How a skin and what grows on it lie, by the light and dark of the finer page: what is darker than what lies about it lies deeper. (The investigator has a page of his forms.)
vec3 figureFine(vec3 n, vec2 uv, vec2 gx, vec2 gy, vec3 dpx, vec3 dpy) {
#ifdef FIGURE_FORM
  return n;
#else
  const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
  vec2 by = 1.25 / vec2(textureSize(uFine, 0));
  vec2 slope = vec2(
    dot(textureGrad(uFine, uv + vec2(by.x, 0.0), gx, gy).rgb - textureGrad(uFine, uv - vec2(by.x, 0.0), gx, gy).rgb, LUM),
    dot(textureGrad(uFine, uv + vec2(0.0, by.y), gx, gy).rgb - textureGrad(uFine, uv - vec2(0.0, by.y), gx, gy).rgb, LUM)) / (2.0 * by) * ${N(FINE_PEOPLE.deep / FINE_PEOPLE.span)};
#ifdef FIGURE_WOOL
  slope *= textureGrad(uMap, uv, gx, gy).a;
#endif
  return normalize(n - reliefGradient(n, gx, gy, dpx, dpy, clamp(slope, -0.9, 0.9)));
#endif
}
#endif

#ifdef FIGURE_GRAIN
// 2026-12-26: what someone's skin and cloth are from a hand's breadth (tools/film/grain.py: uMap3 the pores of a skin, uMap4 the twill of a coat), laid on them from three sides as
// they were made. Bends \`n\` by it, and gives how much lighter or darker it is there. Hair, and what is lacquered or metal, has none.
#ifdef FIGURE_WOOL
uniform vec4 uGrain; // 2026-12-27: what a coat of a wool of its own is (render/film/woollen.ts; uMap4 its form then, uMap5 its threads' colours): its tiles to a metre, how much of its slope and of its colours is laid on, and how it shines, looked along
${COAT_SEAM}#endif
vec3 figureGrain(inout vec3 n, vec4 painted, inout vec2 gloss, vec3 dpx, vec3 dpy) {
  vec3 bx = dFdx(vBind), by = dFdy(vBind);
  vec3 side = pow(abs(normalize(cross(bx, by) + 1e-9)), vec3(5.0));
  side /= side.x + side.y + side.z;
  float most = max(painted.r, 0.01);
  float drawn = (painted.r - painted.b) / most;
  float flesh = smoothstep(0.1, 0.2, drawn) * smoothstep(0.62, 0.5, drawn) * smoothstep(0.3, 0.42, painted.r) * smoothstep(0.52, 0.62, painted.g / most);
#ifdef FIGURE_WOOL
  float cloth = 1.0 - painted.a; // (its page says where it is)
  flesh *= painted.a * smoothstep(1.44, 1.48, vBind.y);
  float past = 1.0 - abs(dot(n, normalize(cameraPosition - vWorld)));
  gloss = mix(gloss, vec2(mix(${N(WOOL.gloss[0])}, uGrain.w, past), ${N(WOOL.gloss[1])}), cloth);
  float slopes = uGrain.y * mix(1.0, ${N(WOOL.far[2])}, smoothstep(${N(WOOL.far[0])}, ${N(WOOL.far[1])}, sqrt(max(dot(bx, bx), dot(by, by))))); // (threads as fine as the pixels only glitter)
#else
  float cloth = (1.0 - flesh) * smoothstep(1.52, 1.48, vBind.y) * (1.0 - smoothstep(0.42, 0.58, gloss.x));
  flesh *= smoothstep(1.44, 1.48, vBind.y);
#endif
  if (flesh + cloth < 0.01) return vec3(1.0);
  vec3 bent = vec3(0.0), tone = vec3(0.0);
  for (int k = 0; k < 3; k++) {
    if (side[k] < 0.03) continue;
    vec2 at = k == 0 ? vBind.zy : k == 1 ? vBind.xz : vBind.xy;
    vec2 ax = k == 0 ? bx.zy : k == 1 ? bx.xz : bx.xy, ay = k == 0 ? by.zy : k == 1 ? by.xz : by.xy;
    vec3 g = (textureGrad(uMap3, at * GRAIN_SKIN, ax * GRAIN_SKIN, ay * GRAIN_SKIN).rgb * 2.0 - 1.004) * vec3(vec2(GRAIN_SKIN_LAID), GRAIN_SKIN_TONE) * flesh;
#ifdef FIGURE_WOOL
    g.xy += (textureGrad(uMap4, at * uGrain.x, ax * uGrain.x, ay * uGrain.x).xy * 2.0 - 1.004) * ${N(FINE_SLOPE)} * slopes * cloth;
    tone += side[k] * (textureGrad(uMap5, at * uGrain.x, ax * uGrain.x, ay * uGrain.x).rgb * ${N(1 / WOOL.mean)} - 1.0) * uGrain.z * cloth;
#else
    g += (textureGrad(uMap4, at * GRAIN_CLOTH, ax * GRAIN_CLOTH, ay * GRAIN_CLOTH).rgb * 2.0 - 1.004) * vec3(vec2(GRAIN_CLOTH_LAID), GRAIN_CLOTH_TONE) * cloth;
#endif
    bent += side[k] * reliefGradient(n, ax, ay, dpx, dpy, g.xy);
    tone += side[k] * g.z;
  }
#ifdef FIGURE_WOOL
  vec3 cut = coatSeam(bx, by); // (and how the coat is cut: shaders/coatSeam.ts)
  bent += reliefGradient(n, bx.xy, by.xy, dpx, dpy, cut.xy) * cloth;
  tone += cut.z * cloth;
  tone += ${N(WOOL.nap)} * past * past * past * cloth; // (its nap, looked along)
#endif
  n = normalize(n - bent);
  return max(1.0 + tone, 0.0);
}
#endif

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
#if defined(FIGURE_FORM) || defined(MOUNT_FORM)
  return tex;
#else
  return mix(tex, vec3(0.5), smoothstep(${N(PLAYER_LIGHT.plain[0])}, ${N(PLAYER_LIGHT.plain[1])}, vSplat));
#endif
}
#endif
`;
