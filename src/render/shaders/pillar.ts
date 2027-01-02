/**
 * The pillar of flame (2027-01-02; render/gulf/pillar.ts): one body of fire taller than a house, seen into and not painted on a card. The line of sight is followed through it, and what it meets of heat on
 * the way is what it is coloured by, along the flames' own ramp and dithered as every flame of the game is (render/flames.ts), so that it is of one kind with the fire in a brazier. Its heat climbs, turns
 * about itself and is torn into tongues toward its head.
 */

import { FLAME_HIDES_GLSL, FLAME_RAMP_GLSL } from '../flameRamp';
import { NOISE_GLSL } from './noise';

export const PILLAR_VERT = /* glsl */ `
uniform vec4 uFoot; // its foot, and how tall it stands
uniform vec2 uGirth; // how broad it is at the most, and what the card is broader
uniform vec3 uEye;
varying vec3 vAt; // on the card, from its foot
void main() {
  vec3 toEye = uEye - uFoot.xyz;
  vec2 way = normalize(toEye.xz + vec2(1e-4, 0.0));
  vec3 right = vec3(way.y, 0.0, -way.x);
  vAt = right * position.x * uGirth.x * uGirth.y + vec3(0.0, (position.y + 0.5) * uFoot.w * 1.08, 0.0) + vec3(way.x, 0.0, way.y) * uGirth.x * 0.5;
  gl_Position = projectionMatrix * viewMatrix * vec4(uFoot.xyz + vAt, 1.0);
}
`;

export const PILLAR_FRAG = (steps: number): string => /* glsl */ `
${NOISE_GLSL}
${FLAME_RAMP_GLSL}
${FLAME_HIDES_GLSL}
uniform vec4 uFoot;
uniform vec2 uGirth;
uniform vec3 uEye;
uniform float uTime;
uniform float uMark; // under 0: its light; else what of its body is written in the picture's alpha
varying vec3 vAt;

/** How broad it is at a height (0..1): flared at its foot, drawn in over it, and full again before it frays. */
float girth(float y) { return uGirth.x * (0.62 + 0.55 * exp(-y * 15.0) + 0.3 * smoothstep(0.06, 0.4, y) - 0.5 * smoothstep(0.5, 1.0, y)); }

/** How hot it is at a place (metres from its foot). */
float heatAt(vec3 p) {
  float y = p.y / uFoot.w;
  if (y < 0.0 || y > 1.06) return 0.0;
  float t = uTime;
  vec2 lean = vec2(sin(t * 0.7 + p.y * 0.35), cos(t * 0.53 + p.y * 0.29)) * 0.34 * y * y * uGirth.x; // it sways, its head the most
  vec2 q = p.xz - lean;
  float r = length(q) / girth(y);
  if (r > 1.35) return 0.0;
  float turn = atan(q.y, q.x) * 0.9549 + p.y * 0.42 - t * 0.55; // (three to a turn) it goes round as it goes up
  float climb = p.y - t * 6.4;
  float a = vnoise(vec2(turn * 2.0 + 31.0, climb * 0.42));
  float b = vnoise(vec2(turn * 5.0 + 7.0 + 2.0 * a, climb * 0.95 + 1.3 * r));
  float c = vnoise(vec2(turn * 11.0 - 3.0, climb * 2.1 + 9.0 * a));
  float lick = 0.55 * a + 0.3 * b + 0.15 * c; // about a half
  float edge = 0.62 + (lick - 0.5) * (0.7 + 1.3 * y); // where its side is, along this tongue
  float body = smoothstep(edge + 0.34, edge - 0.26, r);
  float torn = smoothstep(0.42, 1.0, y + (0.5 - lick) * 0.9); // toward its head it is tongues, and they go out
  float heart = exp(-r * r * 5.0) * (1.0 - 0.75 * y);
  return body * (0.55 + 0.6 * lick + 0.9 * heart) * (1.0 - torn);
}

float bayer4(vec2 p) {
  ivec2 q = ivec2(mod(p, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[q.y * 4 + q.x]) + 0.5) / 16.0;
}

void main() {
  vec3 eye = uEye - uFoot.xyz;
  vec3 dir = normalize(vAt - eye);
  // in and out of the round column it is in
  float far = uGirth.x * 1.5;
  float a = dot(dir.xz, dir.xz), b = dot(eye.xz, dir.xz), c = dot(eye.xz, eye.xz) - far * far;
  float d = b * b - a * c;
  if (d <= 0.0 || a < 1e-5) discard;
  float s0 = max(0.0, (-b - sqrt(d)) / a), s1 = (-b + sqrt(d)) / a;
  if (s1 <= s0) discard;
  float pitch = bayer4(gl_FragCoord.xy + 2.0), by = (s1 - s0) / ${steps.toFixed(1)};
  float sum = 0.0;
  for (int i = 0; i < ${steps}; i++) sum += heatAt(eye + dir * (s0 + by * (float(i) + pitch)));
  float deep = sum * by / uGirth.x; // how much of it the eye looks through
  float y = clamp((eye.y + dir.y * (s0 + s1) * 0.5) / uFoot.w, 0.0, 1.0);
  float heat = clamp(1.0 - exp(-deep * 0.92), 0.0, 0.995);
  heat *= 1.0 - 0.3 * smoothstep(0.35, 1.0, y); // (cooler, and redder, where it goes up into its smoke)
  heat *= smoothstep(0.6, 1.9, length(eye.xz)); // it thins as the eye comes into it
  if (flameHides(heat) <= flameHides(1.0) * bayer4(gl_FragCoord.xy)) discard; // each pixel is the flame's or the world's
  if (uMark >= 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, uMark); return; }
  gl_FragColor = vec4(flameRamp(0, max(heat, 0.12)) * flameShine(heat), 0.94);
}
`;
