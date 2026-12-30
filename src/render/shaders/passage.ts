/**
 * The world coming apart, and together (2026-12-28; docs/VEIL.md). Three draws over the picture as it is shown, in its own pixels: when each pixel
 * goes (`WHEN`: by how far off it is from the heart, the sky from the eye behind it outward, the dark running ahead in tendrils, lights last); what
 * still stands, with the light of the front on it (`STANDS`), clear where nothing is; and every pixel that has let go (`GRAINS`), a short line on its
 * way, in the depth it had. Together again is the same the other way round, about the lantern. render/passage.ts draws them.
 */

import { HASH, RAMP } from '../deep/water';

export const PASSAGE_VERT = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const SHARED = /* glsl */ `
precision highp int;
uniform sampler2D tPicture;
uniform highp sampler2D tDepth;
uniform vec2 uSize;   // the picture's, in its own pixels
uniform vec2 uEye;    // where the sky opens, and what has let go is drawn (its pixels)
uniform float uAt;    // seconds since it began
uniform float uLong;  // seconds the way takes
uniform float uGo;    // 1: it comes apart; -1: it comes together
uniform float uCalm;  // 1: nothing flies (reduced motion)
const float TAU = 6.28318530718;
${HASH}
float bayer(ivec2 p) { int x = p.x & 7, y = p.y & 7, v = 0; for (int i = 0; i < 3; i++) { int a = (x >> (2 - i)) & 1, b = (y >> (2 - i)) & 1; v |= ((a ^ b) << (2 * i + 1)) | (b << (2 * i)); } return (float(v) + 0.5) / 64.0; }
float luma(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
uniform float uHeat;  // seconds before it goes in which a pixel takes fire (or cools in, once it has come)
/** Seconds since a pixel that goes at \`when\` (0..1 of the way) let go; below 0: it stands. */
float gone(float when) { return uGo > 0.0 ? uAt - when * uLong : (1.0 - when) * uLong - uAt; }
`;

export const WHEN_FRAG = /* glsl */ `
${SHARED}
uniform mat4 uProjInv;
uniform mat4 uCamWorld;
uniform vec3 uHeart;  // what it closes on, in the world
uniform vec4 uOrder;  // near (m), sky, land, ink
uniform vec2 uHold;   // how much longer a light holds on; the pull
uniform float uSeed;
uniform vec4 uWho;    // where the investigator stands, and how far about there is theirs (0: they go with the rest)
uniform float uTall;  // and how high (m)
uniform vec2 uAhead;  // and how far on from there, over the ground: what carries them
uniform float uLands; // seconds in at which they are there, all at once (below 0: as all else comes)
uniform vec2 uPane;   // which way the gate looks that is walked into (0: there is none): its window, about the heart

float hash3(ivec3 p) { return h(uint(p.x) * 1597u + uint(p.y) * 51749u + uint(p.z) * 244957u + uint(uSeed)); }
float noise(vec3 p) {
  vec3 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  ivec3 c = ivec3(i);
  float a = mix(mix(hash3(c), hash3(c + ivec3(1, 0, 0)), f.x), mix(hash3(c + ivec3(0, 1, 0)), hash3(c + ivec3(1, 1, 0)), f.x), f.y);
  float b = mix(mix(hash3(c + ivec3(0, 0, 1)), hash3(c + ivec3(1, 0, 1)), f.x), mix(hash3(c + ivec3(0, 1, 1)), hash3(c + ivec3(1, 1, 1)), f.x), f.y);
  return mix(a, b, f.z);
}
float ink(vec3 p) { return noise(p) * 0.58 + noise(p * 2.13 + 7.3) * 0.28 + noise(p * 4.37 + 3.1) * 0.14; }

float tone_(ivec2 p) { p = clamp(p, ivec2(0), ivec2(uSize) - 1); return sqrt(luma(texelFetch(tPicture, p, 0).rgb)); }
/** The logarithm of how far off a depth is: a break in it is as strong near by as far off. */
float depth_(ivec2 p) { float d = texelFetch(tDepth, clamp(p, ivec2(0), ivec2(uSize) - 1), 0).r; vec4 v = uProjInv * vec4(0.0, 0.0, min(d, 0.99999) * 2.0 - 1.0, 1.0); return log(max(0.01, -v.z / v.w)); }

void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  float d = texelFetch(tDepth, px, 0).r;
  vec3 c = texelFetch(tPicture, px, 0).rgb;
  vec2 p = vec2(px) + 0.5;
  vec4 v = uProjInv * vec4(p / uSize * 2.0 - 1.0, min(d, 0.99999) * 2.0 - 1.0, 1.0);
  vec3 from = (uCamWorld * vec4(v.xyz / v.w, 1.0)).xyz - uHeart;
  float far = length(from);
  vec3 way = from / max(far, 0.001);
  bool sky = d > 0.99999 || far > 700.0;
  vec2 e = (p - uEye) / uSize.y;
  float brow = pow(abs(e.y), 0.74), lid = (brow + sqrt(brow * brow + 2.44 * e.x * e.x)) / 1.48; // the sky opens as an eye does: a slit, then an almond, round over its middle and drawn out to a point at either side
  float m;
  if (sky) {
    m = uOrder.y * sqrt(clamp((lid + (ink(vec3(way * 5.0)) - 0.5) * 0.15 * min(1.0, 0.1 + lid * 2.0)) / 1.35, 0.0, 1.0));
  } else {
    float near = uOrder.x / (uOrder.x + far);
    float run = ink(vec3(way * 5.5 + vec3(0.0, log(far + 0.6) * 0.55, 0.0))) - 0.5; // tendrils: they reach along the ground toward the heart
    float fine = noise((from + uHeart) * 1.7) - 0.5;
    m = uOrder.z + (1.0 - uOrder.z) * near + 0.05 * (clamp(lid, 0.0, 1.0) - 0.5) * (1.0 - near) + (run * 2.2 + fine * 0.5) * uOrder.w * (1.0 - near) * smoothstep(0.0, 0.10, near + 0.03);
  }
  bool pane = dot(uPane, uPane) > 0.0 && abs(dot(from.xz, uPane)) < 0.12 && far < 3.6; // (the investigator, and its frame, stand out before it or behind)
  if (pane) { // the same window hangs in the water behind (render/deep/pane.ts): it lets that through, and nothing of it flies
    gl_FragColor = vec4(0.70 + 0.22 * bayer(px), 0.0, 0.0, 0.0);
    return;
  }
  float bright = smoothstep(0.42, 0.9, max(c.r, max(c.g, c.b)));
  // the lines a thing would be drawn with: where its light or its depth breaks off
  vec2 tone = vec2(tone_(px + ivec2(1, 0)) - tone_(px - ivec2(1, 0)), tone_(px + ivec2(0, 1)) - tone_(px - ivec2(0, 1)));
  float z = depth_(px), zx = depth_(px + ivec2(1, 0)), zy = depth_(px + ivec2(0, 1)), zw = depth_(px - ivec2(1, 0)), zs = depth_(px - ivec2(0, 1));
  float fold = abs(zx + zw - 2.0 * z) + abs(zy + zs - 2.0 * z);
  float line = sky ? 0.0 : max(smoothstep(0.07, 0.30, length(tone)) * 0.8, smoothstep(0.05, 0.30, fold));
  if (uWho.w > 0.0 && !sky) { // the investigator goes last, and as one: from the hands and the hat inward
    vec3 at = from + uHeart - uWho.xyz;
    at.xz -= uAhead * clamp(dot(at.xz, uAhead) / max(dot(uAhead, uAhead), 1e-4), 0.0, 1.0);
    float is = smoothstep(uWho.w, uWho.w * 0.8, length(at.xz)) * smoothstep(0.02, 0.10, at.y) * smoothstep(uTall + 0.2, uTall, at.y);
    if (uLands >= 0.0 && is > 0.5) { // (they stand there in the water behind already: nothing of them flies or burns)
      gl_FragColor = vec4(1.0 - (uLands + 0.04 * bayer(px)) / uLong, 0.0, 0.0, 0.0);
      return;
    }
    float out_ = length(vec3(at.x, (at.y - uTall * 0.55) * 0.8, at.z)) / uTall + (noise(at * 6.0) - 0.5) * 0.12;
    m = mix(m, max(m, 0.80 + 0.18 * clamp(1.0 - out_ * 1.7, 0.0, 1.0)), is);
  }
  m += uHold.x * bright * (uHold.x > 0.0 ? 1.0 - m : m);
  m = clamp(m, 0.0, 1.0);
  if (uGo > 0.0) m = mix(uHeat / uLong * (sky ? 0.22 : 1.0), 1.0, m); // (the front comes before the going: a sky, which has little to burn, is quicker lit)
  gl_FragColor = vec4(m, max(line, bright), sky ? 0.0 : clamp(6.0 / (6.0 + length(v.xyz / v.w)), 0.0, 1.0), 1.0);
}
`;

export const STANDS_FRAG = /* glsl */ `
${SHARED}
uniform sampler2D tWhen;
uniform vec3 uLight;   // the light of it: a gate's is the realm's beyond; 0: violet
${RAMP}
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  vec3 c = texelFetch(tPicture, px, 0).rgb;
  if (uCalm > 0.5) { // (nothing moves: the one picture fades and the other comes)
    float whole = smoothstep(0.0, 1.0, uAt / uLong);
    if (uGo > 0.0) whole = 1.0 - whole;
    gl_FragDepth = 1.0;
    gl_FragColor = vec4(c, 1.0) * whole;
    return;
  }
  vec4 w = texelFetch(tWhen, px, 0);
  float a = gone(w.r);
  if (a > 0.0) {
    gl_FragColor = vec4(0.0);
    gl_FragDepth = 1.0;
    return;
  }
  gl_FragDepth = min(texelFetch(tDepth, px, 0).r, 0.99999);
  if (w.a > 0.5) {
    float dither = bayer(px), grain = h(uint(px.x) + uint(px.y) * 4099u);
    float left = -a / uHeat;                                   // 1: the front has just come near; 0: it goes
    float chill = smoothstep(1.0, 0.45, left), burn = smoothstep(0.55, 0.12, left), flash = smoothstep(0.16, 0.0, left);
    if (burn > 0.0) c = texelFetch(tPicture, clamp(px + ivec2(round(vec2(sin(float(px.y) * 0.31 + uAt * 41.0), cos(float(px.x) * 0.27 + uAt * 37.0)) * burn * 1.1)), ivec2(0), ivec2(uSize) - 1), 0).rgb;
    float l = luma(c), own = smoothstep(0.5, 0.85, max(c.r, max(c.g, c.b))); // (what shines of itself burns in its own light)
    float shine = l * mix(0.95, 0.42, burn) + burn * (0.10 + 0.62 * w.g * (1.0 - own)) + flash * (0.10 + 0.30 * w.g * (1.0 - own) + 0.25 * grain * grain * grain);
    vec3 lit = ramp(floor(shine * 26.0 + dither) / 26.0) / 255.0;
    if (uLight.r + uLight.g + uLight.b > 0.0) lit = mix(lit, uLight * (0.15 + shine * 1.3), 0.65);
    c = mix(c, lit, max(chill * 0.72, burn) * (1.0 - 0.8 * own));
  }
  gl_FragColor = vec4(c, 1.0);
}
`;

export const GRAINS_VERT = /* glsl */ `
${SHARED}
uniform sampler2D tWhen;
uniform vec4 uMove;    // life (s), flight (s), twist (rad), threads
uniform float uPull;
uniform float uStep;   // seconds the line of a pixel is long
uniform ivec3 uGrid;   // pixels taken, across and down, and how far apart
flat out vec4 vInk;    // how bright; how old (0..1); its own colour's share; its hash
flat out vec3 vOwn;
flat out float vInto;  // how far it has flown into the light it goes to (0..1)

vec2 fly(vec2 p0, float a, vec4 r, float close) {
  float s = a / uMove.y;
  vec2 stray = vec2(sin(a * 23.0 + r.x * TAU), cos(a * 19.0 + r.y * TAU)) * min(1.0, a * 14.0) * (0.6 + 1.8 * r.z);
  if (uPull < 1.5) {
    vec2 e = p0 - uEye;
    float r0 = length(e), th = atan(e.y, e.x);
    float k = clamp(s, 0.0, 1.0);
    k = pow(k, 1.55) * (0.45 + 0.55 * k);
    float slot = th / TAU * uMove.w + 0.8 * sin(r0 * 0.021 + th * 3.0);
    float into = (floor(slot) + 0.5 - slot) * TAU / uMove.w;
    th += into * smoothstep(0.0, 0.55, s) * 0.9 + uMove.z * k * (0.75 + 0.5 * sin(floor(slot) * 2.4));
    return uEye + r0 * (1.0 - k) * vec2(cos(th), sin(th)) + stray * (1.0 - k);
  }
  if (uPull < 2.5) { // it sinks as snow does
    float fall = a * (26.0 + 62.0 * r.w) * (0.35 + 0.9 * close) * min(1.0, 0.25 + a * 2.0);
    return p0 + vec2(sin(a * (2.0 + 3.0 * r.x) + r.y * TAU) * (3.0 + 7.0 * r.z) * min(1.0, a * 3.0), -fall) + stray * 0.4;
  }
  vec2 out_ = (p0 - vec2(uSize.x * 0.5, -uSize.y * 0.35)) / uSize.y; // we sink: it goes by us, the nearer the faster
  float up = a * a * (420.0 + 980.0 * close) * (0.6 + 0.8 * r.w) + a * 26.0;
  return p0 + vec2(out_.x * up * 0.55, up) + stray;
}

void main() {
  int id = gl_VertexID >> 1;
  uint n = uint(id) * 4u + 17u;
  vec4 r = vec4(h(n), h(n + 1u), h(n + 2u), h(n + 3u));
  ivec2 px = ivec2(id % uGrid.x, id / uGrid.x) * uGrid.z;
  if (uGrid.z > 1) px = min(px + ivec2(r.zw * float(uGrid.z)), ivec2(uSize) - 1);
  vec4 w = texelFetch(tWhen, px, 0);
  float a = gone(w.r);
  if (w.a < 0.5) a = 0.0; // (a gate's window)
  bool sky = w.b <= 0.0;
  float life = uMove.x * mix(mix(0.05, 0.30, w.g), mix(0.42, 1.0, w.g), r.x * r.x * r.x) * (sky ? 0.75 : 1.0); // (the lines are drawn out the longest)
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 1.0;
  vInk = vec4(0.0);
  vOwn = vec3(0.0);
  vInto = 0.0;
  if (uCalm > 0.5 || a <= 0.0 || a >= life) return;
  vec3 c = texelFetch(tPicture, px, 0).rgb;
  float l = luma(c);
  if (sky && r.y > 0.10 + l * 2.5) return; // (of an empty sky only a few)
  vec2 p0 = vec2(px) + 0.5;
  vec2 head = fly(p0, a, r, w.b), tail = fly(p0, max(0.0, a - uStep), r, w.b);
  if (min(texelFetch(tWhen, clamp(ivec2(head), ivec2(0), ivec2(uSize) - 1), 0).a, texelFetch(tWhen, clamp(ivec2(tail), ivec2(0), ivec2(uSize) - 1), 0).a) < 0.5) return; // (what flies into a gate is taken by its rim: nothing is seen before the land beyond)
  vec2 along = head - tail;
  float len = max(abs(along.x), abs(along.y));
  if (len < 1.0) tail = head - vec2(1.0, 0.0);
  vec2 p = (gl_VertexID & 1) == 0 ? head : tail;
  float z = min(texelFetch(tDepth, px, 0).r, 0.99998);
  gl_Position = vec4(p / uSize * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
  float age = a / life;
  vInk = vec4(l * 0.45 + 0.16 + 0.12 * r.y + 0.52 * w.g, age, max(0.0, 1.0 - a * 4.5), r.z);
  vOwn = c;
  vInto = smoothstep(0.62, 0.14, length(head - uEye) / uSize.y) * smoothstep(0.0, 0.09, a);
}
`;

export const GRAINS_FRAG = /* glsl */ `
${SHARED}
uniform vec3 uLight;
flat in vec4 vInk;
flat in vec3 vOwn;
flat in float vInto;
${RAMP}
void main() {
  float dither = bayer(ivec2(gl_FragCoord.xy));
  float shine = vInk.x * (1.0 - vInk.y * vInk.y * 0.8) + 0.22 * exp(-vInk.y * 9.0);
  vec3 lit = ramp(floor(shine * 26.0 + dither) / 26.0) / 255.0;
  float into = uLight.r + uLight.g + uLight.b > 0.0 ? vInto : 0.0;
  if (uLight.r + uLight.g + uLight.b > 0.0) lit = mix(mix(lit, uLight * (0.42 + shine * 1.15), 0.8), 0.35 * uLight + 0.65, into); // (it flies through the light of a gate, is never darker than that, and is lost in it at the last)
  if (vInk.w > 0.985 && vInk.y < 0.6) lit = vec3(0.91, 0.84, 0.98);
  gl_FragColor = vec4(mix(lit, vOwn, vInk.z * 0.6 * (1.0 - into)), 1.0);
}
`;
