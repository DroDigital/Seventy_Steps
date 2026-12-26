/**
 * What there is on the other side of the Gate (2026-12-26; render/film/setGate.ts): no sky, but depth on every side, with fires and dust in it and stars behind those; and at the end of the road a
 * round of light that is a door, with globes about it that come and go together and shine like oil. Pure GLSL.
 */

export const COSMOS_VERT = /* glsl */ `
varying vec3 vWay;
void main() {
  vWay = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position = p.xyww;
}
`;

export const COSMOS_FRAG = /* glsl */ `
varying vec3 vWay;
uniform float uTime;
uniform vec4 uGate; // the way to the light, and its radius (radians)
uniform float uSwell; // how far it has opened

float hash1(float x) { return fract(sin(x * 91.3458) * 47453.5453); }
float hash3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y);
  float b = mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y);
  return mix(a, b, f.z);
}
float fbm(vec3 p) {
  float sum = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += a * noise(p);
    p = p.yzx * 2.07 + 5.3;
    a *= 0.5;
  }
  return sum;
}
// The colours a film of oil throws back, by how long the way through it is.
vec3 oil(float x) { return 0.5 + 0.5 * cos(6.2832 * (x * vec3(1.0, 1.18, 1.42) + vec3(0.02, 0.34, 0.62))); }

void stars(vec3 dir, float fine, float least, inout vec3 c) {
  vec3 at = dir * fine, cell = floor(at);
  float is = hash3(cell);
  if (is < least) return;
  vec3 off = vec3(hash3(cell + 1.3), hash3(cell + 2.7), hash3(cell + 4.1)) * 0.6 + 0.2;
  float d = length(fract(at) - off), big = 0.05 + 0.2 * pow(hash3(cell + 9.1), 6.0);
  float warm = hash3(cell + 6.6);
  c += mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.74, 0.5), warm * warm) * (0.6 + 1.6 * big * 4.0) * smoothstep(big, 0.0, d) * (0.75 + 0.25 * sin(uTime * (0.7 + warm) + is * 400.0));
}

void main() {
  vec3 dir = normalize(vWay), gate = normalize(uGate.xyz);
  vec3 side = normalize(cross(vec3(0, 1, 0), gate)), top = cross(gate, side);
  vec2 on = vec2(-dot(dir, side), -dot(dir, top)) / max(dot(dir, gate), 0.02);
  float off = acos(clamp(dot(dir, gate), -1.0, 1.0));
  // the deep, with fires and dust in it
  vec3 slow = dir * 2.3 + vec3(0.0, uTime * 0.004, 0.0);
  vec3 warp = vec3(fbm(slow + 1.7), fbm(slow + 8.2), fbm(slow + 4.4));
  float thick = fbm(slow * 1.35 + 2.1 * warp), dust = fbm(slow * 2.9 + 1.4 * warp.zxy + 11.0);
  float glow = pow(smoothstep(0.34, 0.86, thick), 1.7);
  vec3 c = vec3(0.004, 0.005, 0.014);
  stars(dir, 124.0, 0.985, c);
  stars(dir, 58.0, 0.988, c);
  vec3 fire = mix(vec3(0.05, 0.1, 0.34), vec3(0.42, 0.08, 0.3), smoothstep(0.35, 0.7, warp.y));
  fire = mix(fire, vec3(0.95, 0.48, 0.2), smoothstep(1.1, 0.1, off) * smoothstep(0.42, 0.75, warp.x));
  float veil = smoothstep(0.36, 0.62, dust);
  c = c * (1.0 - 0.85 * veil * glow) + fire * glow * (1.9 + 0.3 * exp(-off * 2.4)) * (1.0 - 0.72 * veil);
  // the door: what streams out of it, its rim, and what is too bright to look at
  float r = length(on), R = uGate.w * (1.0 + 0.9 * uSwell), a = atan(on.y, on.x);
  float reach = max(r - R, 0.0) / R;
  float streams = fbm(vec3(cos(a) * 3.0, sin(a) * 3.0, log(r / R + 0.4) * 2.2 - uTime * 0.35)) * 0.75 + 0.5 * noise(vec3(cos(a + 0.4 * reach) * 9.0, sin(a + 0.4 * reach) * 9.0, reach * 0.8 - uTime * 0.6));
  vec3 out_ = mix(vec3(1.0, 0.72, 0.42), vec3(0.62, 0.26, 0.56), smoothstep(0.1, 1.6, reach)) * exp(-reach * 1.25) * smoothstep(0.32, 1.0, streams) * 1.25 + vec3(0.5, 0.2, 0.5) * exp(-reach * 0.9) * 0.1;
  c += out_ * step(R, r) * (1.0 + uSwell);
  float in_ = smoothstep(R * 1.015, R * 0.985, r);
  float curl = fbm(vec3(on / R * 2.6, uTime * 0.22) + 1.5 * fbm(vec3(on / R * 1.7, uTime * 0.13 + 4.0)));
  vec3 core = mix(vec3(1.0, 0.8, 0.52), vec3(1.0, 0.97, 0.88), smoothstep(0.35, 0.65, curl)) * (0.82 + 0.5 * curl);
  c = mix(c, core * (1.05 + 0.7 * uSwell), in_);
  c += vec3(1.0, 0.86, 0.62) * exp(-pow((r / R - 1.0) * 26.0, 2.0)) * 1.1;
  // the globes that are gathered there: thin, bright at their edges, each with the door in it
  for (int i = 0; i < 13; i++) {
    float k = float(i), h = hash1(k + 0.7), g = hash1(k * 2.3 + 1.9);
    float turn = uTime * (0.045 + 0.05 * g) * (h > 0.5 ? 1.0 : -1.0) + k * 2.399;
    float wide = R * (1.25 + 1.9 * h + 0.18 * sin(uTime * 0.4 + k));
    vec2 at = wide * vec2(cos(turn), sin(turn) * (0.62 + 0.3 * g));
    float size = R * (0.13 + 0.34 * g * g) * (1.0 + 0.1 * sin(uTime * 0.7 + k * 1.7));
    vec2 q = (on - at) / size;
    float d = dot(q, q);
    if (d > 1.0) continue;
    vec3 n = vec3(q, sqrt(1.0 - d));
    float edge = 1.0 - n.z;
    vec3 to = normalize(vec3(-at, -0.25 * R));
    vec3 film = oil(0.5 + 1.5 * edge + 0.35 * noise(vec3(q * 2.2, uTime * 0.3 + k)) + 0.06 * uTime);
    float lit = pow(max(dot(n, to), 0.0), 2.0);
    vec3 globe = film * (0.1 + 1.0 * pow(edge, 1.6) + 0.55 * lit) + vec3(1.0, 0.86, 0.6) * pow(max(dot(n, normalize(to + vec3(0, 0, 0.8))), 0.0), 60.0);
    float skin = smoothstep(1.0, 0.94, d);
    c = mix(c, c * (0.35 + 0.4 * n.z) + globe, skin);
  }
  gl_FragColor = vec4(c, 1.0);
}
`;
