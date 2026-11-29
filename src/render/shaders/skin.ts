/**
 * A creature's model in the world's material (docs/CREATURE_MODELS.md §7; `CREATURE_MODEL` in shaders/world.ts): GPU skinning
 * from a float texture that holds, for each creature drawn, a row of its own state and its bones' matrices in the world, and
 * the treatments a creature's picture has, carried to a body: its realm's tone and the lantern's reveal of its own colours
 * (shaders/spriteGrade.ts), the texels that are lit of themselves (eyes), the texels that go as it dies, the bands that slip
 * for what was never there, and the cold rim of an eldritch form.
 *
 * A row of `uBones`: four texels of state, then three texels a bone (the rows of a 3x4 matrix that carries a rest point to where
 * it is drawn, the creature's place, facing and size in it).
 *   state 0: how lit of itself (a blow's flash), how far dithered away (1 - opacity), how far gone texel by texel, how far it slips
 *   state 1: its realm tone (render/spriteTone.ts: cos, sin, lift, fill)
 *   state 2: its height in metres, its feet's height in the world, a seed of its own, spare
 */

/** Texels of state before the bones in a row. */
export const SKIN_HEADER = 4;

export const SKIN_VERT = /* glsl */ `
uniform highp sampler2D uBones;
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
attribute float aRow; // an instance's row of uBones
varying vec4 vBody;
varying vec4 vTone;
float bodyLit; // the instance's own light, where a material has uEmissive
#define uEmissive bodyLit

void skinRows(float bone, int row, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2) {
  int x = ${SKIN_HEADER} + int(bone + 0.5) * 3;
  r0 += w * texelFetch(uBones, ivec2(x, row), 0);
  r1 += w * texelFetch(uBones, ivec2(x + 1, row), 0);
  r2 += w * texelFetch(uBones, ivec2(x + 2, row), 0);
}

/** The vertex as its bones have it, in the world; its state is read on the way. */
void skinBody(vec3 p, vec3 n, out vec3 wp, out vec3 wn) {
  int row = int(aRow + 0.5);
  vBody = texelFetch(uBones, ivec2(0, row), 0);
  vTone = texelFetch(uBones, ivec2(1, row), 0);
  vec4 own = texelFetch(uBones, ivec2(2, row), 0);
  bodyLit = vBody.x;
  vec4 r0 = vec4(0.0), r1 = vec4(0.0), r2 = vec4(0.0);
  skinRows(aSkinIndex.x, row, aSkinWeight.x, r0, r1, r2);
  if (aSkinWeight.y > 0.0) skinRows(aSkinIndex.y, row, aSkinWeight.y, r0, r1, r2);
  if (aSkinWeight.z > 0.0) skinRows(aSkinIndex.z, row, aSkinWeight.z, r0, r1, r2);
  if (aSkinWeight.w > 0.0) skinRows(aSkinIndex.w, row, aSkinWeight.w, r0, r1, r2);
  vec4 p1 = vec4(p, 1.0);
  wp = vec3(dot(r0, p1), dot(r1, p1), dot(r2, p1));
  wn = normalize(vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)));
  float weird = vBody.w;
  if (weird > 0.0) { // what was never there will not hold its shape: bands of it slip aside and snap back, as the picture's rows did
    float band = floor((wp.y - own.y) / max(own.x, 0.01) * 12.0);
    float beat = floor(uTime * (2.0 + 6.0 * weird));
    float on = step(1.0 - 0.2 * weird, fract(sin(band * 12.9898 + beat * 78.233 + own.z) * 43758.5453));
    float side = (fract(sin(beat * 39.3468 + band * 11.135 + own.z) * 24634.6345) - 0.5) * 0.3 * own.x * weird;
    vec3 across = normalize(vec3(uCamPos.z - wp.z, 0.0, wp.x - uCamPos.x) + vec3(1e-4, 0.0, 0.0));
    wp += across * on * side;
  }
}
`;

/** Declarations for the fragment stage: the state, and what replaces the material's uniforms for a body drawn many at once. */
export const SKIN_FRAG_HEAD = /* glsl */ `
varying vec4 vBody; // how lit of itself, how far dithered away, how far gone, how far it slips
varying vec4 vTone;
#define uEmissive vBody.x
#define uGhost vBody.y
uniform float uModelRim; // an eldritch form's cold rim
uniform vec2 uSpriteReveal;
uniform float uSpriteRevealMost;
uniform float uSpriteWarm;
uniform vec2 uEyeRange;
`;

/** After the lit colour `col` is made: `tex4` is the texel with its alpha (how far it is lit of itself), `lanternLuma` the lantern's light there, `n` the normal, `toEye`. */
export const SKIN_FRAG_APPLY = /* glsl */ `
  {
    float shown = smoothstep(uSpriteReveal.x, uSpriteReveal.y, lanternLuma);
    col = spriteGraded(col, spriteToneBack(vTone, 1.0 - shown * uSpriteRevealMost)); // its realm's colours; its own in the lantern's light (shaders/spriteGrade.ts)
    if (uModelRim > 0.0) { // an eldritch form: a cold violet and corpse-teal clinging to its edges, breathing
      float drift = vnoise(vWorld.xy * 3.1 + vec2(sin(uTime * 0.3), -uTime * 0.45));
      float rim = smoothstep(0.45, 0.95, 1.0 - max(dot(n, toEye), 0.0)) * (0.42 + 0.58 * drift);
      col = col * vec3(0.90, 0.89, 0.94) + mix(vec3(0.22, 0.10, 0.32), vec3(0.10, 0.26, 0.22), smoothstep(0.25, 0.85, drift)) * rim * (0.72 + 0.28 * sin(uTime * 1.9)) * 0.46 * uModelRim;
    }
    col = mix(col, tex4.rgb * 1.15, tex4.a * (1.0 - smoothstep(uEyeRange.x, uEyeRange.y, distance(cameraPosition, vWorld)))); // eyes and marks keep their light in the dark, until too far to pick out
    if (vBody.z > 0.0) { // dying: it goes texel by texel, a rim of its matter's light about what is going
      vec2 texel = floor(uv * vec2(textureSize(uMap, 0)));
      float go = hash12(texel * 0.37 + 3.1);
      if (go < vBody.z) discard;
      col += vec3(0.5, 0.42, 0.3) * smoothstep(vBody.z + 0.08, vBody.z, go) * 0.5;
    }
  }
`;

/** Depth only, for the moon's, the lantern's and the lamps' maps (render/models/modelBatch.ts): the same skin, the same texels gone. */
export const SKIN_CAST_VERT = /* glsl */ `
uniform highp sampler2D uBones;
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
attribute float aRow;
varying vec2 vUv;
varying vec4 vBody;
void main() {
  int row = int(aRow + 0.5);
  vBody = texelFetch(uBones, ivec2(0, row), 0);
  vec4 r0 = vec4(0.0), r1 = vec4(0.0), r2 = vec4(0.0);
  for (int k = 0; k < 4; k++) {
    float w = aSkinWeight[k];
    if (w <= 0.0) continue;
    int x = ${SKIN_HEADER} + int(aSkinIndex[k] + 0.5) * 3;
    r0 += w * texelFetch(uBones, ivec2(x, row), 0);
    r1 += w * texelFetch(uBones, ivec2(x + 1, row), 0);
    r2 += w * texelFetch(uBones, ivec2(x + 2, row), 0);
  }
  vec4 p1 = vec4(position, 1.0);
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(dot(r0, p1), dot(r1, p1), dot(r2, p1), 1.0);
}
`;

export const SKIN_CAST_FRAG = /* glsl */ `
uniform vec2 uPage; // the page's size in texels
uniform float uCastLeast; // a body dithered further away than this casts nothing
varying vec2 vUv;
varying vec4 vBody;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  if (vBody.y > uCastLeast) discard;
  if (vBody.z > 0.0 && hash12(floor(vUv * uPage) * 0.37 + 3.1) < vBody.z) discard;
  gl_FragColor = vec4(1.0);
}
`;
