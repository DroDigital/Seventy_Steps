/**
 * A lamp-flower (2026-12-31; docs/SKIES.md, Part II; render/wonders/lampFlowers.ts): a bent stalk, blades at its foot, two rings of petals about a crown of threads, and a small lamp of old
 * gold in the middle. How far it is open bends every petal along its whole length: shut they arch over the lamp and close at their tips, a lantern of paper with a dim light in it; open they
 * lie out flat with their tips turned up. The outer ring goes first, and no two petals quite together. The head leans over to whoever it is opened for. The wind has it by the stalk.
 */

import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const FLOWER_PART = { stalk: 0, blade: 1, petal: 2, lamp: 3, thread: 4 } as const;

/** What the stalk does and how far a petal is open: of the whole flower made in code, and of the sculpt's head upon that stalk. Needs aAt, aWay, aTint and the wind. */
const STALK_GLSL = /* glsl */ `
const float TAU = 6.28318530718;
float seedOf() { return aTint.y; }
/** Where the stalk has got to at u of its height, about its foot. */
vec3 stalkAt(float u) {
  float w = uTime * (0.9 + 0.4 * seedOf()) + seedOf() * 40.0 + dot(aAt.xz, vec2(0.21, 0.17));
  float gust = uWind * (0.05 + 0.045 * sin(w) + 0.02 * sin(w * 2.7));
  vec2 bend = uWindDir * gust + vec2(sin(seedOf() * 50.0), cos(seedOf() * 50.0)) * 0.13 + aWay.zw * 0.22;
  return vec3(bend.x * u * u, u * (1.0 - 0.3 * dot(bend, bend) * u), bend.y * u * u);
}
mat3 headWay() {
  vec3 up = normalize(stalkAt(1.0) - stalkAt(0.93) + vec3(aWay.z, 0.0, aWay.w) * 0.09);
  vec3 x = normalize(cross(vec3(sin(aWay.x), 0.0, cos(aWay.x)), up));
  return mat3(x, up, cross(x, up));
}
float openOf(float ring, float chance) { return smoothstep(0.0, 1.0, clamp(aWay.y * 1.45 - 0.28 * ring - 0.17 * chance, 0.0, 1.0)); }
`;

export const LAMP_FLOWER_VERT = /* glsl */ `
attribute vec4 aPart; // which part, how far along it (0..1), across it (-1..1) or round it, which of its kind
attribute vec4 aMore; // round the flower (turns), its length, its breadth, a chance of its own
attribute vec4 aAt; // where it stands, and its size
attribute vec4 aWay; // which way it is turned, how far open, and how its head leans (x, z)
attribute vec4 aTint; // its three colours' row, a chance of its own, how brightly its lamp burns, how much of it has come up out of the ground
uniform vec2 uWindDir;
uniform float uWind;
uniform vec3 uTints[9];
varying vec3 vN;
varying vec4 vPart;
varying vec3 vFoot;
varying vec3 vTip;
varying vec3 vLamp;
varying vec2 vGlow; // how brightly its lamp burns, how far this petal is open
${WONDER_VERT_GLSL}
${STALK_GLSL}
/** A petal at s of its length and v across, about the middle of the flower. */
vec3 petalAt(float s, float v) {
  float ring = aPart.w, o = openOf(ring, aMore.w);
  float a = mix(mix(0.92, 0.62, ring), mix(1.75, 1.2, ring), o), b = mix(mix(-1.85, -1.3, ring), mix(-1.02, -0.95, ring), o); // which way it goes up from its foot (from the crown), and how it bends along its length
  a += 0.05 * sin(uTime * 0.7 + aMore.w * 30.0) * o;
  float L = aMore.y;
  vec2 q = vec2(cos(a) - cos(a + b * s), sin(a + b * s) - sin(a)) / b * L;
  float at = a + b * s;
  float wide = aMore.z * pow(max(s, 0.0), 0.55) * pow(max(1.0 - s, 0.0), 0.62) * 1.7 * mix(0.82, 1.0, o);
  float cup = v * v * wide * mix(0.55, 0.22, o) - 0.02 * L * (1.0 - v * v) * s; // hollow along its middle
  q += vec2(-cos(at), sin(at)) * cup;
  float phi = aMore.x * TAU;
  vec3 out_ = vec3(cos(phi), 0.0, sin(phi)), side = vec3(-out_.z, 0.0, out_.x);
  return out_ * (0.022 + q.x) + vec3(0.0, q.y, 0.0) + side * v * wide;
}
void main() {
  float kind = aPart.x, s = aPart.y, v = aPart.z, size = aAt.w;
  float high = size * aTint.w;
  vec3 p, n;
  mat3 m = headWay();
  vPart = aPart;
  if (kind < 0.5) {
    vec3 a = stalkAt(s), d = normalize(stalkAt(s + 0.02) - a), x = normalize(cross(d, vec3(0.3, 0.1, 0.95))), y = cross(d, x);
    n = x * cos(v * TAU) + y * sin(v * TAU);
    p = a * high + n * high * mix(0.017, 0.0085, s) * (1.0 + 0.9 * smoothstep(0.94, 1.0, s));
  } else if (kind < 1.5) { // a blade from its foot: up, and over
    float phi = aMore.x * TAU, L = aMore.y, sway = 0.04 * uWind * sin(uTime * 1.3 + aMore.w * 20.0 + seedOf() * 30.0);
    vec3 out_ = vec3(cos(phi), 0.0, sin(phi)), side = vec3(-out_.z, 0.0, out_.x);
    float wide = aMore.z * pow(max(1.0 - s, 0.0), 0.7) * (0.35 + 0.65 * smoothstep(0.0, 0.35, s));
    vec2 c = vec2(s * 0.55 + s * s * 0.3, s * 1.1 - s * s * (0.72 + sway)) * L;
    vec2 t = normalize(vec2(0.55 + 0.6 * s, 1.1 - 1.44 * s));
    p = (out_ * c.x + vec3(0.0, c.y, 0.0) + side * v * wide + (vec3(0.0, t.x, 0.0) - out_ * t.y) * v * v * wide * 0.5) * high;
    n = normalize(vec3(0.0, t.x, 0.0) - out_ * t.y - side * v * 0.8);
  } else {
    vec3 top = stalkAt(1.0) * high;
    if (kind < 2.5) {
      vec3 a = petalAt(s, v), d1 = petalAt(s + 0.02, v) - a, d2 = petalAt(s, v + 0.1) - a;
      p = top + m * a * size;
      n = m * normalize(cross(d2, d1) + vec3(0.0, 1e-6, 0.0));
    } else if (kind < 3.5) { // the lamp
      float a = s * 3.14159, r = 0.055 * sin(a);
      vec3 b = vec3(cos(v * TAU) * r, 0.062 - 0.05 * cos(a), sin(v * TAU) * r);
      p = top + m * b * size;
      n = m * normalize(b - vec3(0.0, 0.062, 0.0));
    } else { // the threads about it, each with a grain at its tip
      float phi = aMore.x * TAU, o = openOf(0.6, aMore.w), a = mix(0.3, 0.95, o);
      vec3 out_ = vec3(cos(phi), 0.0, sin(phi)), side = vec3(-out_.z, 0.0, out_.x);
      float L = aMore.y * mix(0.7, 1.0, o), grain = smoothstep(0.8, 0.86, s);
      vec3 c = out_ * (0.03 + sin(a) * L * s) + vec3(0.0, cos(a) * L * s + 0.02, 0.0);
      p = top + m * (c + side * v * mix(0.0035, 0.012, grain)) * size;
      n = m * vec3(0.0, 1.0, 0.0);
    }
  }
  vN = n;
  int row = int(aTint.x + 0.5) * 3;
  vFoot = uTints[row];
  vTip = uTints[row + 1];
  vLamp = uTints[row + 2];
  vGlow = vec2(aTint.z, openOf(aPart.w, aMore.w));
  wonderLight(aAt.xyz + p);
}
`;

export const LAMP_FLOWER_FRAG = /* glsl */ `
uniform float uTime;
varying vec3 vN;
varying vec4 vPart;
varying vec3 vFoot;
varying vec3 vTip;
varying vec3 vLamp;
varying vec2 vGlow;
${WONDER_FRAG_GLSL}
void main() {
  float kind = vPart.x, s = vPart.y, v = vPart.z;
  vec3 eye = normalize(uCamPos - vWorld), N = normalize(vN);
  bool within = kind > 1.5 && kind < 2.5 && dot(N, eye) > 0.0; // (a petal's inner face, on which its lamp shines)
  if (kind > 0.5 && dot(N, eye) < 0.0) N = -N;
  vec3 skin, own = vec3(0.0);
  float through = 0.0;
  if (kind < 1.5) {
    float rib = kind < 0.5 ? 1.0 : 0.75 + 0.35 * smoothstep(0.25, 0.0, abs(v)) + 0.12 * sin(v * 26.0);
    skin = mix(vec3(0.16, 0.2, 0.19), vec3(0.3, 0.4, 0.36), s) * rib;
    if (kind < 0.5) skin = mix(skin, vFoot * 0.6, smoothstep(0.7, 1.0, s));
    through = 0.5;
  } else if (kind < 2.5) {
    float w = max(fwidth(v), 0.001), many = 5.0;
    float vein = 1.0 - smoothstep(0.0, max(0.12, w * many * 1.2), abs(fract(v * many * (1.0 - 0.35 * s) + 0.5) - 0.5));
    float mid = 1.0 - smoothstep(0.03, 0.03 + max(0.05, w), abs(v));
    vein *= 1.0 - smoothstep(0.15, 0.45, w * many);
    skin = mix(vFoot, vTip, smoothstep(0.05, 0.6, s)) * 0.72 * (1.0 - 0.3 * vein * (1.0 - 0.4 * s)) * (1.0 + 0.1 * mid);
    through = 0.8;
    // the lamp's light on it, or through it: shut, the whole bud glows, brightest low down; open, it lies on the inner faces and dies toward the tips
    float shut = exp(-pow((s - 0.32) * 2.6, 2.0)) * (1.0 - 0.35 * vein) * 0.55;
    float open_ = exp(-s * s * 7.0) * (within ? 0.8 : 0.4);
    float edge = smoothstep(0.55, 1.0, abs(v)) * 0.16 * (1.0 - s);
    own = mix(vTip, vLamp, 0.55) * (mix(shut, open_, vGlow.y) + edge) * vGlow.x;
  } else if (kind < 3.5) {
    float f = max(dot(N, eye), 0.0);
    skin = vLamp * 0.5;
    own = mix(vLamp, vec3(1.0, 0.97, 0.9), 0.65 * f * f) * (0.45 + 0.9 * f) * vGlow.x * 1.15;
  } else {
    skin = vec3(0.6, 0.5, 0.3);
    own = vLamp * (0.25 + 0.75 * smoothstep(0.78, 0.86, s)) * vGlow.x * 0.85;
  }
  gl_FragColor = wonderShade(skin, N, through, own);
}
`;

export const PETALS_MOST = 12;

/**
 * The sculpt's head on that stalk (2027-01-01; tools/wonders/bake.py): each petal comes laid out flat (x along its own middle line from its foot, y over it, z across), and is bent along that line:
 * open, as it was sculpted; shut, up and over the lamp, and folded round it as the petals of a bud are. Its skin is the sculpt's own picture.
 */
export const LAMP_BLOOM_VERT = /* glsl */ `
attribute float aAo;
attribute vec4 aOwn; // how far along its petal, how much of the lamp it is
attribute float aPart; // which petal (0: the lamp and its threads)
attribute vec4 aAt;
attribute vec4 aWay;
attribute vec4 aTint;
uniform vec2 uWindDir;
uniform float uWind;
uniform vec3 uTints[9];
uniform vec4 uPetals[${PETALS_MOST}]; // round the flower (turns), its length, how steeply it climbs at its foot and at its tip
uniform vec2 uFeet[${PETALS_MOST}]; // which ring it is of, how high its foot is over the lamp's middle
uniform vec4 uHead; // how large the sculpt stands, how far its lamp is over the stalk's end, how far from the middle a petal begins, how much broader it is than it was sculpted
varying vec3 vN;
varying vec2 vAt;
varying vec4 vOwn; // how far along, how much of the lamp, how open the sky is there, which face it is
varying vec3 vLamp;
varying vec2 vGlow;
${WONDER_VERT_GLSL}
${STALK_GLSL}
void main() {
  float size = aAt.w, o = 1.0;
#ifdef AFLOAT
  size *= aTint.w;
  vec3 foot = aAt.xyz, crown = normalize(vec3(aWay.z, 1.0, aWay.w)), x_ = normalize(cross(vec3(sin(aWay.x), 0.0, cos(aWay.x)), crown));
  mat3 m = mat3(x_, crown, cross(x_, crown));
#else
  vec3 foot = aAt.xyz + stalkAt(1.0) * size * aTint.w;
  mat3 m = headWay();
#endif
  vec3 p = position, n = normal;
  if (aPart > 0.5) {
    int k = int(aPart + 0.5) - 1;
    vec4 petal = uPetals[k];
    p.z *= uHead.w;
    n = normalize(vec3(n.x, n.y, n.z / uHead.w));
    float ring = uFeet[k].x, chance = fract(aPart * 0.618034 + aTint.y * 7.3);
    o = openOf(ring, chance);
    float s = clamp(p.x / petal.y, 0.0, 1.0), stir = 0.045 * sin(uTime * 0.7 + chance * 30.0) * o;
    // from the crown: which way it goes up at its foot, and how it bends along its length
    float a = mix(mix(0.78, 0.5, ring), 1.5708 - petal.z, o) + stir, b = mix(mix(-1.72, -1.2, ring), petal.z - petal.w - 0.001, o);
    float at = a + b * s, far = p.x - s * petal.y;
    vec2 t = vec2(sin(at), cos(at)), up = vec2(-t.y, t.x);
    vec2 q = vec2(cos(a) - cos(at), sin(at) - sin(a)) / b * petal.y + t * far + up * p.y + vec2(uHead.z, uFeet[k].y);
    // shut, it is folded round what is within it
    float fold = (1.0 - o) * 0.86, r = max(q.x, 0.03), turn = petal.x * TAU + fold * clamp(p.z / r, -1.25, 1.25), z = p.z * (1.0 - fold);
    vec3 out_ = vec3(cos(turn), 0.0, sin(turn)), side = vec3(-out_.z, 0.0, out_.x);
    p = out_ * q.x + vec3(0.0, q.y, 0.0) + side * z;
    n = out_ * (t.x * n.x + up.x * n.y) + vec3(0.0, t.y * n.x + up.y * n.y, 0.0) + side * n.z;
  }
  vOwn = vec4(aOwn.xy, aAo, aPart > 0.5 ? normal.y : 0.0);
  vAt = uv;
  vN = m * n;
  vLamp = uTints[int(aTint.x + 0.5) * 3 + 2];
  vGlow = vec2(aTint.z, o);
  wonderLight(foot + m * (p * uHead.x + vec3(0.0, uHead.y, 0.0)) * size);
}
`;

export const LAMP_BLOOM_FRAG = /* glsl */ `
uniform sampler2D uPicture;
varying vec3 vN;
varying vec2 vAt;
varying vec4 vOwn;
varying vec3 vLamp;
varying vec2 vGlow;
${WONDER_FRAG_GLSL}
void main() {
  vec3 eye = normalize(uCamPos - vWorld), N = normalize(vN), skin = texture2D(uPicture, vAt).rgb;
  float s = vOwn.x, f = max(dot(N, eye), 0.0), lamp = vOwn.y, dark = mix(0.5, 1.0, vOwn.z), within = smoothstep(-0.2, 0.5, vOwn.w);
  float tone = dot(skin, vec3(0.299, 0.587, 0.114));
  // shut, the lamp comes through the whole bud, brightest low down; open, it lies on the petals' inner faces and dies toward their tips
  float low = exp(-s * s * 7.0), shut = exp(-pow((s - 0.3) * 2.4, 2.0)) * 0.6, open_ = 0.22 + low * mix(0.08, 0.5, within); // (and it stands in them to their tips, so that each keeps its own colour by night)
  vec3 own = skin * mix(vec3(0.94, 0.96, 1.0), vLamp, 0.05 + 0.6 * low) * mix(shut, open_, vGlow.y) * (0.55 + 0.75 * tone) * vGlow.x * (1.0 - lamp);
  own += mix(vLamp, vec3(1.0, 0.97, 0.9), 0.55 * f * f) * (0.3 + 1.0 * tone) * (0.5 + 0.7 * f) * vGlow.x * lamp;
  gl_FragColor = wonderShade(skin * dark, N, 0.7 * (1.0 - lamp), own);
}
`;
