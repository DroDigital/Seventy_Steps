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
const float GROUND = -2.4;
const vec3 AIR = vec3(0.062, 0.082, 0.128);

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

vec3 skyAt(vec3 w) {
  float up = max(w.y, 0.0), by = max(dot(w, uMoon), 0.0);
  vec3 c = mix(AIR * 1.2, vec3(0.012, 0.019, 0.045), pow(clamp(up * 1.7, 0.0, 1.0), 0.55));
  vec2 cell = floor(vec2(atan(w.z, -w.x), w.y) * 190.0);
  float star = hash(cell);
  c += vec3(0.75, 0.85, 1.0) * step(0.9945, star) * smoothstep(0.42, 0.06, length(fract(vec2(atan(w.z, -w.x), w.y) * 190.0) - 0.5)) * smoothstep(0.05, 0.3, up) * (0.4 + 0.6 * hash(cell + 9.0));
  float off = acos(clamp(dot(w, uMoon), -1.0, 1.0));
  float sea = 0.78 + 0.34 * heaped(w.yz * 90.0);
  c = mix(c, uMoonTone * sea, smoothstep(0.0235, 0.0215, off));
  c += uMoonTone * (0.2 * exp(-off * 26.0) + 0.085 * exp(-off * 6.0));
  vec2 at = w.zy / (up + 0.16);
  float bank = heaped(vec2(at.x * 0.62 + uTime * 0.004, 5.2 / (up + 0.2)) * 1.3);
  bank = smoothstep(0.4, 0.74, bank) * smoothstep(0.0, 0.07, up);
  vec3 lit = AIR * 0.72 + uMoonTone * (0.32 * pow(by, 60.0) + 0.05 * pow(by, 5.0)) * (1.25 - bank); // (its edges brightest where the moon is behind it)
  return mix(c, lit, bank * 0.86);
}

/** What of a strip is seen at (metres along the line, metres over its foot). */
vec4 strip(sampler2D map, vec3 p, vec2 size, float foot, float from) {
  float v = (p.y - foot) / size.y;
  vec4 c = texture(map, vec2((p.z - uGone + from) / size.x, clamp(v, 0.0, 1.0)));
  return vec4(c.rgb, c.a * step(v, 0.995) * smoothstep(-0.004, 0.0, v));
}

vec3 hazed(vec3 c, float metres, vec3 w) {
  float by = pow(max(dot(normalize(vec3(w.x, 0.0, w.z)), normalize(vec3(uMoon.x, 0.0, uMoon.z))), 0.0), 6.0);
  return mix(AIR * (0.62 + 0.75 * by), c, exp(-metres / 210.0));
}

void main() {
  vec3 w = normalize(vWay), eye = cameraPosition;
  if (w.x > -0.02) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  vec3 step1 = w / -w.x; // to a metre further from the line
  vec3 c = skyAt(w);
  for (int i = 0; i < 2; i++) { // the hills, that hardly move
    float far = i == 0 ? 1500.0 : 620.0;
    vec3 p = eye + step1 * far;
    float along = (p.z - uGone) / far;
    float top = far * (i == 0 ? 0.02 + 0.075 * heaped(vec2(along * 1.6, 2.0)) : 0.004 + 0.052 * heaped(vec2(along * 2.4, 9.0)) + 0.0022 * noise(vec2(along * 130.0, 4.0)));
    c = mix(c, mix(vec3(0.02, 0.028, 0.045), AIR * (i == 0 ? 0.85 : 0.6), 0.72), smoothstep(-0.0011 * far, 0.0004 * far, top - p.y));
  }
  if (w.y < -0.0015) { // the levels: grass, and the water that lies in them
    float k = (eye.y - GROUND) / -w.y;
    vec3 p = eye + w * k;
    float x = -p.x, z = p.z - uGone;
    float rough = noise(vec2(x * 0.42, z * 0.11)) * 0.6 + noise(vec2(x * 2.6, z * 0.6)) * 0.4;
    vec3 g = vec3(0.066, 0.074, 0.078) * (0.35 + 1.1 * rough);
    float pools = heaped(vec2(x * 0.021 + 3.0, z * 0.0125));
    float wet = smoothstep(0.49, 0.53, pools + 0.05 * noise(vec2(x * 0.4, z * 0.3))) * smoothstep(15.0, 24.0, x);
    float ripple = noise(vec2(x * 0.9, z * 0.35 + uTime * 0.7)) - 0.5;
    vec3 r = normalize(vec3(w.x, -w.y + 0.012 + 0.05 * ripple * min(1.0, 30.0 / k), w.z));
    vec3 back = skyAt(r) * mix(0.55, 0.95, exp(9.0 * w.y));
    back += uMoonTone * 0.55 * pow(max(dot(normalize(vec3(r.x, r.y * 0.35 + uMoon.y * 0.65, r.z)), uMoon), 0.0), 900.0) * smoothstep(0.35, 0.8, noise(vec2(x * 1.3, z * 0.5 + uTime)));
    float bank = smoothstep(0.46, 0.49, pools) * (1.0 - wet) * smoothstep(15.0, 24.0, x);
    g = mix(g * (1.0 - 0.55 * bank), back, wet);
    c = hazed(g, k, w);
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
    c = mix(c, AIR * 1.75 + uMoonTone * 0.028, thick * lies * (i == 2 ? 0.34 : 0.55));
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
    wires = max(wires, smoothstep(0.016, 0.004, abs(p.y - y)));
  }
  c = mix(c, vec3(0.012, 0.015, 0.022) + uMoonTone * 0.05, wires * 0.75);
  float pole = smoothstep(0.36, 0.1, abs(abs(between) - 0.5) * 34.0) * step(p.y, 4.5) * 0.62;
  c = mix(c, vec3(0.018, 0.019, 0.024), pole);
  // a lamp beside the line, drawn out as it goes by
  if (uLamp.w > 0.0) {
    vec3 q = eye + step1 * (-uLamp.x + eye.x) - vec3(0.0, uLamp.yz);
    float line = exp(-q.y * q.y * 900.0) * smoothstep(0.55, 0.25, abs(q.z));
    c += vec3(1.5, 1.05, 0.55) * uLamp.w * (1.4 * line + 0.2 * exp(-2.4 * length(q.yz * vec2(1.0, 0.7))));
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
    vec3 brick = vec3(0.15, 0.115, 0.088) * uTunnel.z * falls * soot * (0.62 + 0.38 * course) * (1.0 - 0.85 * refuge);
    float edge = smoothstep(0.9, 0.0, abs(p.z - uTunnel.y)); // (and the pale stone of its mouth)
    c = mix(c, brick + vec3(0.1, 0.115, 0.15) * edge * soot, within);
  }
  gl_FragColor = vec4(c * uTunnel.w, 1.0);
}
`;
