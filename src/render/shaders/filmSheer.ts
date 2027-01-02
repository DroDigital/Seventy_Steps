/**
 * Muslin at an open window by night (2026-12-26; render/film/muslin.ts): the moon behind shines through it, least where its folds are seen edge on. 2027-01-02: and it is crumpled, as what was gathered
 * and hung up damp is: small creases run down it from the rod, where it is gathered thick, and are lost toward the hem, and near by it has threads.
 * With `THICK` only its folds, its hems and what is gathered under the rod, for the depth alone. Pure GLSL.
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
float any2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(any2(i), any2(i + vec2(1, 0)), f.x), mix(any2(i + vec2(0, 1)), any2(i + vec2(1, 1)), f.x), f.y);
}
/** How far its creases stand out, metres: \`at\`, across it and down it, 0 to 1. */
float creased(vec2 at) {
  float wander = 0.05 * soft(vec2(at.y * 3.0, 4.0)) + 0.03 * soft(vec2(at.y * 9.0, at.x * 2.0));
  float down = soft(vec2((at.x + wander) * 46.0, at.y * 1.6)) * mix(1.0, 0.35, smoothstep(0.1, 0.9, at.y));
  return 0.0085 * down + 0.0032 * soft(vec2((at.x - wander) * 120.0, at.y * 7.0)) + 0.002 * soft(at * vec2(70.0, 90.0));
}
void main() {
  if (uDepthOnly != 0.0) discard;
  vec3 to = normalize(cameraPosition - vAt), n = normalize(vWay), moon = normalize(uMoonTo);
  vec3 ax = dFdx(vAt), ay = dFdy(vAt), rx = cross(ay, n), ry = cross(n, ax);
  float det = dot(ax, rx), high = creased(vUv);
  n = normalize(abs(det) * n - sign(det) * (dFdx(high) * rx + dFdy(high) * ry));
  vec2 by = vAt.xy + moon.xy * ((uWall - vAt.z) / moon.z);
  float half_ = uOpening.y;
  float in_ = by.y < uOpening.w ? half_ - abs(by.x - uOpening.x) : half_ - length(by - vec2(uOpening.x, uOpening.w));
  float lit = smoothstep(-0.03, 0.05, in_) * smoothstep(-0.03, 0.05, by.y - uOpening.z);
  float edge = abs(dot(n, to));
#ifdef THICK
  vec2 more = 1.5 * fwidth(vUv); // (each a pixel or two broader than it is: what is narrower than one comes apart into dots)
#else
  const vec2 more = vec2(0.0);
#endif
  float hem = smoothstep(0.006, 0.003, min(vUv.x, 1.0 - vUv.x) - more.x) + smoothstep(0.9935, 0.9955, vUv.y + more.y);
  float lies = 0.36 + 0.45 * min(hem, 1.0) + 0.85 * smoothstep(0.5, 0.2, vUv.y);
#ifdef THICK
  float turned = abs(dot(normalize(vWay), to));
  if (exp(-lies / max(turned - 2.0 * fwidth(turned), 0.1)) > 0.45) discard;
  gl_FragColor = vec4(1.0);
  return;
#endif
  vec2 threads = vUv * vec2(1500.0, 4600.0), fine = smoothstep(vec2(0.5), vec2(0.2), fwidth(threads));
  float weave = 1.0 + 0.35 * (fine.x * sin(6.2832 * threads.x) + fine.y * sin(6.2832 * threads.y));
  float thick = lies * weave * (0.8 + 0.4 * soft(vUv * vec2(9.0, 24.0)));
  float shut = 1.0 - exp(-thick / max(edge, 0.1));
  float through = 0.35 + 0.65 * abs(dot(n, moon));
  through *= 0.7 + 0.9 * pow(max(dot(-to, moon), 0.0), 3.0); // (brightest looked at against the light)
  vec3 c = uMoonTone * lit * through * 0.34 + uTown * (0.5 + 0.5 * n.y * sign(n.z)) + vec3(0.012, 0.017, 0.026);
  c *= 1.0 - 0.35 * shut * (1.0 - edge); // (its own folds behind it)
  gl_FragColor = vec4(c, shut * 0.86);
}
`;
