/**
 * The globe about the lantern's flame (2026-12-28; docs/LANTERN.md "The body"; render/lanternBody.ts). It is seen by what it does to light: its far wall, a hollow mirror,
 * shows the flame again, small and upside down; all of it is bright with the flame it holds, the more the nearer the eye's ray passes that, so from afar it is one body of
 * light; its edges, where the eye looks along its thickness, carry a line of it; and its near wall mirrors the land, the moon and the lamps. Soot greys it under the
 * chimney, more after a flame that smoked, and rain stands on it in drops, each with the flame in it. Its far wall is drawn before the flame, its near one after.
 *
 * Laid over the picture as light is (`GLASS`, render/lanternBody.ts): what it adds is added, what it dims is dimmed, and the picture's mark is left.
 */
import { LANTERN_GLASS as G } from '../../data/lanternLook';
import { LAMPS_GLOSS_GLSL, LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './common';
import { BAYER_GLSL } from './displace';
import { LANTERN_ABOUT_GLSL, LANTERN_ABOUT_HEAD, LANTERN_HEAD } from './lanternMetal';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

const f = (n: number): string => n.toFixed(4);

/** The lantern's glass, its font's too: where it is, in the lantern's own frame and in the world. */
export const LANTERN_CLEAR_VERT = /* glsl */ `
${SPACE_GLSL}
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vAt;
varying vec3 vWorld;
varying vec3 vOwn;
varying float vFog;
flat varying vec3 vEye;
void main() {
  vAt = position;
  vOwn = normal;
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  wp.xyz = displace(wp.xyz);
  vWorld = wp.xyz;
  vec4 mv = viewMatrix * wp;
  vFog = clamp((length(mv.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = snap(projectionMatrix * mv);
}
`;

/** Under the glass the picture is marked as a person's things are, or the light in it would be shown in the realm's colours beside metal that keeps its own. */
export const LANTERN_MARK_FRAG = /* glsl */ `
varying vec3 vWorld;
uniform float uClipY;
uniform vec4 uGone; // what is past this plane is in another land (render/stepThrough.ts)
uniform float uMark;
void main() {
  if (vWorld.y < uClipY || dot(vWorld, uGone.xyz) > uGone.w) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, uMark);
}
`;

/** How near a ray passes the flame: metres; and how far up the flame (0 its foot, 1 its tip). */
export const NEAR_FLAME_GLSL = /* glsl */ `
vec2 nearFlame(vec3 o, vec3 d) {
  vec3 u = uTip - uWick, w = o - uWick;
  float a = dot(u, u), b = dot(u, d), p = dot(u, w), q = dot(d, w);
  float up = clamp((p - b * q) / max(a - b * b, 1e-7), 0.0, 1.0);
  vec3 at = uWick + u * up;
  float t = max(dot(at - o, d), 0.0);
  return vec2(length(o + d * t - at), up);
}
`;

export const LANTERN_GLOBE_FRAG = /* glsl */ `
${LANTERN_HEAD}
${LANTERN_GLSL}
${LAMPS_GLSL}
${BAYER_GLSL}
${LAMPS_GLOSS_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${NOISE_GLSL}
${LANTERN_ABOUT_HEAD}
${LANTERN_ABOUT_GLSL}
${NEAR_FLAME_GLSL}
uniform mat4 modelMatrix;
uniform vec2 uGlobe; // the heights of its foot and of its head, in the lantern's own frame
uniform float uSooty; // 0..1
uniform float uTime;
uniform float uWet;
uniform float uClipY;
uniform vec4 uGone; // what is past this plane is in another land (render/stepThrough.ts)
varying vec3 vAt;
varying vec3 vWorld;
varying vec3 vOwn;
varying float vFog;
flat varying vec3 vEye;

void main() {
  if (vWorld.y < uClipY || dot(vWorld, uGone.xyz) > uGone.w) discard;
  vec3 ray = normalize(vAt - vEye);
  vec3 n = normalize(vOwn);
  if (dot(n, ray) > 0.0) n = -n; // toward the eye, whichever wall it is
  float pixel = length(fwidth(vAt)); // metres of it a pixel holds
  float up = clamp((vAt.y - uGlobe.x) / (uGlobe.y - uGlobe.x), 0.0, 1.0);

  // Rain stands on it in drops: each leans the wall under it, and shows the flame.
  float drop = 0.0;
#ifndef FAR_WALL
  float seen = uWet * (1.0 - smoothstep(0.0012, 0.0032, pixel));
  if (seen > 0.01) {
    float round = atan(vAt.x, vAt.z);
    vec2 q = vec2(round * 0.036, vAt.y + uTime * 0.0016) * ${f(G.drops[0])};
    vec2 cell = floor(q), in2 = fract(q) - 0.5;
    float has = hash12(cell + 3.7);
    vec2 off = (vec2(hash12(cell + 11.0), hash12(cell + 23.0)) - 0.5) * 0.5;
    vec2 to = in2 - off;
    float big = 0.13 + 0.2 * has;
    float d = length(to * vec2(1.0, 0.8)) / big;
    if (d < 1.0 && has > 0.35) {
      vec3 side = normalize(vec3(n.z, 0.0, -n.x));
      n = normalize(n + (side * to.x + vec3(0.0, 1.0, 0.0) * to.y) / big * 0.9);
      drop = seen * (1.0 - d * d);
    }
  }
#endif
  float facing = max(-dot(n, ray), 0.0);
  float aslant = max(1.0 - facing, 0.0); // (a wall that faces the eye straight on may come out a hair past it, and a power of less than nothing is no number)

  // Soot: a breath of it all over, more under the chimney, in the bands a flame's draught lays it in.
  float soot = mix(${f(G.soot[0])}, ${f(G.soot[1])}, uSooty) * mix(0.08, 1.0, smoothstep(0.35, 1.0, up)) * (0.75 + 0.5 * vnoise(vec2(atan(vAt.x, vAt.z) * 5.0, vAt.y * 260.0)));
  vec3 fire = uFire;
  vec3 col = vec3(0.0);
#ifdef FAR_WALL
  vec2 again = nearFlame(vAt, reflect(ray, n)); // the flame in its hollow
  float broad = ${f(G.double[1])} + pixel * 0.5;
  col += fire * ${f(G.double[0])} * exp(-again.x * again.x / (broad * broad)) * (0.55 + 0.45 * again.y) * (1.0 - 0.6 * soot);
  float hides = soot * 0.4;
#else
  vec2 near = nearFlame(vEye, ray);
  float half2 = ${f(G.glow[1])} + pixel * 0.35;
  float held = half2 * half2 / (near.x * near.x + half2 * half2);
  col += fire * ${f(G.glow[0])} * held * (1.0 + 0.5 * soot); // it holds the light
  col += fire * ${f(G.edge[0])} * pow(aslant, ${f(G.edge[1])}) * mix(1.0, 0.55, up); // its thickness carries it to the edge
  float hazy = mix(${f(G.haze[0])}, ${f(G.haze[1])}, smoothstep(${f(G.hazes[0])}, ${f(G.hazes[1])}, pixel)); // and it is old glass, and glows all over: seen from a few steps off it is a small body of light with the flame in it
  col += fire * hazy * (0.7 + 0.3 * facing) * mix(1.0, 0.72, up) * (1.0 - 0.45 * soot);
  // What it mirrors, once from either face.
  vec3 wn = normalize(mat3(modelMatrix) * n), eye = normalize(cameraPosition - vWorld);
  vec3 back = reflect(-eye, wn);
  float mirrors = mix(${f(G.mirrors[0])}, ${f(G.mirrors[1])}, aslant * aslant * aslant * aslant);
  vec3 about = aboutIt(back, 0.12) * mirrors * 1.7;
  float moon = pow(max(dot(back, uLightDir), 0.0), 220.0) + 0.12 * pow(max(dot(back, uLightDir), 0.0), 24.0);
  vec3 streak;
  lampShades(vWorld, wn);
  lampLightGloss(vWorld, wn, wn, wn, 1.0, eye, 260.0, streak);
#ifdef FILM
  streak *= 0.3; // (2026-12-27, the review: in a film one sees the flame turned up, and a reader's lamp beside it stood in the globe as bright as a flame that was there already)
#endif
  about += (uLightColor * uMoonRound * moon * (0.6 + drop) + streak * 1.5) * ${f(G.moon)};
  col += keepWhole(about, vec3(0.0), 1.0);
  if (drop > 0.0) { // (a drop is a lens: the flame stands in it, and its rim is dark)
    vec2 lens = nearFlame(vAt, refract(ray, n, 0.75));
    col += fire * ${f(G.drops[1])} * drop * exp(-lens.x * lens.x / (0.009 * 0.009));
  }
  float hides = clamp(soot + 0.1 * pow(aslant, 3.0), 0.0, 0.9);
#endif
  float fog = vFog * uFogAmount;
  gl_FragColor = vec4(col * (1.0 - fog), hides);
}
`;
