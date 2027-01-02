/**
 * The face in the stars (render/skyFace.ts; data/skyAir.ts STAR_FACE): in one realm's sky, where nobody would swear to it, the stars lie a little thicker here
 * and are missing there. A small grey picture of it (public/far/star_face.webp) says how likely each cell of that piece of the sky is to hold a star, and
 * how much of the light of those too faint to be told apart lies between them, which the picture's own dither breaks into grain; no outline of it is
 * ever drawn. It stands by direction alone and does not wheel with the rest: the night turns, and it stays.
 */

const F = (n: number): string => n.toFixed(4);

/** Places for a star to a radian of it: a pixel and a half of the picture each at the game's own size, and each star a round point somewhere in its own (2027-01-02: the whole of its cell was lit, and it was a cloud of grey squares). */
const GRAIN = 205;
/** How many of them hold one where it is lightest: how thick they lie is all that makes it. */
const SHARE = 0.2;
/** How wide such a point is, in pixels from its middle to where it is gone. */
const POINT = 0.95;

/** Where it is, and how dark: what the sky and the true stars (shaders/starPoints.ts) both ask of it. */
export const FACE_AT_GLSL = /* glsl */ `
uniform sampler2D uFace; // how light it is
uniform float uFaceIn; // 0..1: how much of it there is now
uniform vec3 uFaceAt; // toward its middle
uniform float uFaceSize; // half its width, radians

// the place of d on its picture, -1..1 each way (past 1: not on it)
vec2 faceAt(vec3 d) {
  vec3 o = normalize(uFaceAt);
  if (dot(d, o) < 0.0) return vec2(9.0);
  vec3 t1 = normalize(cross(o, vec3(0.0, 1.0, 0.0)));
  return vec2(dot(d, t1), dot(d, cross(t1, o))) / uFaceSize;
}
float faceSoft(vec2 p) { return textureLod(uFace, vec2(0.5 + 0.5 * p.x, 0.5 - 0.5 * p.y), 0.0).r; }
// how far the other stars are missing there: its eyes
float faceHides(vec2 p, float soft) { return (1.0 - soft) * (1.0 - smoothstep(0.5, 0.95, length(p))); }
`;

/** `FACE_AT_GLSL`, `hash` and `vnoise` before it. */
export const FACE_GLSL = /* glsl */ `
// x: the faint stars that make it, y: the light between them, z: how far the other stars are missing (its eyes), w: how far the cloud is thin before it
vec4 faceLight(vec3 d) {
  vec2 p = faceAt(d);
  float r = length(p);
  if (r > 1.0) return vec4(0.0);
  float soft = faceSoft(p);
  vec2 cell = floor(p * uFaceSize * ${F(GRAIN)});
  float there = textureLod(uFace, 0.5 + 0.5 * vec2(cell.x + 0.5, -cell.y - 0.5) / (uFaceSize * ${F(GRAIN)}), 0.0).r;
  there = there * (1.55 - 0.55 * there); // (its dark side is thin with them, and not empty)
  float s = hash(vec3(cell, 5.0));
  float bright = hash(vec3(cell, 9.0)); // a few of them bright, and most of them hardly there, as stars are
  float drift = 0.75 + 0.5 * vnoise(cell * 0.09 + 3.0); // they lie in drifts, so that no part of it is evenly strewn
  float px = max(skyPx, 0.0008) * ${F(GRAIN)};
  vec2 at = 0.5 + 0.5 * (vec2(hash(vec3(cell, 13.0)), hash(vec3(cell, 17.0))) - 0.5);
  float round_ = 1.0 - smoothstep(0.25, 1.0, length(p * uFaceSize * ${F(GRAIN)} - cell - at) / (px * ${F(POINT)}));
  float star = step(1.0 - ${F(SHARE)} * smoothstep(0.06, 0.8, there) * drift, s) * round_ * (0.3 + 0.8 * bright * bright * bright * bright * bright) * (0.75 + 0.25 * sin(uTime * (0.6 + bright) + bright * 60.0));
  return vec4(star, soft, faceHides(p, soft), 1.0 - smoothstep(0.35, 1.0, r));
}
`;
