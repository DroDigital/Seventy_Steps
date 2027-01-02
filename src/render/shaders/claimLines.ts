/**
 * How the lines of the thing in the night sky are drawn (docs/OUTSIDENESS.md 4; its body: render/claimBody.ts). Each piece between two nodes is a strip that
 * faces whoever looks, as wide as the line is there and true to a part of a pixel: a far line is a hair of light and a near one a dark, wet body with the light of
 * the point along its edge, something running in it, and gold dust in its skin. About the great ones lies a veil, which is light alone. And every line's tip is
 * a star: the same small point as the sky's own, and the brighter the straighter the line looks at him.
 *
 * All of it goes into one picture of light (rgb) and of what it hides (a), which the night's shader lays between its stars and its clouds (shaders/sky.ts).
 * A strip's corner: `corner.x` 0 at this node and 1 at the next, `corner.y` -1 to 1 across.
 */

/** What all of them are told. */
const TOLD = /* glsl */ `
uniform mat4 uBody; // from the body's axes to the lens
uniform vec2 uLens; // pixels to a unit at a unit's distance, and how near the lens anything is still drawn
uniform vec2 uHalf; // half the picture, in pixels
uniform vec3 uFarHue; // the light of a far line...
uniform vec3 uRimHue; // ...of a near one's edge...
uniform vec3 uVeinHue; // ...of what runs in it...
uniform vec3 uVeilHue; // ...and of the veil
uniform vec4 uHow; // how bright the lines are, how much of what is behind them they hide, how strong the veil is, how bright the tips
uniform vec4 uBeat; // where the current is in its course, where the heart is in its beat (0..1), how strong either is
`;

const NOISE = /* glsl */ `
float lineHash(vec2 p) {
  p = fract(p * vec2(0.3183099, 0.3678794) + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * (p.x + p.y));
}
float lineNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lineHash(i), lineHash(i + vec2(1.0, 0.0)), f.x), mix(lineHash(i + vec2(0.0, 1.0)), lineHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

/** `uWide`: how many times its own breadth a strip is drawn (the veil), or 0 for the line itself. */
export const CLAIM_LINES_VERT = /* glsl */ `
attribute vec2 corner;
attribute vec4 aPlace;
attribute vec4 aWay;
attribute vec4 aKind;
attribute vec4 bPlace;
attribute vec4 bWay;
attribute vec4 bKind;
uniform mat4 projectionMatrix;
${TOLD}
uniform float uWide;
varying vec4 vAt; // across (pixels), half its breadth (pixels), how far along its line, how far from its tip
varying vec4 vWhat; // its level, its line's own number, how far off, how far its line has opened
varying vec2 vLit; // which way across it the point lies, and how much of it is seen end-on
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (bKind.x <= aKind.x || (uWide > 0.0 && aKind.y > 1.5)) return; // the next node is another line's
  vec3 a = (uBody * vec4(aPlace.xyz, 1.0)).xyz;
  vec3 b = (uBody * vec4(bPlace.xyz, 1.0)).xyz;
  float near = -uLens.y;
  if (a.z > near && b.z > near) return;
  float from = corner.x;
  if (a.z > near) from = mix((near - a.z) / (b.z - a.z), 1.0, from);
  else if (b.z > near) from *= (near - a.z) / (b.z - a.z);
  vec3 v = mix(a, b, from);
  vec3 way = mat3(uBody) * mix(aWay.xyz, bWay.xyz, from);
  float unit = length(uBody[0].xyz);
  way /= max(length(way), 1e-5);
  vec3 to = normalize(v);
  vec3 across = cross(way, to);
  float end = length(across); // 0: it looks at him
  across = end > 1e-3 ? across / end : vec3(1.0, 0.0, 0.0);
  float r = mix(aPlace.w, bPlace.w, from) * unit;
  float px = uLens.x * r / -v.z;
  float half_ = uWide > 0.0 ? px * uWide + 2.0 : max(px, 0.35) + 0.8;
  vec3 at = v + across * corner.y * half_ / uLens.x * -v.z;
  gl_Position = projectionMatrix * vec4(at, 1.0);
  vAt = vec4(corner.y * half_, px, mix(aKind.x, bKind.x, from), mix(aKind.w, bKind.w, from));
  vWhat = vec4(aKind.y, aKind.z, length(v) / unit, aWay.w);
  vec3 point = (uBody * vec4(0.0, 0.0, 100.0, 1.0)).xyz;
  vLit = vec2(dot(across, normalize(point - v)), 1.0 - end);
}
`;

export const CLAIM_LINES_FRAG = /* glsl */ `
${TOLD}
varying vec4 vAt;
varying vec4 vWhat;
varying vec2 vLit;
${NOISE}
void main() {
  float x = vAt.x, px = vAt.y;
  float there = clamp(min(x + 0.5, px) - max(x - 0.5, -px), 0.0, 1.0); // the share of this pixel it covers
  if (there <= 0.002) discard;
  float body = smoothstep(0.9, 3.2, px); // 0: a hair; 1: one sees that it is a body
  float q = clamp(x / max(px, 0.5), -1.0, 1.0);
  float far = exp(-max(vWhat.z - 30.0, 0.0) / 95.0);
  float run = 0.5 + 0.5 * sin(6.2832 * (vAt.w * 0.045 + uBeat.x) + vWhat.y * 31.0);
  run = run * run;
  float beat = exp(-7.0 * fract(uBeat.y - vAt.w * 0.004 - vWhat.y * 0.04)) * uBeat.w;
  float breaks = 0.45 + 0.75 * lineNoise(vec2(vAt.w * 0.55, vWhat.y * 97.0)); // it is not drawn with one pressure
  float tip = exp(-vAt.w * 0.35);
  // a hair of light
  vec3 hair = uFarHue * (0.3 + 0.5 * run * uBeat.z + 0.9 * tip + 0.9 * beat) * breaks * mix(0.35, 1.0, far);
  // a body: dark, lit along the edge that the point is on, something running in it, dust in its skin
  float round_ = sqrt(max(1.0 - q * q, 0.0));
  float edge = pow(1.0 - round_, 2.2);
  float toward = 0.25 + 0.75 * smoothstep(-0.2, 0.9, q * sign(vLit.x) * min(1.0, abs(vLit.x) * 1.6));
  float vein = exp(-pow((q - 0.35 * (lineNoise(vec2(vAt.w * 0.35, vWhat.y * 55.0)) - 0.5)) * 4.2, 2.0));
  float skin = lineNoise(vec2(vAt.w * 2.2, q * 3.0 + vWhat.y * 40.0));
  float dust = step(0.93, lineHash(floor(vec2(vAt.w * 9.0, q * px * 0.7)) + vWhat.y)) * (0.4 + 0.6 * run);
  vec3 thick = uRimHue * edge * toward * (0.55 + 0.9 * skin) * 1.25 + uVeinHue * vein * (0.10 + 0.5 * run * uBeat.z + 1.3 * beat) + uFarHue * dust * 0.5 * round_ + uVeilHue * 0.10 * skin;
  vec3 light = mix(hair, thick * mix(0.5, 1.0, far), body) * uHow.x;
  float hides = mix(0.25, 0.94, body) * uHow.y * mix(0.5, 1.0, far);
  gl_FragColor = vec4(light * there, hides * there);
}
`;

export const CLAIM_VEIL_FRAG = /* glsl */ `
${TOLD}
varying vec4 vAt;
varying vec4 vWhat;
varying vec2 vLit;
uniform float uWide;
${NOISE}
void main() {
  float q = vAt.x / (vAt.y * uWide + 2.0);
  float soft = exp(-q * q * 4.5) - 0.0111;
  float smoke = lineNoise(vec2(vAt.w * 0.11 - uBeat.x * 0.6, q * 1.7 + vWhat.y * 23.0)) * 0.6 + lineNoise(vec2(vAt.w * 0.31 - uBeat.x, q * 4.1 - vWhat.y * 23.0)) * 0.4;
  float ends = smoothstep(0.0, 0.18, vAt.z) * (1.0 - smoothstep(0.55, 1.0, vAt.z));
  float light = max(soft, 0.0) * smoothstep(0.25, 0.85, smoke) * ends * exp(-max(vWhat.z - 30.0, 0.0) / 120.0);
  if (light <= 0.001) discard;
  gl_FragColor = vec4(uVeilHue * light * uHow.z, 0.0);
}
`;

/** A line's tip: `corner` -1 to 1 both ways. */
export const CLAIM_TIPS_VERT = /* glsl */ `
attribute vec2 corner;
attribute vec4 aTip; // where, and how far its line has turned to him
attribute vec4 aOwn; // its number, its level, how thick its line is, when it stirs
${TOLD}
varying vec2 vOff; // pixels from its middle
varying vec3 vStar;
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vec3 v = (uBody * vec4(aTip.xyz, 1.0)).xyz;
  if (v.z > -uLens.y) return;
  vec2 at = floor(v.xy / -v.z * uLens.x) + 0.5; // on a pixel, as the sky's own are
  vOff = corner * 5.0;
  gl_Position = vec4((at + vOff) / uHalf, 0.0, 1.0);
  vStar = vec3(aTip.w, aOwn.x, exp(-max(length(v) / length(uBody[0].xyz) - 40.0, 0.0) / 140.0));
}
`;

export const CLAIM_TIPS_FRAG = /* glsl */ `
${TOLD}
uniform vec3 uStarHue; // a star's own colour
varying vec2 vOff;
varying vec3 vStar;
void main() {
  float r = dot(vOff, vOff);
  float own = 0.35 + 0.65 * fract(vStar.y * 7.31);
  float core = r < (own > 0.72 ? 1.3 : 0.6) ? 1.0 : 0.0; // one pixel, or five for a great one
  float glow = exp(-r * 0.42) * 0.22;
  float looks = vStar.x * vStar.x;
  vec3 hue = mix(uFarHue * (0.45 + 0.4 * vStar.z), uStarHue, looks);
  float light = (core + glow * (0.25 + 1.2 * looks)) * own * mix(0.5, 1.15, looks) * uHow.w;
  if (light <= 0.002) discard;
  gl_FragColor = vec4(hue * light, core * 0.5);
}
`;

/** The point they all leave. */
export const CLAIM_POINT_FRAG = /* glsl */ `
${TOLD}
uniform vec4 uPoint; // its light, how wide its glow is (pixels), and how much of it there is
varying vec2 vOff;
void main() {
  float r = length(vOff) * 8.0;
  float light = (r < 1.3 ? 1.6 : 0.0) + 0.55 * exp(-r / max(uPoint.w * 0.16, 0.5)) + 0.16 * exp(-r / max(uPoint.w, 0.5));
  gl_FragColor = vec4(uPoint.rgb * light, r < 1.3 ? 1.0 : 0.0);
}
`;
