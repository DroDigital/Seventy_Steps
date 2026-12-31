/**
 * Muslin at an open window by night (2026-12-26; render/film/muslin.ts): the moon behind shines through it, least where its folds are seen edge on. Pure GLSL.
 */

export const SHEER_VERT = /* glsl */ `
varying vec3 vAt;
varying vec3 vWay;
varying vec2 vUv;
void main() {
  vUv = uv;
  vAt = position;
  vWay = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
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
