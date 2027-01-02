/**
 * What hangs over the black floor (2026-12-26; render/film/setCourt.ts), as the Court has it in the game: a sun that gives nothing back, and what is falling into it. Light goes past it in a curve, so
 * that the far side of the burning disc is seen over the top of it and under its foot: each ray near it is walked by the pull of a thing of that weight. One side of the disc comes toward the eye and is
 * the brighter. Pure GLSL.
 */

export const VOID_FRAG = /* glsl */ `
varying vec3 vWay;
uniform float uTime;
uniform vec4 uHole; // the way to it, and how broad it is (radians to its radius)
uniform vec3 uAxis; // what its disc goes round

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
  for (int i = 0; i < 4; i++) {
    sum += a * noise(p);
    p = p.yzx * 2.07 + 5.3;
    a *= 0.5;
  }
  return sum;
}
vec3 far(vec3 dir) {
  vec3 at = dir * 66.0, cell = floor(at);
  float is = hash3(cell);
  vec3 c = vec3(0.008, 0.002, 0.004);
  if (is > 0.985) c += vec3(1.0, 0.72, 0.66) * 0.9 * smoothstep(0.05 + 0.2 * pow(hash3(cell + 9.1), 6.0), 0.0, length(fract(at) - 0.5));
  float dust = fbm(dir * 2.6 + 1.9 * fbm(dir * 2.1 + 3.0));
  c += mix(vec3(0.2, 0.012, 0.035), vec3(0.42, 0.06, 0.06), smoothstep(0.45, 0.8, dust)) * pow(smoothstep(0.34, 0.85, dust), 1.5);
  return c + vec3(0.26, 0.034, 0.046) * exp(-9.0 * max(dir.y, 0.0));
}
// What burns at \`q\` on the disc, seen along \`v\`: its light, and how much of what is behind it that hides.
vec4 burning(vec3 q, vec3 v, vec3 axis, vec3 side, vec3 ahead) {
  float r = length(q);
  if (r < 2.3 || r > 10.5) return vec4(0.0);
  float a = atan(dot(q, ahead), dot(q, side)) - uTime * 1.5 * pow(r, -1.5) * 3.0;
  float along = fbm(vec3(cos(a) * 2.2, sin(a) * 2.2, r * 2.6));
  float fine = noise(vec3(cos(a) * 7.0, sin(a) * 7.0, r * 9.0));
  float hot = pow(2.6 / r, 1.5) * smoothstep(2.3, 3.0, r) * smoothstep(10.5, 5.0, r);
  float lit = hot * (0.35 + 1.5 * smoothstep(0.3, 0.75, along)) * (0.75 + 0.5 * fine);
  vec3 goes = normalize(cross(axis, q)) * 0.62 / sqrt(max(r - 1.0, 0.5));
  lit *= pow(1.0 / (1.0 + dot(goes, v)), 3.0);
  vec3 c = mix(vec3(0.62, 0.03, 0.08), vec3(1.25, 0.26, 0.3), smoothstep(0.05, 0.5, lit));
  c = mix(c, vec3(1.7, 1.28, 1.16), smoothstep(0.45, 1.5, lit));
  return vec4(c * min(0.2 + 1.5 * lit, 1.9), clamp(1.6 * lit + 0.1, 0.0, 0.94) * smoothstep(10.5, 7.0, r));
}
void main() {
  vec3 dir = normalize(vWay), to = normalize(uHole.xyz), axis = normalize(uAxis);
  float away = 2.6 / uHole.w; // (so far off, in its own radii, that its shadow is as broad as is asked)
  float ahead_ = dot(dir, to);
  float b = away * length(dir - to * ahead_);
  vec3 c = vec3(0.0);
  if (ahead_ > 0.0 && b < 15.0) {
    vec3 side = normalize(cross(axis, vec3(0.31, 0.2, 0.93))), front = cross(side, axis);
    vec3 p = -to * away + dir * (away * ahead_ - 16.0), v = dir;
    float spin = dot(cross(p, v), cross(p, v)), left = 1.0;
    bool gone = false;
    for (int i = 0; i < 200; i++) {
      float r2 = dot(p, p), r = sqrt(r2);
      if (r < 1.0) {
        gone = true;
        break;
      }
      if (r > 16.5 && dot(p, v) > 0.0) break;
      float step_ = clamp(0.075 * (r - 0.6), 0.025, 1.0);
      vec3 next = p + v * step_;
      v += -1.5 * spin * p / (r2 * r2 * r) * step_;
      float up = dot(p, axis), then = dot(next, axis);
      if (up * then < 0.0) {
        vec4 fire = burning(mix(p, next, up / (up - then)), normalize(v), axis, side, front);
        c += left * fire.rgb * fire.a;
        left *= 1.0 - fire.a;
      }
      p = next;
      if (left < 0.03) break;
    }
    if (!gone) c += left * far(normalize(v)) * mix(0.55, 1.0, smoothstep(9.0, 15.0, b)); // (what lies right behind it is drawn out into a ring)
  } else c = far(normalize(dir - normalize(dir - to * ahead_) * (ahead_ > 0.0 ? 2.0 / b : 0.0)));
  c += vec3(0.7, 0.1, 0.13) * exp(-0.3 * max(b - 3.0, 0.0)) * step(0.0, ahead_) * 0.16;
  gl_FragColor = vec4(c, 1.0);
}
`;
