/**
 * A far view past a film's window (2026-12-26; tools/film/matte, render/film/matteView.ts): pictures of a town in four layers, each at its own distance, so that they part as the lens moves, with what
 * no picture has laid between and behind them: mist that drifts by the moon's light, windows that are lit one after another, water that is never still, a sky, a moon too near, and what stands behind
 * the town as tall as the sky. Pure GLSL.
 */

export const MATTE_VERT = /* glsl */ `
varying vec3 vWay;
void main() {
  vWay = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position = p.xyww;
}
`;

export const MATTE_FRAG = /* glsl */ `
varying vec3 vWay;
uniform sampler2D tLitA, tLitB, tLitC, tLitD; // how each layer is lit...
uniform sampler2D tDataA, tDataB, tDataC, tDataD; // ...and how a room's light lies in its windows, whose they are, and how far off all of it is
uniform sampler2D tMoon;
uniform vec4 uLayers[4]; // each layer: metres to it, the nearest and the farthest in it, how much mist is before it
uniform vec3 uFrom; // where the view was taken from
uniform vec3 uSpan; // the tangent of half its breadth, of its foot and of its head
uniform vec4 uMoon; // the way to it, and its radius (radians)
uniform float uTime;
uniform float uWake; // how much of the town has lit its windows
uniform float uStir; // how plainly what stands behind it is seen
uniform float uGain;

float hash1(float x) { return fract(sin(x * 91.3458) * 47453.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += a * noise2(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
    a *= 0.5;
  }
  return sum;
}

// The light the air takes from the moon, that way.
vec3 airOf(vec3 dir, float off) {
  vec3 far = mix(vec3(0.03, 0.074, 0.1), vec3(0.005, 0.012, 0.03), clamp(dir.y * 2.4 + 0.12, 0.0, 1.0));
  return far + vec3(0.29, 0.4, 0.34) * (0.7 * exp(-off * 7.0) + 0.26 * exp(-off * 2.6));
}

// What stands behind the town: limbs, or roots, or towers that move; how much of the sky each shuts out.
float standing(vec3 dir) {
  float up = dir.y / -dir.z, across = dir.x / -dir.z;
  float shut = 0.0;
  for (int i = 0; i < 11; i++) {
    float k = float(i), r = hash1(k + 1.7);
    float tall = 0.34 + 0.34 * hash1(k * 3.1 + 0.4);
    float h = clamp(up / tall, 0.0, 1.0);
    float foot = -0.52 + 0.116 * k + 0.06 * (r - 0.5);
    float lean = (0.05 - foot) * 0.5 * h * h;
    float sway = 0.075 * h * h * sin(uTime * (0.16 + 0.1 * r) + k * 2.1 - h * 2.6) + 0.05 * h * h * h * sin(uTime * 0.31 + k * 4.3 - h * 6.0);
    float wide = (0.017 + 0.013 * r) * pow(1.0 - h, 0.75) * (1.0 + 0.07 * sin(h * 60.0 + k));
    float at = abs(across - foot - lean - sway);
    shut = max(shut, smoothstep(wide + 0.0016, wide - 0.0016, at) * step(up, tall));
  }
  return shut;
}

vec3 skyOf(vec3 dir) {
  float off = acos(clamp(dot(dir, uMoon.xyz), -1.0, 1.0));
  vec3 c = airOf(dir, off);
  vec3 cell = floor(dir * 190.0);
  float star = hash3(cell);
  float spot = length(fract(dir * 190.0) - 0.5);
  c += vec3(0.8, 0.95, 1.0) * step(0.991, star) * smoothstep(0.36, 0.04, spot) * (0.5 + 0.5 * sin(uTime * (1.0 + 2.0 * hash3(cell + 3.0)) + star * 90.0)) * smoothstep(0.04, 0.3, dir.y) * smoothstep(uMoon.w * 1.2, uMoon.w * 3.0, off);
  // a curtain of light
  float fold = noise2(vec2(dir.x * 7.0 + uTime * 0.05, uTime * 0.04)) * 0.6 + noise2(vec2(dir.x * 23.0 - uTime * 0.09, 3.0)) * 0.4;
  float veil = smoothstep(0.4, 0.8, fold) * smoothstep(0.12, 0.34, dir.y) * smoothstep(0.75, 0.3, dir.y);
  c += vec3(0.03, 0.15, 0.1) * veil * (0.65 + 0.35 * noise2(vec2(dir.x * 90.0, uTime * 0.5)));
  // the moon
  vec3 side = normalize(cross(vec3(0, 1, 0), uMoon.xyz)), top = cross(uMoon.xyz, side);
  vec2 on = vec2(-dot(dir, side), -dot(dir, top)) / sin(uMoon.w);
  float disc = smoothstep(1.0, 0.985, length(on));
  c = mix(c, texture(tMoon, on * 0.4985 + 0.5).rgb * vec3(1.06, 1.12, 0.96), disc);
  // what stands there, in the farthest air
  float shut = standing(dir) * uStir;
  c = mix(c, airOf(dir, off) * 0.4 + vec3(0.003, 0.009, 0.012), shut * 0.95);
  // banks of cloud, their edges lit where the moon is behind them
  vec2 p = dir.xz / max(dir.y + 0.24, 0.05);
  float thick = fbm(p * vec2(1.25, 2.6) + vec2(uTime * 0.012, 0.0));
  float bank = smoothstep(0.5, 0.72, thick);
  vec3 lit = airOf(dir, off) * 0.55 + vec3(0.62, 0.74, 0.62) * exp(-off * 6.5) * smoothstep(0.8, 0.5, thick);
  return mix(c, lit, bank * 0.8 * smoothstep(-0.02, 0.1, dir.y));
}

// One layer before all that has been laid behind it.
vec3 laid(vec3 behind, sampler2D lit, sampler2D data, vec4 how, vec3 dir, float seed) {
  float far = (uFrom.z - how.x - cameraPosition.z) / dir.z;
  vec3 p = cameraPosition + dir * far;
  vec2 k = (p.xy - uFrom.xy) / how.x;
  vec2 uv = vec2(k.x / (2.0 * uSpan.x) + 0.5, (uSpan.z - k.y) / (uSpan.z - uSpan.y));
  vec2 edge = smoothstep(vec2(0.0), vec2(0.004), uv) * smoothstep(vec2(1.0), vec2(0.996), uv);
  uv = clamp(uv, 0.001, 0.999);
  vec4 told = texture(data, uv, step(1.5, seed)); // (a far window is a few pixels: read softer, it is a light and no cross)
  float whose = texelFetch(data, ivec2(uv * vec2(textureSize(data, 0))), 0).g;
  float d = mix(how.y, how.z, told.b);
  float wet = step(0.05, whose) * step(whose, 0.17);
  float ripple = noise2(vec2(k.x * d * 0.9, d * 0.35 + uTime * 0.8)) - 0.5 + 0.6 * (noise2(vec2(k.x * d * 2.7 + 9.0, d * 0.9 - uTime * 1.3)) - 0.5);
  vec4 c = texture(lit, clamp(uv + wet * vec2(0.12, 0.6) * ripple / d, 0.001, 0.999));
  vec3 col = c.rgb * uGain;
  col /= 1.0 + 0.55 * max(max(col.r, col.g), col.b); // (the moon on a wet street is no snow)
  // whose window it is, and whether anyone has lit it yet
  float lamp = step(0.2, whose), when = hash1(floor(whose * 63.0 + 0.5) + seed * 17.0);
  float since = (uWake * 1.12 - when) * 12.0;
  float on = lamp * smoothstep(0.0, 0.35, since) * (since < 2.0 ? 0.55 + 0.45 * step(0.35, noise2(vec2(uTime * 14.0, when * 50.0))) : 1.0) * (0.92 + 0.08 * sin(uTime * (2.0 + 3.0 * when) + when * 40.0));
  vec3 tone = hash1(when * 71.0 + 5.0) < 0.74 ? vec3(1.0, 0.56, 0.19) : vec3(0.42, 0.95, 0.5);
  col += tone * (0.9 + 0.9 * hash1(when * 13.0)) * told.r * on;
  float spill = 0.6 * textureLod(data, uv, 3.6).r + 0.9 * textureLod(data, uv, 5.2).r; // what the windows lay on the walls about them, and on the air
  col += vec3(1.0, 0.48, 0.15) * spill * uWake * (0.4 + 2.2 * c.rgb) * c.a;
  // the mist, thicker over the water, and going by
  vec3 at = cameraPosition + dir / max(-dir.z, 0.05) * d;
  float low = exp(-max(at.y + 9.0, 0.0) / 8.0);
  float drift = 0.45 + 1.1 * fbm(vec2(at.x * 0.045 + uTime * 0.05 + seed * 5.0, at.y * 0.11 - uTime * 0.012 + seed));
  float mist = 1.0 - exp(-d * how.w * (0.0026 + 0.0085 * low * drift));
  float off = acos(clamp(dot(dir, uMoon.xyz), -1.0, 1.0));
  vec3 air = airOf(dir, off) * (0.6 + 0.6 * drift) + vec3(0.06, 0.03, 0.011) * uWake * low;
  col = mix(col, air + tone * told.r * on * 0.25, mist);
  return mix(behind, col, c.a * edge.x * edge.y);
}

void main() {
  vec3 dir = normalize(vWay);
  if (dir.z > -0.05) {
    gl_FragColor = vec4(0.02, 0.03, 0.045, 1.0);
    return;
  }
  vec3 c = skyOf(dir);
  c = laid(c, tLitD, tDataD, uLayers[3], dir, 4.0);
  c = laid(c, tLitC, tDataC, uLayers[2], dir, 3.0);
  c = laid(c, tLitB, tDataB, uLayers[1], dir, 2.0);
  c = laid(c, tLitA, tDataA, uLayers[0], dir, 1.0);
  gl_FragColor = vec4(c, 1.0);
}
`;
