/**
 * Muslin at an open window by night (2026-12-26; render/film/dreamWindow.ts): it hangs from a rod, the wind that comes in swings it out into the room in waves that run down it, and the moon behind
 * shines through, least where its folds are seen edge on. Where it is at a moment is a sum of that moment alone. Pure GLSL.
 */

export const SHEER_VERT = /* glsl */ `
uniform float uTime;
uniform vec4 uHang; // the middle of its rod (x), how high that is, how long the muslin, how far before the wall
uniform vec2 uBroad; // how broad it hangs, and a number of its own
uniform float uWind;
varying vec3 vAt;
varying vec3 vWay;
varying vec2 vUv;
vec3 hung(float u, float v) {
  float gust = 0.62 + 0.24 * sin(uTime * 0.83 + uBroad.y) + 0.14 * sin(uTime * 2.1 + 1.3 * uBroad.y);
  float fold = sin(u * 43.0 + 0.7 * sin(uTime * 0.9 + u * 5.0 + v * 2.0));
  vec3 p = vec3(uHang.x + (u - 0.5) * uBroad.x, uHang.y, uHang.w);
  float ds = uHang.z * v / 14.0;
  for (int i = 0; i < 14; i++) {
    float s = v * (float(i) + 0.5) / 14.0;
    float swing = uWind * gust * (0.12 + 0.95 * s) * (0.75 + 0.25 * sin(u * 3.1 + uBroad.y));
    float wave = uWind * (0.14 + 0.36 * s) * sin(s * 7.5 - uTime * 3.4 + u * 2.6 + 1.7 * uBroad.y) + 0.12 * s * sin(s * 17.0 - uTime * 5.2 + u * 6.0);
    float a = min(swing + wave, 1.35);
    p += vec3(0.05 * s * uWind * sin(uTime * 0.7 + uBroad.y), -cos(a), sin(a)) * ds;
  }
  float open = 0.55 + 0.75 * v;
  p.z += 0.026 * fold * open;
  p.x += (u - 0.5) * uBroad.x * 0.28 * v * uWind + 0.012 * cos(u * 43.0) * open;
  return p;
}
void main() {
  vUv = uv;
  vec3 p = hung(uv.x, uv.y);
  vec3 across = hung(uv.x + 0.004, uv.y) - p, down = hung(uv.x, uv.y + 0.01) - p;
  vWay = normalize(cross(across, down));
  vAt = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

export const SHEER_FRAG = /* glsl */ `
uniform float uDepthOnly;
uniform vec3 uMoonTo; // the way to the moon...
uniform vec3 uMoonTone; // ...and its light
uniform vec3 uTown; // what the town gives back
uniform vec4 uOpening; // the window it comes in by: its middle, half its breadth, its sill, the spring of its arch
uniform float uWall;
varying vec3 vAt;
varying vec3 vWay;
varying vec2 vUv;
void main() {
  if (uDepthOnly != 0.0) discard;
  vec3 to = normalize(cameraPosition - vAt), n = normalize(vWay), moon = normalize(uMoonTo);
  vec2 by = vAt.xy + moon.xy * ((uWall - vAt.z) / moon.z);
  float half_ = uOpening.y;
  float in_ = by.y < uOpening.w ? half_ - abs(by.x - uOpening.x) : half_ - length(by - vec2(uOpening.x, uOpening.w));
  float lit = smoothstep(-0.03, 0.05, in_) * smoothstep(-0.03, 0.05, by.y - uOpening.z);
  float edge = abs(dot(n, to));
  float hem = smoothstep(0.012, 0.004, min(vUv.x, 1.0 - vUv.x)) + smoothstep(0.985, 0.99, vUv.y);
  float thick = 0.42 + 0.9 * min(hem, 1.0);
  float shut = 1.0 - exp(-thick / max(edge, 0.1));
  float through = 0.35 + 0.65 * abs(dot(n, moon));
  through *= 0.7 + 0.9 * pow(max(dot(-to, moon), 0.0), 3.0); // (brightest looked at against the light)
  vec3 c = uMoonTone * lit * through * 0.42 + uTown * (0.5 + 0.5 * n.y * sign(n.z)) + vec3(0.012, 0.017, 0.026);
  c *= 1.0 - 0.35 * shut * (1.0 - edge); // (its own folds behind it)
  gl_FragColor = vec4(c, shut * 0.86);
}
`;
