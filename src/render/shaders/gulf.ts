/**
 * What hangs in the gulf of sleep (2027-01-02; docs/SLUMBER.md; data/gulf.ts; render/gulf/): the emptiness, the world's edge over it with the moon behind, what nobody has dreamed yet, what somebody has half
 * dreamed, the winged ones, the great roots and the rift. None of it is lit by the stair or lights it. What is farther than the far plane is drawn on it, each behind the last by the order it is drawn in.
 */

import { TONE_GLSL } from './tone';
import { LIGHT_KEEP_GLSL } from './lightKeep';

export const HELP = /* glsl */ `
float gHash(vec3 p) { p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float gNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gHash(i), gHash(i + vec3(1, 0, 0)), f.x), mix(gHash(i + vec3(0, 1, 0)), gHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(gHash(i + vec3(0, 0, 1)), gHash(i + vec3(1, 0, 1)), f.x), mix(gHash(i + vec3(0, 1, 1)), gHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;

/** The emptiness in a direction, without its slow billowing: what whatever hangs far off in it goes over into. */
export const VOID = /* glsl */ `
uniform vec3 uOver;
uniform vec3 uLevel;
uniform vec3 uUnder;
uniform vec3 uMoonAt; // the way to the moon from the lens
uniform float uMoonlight; // how much of it is left
uniform vec3 uMoonTone;
uniform vec3 uWheelAt; // the way to the hub of the wheel from the lens
uniform vec3 uWheelTone; // ...and its light, as much of it as is seen now
vec3 voidAt(vec3 dir) {
  vec3 c = dir.y > 0.0 ? mix(uLevel, uOver, smoothstep(0.0, 0.75, dir.y)) : mix(uLevel, uUnder, smoothstep(0.0, 0.8, -dir.y));
  float by = max(dot(dir, uMoonAt), 0.0), hub = max(dot(dir, uWheelAt), 0.0);
  return c + uMoonTone * uMoonlight * (0.055 * pow(by, 5.0) + 0.075 * pow(by, 40.0)) + uWheelTone * (0.07 * pow(hub, 3.0) + 0.12 * pow(hub, 14.0));
}
`;

export const FAR = /* glsl */ `
vec4 farClip(vec4 c) { c.z = min(c.z, c.w * 0.99998); return c; } // (nothing of it is cut off by the far plane)
`;

/* ------------------------------------------------------------------ the emptiness, the moon and the rift */

export const VOID_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 c = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = vec4(c.xy, c.w * 0.99999, c.w);
}
`;

export const VOID_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uEye;
uniform float uBillow;
uniform vec2 uMoonWide; // the sine of the half of its breadth, and how far it has crumbled (0 at the head of the stair)
uniform float uCosmos; // how much is seen of what the walls shut out
uniform vec3 uCold;
uniform vec3 uWarm;
uniform vec3 uPearl;
uniform vec3 uStar;
uniform vec4 uWheel; // its hub, and how far its rim is from that
uniform vec3 uWheelN; // the way it is tilted
uniform vec3 uHub;
uniform vec3 uArms;
uniform vec2 uWheelTurn; // how far round it has come, and how much of it is seen
uniform vec4 uRift; // where it stands: x, z, the height of its middle, and how far it has opened (0..1)
uniform vec4 uRiftForm; // how wide it is when whole, how far it goes down and up; and the floor of the gate
uniform vec3 uRiftSky;
uniform vec3 uRiftHigh;
uniform vec3 uRiftLow;
uniform vec3 uRiftHills;
varying vec3 vDir;
${HELP}${VOID}${TONE_GLSL}${LIGHT_KEEP_GLSL}
float billows(vec3 p) { return gNoise(p) * 0.55 + gNoise(p * 2.1 + 7.3) * 0.29 + gNoise(p * 4.3 + 3.1) * 0.16; }

/** What of the dust there is lit, cold and warm, and how thick the dark dust before it is. */
vec3 dust(vec3 dir, out float lanes) {
  vec3 p = dir * vec3(1.5, 2.2, 1.5) + vec3(uTime * 0.0016, uEye.y * 0.0022, uTime * 0.0011);
  vec3 w = vec3(billows(p * 0.9 + 11.0), billows(p * 0.8 + 4.0), billows(p * 1.1 + 23.0)) - 0.5;
  float river = exp(-pow(dot(dir, normalize(vec3(0.62, 0.66, 0.42))) * 2.3 + w.x * 1.5, 2.0)); // it lies in a river from side to side
  float a = billows(p * 1.4 + 2.6 * w), b = billows(p * 1.2 - 2.3 * w.yzx + 31.0), fine = billows(p * 4.6 + 3.4 * w + 50.0);
  float cold = smoothstep(0.4, 0.78, a) * (0.25 + 0.75 * river), warm = smoothstep(0.47, 0.8, b) * (0.12 + 0.88 * river);
  lanes = smoothstep(0.5, 0.68, billows(p * 2.5 + 3.2 * w + 7.0)) * (0.35 + 0.65 * river);
  vec3 c = uCold * cold * (0.45 + 0.9 * fine) + uWarm * warm * warm * (0.35 + 1.1 * fine) + uPearl * 0.5 * pow(cold * warm, 1.4) * fine;
  return c * (1.0 - 0.86 * lanes);
}
/** Stars of one size in a direction: the sky is cut into so many cells, and one in so many has one. */
vec3 starsOf(vec3 dir, float cells, float few, float size) {
  vec3 p = dir * cells, i = floor(p);
  float chance = gHash(i + cells);
  if (chance < few) return vec3(0.0);
  float own = (chance - few) / (1.0 - few);
  vec3 at = i + 0.5 + 0.5 * (vec3(gHash(i + 3.0), gHash(i + 5.0), gHash(i + 9.0)) - 0.5);
  float d = length(cross(dir, normalize(at))) * cells;
  float beat = 0.72 + 0.28 * sin(uTime * (0.35 + own) + own * 90.0);
  vec3 tone = mix(uStar, mix(uCold * 2.6, uWarm * 2.1, step(0.5, gHash(i + 17.0))), 0.55 * gHash(i + 13.0));
  return tone * beat * (smoothstep(size, size * 0.25, d) + 0.16 * exp(-d * d * 14.0) * step(0.1, size)) * (0.25 + 0.75 * own * own);
}
/** The wheel: everything that is being dreamed, each of it a lamp. */
vec4 wheel(vec3 dir) {
  float dn = dot(dir, uWheelN);
  vec3 to = uWheel.xyz - uEye;
  float t = dot(to, uWheelN) / (abs(dn) < 1e-4 ? 1e-4 : dn);
  vec3 q = (uEye + dir * t - uWheel.xyz) / uWheel.w;
  float r = length(q);
  vec3 A = normalize(cross(uWheelN, vec3(0.0, 0.0, 1.0))), B = cross(uWheelN, A);
  vec2 f = vec2(dot(q, A), dot(q, B));
  float c = cos(uWheelTurn.x), s = sin(uWheelTurn.x);
  f = vec2(c * f.x + s * f.y, c * f.y - s * f.x);
  mat2 across = mat2(dFdx(f), dFdy(f)); // how it lies to the picture's pixels (asked for before anything turns back, as it must be)
  float ray = length(dFdx(dir)) + 1e-6; // and how much of the sky a pixel is
  if (t <= 0.0 || uWheelTurn.y <= 0.0 || r > 1.9) return vec4(0.0);
  float n = billows(vec3(f * 3.1, 2.0)), n2 = billows(vec3(f * 9.0, 6.0));
  float a = atan(f.y, f.x) + 2.9 * log(r + 0.05) + 1.3 * (n - 0.5); // its arms trail
  float arm = pow(0.5 + 0.5 * cos(a * 2.0), 2.2) + 0.42 * pow(0.5 + 0.5 * cos(a * 2.0 + 2.1), 5.0);
  float fall = exp(-r * 2.3) * smoothstep(1.75, 0.7, r);
  float n3 = billows(vec3(f * 25.0 + 2.0 * n2, 15.0));
  float body = arm * fall * (0.1 + 0.75 * n2 + 1.1 * n3 * n3) * smoothstep(0.02, 0.2, r) * (1.0 - 0.7 * smoothstep(0.5, 0.66, billows(vec3(f * 6.0 + 1.7 * n, 11.0))) * smoothstep(0.06, 0.2, r));
  float heart = 0.9 * exp(-r * r * 420.0) + 0.5 * exp(-r * 15.0) * (0.5 + 0.9 * billows(vec3(f * 26.0, 4.0)));
  vec3 col = mix(uArms, uHub, exp(-r * 4.2)) * body * 2.1 + uHub * heart * 0.95;
  // its lamps: as many as there is dust to dream in, the most of them a point and a few near ones a small globe of light; round to the eye however the wheel leans (they lay in it as flat rings, like confetti: 2027-01-02)
  for (float k = 0.0; k < 3.0; k += 1.0) {
    float cells = 26.0 + 34.0 * k;
    vec2 g = f * cells, i = floor(g), e = fract(g) - 0.5;
    mat2 lie = across * cells;
    float flat_ = abs(determinant(lie));
    if (flat_ < 1e-7) continue;
    float h = gHash(vec3(i, k + 3.0)), great = pow(gHash(vec3(i, k + 80.0)), 9.0);
    vec2 at = 0.56 * (vec2(gHash(vec3(i, k + 20.0)), gHash(vec3(i, k + 40.0))) - 0.5);
    float d = length(inverse(lie) * (e - at)); // in pixels
    float room = 0.22 / max(max(length(vec2(lie[0].x, lie[1].x)), length(vec2(lie[0].y, lie[1].y))), 1e-5); // (and no larger than its own place in the wheel)
    float size = min(max(0.8, (0.0011 + 0.0042 * great) / ray), room);
    float lit = exp(-1.6 * d * d / (size * size)) * smoothstep(0.15, 0.8, size) * (0.75 + 0.9 * great);
    col += mix(mix(uArms, vec3(0.9), 0.35), uHub, gHash(vec3(i, k + 60.0))) * lit * smoothstep(0.35, 0.95, h + 1.5 * arm * fall - 0.1) * smoothstep(1.7, 0.6, r) * (0.75 + 0.25 * sin(uTime * (0.2 + h) + h * 50.0)) * (1.0 - 0.22 * k);
  }
  return vec4(col, clamp(body * 1.6 + heart, 0.0, 1.0)) * uWheelTurn.y;
}
/** "the crumbling moon": its colour, and how much of what is behind it it hides. */
vec4 moon(vec3 dir) {
  float ahead = dot(dir, uMoonAt);
  if (ahead < 0.7 || uMoonlight <= 0.003) return vec4(0.0);
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonAt)), up = cross(uMoonAt, side);
  vec2 q = vec2(dot(dir, side), dot(dir, up)) / uMoonWide.x;
  float r = length(q), crumbled = uMoonWide.y;
  // one side of it is eaten away, the more the farther down one is, and what it was goes off behind it in a long trail of stones
  float eaten = billows(vec3(q * 2.6, 3.0)) * 0.9 + 0.55 * billows(vec3(q * 7.0, 9.0));
  float gone = dot(q, vec2(0.82, -0.42)) + (eaten - 0.72) * 1.5 + crumbled * 0.75;
  float whole = smoothstep(1.0, 0.955, r) * smoothstep(0.52, 0.36, gone);
  vec2 t = vec2(dot(q, vec2(0.89, -0.456)), dot(q, vec2(0.456, 0.89))); // along the trail, and across it
  float trail = smoothstep(-0.5, 0.5, t.x) * smoothstep(1.5 + 5.5 * crumbled, 0.9 + 1.5 * crumbled, t.x) * exp(-pow((t.y - 0.1 * t.x * t.x * 0.35) / (0.75 + 0.1 * t.x), 2.0) * 1.4);
  float bits = trail * max(smoothstep(0.74, 0.79, gNoise(vec3(q * 7.5, 1.0))), smoothstep(0.78, 0.82, gNoise(vec3(q * 17.0, 4.0)))) * smoothstep(0.3, 0.62, gone);
  float seas = 0.5 * smoothstep(0.35, 0.7, billows(vec3(q * 1.7, 5.0))) + 0.24 * smoothstep(0.5, 0.75, gNoise(vec3(q * 6.0, 2.0)));
  float ball = sqrt(max(1.0 - r * r, 0.0));
  float lit = (0.55 + 0.45 * ball) * (1.0 - 0.52 * seas) * mix(0.55, 1.0, smoothstep(0.4, 0.1, gone));
  return vec4(uMoonTone * lit * 0.9, max(whole, bits * 0.6) * uMoonlight);
}
// A rift in the darkness: the plane it stands in is met along the ray, and through it one sees what is far beyond, a shore and the sea and a mountain with snow on it under a pale sky.
vec3 rift(vec3 dir, vec3 c) {
  if (uRift.w <= 0.0005 || dir.z > -0.02) return c;
  float t = (uRift.y - uEye.z) / dir.z;
  if (t <= 0.0) return c;
  vec3 p = uEye + dir * t;
  float y = p.y - uRift.z;
  float along = y > 0.0 ? y / uRiftForm.z : -y / uRiftForm.y; // 0 at its heart, 1 at either end
  float open = uRift.w;
  float reach = mix(0.35, 1.0, open);
  float taper = max(1.0 - along / reach, 0.0);
  float crook = (gNoise(vec3(y * 0.07, 1.0, 0.0)) - 0.5) * 9.0 * (1.0 - 0.5 * open) + (gNoise(vec3(y * 0.27, 4.0, 0.0)) - 0.5) * 2.6;
  float rag = (gNoise(vec3(y * 0.55, sign(p.x - uRift.x - crook) * 3.0 + 8.0, uTime * 0.03)) - 0.5) * 2.2 + (gNoise(vec3(y * 1.9, 2.0, 0.0)) - 0.5) * 0.7;
  float half_ = (0.06 + uRiftForm.x * 0.5 * open) * pow(taper, 0.62) + rag * open * smoothstep(0.0, 0.3, taper);
  float d = abs(p.x - uRift.x - crook) - max(half_, 0.0);
  if (taper <= 0.0) d = max(d, 0.4);
  // what is beyond it is as far off as anything can be: it goes with the way one looks, and not with where one stands
  float h = dir.y + 0.13;
  vec3 beyond = mix(uRiftLow, uRiftSky, smoothstep(0.0, 0.3, h));
  beyond = mix(beyond, uRiftHigh, smoothstep(0.22, 0.95, h)); // (near the gate one looks up into it, and it was one flat grey)
  // high cloud, drawn out by the wind there and lit from under by what has just set
  vec2 lay = dir.xz / (max(dir.y, 0.0) + 0.24) * vec2(0.62, 1.5) + vec2(uTime * 0.0035, 0.0);
  lay += vec2(0.7, 1.1) * (vec2(billows(vec3(lay * 1.3, 5.0)), billows(vec3(lay * 1.3, 9.0))) - 0.5);
  float comb = billows(vec3(lay * vec2(2.1, 5.2), 2.0)), bank = billows(vec3(lay * 1.9, 14.0));
  float veil = smoothstep(0.42, 0.74, 0.58 * bank + 0.5 * comb) * smoothstep(0.02, 0.16, h);
  vec3 lit = mix(uRiftLow * vec3(1.0, 0.86, 0.72), uRiftSky * 1.12, smoothstep(0.08, 0.8, h));
  beyond = mix(beyond, lit * (0.74 + 0.5 * comb), veil * 0.66);
  beyond += starsOf(dir, 40.0, 0.965, 0.13) * 0.9 * smoothstep(0.35, 0.8, h) * (1.0 - veil);
  float a = dir.x / max(-dir.z, 0.05);
  float peak = 0.15 * exp(-pow((a - 0.035) * 9.0, 2.0)) + 0.05 * exp(-pow((a + 0.14) * 10.0, 2.0)) + 0.016 * gNoise(vec3(a * 40.0, 0.0, 3.0));
  float hill = smoothstep(0.002, -0.002, h - peak) * step(0.0, h);
  vec3 stone = mix(uRiftHills, vec3(0.86, 0.9, 0.94), smoothstep(0.085, 0.115, h + 0.02 * gNoise(vec3(a * 55.0, h * 90.0, 2.0))));
  beyond = mix(beyond, mix(stone, uRiftLow, 0.35), hill);
  float sea = smoothstep(0.0, -0.006, h);
  float glints = smoothstep(0.66, 0.8, gNoise(vec3(a * 90.0, h * 420.0, uTime * 0.35))) * exp(-pow(a * 5.0, 2.0));
  beyond = mix(beyond, mix(uRiftLow * 0.62, uRiftHills * 0.75, smoothstep(0.0, -0.2, h)) + 0.24 * glints, sea);
  float strength = smoothstep(0.0, 0.22, open);
  float within = smoothstep(0.22, -0.22 - 0.6 * open, d);
  float shine = exp(-max(d, 0.0) * mix(1.1, 0.26, open)) * taper;
  vec3 pale = mix(uRiftLow, uRiftSky, 0.5);
  c += pale * shine * (0.05 + 0.2 * strength) * smoothstep(0.0, 0.03, open);
  return mix(c, keepWhole(vec3(0.0), beyond * (0.35 + 0.62 * strength), 0.0), within * smoothstep(0.0, 0.02, taper) * (0.25 + 0.75 * strength)); // (another sky than this one: it keeps its own colours)
}
void main() {
  vec3 dir = normalize(vDir);
  vec3 c = voidAt(dir);
  vec3 p = dir * vec3(1.6, 3.4, 1.6) + vec3(uTime * 0.006, uEye.y * 0.004 - uTime * 0.004, 0.0);
  float b = billows(p + 1.6 * vec3(billows(p * 0.7 + 11.0), billows(p * 0.6 + 4.0), 0.0));
  float cloud = smoothstep(0.34, 0.72, b);
  c *= mix(1.0, 0.3 + 1.5 * cloud, uBillow * (1.0 - 0.6 * uCosmos));
  // what it gives of itself keeps its own colours (lightKeep.ts): the emptiness between goes with the realm's
  float lanes;
  vec3 own = dust(dir, lanes) * uCosmos * (0.55 + 0.45 * smoothstep(-0.9, 0.1, dir.y));
  float clear = (1.0 - 0.9 * lanes) * (1.0 - 0.55 * cloud * (1.0 - uCosmos));
  vec3 stars = starsOf(dir, 34.0, 0.955, 0.1) * 1.1 + starsOf(dir, 71.0, 0.93, 0.15) * 0.75 + starsOf(dir, 150.0, 0.9, 0.24) * 0.5 * uCosmos;
  own += stars * clear * (0.3 + 0.7 * uCosmos);
  vec4 w = wheel(dir);
  own = own * (1.0 - 0.75 * w.a) + w.rgb * (1.0 - 0.45 * lanes);
  vec4 m = moon(dir);
  c = mix(c, vec3(0.0), m.a);
  own = mix(own, m.rgb, m.a);
  c = keepWhole(c, own, 0.0);
  gl_FragColor = vec4(rift(dir, c), 1.0);
}
`;

/* ------------------------------------------------------------------ dreams nobody has dreamed */

export const DREAM_VERT = /* glsl */ `
attribute vec4 aAt; // its middle, and its size
attribute vec4 aOwn; // a chance of its own, how much of it is seen, how bright a thought is in it, and where in it
uniform float uTime;
uniform float uTurn;
varying vec3 vN;
varying vec3 vAt;
varying vec3 vLocal;
varying vec4 vOwn;
${HELP}${FAR}
vec3 limb(float k, float t) { // six things it has half a mind to be: where each goes out of it
  float a = aOwn.x * 40.0 + k * 2.39996 + t * (0.5 + 0.23 * k) * (mod(k, 2.0) < 0.5 ? 1.0 : -1.0);
  float y = sin(aOwn.x * 17.0 + k * 1.9 + t * 0.8);
  return vec3(cos(a) * sqrt(max(1.0 - y * y, 0.0)), y, sin(a) * sqrt(max(1.0 - y * y, 0.0)));
}
float bodyAt(vec3 n) {
  float t = uTime * uTurn, r = 0.5;
  for (float k = 0.0; k < 6.0; k += 1.0) {
    float grows = 0.5 + 0.5 * sin(t * (1.3 + 0.37 * k) + aOwn.x * 50.0 + k * 1.7);
    r += (0.16 + 0.62 * grows * grows) * exp((4.0 + 4.0 * k) * (dot(n, limb(k, t)) - 1.0));
  }
  return r + 0.34 * (gNoise(n * 2.3 + aOwn.x * 30.0 + t) - 0.5) + 0.13 * (gNoise(n * 6.0 + t * 1.7) - 0.5);
}
void main() {
  vec3 n = normalize(position);
  vec3 a = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0))), b = cross(n, a);
  const float E = 0.07;
  vec3 na = normalize(n + a * E), nb = normalize(n + b * E);
  vec3 p = n * bodyAt(n), pa = na * bodyAt(na), pb = nb * bodyAt(nb);
  vec3 squash = vec3(1.0, 0.72 + 0.5 * fract(aOwn.x * 7.7), 1.0);
  p *= squash; pa *= squash; pb *= squash;
  vN = normalize(cross(pa - p, pb - p));
  if (dot(vN, n) < 0.0) vN = -vN;
  vLocal = p;
  vAt = aAt.xyz + p * aAt.w;
  vOwn = aOwn;
  gl_Position = farClip(projectionMatrix * viewMatrix * vec4(vAt, 1.0));
}
`;

export const DREAM_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uGlow[3];
varying vec3 vN;
varying vec3 vAt;
varying vec3 vLocal;
varying vec4 vOwn;
${HELP}${VOID}
void main() {
  vec3 to = vAt - cameraPosition, dir = normalize(to);
  float facing = abs(dot(normalize(vN), dir));
  float smoke = gNoise(vLocal * 5.0 + vec3(0.0, uTime * 0.05, vOwn.x * 20.0));
  float hides = smoothstep(0.03, 0.5, facing + 0.2 * (smoke - 0.5)) * vOwn.y;
  if (hides < 0.03) discard;
  vec3 there = voidAt(dir);
  vec3 c = there * (0.1 + 0.16 * smoke);
  c += there * 1.1 * pow(1.0 - facing, 2.0); // the emptiness about it, caught on its edge
  // a thought in it, that does not come to anything
  float a = vOwn.w * 6.28318;
  vec3 at = vec3(cos(a) * 0.42, 0.3 * sin(a * 3.0), sin(a) * 0.42);
  float d = length(vLocal - at);
  vec3 tone = uGlow[int(mod(floor(vOwn.x * 30.0), 3.0))];
  c += tone * vOwn.z * (0.5 * exp(-d * d * 7.0) + 0.16 * exp(-d * 2.2)) * (0.55 + 0.9 * smoke);
  gl_FragColor = vec4(c, hides);
}
`;

/* ------------------------------------------------------------------ spheres with a dream half made in each */

export const SPHERE_VERT = /* glsl */ `
attribute vec4 aAt; // its middle, and its radius
attribute vec4 aOwn; // which dream, how far that has come (0 begun, 1 gone), how much of it is seen, how it has woken to the one who looks
attribute vec2 aTurn; // which way it is turned from the eye: what is near in it goes aside from what is far
varying vec2 vQ;
varying vec4 vOwn;
varying vec2 vTurn;
varying vec3 vDir;
${FAR}
const float HALO = 2.3;
void main() {
  vQ = position.xy * HALO;
  vOwn = aOwn;
  vTurn = aTurn;
  vec3 to = normalize(aAt.xyz - cameraPosition);
  vec3 side = normalize(cross(to, vec3(0.0, 1.0, 0.0))), up = cross(side, to);
  vec3 p = aAt.xyz + (side * vQ.x + up * vQ.y) * aAt.w;
  vDir = p - cameraPosition;
  gl_Position = farClip(projectionMatrix * viewMatrix * vec4(p, 1.0));
}
`;

export const sphereFrag = (dreams: number): string => /* glsl */ `
uniform float uTime;
uniform sampler2D uDreams;
uniform vec3 uSky[${dreams}];
uniform vec3 uLow[${dreams}];
uniform vec3 uDark[${dreams}];
uniform vec3 uLight[${dreams}];
varying vec2 vQ;
varying vec4 vOwn;
varying vec2 vTurn;
varying vec3 vDir;
${HELP}
vec3 page(vec2 q, float k, float row) { // (a hair within its own square: the next dream is beside it)
  vec2 u = clamp(q * 0.5 + 0.5, 0.008, 0.992);
  return textureLod(uDreams, vec2((k + u.x) / ${dreams.toFixed(1)}, (u.y + 1.0 - row) * 0.5), 0.0).rgb;
}
void main() {
  float r = length(vQ);
  int k = int(vOwn.x + 0.5);
  float kf = float(k);
  vec3 low = uLow[k], sky = uSky[k];
  float seen = vOwn.z, woken = vOwn.w;
  float beat = 0.9 + 0.1 * sin(uTime * 0.7 + kf * 2.0 + vOwn.y * 30.0);
  float halo = (exp(-max(r - 1.0, 0.0) * 4.2) * 0.13 + exp(-max(r - 1.0, 0.0) * 1.5) * 0.045) * smoothstep(2.3, 1.5, r);
  vec3 glow = mix(low, sky, 0.3) * halo * (0.75 + 0.9 * woken) * beat;
  if (r >= 1.0) {
    gl_FragColor = vec4(glow * seen, 0.0);
    return;
  }
  float ball = sqrt(1.0 - r * r);
  vec2 q = vQ * mix(1.0, 0.86, ball); // it is a lens of a kind: its heart stands nearer
  vec2 aside = vTurn * 0.34;
  vec3 back = page(q * 0.97 + aside * 0.55, kf, 0.0), mid = page(q, kf, 0.0), near = page(q * 1.04 - aside, kf, 0.0);
  vec3 more = page(q, kf, 1.0);
  // how much of it has been dreamed: it comes out of a mist, and goes back into one before it is whole
  float life = vOwn.y, comes = smoothstep(0.0, 0.4, life) * (1.0 - smoothstep(0.72, 1.0, life));
  float stir = gNoise(vec3(q * 3.2, uTime * 0.09 + kf * 9.0)) * 0.6 + gNoise(vec3(q * 7.5, uTime * 0.14)) * 0.4;
  float made = smoothstep(1.02, 0.55, stir + 0.95 - comes * (0.55 + 0.75 * more.b));
  vec3 c = mix(low, sky, smoothstep(-0.28, 0.75, q.y)) * (0.72 + 0.28 * (1.0 - abs(q.y)));
  c = mix(c, mix(uDark[k], sky, 0.62), back.r);
  float flicker = 0.82 + 0.18 * sin(uTime * 3.1 + q.x * 30.0);
  c += more.g * mix(low, vec3(1.0), 0.3) * 0.5 * (0.6 + 0.4 * sin(uTime * 1.7 + q.x * 24.0 + q.y * 50.0));
  c = mix(c, uDark[k] * 1.7, mid.g);
  c += more.r * uLight[k] * flicker;
  c = mix(c, uDark[k] * 0.45, near.b);
  vec3 mist = mix(low, sky, 0.55) * (0.2 + 0.42 * stir);
  c = mix(mist, c, made);
  c *= (0.42 + 0.5 * woken) * beat * mix(0.62, 1.0, ball);
  // its skin: a rim of its own light, and a pale spot high on one side
  c += mix(low, vec3(0.8), 0.25) * (0.3 * pow(1.0 - ball, 2.6) + 0.22 * smoothstep(0.2, 0.0, length((vQ - vec2(-0.42, 0.52)) * vec2(1.0, 1.5))) * ball);
  float hides = smoothstep(1.0, 0.94, r) * seen;
  gl_FragColor = vec4(mix(glow * seen, c * seen, smoothstep(1.0, 0.95, r)), hides * 0.96);
}
`;

/* ------------------------------------------------------------------ stone: the world's edge, its village, the rock the cavern is in */

export const STONE_VERT = /* glsl */ `
attribute vec3 aHue; // what it is made of
attribute vec4 aLit; // the light that lies on it; and, of a window, the share of the descent by which it has gone out (nought: no window)
varying vec3 vHue;
varying vec4 vLit;
varying vec3 vAt;
varying vec3 vN;
${FAR}
void main() {
  vHue = aHue;
  vLit = aLit;
  vN = normal;
  vAt = position;
  gl_Position = farClip(projectionMatrix * viewMatrix * vec4(position, 1.0));
}
`;

export const STONE_FRAG = /* glsl */ `
uniform sampler2D uRock; // the same that the walls are of, within (it was a veined one: where a lamp lit it, a pale web)
uniform float uRockBy; // one over how bright it is
uniform float uTime;
uniform float uShare; // of the descent
uniform float uFade; // metres by which the emptiness has taken most of it
uniform vec3 uLightDir; // the light that all in the gulf has (render/gulf/light.ts)
uniform vec3 uLightColor;
varying vec3 vHue;
varying vec4 vLit;
varying vec3 vAt;
varying vec3 vN;
${HELP}${VOID}${TONE_GLSL}${LIGHT_KEEP_GLSL}
void main() {
  vec3 to = vAt - cameraPosition;
  float far = length(to);
  vec3 dir = to / far, there = voidAt(dir);
  float kept = exp(-far / uFade);
  if (vLit.w > 0.0) { // a pane, filmily staring, till it goes out
    float left = smoothstep(vLit.w, vLit.w - 0.012, uShare);
    float film = 0.55 + 0.45 * gNoise(vAt * 3.1);
    float gutter = 1.0 - 0.5 * step(0.985, gHash(vec3(floor(uTime * 7.0), vLit.w * 900.0, 2.0)));
    vec3 pane = vLit.rgb * film * gutter * left;
    gl_FragColor = vec4(mix(there * 0.3, pane, left * (0.35 + 0.65 * kept)), 1.0);
    return;
  }
  vec3 n = normalize(vN), w = pow(abs(n), vec3(4.0));
  w /= w.x + w.y + w.z;
  vec3 rock = texture2D(uRock, vAt.zy * 0.37).rgb * w.x + texture2D(uRock, vAt.xz * 0.37).rgb * w.y + texture2D(uRock, vAt.xy * 0.37).rgb * w.z;
  vec3 broad = texture2D(uRock, vAt.zy * 0.047 + 0.31).rgb * w.x + texture2D(uRock, vAt.xz * 0.047 + 0.31).rgb * w.y + texture2D(uRock, vAt.xy * 0.047 + 0.31).rgb * w.z; // (and again eight times as broad, so that it is not seen to repeat)
  float grain = dot(rock, vec3(0.34)) * uRockBy * (0.4 + 0.6 * dot(broad, vec3(0.34)) * uRockBy) * 0.67;
  vec3 skin = vHue * grain;
  vec3 cold = skin * (there * 1.5 * (0.7 + 0.3 * n.y) + uLightColor * max(dot(n, uLightDir), 0.0));
  vec3 lit = skin * vLit.rgb;
  vec3 c = keepWhole(cold, lit, 0.0);
  c = mix(there * 0.55, c, kept);
  gl_FragColor = vec4(c, 1.0);
}
`;

/* ------------------------------------------------------------------ the sculpted: the winged ones and the roots */

export const SKIN = /* glsl */ `
varying vec2 vUv;
varying float vAo;
varying vec3 vN;
varying vec3 vAt;
varying vec3 vMore;
`;

export const WING_VERT = /* glsl */ `
attribute float aAo;
attribute vec4 aAt; // where it is, and its size
attribute vec4 aWay; // the way it flies, and how far it leans into its turn
attribute vec4 aBeat; // how far it is in a beat, how deep that is, how it laughs, how much of it is seen
uniform float uTime;
${SKIN}${FAR}
const float SHOULDER = 0.72, SPAN = 0.858;
vec2 turned(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
void main() {
  vec3 p = position, n = normal;
  float out_ = max(abs(p.x) - 0.06, 0.0), s = out_ / (SPAN - 0.06), side = sign(p.x);
  float wing = smoothstep(0.05, 0.16, abs(p.x));
  // the arm goes first, and the web after it; on the way up it is half folded
  float beat = aBeat.x - s * 1.25, up = 0.5 - 0.5 * cos(beat + 1.5708);
  float a = aBeat.y * (sin(beat) * (0.35 + 0.75 * s) - 0.12) + 0.1 * (1.0 - aBeat.y) - 0.16 * s;
  float fold = 1.0 - 0.2 * aBeat.y * up * s;
  vec2 w = turned(vec2(out_ * fold, 0.0), -a);
  p.x = mix(p.x, side * (0.06 + w.x), wing);
  p.z = mix(p.z, p.z * cos(a) + w.y, wing);
  n.xz = mix(n.xz, turned(vec2(n.x * side, n.z), -a) * vec2(side, 1.0), wing);
  // it throws its head back to laugh, and its ribs shake with it
  float laugh = aBeat.z, head = smoothstep(0.76, 0.98, position.y) * (1.0 - wing);
  float back = laugh * (0.5 + 0.16 * sin(uTime * 21.0)) * head;
  vec2 h = turned(vec2(p.y - 0.78, p.z), -back);
  p.yz = mix(p.yz, vec2(0.78 + h.x, h.y), step(0.0001, head));
  p.z += laugh * 0.012 * sin(uTime * 21.0) * (1.0 - wing) * smoothstep(0.3, 0.6, position.y);
  float legs = smoothstep(0.42, 0.0, position.y) * (1.0 - wing);
  p.z += legs * legs * (0.1 * sin(aBeat.x - 1.9) * aBeat.y + 0.05 * sin(uTime * 0.9 + aAt.w * 30.0));
  p.x += legs * legs * 0.05 * sin(uTime * 1.3 + aAt.w * 50.0);
  // from standing upright to lying along the way it flies, its breast down
  vec3 fwd = normalize(aWay.xyz), over = vec3(0.0, 1.0, 0.0);
  vec3 right = normalize(cross(fwd, over));
  over = cross(right, fwd);
  float cl = cos(aWay.w), sl = sin(aWay.w);
  vec3 r2 = right * cl + over * sl, o2 = over * cl - right * sl;
  p.y -= 0.55;
  vAt = aAt.xyz + (r2 * p.x + fwd * p.y - o2 * p.z) * aAt.w;
  vN = r2 * n.x + fwd * n.y - o2 * n.z;
  vUv = uv;
  vAo = aAo;
  vMore = vec3(aBeat.w, wing, 0.0);
  gl_Position = farClip(projectionMatrix * viewMatrix * vec4(vAt, 1.0));
}
`;

export const WING_FRAG = /* glsl */ `
uniform sampler2D uSkin;
uniform float uFade;
${SKIN}${VOID}
void main() {
  vec3 to = vAt - cameraPosition;
  float far = length(to);
  vec3 dir = to / far, there = voidAt(dir), n = normalize(vN);
  vec3 skin = texture2D(uSkin, vUv).rgb;
  float edge = pow(1.0 - abs(dot(n, dir)), 2.4);
  float thin = vMore.y * 0.5 * max(dot(n, dir), 0.0);
  vec3 c = skin * (0.16 + 0.15 * n.y + 0.5 * edge + 0.22 * thin) * (0.35 + 0.65 * vAo);
  c = mix(there, c, exp(-far / uFade) * vMore.x);
  gl_FragColor = vec4(c, 1.0);
}
`;

export const ROOT_VERT = /* glsl */ `
attribute float aAo;
attribute float aSeen;
${SKIN}${FAR}
void main() {
  vec4 at = instanceMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  vN = normalize(mat3(instanceMatrix) * normal);
  vUv = uv;
  vAo = aAo;
  vMore = vec3(aSeen, position.y / 13.0, fract(instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.21));
  gl_Position = farClip(projectionMatrix * viewMatrix * at);
}
`;

export const ROOT_FRAG = /* glsl */ `
uniform sampler2D uSkin;
uniform float uTime;
uniform float uFade;
uniform vec3 uFungi;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
${SKIN}${HELP}${VOID}
void main() {
  vec3 to = vAt - cameraPosition;
  float far = length(to);
  vec3 dir = to / far, there = voidAt(dir), n = normalize(vN);
  vec3 skin = texture2D(uSkin, vUv).rgb;
  float pale = smoothstep(0.36, 0.56, min(min(skin.r, skin.g), skin.b));
  float beat = 0.78 + 0.22 * sin(uTime * (0.35 + 0.3 * vMore.z) + vAt.y * 0.35 + vMore.z * 20.0);
  float near = textureLod(uSkin, vUv, 4.5).b; // (where there is much of it about, its light lies on the bark)
  float edge = pow(1.0 - abs(dot(n, dir)), 3.0);
  vec3 c = skin * (there * 1.6 * (0.6 + 0.4 * n.y) + uLightColor * max(dot(n, uLightDir), 0.0) + 0.06 * edge) * (0.3 + 0.7 * vAo);
  c += skin * uFungi * smoothstep(0.16, 0.42, near) * 0.5 * beat;
  c += uFungi * skin * pale * 0.95 * beat;
  float there_ = exp(-far / uFade) * vMore.x * smoothstep(0.98, 0.72, vMore.y); // (its upper end is lost in the dark)
  c = mix(there, c, there_);
  gl_FragColor = vec4(c, 1.0);
}
`;
