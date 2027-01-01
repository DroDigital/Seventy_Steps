/**
 * One of the throng (2027-01-01; render/wonders/throng.ts; its form is throngForm.ts's): a cloak and a cowl with nobody seen in it, and a lantern. It does not walk. What carries it goes up it in a
 * slow wave from the hem to the hood, as through a thing that crawls ("things have learnt to walk that ought to crawl": The Festival), and the cloth hangs, trails and swings out of a turn
 * after it. The lantern swings by itself, and lights the cloak of whoever bears it. At the foot there is only mist. When somebody comes near it goes into the mist altogether, in wisps, by
 * the picture's own dither. Render only.
 */

import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

/** Which of its parts a vertex is of (`aPart.x`). */
export const THRONG_PART = { cloak: 0, sleeve: 1, iron: 2, pane: 3 } as const;

export const THRONG_VERT = /* glsl */ `
attribute vec4 aPart; // which part of it, how far along that (0..1), how deep in a fold or a hollow (1: in the open), a chance
attribute vec4 aAt; // where it stands, and how tall it is, metres
attribute vec4 aWay; // which way it goes (the sine, the cosine), how it is turning (radians a second), the wave that carries it, radians
attribute vec4 aLook; // how far it has gone into the mist, how its lantern burns, a chance of its own, how far it stoops
attribute vec4 aHand; // where its hand is, in its own frame, for one a metre tall; and whether it holds a lantern
attribute vec2 aSwing; // how its lantern swings: fore and aft, and aside
attribute vec3 aCloth;
uniform float uWind;
varying vec3 vN;
varying vec4 vPart;
varying vec4 vOwn; // how far it is gone, how its lantern burns, a chance, metres over the ground
varying vec3 vLamp; // where its lantern is from here, metres
varying vec3 vCloth;
varying vec3 vObj;
${WONDER_VERT_GLSL}
// how the whole of it is bent at a height h (0 its hem, 1 the peak of its hood): aside, up, and on
vec3 bent(float h) {
  float wave = aWay.w - h * 3.1, low = 1.0 - h;
  float through = smoothstep(0.02, 0.3, h) * (1.0 - 0.45 * smoothstep(0.65, 1.0, h));
  vec3 b;
  b.x = 0.022 * sin(wave * 0.5 + 1.7) * through - aWay.z * 0.13 * low * low + 0.012 * sin(uTime * 0.5 + aLook.z * 30.0) * h;
  b.z = 0.032 * sin(wave) * through - 0.05 * low * low + aLook.w * max(h - 0.45, 0.0) * max(h - 0.45, 0.0) * 1.5;
  b.y = 0.01 * sin(wave + 1.1) * h - aLook.w * max(h - 0.45, 0.0) * 0.34;
  return b;
}
mat2 turned(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
void main() {
  vec3 p = position, n = normal;
  float kind = aPart.x;
  vec3 hand = aHand.xyz + bent(aHand.y) + vec3(0.0, 0.008 * sin(aWay.w - 1.4), 0.0);
  vec3 flame = vec3(0.0, -0.135, 0.0);
  flame.yz = turned(aSwing.x) * flame.yz;
  flame.xy = turned(aSwing.y) * flame.xy;
  if (kind < 0.5) {
    float h = clamp(p.y, 0.0, 1.0), low = 1.0 - h, a = atan(p.x, p.z);
    float swell = 0.055 * sin(aWay.w - h * 3.1 + 1.3) * smoothstep(0.06, 0.3, h) * (1.0 - smoothstep(0.55, 0.78, h));
    float cloth = low * low * (0.05 * sin(a * 3.0 + uTime * 1.3 + aLook.z * 40.0 - h * 5.0) + 0.028 * uWind * sin(a * 5.0 - uTime * 2.1 + aLook.z * 17.0 - h * 9.0));
    p.xz *= 1.0 + swell + cloth;
    n.xz += vec2(p.z, -p.x) * low * low * 0.9 * cos(a * 3.0 + uTime * 1.3 + aLook.z * 40.0 - h * 5.0);
    p += bent(h);
  } else if (kind < 1.5) { // its sleeve: from the shoulder down and out to its hand, hanging a little between
    float t = aPart.y;
    vec3 from = vec3(0.115 * sign(aHand.x), 0.665, 0.03) + bent(0.68);
    p = mix(from, hand, t) + vec3(0.0, -0.05 * sin(t * 3.1416), 0.0) + p * vec3(sign(aHand.x), 1.0, 1.0);
    p.x += 0.006 * sin(uTime * 1.9 + aLook.z * 20.0) * t;
    p *= step(0.5, aHand.w); // (who bears none keeps their hands in their cloak)
  } else {
    p.yz = turned(aSwing.x) * p.yz;
    n.yz = turned(aSwing.x) * n.yz;
    p.xy = turned(aSwing.y) * p.xy;
    n.xy = turned(aSwing.y) * n.xy;
    p = (p + hand) * step(0.5, aHand.w);
  }
  float gone = aLook.x;
  p.xz *= 1.0 + gone * (0.16 + 0.22 * sin(position.y * 9.0 + aLook.z * 50.0 + uTime * 0.7));
  p.y += gone * 0.06 * sin(position.x * 20.0 + aLook.z * 30.0);
  mat3 turn = mat3(aWay.y, 0.0, -aWay.x, 0.0, 1.0, 0.0, aWay.x, 0.0, aWay.y);
  vN = turn * n;
  vPart = aPart;
  vOwn = vec4(gone, aLook.y, aLook.z, p.y * aAt.w);
  vCloth = aCloth;
  vObj = vec3(atan(position.x, position.z), position.y, aLook.z * 30.0);
  vLamp = turn * (hand + flame - p) * aAt.w;
  wonderLight(aAt.xyz + turn * p * aAt.w);
}
`;

export const THRONG_FRAG = /* glsl */ `
uniform vec3 uLampTint;
uniform float uTime;
uniform vec2 uLampOwn; // how strongly a lantern lights who bears it, and how bright its horn is
varying vec3 vN;
varying vec4 vPart;
varying vec4 vOwn;
varying vec3 vLamp;
varying vec3 vCloth;
varying vec3 vObj;
${WONDER_FRAG_GLSL}
void main() {
  float kind = vPart.x;
  bool worn = kind < 1.5;
  float wisp = vnoise(vec2(vObj.x * 2.2 + vObj.z, vObj.y * 6.0 - uTime * 0.35)) * 0.7 + 0.3 * vnoise(vec2(vObj.x * 5.0 - vObj.z, vObj.y * 15.0 - uTime * 0.6));
  float foot = smoothstep(0.02, 0.34, vOwn.w + 0.3 * (wisp - 0.5)); // (it has none: there is mist)
  float show = (worn ? foot : 1.0) * (1.0 - smoothstep(wisp * 0.62, wisp * 0.62 + 0.38, vOwn.x));
  if (show < 0.999 && bayer4(gl_FragCoord.xy) >= show) discard;
  vec3 eye = normalize(uCamPos - vWorld), N = normalize(vN);
  if (dot(N, eye) < 0.0) N = -N;
  float open = vPart.z;
  vec3 skin = kind < 1.5 ? vCloth * (0.72 + 0.42 * vnoise(vec2(vObj.x * 9.0 + vObj.z, vObj.y * 5.0))) * open * open : vec3(0.1, 0.09, 0.085);
  float d = length(vLamp);
  float falls = vOwn.y * uLampOwn.x * (0.18 + 0.82 * max(dot(N, vLamp / max(d, 1e-3)), 0.0)) / (1.0 + 7.0 * d * d);
  vec3 own = mix(skin, vec3(dot(skin, vec3(0.33))), 0.6) * mix(uLampTint, vec3(1.0), 0.16) * falls; // (by its light all cloth is much of a colour)
  if (kind > 2.5) own = uLampTint * (0.35 + 0.65 * vPart.y) * vOwn.y * uLampOwn.y + vec3(0.03, 0.022, 0.014);
  vec4 c = wonderShade(skin, N, worn ? 0.12 : 0.0, own);
  c.rgb = mix(c.rgb, uFogColor * 0.9, worn ? 0.55 * (1.0 - foot) + 0.5 * vOwn.x * foot : 0.0);
  gl_FragColor = vec4(c.rgb, 0.75);
}
`;

/** The church's door while they go in: it stands open on the dark, and what light there is in there is theirs, going away down the aisle. Its leaf swings in from the one side. */
export const PORCH_VERT = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
export const PORCH_FRAG = /* glsl */ `
uniform float uOpen; // 0 shut, 1 open
uniform float uLit; // how lately a lantern has gone in
uniform vec3 uLampTint;
uniform float uTime;
varying vec2 vAt;
void main() {
  if (vAt.x > uOpen * uOpen * (3.0 - 2.0 * uOpen)) discard;
  float deep = exp(-pow(length((vAt - vec2(0.52, 0.42)) * vec2(1.5, 2.4)), 2.0) * 5.0);
  float flick = 0.85 + 0.15 * sin(uTime * 5.3) * sin(uTime * 2.1);
  gl_FragColor = vec4(vec3(0.012, 0.011, 0.014) + uLampTint * 0.3 * deep * uLit * flick, 0.75);
}
`;
