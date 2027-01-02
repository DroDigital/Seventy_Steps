/**
 * The country a train goes through by night (2026-12-26; render/film/nightCountry.ts): seen past everything, each part of it as far off as it is, so that the hills hardly move, the woods go by and
 * the poles are gone before they are seen. What is near is drawn out along the line, as far as it goes while a film's shutter is open. And a tunnel, whose wall is there in its stead. Pure GLSL.
 */

export const COUNTRY_VERT = /* glsl */ `
varying vec3 vWay;
void main() {
  vWay = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position = p.xyww;
}
`;

export const COUNTRY_FRAG = /* glsl */ `
varying vec3 vWay;
uniform float uTime;
uniform float uGone; // metres the line has gone
uniform vec3 uMoon; // the way to it
uniform vec3 uMoonTone;
uniform sampler2D tFar; // the woods, the trees and the hedges, each a long strip that comes round again: nightCountry.ts
uniform sampler2D tMid;
uniform sampler2D tNear;
uniform vec4 uTunnel; // where its wall stands (x), how far along the line its mouth has come (z), how light it is, and how much of the country is seen at all
uniform vec4 uLamp; // a lamp beside the line: where it is, and how bright
uniform float uSoft; // how far out of focus all of it is, 0 to 1
const float GROUND = -2.4;
const vec3 AIR = vec3(0.062, 0.082, 0.128);
const vec3 DEEP = vec3(0.008, 0.011, 0.018); // what stands against the light

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float heaped(vec2 p) {
  return 0.5 * noise(p) + 0.27 * noise(p * 2.1 + 7.3) + 0.15 * noise(p * 4.3 + 3.1) + 0.08 * noise(p * 8.9 + 1.7);
}

/** How near to the side the moon is on: what lies in the air there is lit from behind, and what stands in it is dark. */
float toMoon(vec3 w) {
  return pow(max(dot(normalize(vec3(w.x, 0.0, w.z)), normalize(vec3(uMoon.x, 0.0, uMoon.z))), 0.0), 9.0);
}

/** The air where the land ends: the palest there is in such a night, and most of all under the moon. */
vec3 rimAt(vec3 w) {
  return AIR * 1.45 + vec3(0.13, 0.15, 0.185) * toMoon(w);
}

/** The night over it: darkest overhead, its clouds lit from behind where the moon is. */
vec3 nightAt(vec3 w) {
  float up = max(w.y, 0.0), by = max(dot(w, uMoon), 0.0);
  float off = acos(clamp(dot(w, uMoon), -1.0, 1.0));
  vec3 c = mix(rimAt(w), vec3(0.006, 0.01, 0.026), pow(clamp(up * 2.1, 0.0, 1.0), 0.6));
  c += uMoonTone * (0.16 * exp(-off * 24.0) + 0.075 * exp(-off * 5.5));
  vec2 at = w.zy / (up + 0.16);
  float bank = heaped(vec2(at.x * 0.62 + uTime * 0.004, 5.2 / (up + 0.2)) * 1.3);
  bank = smoothstep(0.42, 0.76, bank) * smoothstep(0.0, 0.07, up);
  vec3 lit = AIR * 0.5 + uMoonTone * (0.34 * pow(by, 70.0) + 0.045 * pow(by, 6.0)) * (1.3 - bank); // (their edges brightest where the moon is behind them)
  return mix(c, lit, bank * 0.8);
}

/** And the hills that stand before it, seen from so many metres up: one behind the other, each paler than the one before it, and the haze lying at their feet. */
vec3 hills(vec3 c, vec3 w, vec3 eye, float high) {
  vec3 step1 = w / -w.x, rim = rimAt(w);
  for (int i = 0; i < 3; i++) {
    float far = i == 0 ? 2600.0 : i == 1 ? 1150.0 : 520.0;
    float y = high + step1.y * far, along = (eye.z + step1.z * far - uGone) / far;
    float top = i == 0 ? 0.024 + 0.066 * heaped(vec2(along * 1.5, 2.0)) : i == 1 ? 0.004 + 0.062 * heaped(vec2(along * 2.3, 9.0)) : 0.03 * heaped(vec2(along * 2.9, 5.0)) + 0.0034 * noise(vec2(along * 140.0, 4.0));
    top *= far;
    float foot = 1.0 - clamp(y / top, 0.0, 1.0);
    float pale = i == 0 ? 0.56 : i == 1 ? 0.3 : 0.1;
    float soft = far * mix(0.0006, 0.004, uSoft);
    c = mix(c, mix(DEEP, rim, pale + (i == 2 ? 0.3 : 0.42) * foot * foot), smoothstep(-soft, soft, top - y));
  }
  return c;
}

/** And what is seen in it: stars, and the moon, a clean round with its seas on it, before which a cloud hardly goes. */
vec3 skyAt(vec3 w) {
  float up = max(w.y, 0.0);
  vec3 c = nightAt(w);
  vec2 at = vec2(atan(w.z, -w.x), w.y) * 330.0, cell = floor(at);
  float star = pow(hash(cell + 9.0), 3.0); // (a few that are bright among many that hardly are)
  c += vec3(0.78, 0.87, 1.0) * step(0.987, hash(cell)) * smoothstep(0.34, 0.08, length(fract(at) - 0.5)) * smoothstep(0.06, 0.34, up) * (0.05 + 0.75 * star) * (1.0 - uSoft);
  float off = acos(clamp(dot(w, uMoon), -1.0, 1.0));
  float sea = mix(0.64, 0.97, smoothstep(0.36, 0.58, heaped(w.yz * 62.0 + 4.0)));
  float edge = mix(0.0006, 0.006, uSoft);
  return mix(c, uMoonTone * sea, smoothstep(0.0222 + edge, 0.0222 - edge, off));
}

/** How high the water stands, 0 to 1, k metres off: waves that lie along the shore, finer the further off they are, until an eye has them no more apart. */
float waves(vec3 p, float k) {
  float z = p.z - uGone, a = fwidth(k); // (so many metres has a line of the picture)
  float long_ = noise(vec2(z * 0.16 + uTime * 0.3, k / 2.9 + uTime * 0.35));
  float mean = noise(vec2(z * 0.42 - uTime * 0.5, k / 1.15 + uTime * 0.5 + 4.0));
  float fine = noise(vec2(z * 1.1 + uTime * 0.9, k / 0.46 + 9.0));
  return 0.5 + 0.42 * (long_ - 0.5) * smoothstep(1.7, 0.6, a) + 0.5 * (mean - 0.5) * smoothstep(0.7, 0.24, a) + 0.34 * (fine - 0.5) * smoothstep(0.28, 0.1, a);
}

/** The moon on it: no second moon, but a road that runs out from under it, wider the nearer it comes: a soft shine, and on it the crests, each a thin line of light. */
float road(vec3 w, float wave) {
  float low = -w.y, aside = (atan(w.z, -w.x) - atan(uMoon.z, -uMoon.x)) / (0.015 + 0.2 * low);
  float lies = smoothstep(0.004, 0.035, low) * exp(-pow((low - uMoon.y * 0.6) / 0.13, 2.0));
  float crest = smoothstep(0.46 + 0.07 * abs(aside), 0.66 + 0.07 * abs(aside), wave);
  return lies * (0.2 * exp(-aside * aside) + 1.05 * crest * exp(-0.55 * aside * aside));
}

/** What of a strip is seen at (metres along the line, metres over its foot). */
vec4 strip(sampler2D map, vec3 p, vec2 size, float foot, float from) {
  float v = (p.y - foot) / size.y;
  vec4 c = texture(map, vec2((p.z - uGone + from) / size.x, clamp(v, 0.0, 1.0)), uSoft * 4.5);
  return vec4(c.rgb, c.a * step(v, 0.995) * smoothstep(-0.004, 0.0, v));
}

vec3 hazed(vec3 c, float metres, vec3 w) {
  float by = toMoon(w);
  return mix(AIR * (0.6 + 0.9 * by) + uMoonTone * 0.03 * by, c, exp(-metres / 340.0));
}

void main() {
  vec3 w = normalize(vWay), eye = cameraPosition;
  if (w.x > -0.02) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  vec3 step1 = w / -w.x; // to a metre further from the line
  vec3 c = skyAt(w);
  c = hills(c, w, eye, eye.y);
  if (w.y < 0.0) { // the levels: grass, and the wide water that lies in them, coming out of the haze at the hills' foot
    float k = (eye.y - GROUND) / -min(w.y, -0.0015);
    vec3 p = eye + w * k;
    float x = -p.x, z = p.z - uGone;
    float rough = noise(vec2(x * 0.42, z * 0.11)) * 0.6 + noise(vec2(x * 2.6, z * 0.6)) * 0.4;
    vec3 g = vec3(0.036, 0.042, 0.05) * (0.25 + 1.1 * rough);
    float pools = heaped(vec2(x * 0.021 + 3.0, z * 0.0125)) + 0.13 * smoothstep(-470.0, -380.0, z) * smoothstep(-150.0, -230.0, z); // (the widest of them under the moon as the film begins)
    float by = mod(z + 31.0, 150.0); // (and the farm stands on dry ground: nightCountry.ts)
    pools -= 0.3 * smoothstep(50.0, 62.0, by) * smoothstep(108.0, 95.0, by) * smoothstep(30.0, 37.0, x) * smoothstep(96.0, 80.0, x);
    float shore = pools + 0.05 * noise(vec2(x * 0.4, z * 0.3)) + 0.022 * noise(vec2(x * 1.7, z * 1.1));
    float wet = smoothstep(0.49, 0.525, shore) * smoothstep(15.0, 24.0, x);
    float wave = waves(p, k);
    vec3 up = normalize(vec3(w.x, -w.y + 0.01 + 0.055 * (wave - 0.5) * smoothstep(0.0, 0.1, -w.y), w.z)), to = up / -up.x; // (what stands beyond it stands in it on its head)
    float under = 2.0 * GROUND - eye.y;
    vec3 back = hills(nightAt(up), up, eye, under);
    vec4 stands = strip(tFar, vec3(0.0, under, eye.z) + to * (150.0 + eye.x), vec2(420.0, 26.0), GROUND, 0.0);
    back = mix(back, DEEP * 1.6, stands.a * 0.8 * smoothstep(150.0, 130.0, x));
    stands = strip(tMid, vec3(0.0, under, eye.z) + to * (44.0 + eye.x), vec2(150.0, 18.75), GROUND, 31.0);
    back = mix(back, stands.rgb + DEEP, stands.a * 0.85 * smoothstep(44.0, 41.0, x));
    back *= mix(0.42, 0.92, exp(9.0 * w.y)) * (0.8 + 0.4 * wave);
    back += uMoonTone * road(w, wave) * (1.0 - 0.8 * stands.a * smoothstep(44.0, 41.0, x));
    float bank = smoothstep(0.43, 0.485, shore) * (1.0 - wet) * smoothstep(15.0, 24.0, x);
    g = mix(g * (1.0 - 0.75 * bank), back, wet);
    // another line of rails on its dam, that comes near and goes off again, wet with the night: the moon runs along them
    float way = x - 19.5 - 2.6 * sin(z * 0.011), px = max(fwidth(x), 0.02);
    g = mix(g, DEEP * 1.5, smoothstep(2.9, 2.0, abs(way)) * 0.9);
    float wide = 0.045 + px + 0.9 * uSoft; // (out of focus each of them is a broad faint band, and no bright thread)
    float rails = max(smoothstep(wide, 0.0, abs(way - 0.72)), smoothstep(wide, 0.0, abs(way + 0.72))) * min(1.0, 0.13 / (px + 1.4 * uSoft));
    float aside = atan(w.z, -w.x) - atan(uMoon.z, -uMoon.x);
    g += rails * (rimAt(w) * 0.6 + uMoonTone * 1.1 * exp(-aside * aside * 60.0)) * (0.75 + 0.5 * noise(vec2(z * 0.9, 3.0)));
    float mist = heaped(vec2(atan(w.z, -w.x) * 5.0 + uTime * 0.01, 3.0)) * exp(w.y * 46.0); // (what lies over them where they end)
    g = mix(hazed(g, k * 1.3, w), rimAt(w) * 0.9, 0.6 * mist);
    c = mix(c, g, smoothstep(-0.0012, -0.014, w.y));
  }
  // the woods, the mist that lies before them, the trees, the hedge
  vec3 p = eye + step1 * (150.0 + eye.x);
  vec4 s = strip(tFar, p, vec2(420.0, 26.0), GROUND, 0.0);
  c = mix(c, hazed(s.rgb * 0.8, 150.0, w), s.a);
  for (int i = 0; i < 3; i++) {
    float far = i == 0 ? 112.0 : i == 1 ? 66.0 : 29.0;
    vec3 q = eye + step1 * (far + eye.x);
    float thick = smoothstep(0.34, 0.78, heaped(vec2((q.z - uGone) * (i == 2 ? 0.045 : 0.02) + uTime * 0.012, float(i) * 5.0 + q.y * 0.05)));
    float lies = exp(-max(q.y - GROUND, 0.0) / (i == 0 ? 3.4 : i == 1 ? 1.9 : 0.9)) * smoothstep(GROUND - 6.0, GROUND, q.y);
    c = mix(c, rimAt(w) * 0.92, thick * lies * (i == 2 ? 0.26 : 0.55));
    if (i == 1) {
      s = strip(tMid, eye + step1 * (44.0 + eye.x), vec2(150.0, 18.75), GROUND, 31.0);
      c = mix(c, hazed(s.rgb, 44.0, w), s.a);
    }
  }
  s = strip(tNear, eye + step1 * (12.5 + eye.x), vec2(76.0, 9.5), GROUND, 9.0);
  c = mix(c, s.rgb, s.a);
  // a line of poles, and the wires between them, that sink and rise
  p = eye + step1 * (5.4 + eye.x);
  float z = (p.z - uGone) / 34.0, between = fract(z) - 0.5, sag = 4.0 * between * between;
  float wires = 0.0;
  for (int i = 0; i < 4; i++) {
    float y = 3.62 + 0.42 * float(i / 2) + 0.09 * float(i % 2) + 0.62 * (sag - 1.0);
    wires = max(wires, smoothstep(0.016 + 0.03 * uSoft, 0.004, abs(p.y - y)) * (1.0 - 0.7 * uSoft));
  }
  c = mix(c, vec3(0.012, 0.015, 0.022) + uMoonTone * 0.05, wires * 0.75);
  float pole = smoothstep(0.36, 0.1, abs(abs(between) - 0.5) * 34.0) * step(p.y, 4.5) * 0.62;
  c = mix(c, vec3(0.018, 0.019, 0.024), pole);
  // a lamp beside the line, drawn out as it goes by
  if (uLamp.w > 0.0) {
    vec3 q = eye + step1 * (-uLamp.x + eye.x) - vec3(0.0, uLamp.yz);
    float line = exp(-q.y * q.y * mix(1500.0, 200.0, uSoft)) * smoothstep(0.44, 0.3, abs(q.z));
    c += vec3(1.5, 1.1, 0.62) * uLamp.w * (1.5 * line + 0.07 * exp(-4.5 * length(q.yz * vec2(1.0, 0.55))));
  }
  // a tunnel's wall: too near and too fast to be seen as bricks
  p = eye + step1 * (uTunnel.x + eye.x);
  float within = smoothstep(0.35, -0.35, p.z - uTunnel.y);
  if (within > 0.0) {
    float gone = p.z - uGone;
    float course = smoothstep(0.02, 0.2, abs(fract(p.y / 0.078) - 0.5));
    float soot = 0.35 + 0.95 * heaped(vec2(gone * 0.55, p.y * 5.5));
    float refuge = smoothstep(0.8, 0.95, noise(vec2(gone * 0.21, 2.0)));
    float falls = 1.0 / (1.0 + 0.9 * dot(p.yz - vec2(1.35, 0.0), p.yz - vec2(1.35, 0.0))); // (the light of the train's own window)
    vec3 brick = vec3(0.15, 0.115, 0.088) * uTunnel.z * falls * soot * (0.9 + 0.1 * course) * (1.0 - 0.85 * refuge);
    float edge = smoothstep(0.9, 0.0, abs(p.z - uTunnel.y)); // (and the pale stone of its mouth)
    c = mix(c, brick + vec3(0.1, 0.115, 0.15) * edge * soot, within);
  }
  gl_FragColor = vec4(c * uTunnel.w, 1.0);
}
`;
