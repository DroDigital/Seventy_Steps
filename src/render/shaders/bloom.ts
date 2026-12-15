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

/** The bright of the scene at half size: four of its pixels to one, each weighed down by its own brightness, so one white-hot pixel of a far flame does not flash as it crosses the grid.
 * 2026-12-15: its alpha is the same brightness (the mean of its channels) weighed by how far off what shines stands (`uFar`, from the scene's depth),
 * carried through every scale as the colour is: the post pass's mist scatters only a far light's glow (shaders/lighting.ts bloomThrough), never a near torch's. */
export const BLOOM_BRIGHT_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tDepth; // the scene's depth (none: every light counts as far)
uniform mat4 uProjInv;
uniform vec3 uFar; // metres where a light begins to count as far, and where it wholly does; z: 1 when the depth is given
uniform vec2 uTexel; // one pixel of the scene
uniform vec2 uFrom; // the brightness the bloom begins at, and how soft its start is
varying vec2 vUv;

float farness(vec2 uv) {
  if (uFar.z < 0.5) return 1.0;
  float d = texture2D(tDepth, uv).r;
  vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return smoothstep(uFar.x, uFar.y, length(v.xyz / v.w));
}

float farSum; // (the brightness weighed by its farness, summed over the four taps)
vec4 bright(vec2 uv) {
  vec3 c = max(texture2D(tScene, uv).rgb, 0.0);
  float p = max(max(c.r, c.g), c.b);
  c *= smoothstep(uFrom.x, uFrom.x + uFrom.y, p);
  float w = 1.0 / (1.0 + max(max(c.r, c.g), c.b));
  farSum += (c.r + c.g + c.b) / 3.0 * w * farness(uv);
  return vec4(c * w, w);
}

void main() {
  farSum = 0.0;
  vec4 sum = bright(vUv + uTexel * vec2(-0.5, -0.5)) + bright(vUv + uTexel * vec2(0.5, -0.5)) + bright(vUv + uTexel * vec2(-0.5, 0.5)) + bright(vUv + uTexel * vec2(0.5, 0.5));
  gl_FragColor = vec4(sum.rgb, farSum) / max(sum.a, 1e-4);
}
`;

/** A scale halved: the middle and four about it. */
export const BLOOM_DOWN_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel; // one pixel of the source
varying vec2 vUv;
void main() {
  vec4 sum = texture2D(tSrc, vUv) * 4.0; // (alpha too: the far lights' share of the brightness, carried as the colour is)
  sum += texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0));
  sum += texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0));
  sum += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0));
  sum += texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0));
  gl_FragColor = sum / 8.0;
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
  vec4 wide = texture2D(tWide, vUv + uTexel * vec2(-1.0, 0.0)) + texture2D(tWide, vUv + uTexel * vec2(1.0, 0.0)) + texture2D(tWide, vUv + uTexel * vec2(0.0, -1.0)) + texture2D(tWide, vUv + uTexel * vec2(0.0, 1.0));
  wide += 2.0 * (texture2D(tWide, vUv + uTexel * vec2(-0.5, -0.5)) + texture2D(tWide, vUv + uTexel * vec2(0.5, -0.5)) + texture2D(tWide, vUv + uTexel * vec2(-0.5, 0.5)) + texture2D(tWide, vUv + uTexel * vec2(0.5, 0.5)));
  gl_FragColor = mix(texture2D(tSrc, vUv), wide / 12.0, uWide); // (alpha too, as the bright pass gives it)
}
`;
