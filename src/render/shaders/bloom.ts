/**
 * The bloom's passes (2026-12-12; render/bloom.ts): what in the scene is brighter than `from` is gathered at half the picture's size, halved
 * again and again, and brought back up, each scale laid over the wider one beneath it, so a flame has a tight glow, a lamp a soft one and the
 * whole of a lit street a faint veil of its own light, as a lens and an eye in damp air give them. Pure GLSL.
 */

export const BLOOM_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** The bright of the scene at half size: four of its pixels to one, each weighed down by its own brightness, so one white-hot pixel of a far flame does not flash as it crosses the grid. */
export const BLOOM_BRIGHT_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform vec2 uTexel; // one pixel of the scene
uniform vec2 uFrom; // the brightness the bloom begins at, and how soft its start is
varying vec2 vUv;

vec4 bright(vec2 uv) {
  vec3 c = max(texture2D(tScene, uv).rgb, 0.0);
  float p = max(max(c.r, c.g), c.b);
  c *= smoothstep(uFrom.x, uFrom.x + uFrom.y, p);
  float w = 1.0 / (1.0 + max(max(c.r, c.g), c.b));
  return vec4(c * w, w);
}

void main() {
  vec4 sum = bright(vUv + uTexel * vec2(-0.5, -0.5)) + bright(vUv + uTexel * vec2(0.5, -0.5)) + bright(vUv + uTexel * vec2(-0.5, 0.5)) + bright(vUv + uTexel * vec2(0.5, 0.5));
  gl_FragColor = vec4(sum.rgb / max(sum.a, 1e-4), 1.0);
}
`;

/** A scale halved: the middle and four about it. */
export const BLOOM_DOWN_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel; // one pixel of the source
varying vec2 vUv;
void main() {
  vec3 sum = texture2D(tSrc, vUv).rgb * 4.0;
  sum += texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  sum += texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  sum += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
  sum += texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(sum / 8.0, 1.0);
}
`;

/** A scale laid over the wider one beneath it, which is brought up through a tent of eight taps. */
export const BLOOM_UP_FRAG = /* glsl */ `
uniform sampler2D tSrc; // this scale
uniform sampler2D tWide; // the wider one, half its size
uniform vec2 uTexel; // one pixel of the wider one
uniform float uWide; // the share of the picture the wider one keeps
varying vec2 vUv;
void main() {
  vec3 wide = texture2D(tWide, vUv + uTexel * vec2(-1.0, 0.0)).rgb + texture2D(tWide, vUv + uTexel * vec2(1.0, 0.0)).rgb + texture2D(tWide, vUv + uTexel * vec2(0.0, -1.0)).rgb + texture2D(tWide, vUv + uTexel * vec2(0.0, 1.0)).rgb;
  wide += 2.0 * (texture2D(tWide, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tWide, vUv + uTexel * vec2(0.5, -0.5)).rgb + texture2D(tWide, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tWide, vUv + uTexel * vec2(0.5, 0.5)).rgb);
  gl_FragColor = vec4(mix(texture2D(tSrc, vUv).rgb, wide / 12.0, uWide), 1.0);
}
`;
