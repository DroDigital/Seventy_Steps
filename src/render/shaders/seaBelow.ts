/**
 * What shines under the sea (2026-12-31; docs/HORIZON.md; render/sights/below.ts sets it), seen through the water as water shows things: the eye's
 * ray is bent into it at the ripple it meets, and goes down to where the light is, so all of it swims, and what lies deeper slides against what lies
 * nearer as one walks. A city's lights, terrace within terrace and its avenues between them, at four depths; and one great thing going by, two rows of lamps
 * down its sides, light running along them, its feelers strung out behind it, and the dark of its body between. A chunk of the sea's shader. Render only.
 */

import * as THREE from 'three';

/** The sea's uniforms for it: one set, whoever is under the water. */
export const SEA_BELOW = {
  uCity: { value: new THREE.Vector4(0, 0, 1, 0) }, // its middle (x, z), its radius, and how bright it is now
  uCityLight: { value: new THREE.Vector3(0.4, 0.9, 0.7) },
  uGoing: { value: new THREE.Vector4(0, 0, 0, 0) }, // its brow (x, z), the way it goes (yaw), and how bright it is now
  uGoingBody: { value: new THREE.Vector4(30, 3, 0, 5) }, // its length, its half-breadth, its own time, how deep it goes
  uGoingLight: { value: new THREE.Vector3(0.5, 0.85, 0.95) },
};

export const SEA_BELOW_GLSL = /* glsl */ `
uniform vec4 uCity; uniform vec3 uCityLight; uniform vec4 uGoing; uniform vec4 uGoingBody; uniform vec3 uGoingLight;
float lampHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float fbmGlow(vec2 p) { // slow wide patches, for the light a whole city gives the water over it
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lampHash(i), lampHash(i + vec2(1.0, 0.0)), f.x), mix(lampHash(i + vec2(0.0, 1.0)), lampHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float glowDot(vec2 d, float w) { return exp(-dot(d, d) / (w * w)); }

vec3 cityBelow(vec2 p, vec2 slant) {
  float sum = 0.0;
  for (int k = 0; k < 4; k++) {
    float deep = 7.0 + 9.0 * float(k);
    vec2 q = p + slant * deep - uCity.xy;
    float r = length(q);
    if (r > uCity.z) continue;
    float a = atan(q.x, q.y) / 6.28318 + 0.5;
    float layer = float(k) * 7.0;
    float wide = 0.75 + 0.05 * deep; // the deeper, the softer
    // its terraces: rings of lamps, each ring with its gaps
    float ring = floor(r / 11.0);
    float n = floor(5.0 + ring * 6.0);
    float cell = floor(a * n);
    float on = 0.8 * step(0.3, lampHash(vec2(cell + layer, ring)));
    vec2 off = vec2((fract(a * n) - 0.5) / n * 6.28318 * r, (fract(r / 11.0) - 0.5) * 11.0);
    float lamp = on * glowDot(off, wide) * (0.5 + 0.8 * lampHash(vec2(ring, cell + layer + 3.0)));
    // its avenues, seven of them, a lamp every few metres
    float way = (fract(a * 7.0 + 0.09 * float(k)) - 0.5) / 7.0 * 6.28318 * r;
    lamp += 1.25 * glowDot(vec2(way, (fract(r / 4.2) - 0.5) * 4.2), wide * 0.8) * smoothstep(4.0, 14.0, r);
    // a light goes out from its middle and comes to its walls
    float pulse = 0.55 + 0.45 * sin(r * 0.13 - uTime * 0.7 + float(k)) * sin(uTime * 0.21 + a * 6.28318);
    sum += 1.6 * lamp * pulse * exp(-deep * 0.028) * (1.0 - smoothstep(0.62, 1.0, r / uCity.z));
  }
  vec2 q = p + slant * 24.0 - uCity.xy;
  float mid = fbmGlow(q * 0.055 + uTime * 0.02);
  sum += (0.12 + 0.3 * mid) * exp(-dot(q, q) / (uCity.z * uCity.z) * 3.2); // and the water about it lit by them all
  return uCityLight * 1.15 * (1.0 - exp(-sum)) * uCity.w; // (the nearest street is no brighter than a lamp)
}

// rgb: its light; a: how much of it is its body, dark
vec4 goingBelow(vec2 p, vec2 slant) {
  vec2 q = p + slant * uGoingBody.w - uGoing.xy;
  vec2 ahead = vec2(sin(uGoing.z), cos(uGoing.z));
  float u = -dot(q, ahead); // metres behind its brow
  float w = dot(q, vec2(ahead.y, -ahead.x));
  float len = uGoingBody.x;
  if (u < -14.0 || u > len * 2.0 || abs(w) > uGoingBody.y * 6.0) return vec4(0.0);
  float t = uGoingBody.z;
  w -= (0.12 + 0.035 * max(u, 0.0)) * sin(u * 0.27 - t * 1.5) * min(1.0, uGoingBody.y * 0.5);
  float along = clamp(u / len, 0.0, 1.0);
  float half_ = uGoingBody.y * pow(sin(3.14159 * pow(clamp(along * 0.94 + 0.03, 0.0, 1.0), 0.62)), 0.8);
  float inside = step(-0.5, u) * step(u, len);
  float shape = inside * (1.0 - smoothstep(half_ * 0.75, half_ * 1.1 + 0.2, abs(w)));
  float run = 0.3 + 0.9 * pow(0.5 + 0.5 * sin(u * 0.42 - t * 3.1), 3.0); // light runs down it
  float gap = 1.45;
  float s = (fract(u / gap) - 0.5) * gap;
  float rows = glowDot(vec2(abs(w) - half_ * 0.8, s), 0.3) + 0.5 * glowDot(vec2(abs(w) - half_ * 0.42, (fract(u / 2.6 + 0.3) - 0.5) * 2.6), 0.24);
  float sum = inside * rows * run * 1.5;
  sum += inside * 0.2 * exp(-w * w / max(half_ * half_ * 1.6, 0.05)) * (0.6 + 0.5 * run); // a glow in all its flesh
  float off = max(abs(u - len * 0.42) - len * 0.34, 0.0); // and the water all about it lit
  sum += 0.17 * exp(-(w * w + off * off) / (uGoingBody.y * uGoingBody.y * 5.0));
  sum += 1.9 * (glowDot(vec2(abs(w) - uGoingBody.y * 0.36, u - uGoingBody.y * 0.55), 0.46)); // its two foremost lamps
  if (u > len * 0.72) { // its feelers, five of them, beaded
    float f = (u - len * 0.72) / (len * 1.2);
    for (int k = 0; k < 5; k++) {
      float o = (float(k) - 2.0) * uGoingBody.y * (0.2 + 0.34 * f) + 0.7 * sin(u * 0.34 - t * 1.2 + float(k) * 1.9) * f * 2.0;
      sum += exp(-(w - o) * (w - o) * 16.0) * (0.12 + 0.75 * smoothstep(0.55, 1.0, sin(u * 2.3 - t * 1.1 + float(k) * 2.4))) * (1.0 - smoothstep(0.35, 1.0, f)) * (0.35 + 0.65 * run);
    }
  }
  return vec4(uGoingLight * sum, shape) * uGoing.w;
}

// what is under the water at p, seen along -v through the face n, the bed depth metres down
vec4 seaBelow(vec3 p, vec3 v, vec3 n, float depth) {
  if (uCity.w + uGoing.w <= 0.0) return vec4(0.0);
  vec3 d = refract(-v, normalize(vec3(n.x * 0.3, n.y, n.z * 0.3)), 0.75); // (the small waves would tear it to sparks)
  vec2 slant = d.xz / max(-d.y, 0.35);
  vec4 o = vec4(0.0);
  if (uCity.w > 0.0) o.rgb += cityBelow(p.xz, slant);
  if (uGoing.w > 0.0) o += goingBelow(p.xz, slant);
  return o * smoothstep(0.7, 2.6, depth);
}
`;
