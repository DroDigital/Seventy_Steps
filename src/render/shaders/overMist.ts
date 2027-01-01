/** What is laid over the mist and not under it (render/overMist.ts): how much of it the mist between it and the lens lets through, and whether the world stands before it. */

/** For the vertex stage; needs `uCamPos`. */
export const CLEAR_TO_GLSL = /* glsl */ `
uniform vec4 uFog;
uniform vec4 uFogAir;
uniform vec2 uFogStart;
// The share of a thing's light that the mist between it and the lens lets through: the low mist and the haze, without their banks.
float clearTo(vec3 p, float d) {
  float gone = max(d - 0.5 * (uFogStart.x + uFogStart.y), 0.0);
  float a = max(uCamPos.y - uFog.z, 0.0), b = max(p.y - uFog.z, 0.0);
  float low = uFog.x * 0.5 * (exp(-a / uFog.y) + exp(-b / uFog.y));
  return exp(-(low + uFogAir.x) * gone);
}
`;

/** The same for what hangs high or stands far off (2027-01-01): the mist thins with the height, and all of it along the way is told, where `clearTo` takes the mean of its two ends. */
export const CLEAR_FAR_GLSL = /* glsl */ `
uniform vec4 uFog;
uniform vec4 uFogAir;
uniform vec2 uFogStart;
float airAlong(float a, float b, float thins) {
  float x = exp(-max(a, 0.0) / thins), y = exp(-max(b, 0.0) / thins), rise = abs(b - a) / thins;
  return rise < 0.02 ? 0.5 * (x + y) : abs(x - y) / rise;
}
float clearFar(vec3 p, float d) {
  float gone = max(d - 0.5 * (uFogStart.x + uFogStart.y), 0.0), a = uCamPos.y - uFog.z, b = p.y - uFog.z;
  return exp(-(uFog.x * airAlong(a, b, uFog.y) + uFogAir.x * airAlong(a, b, uFogAir.y)) * gone);
}
`;

/** For the fragment stage: `hidden()`, whether the world stands before this pixel of it, and `worldMetres()`, how far off the world is there. */
export const BEHIND_GLSL = /* glsl */ `
uniform highp sampler2D tDepth;
uniform vec2 uLens; // the lens's own two numbers for depth
bool hidden() { return gl_FragCoord.z > texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; }
float worldMetres() {
  float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r;
  return d >= 0.99999 ? 1000.0 : uLens.y / (d * 2.0 - 1.0 + uLens.x);
}
`;
