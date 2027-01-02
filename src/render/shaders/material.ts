/**
 * How a material answers the light (2026-12-12; docs/DECISIONS.md): what the world shader adds so the night shows what it is made of.
 *  - the moon's fill: a share of the moon's own light reaches every face out of the lit mist, cooler than the moon, so a wall turned from
 *    the moon is a dark wall and not a hole in the picture. It is the moon's: under a roof, in the darkness hook and on the Stairs of
 *    Slumber, where there is no moon, there is none of it (`uFill.x` is eased to nothing under a roof by render/nightFx.ts);
 *  - gloss: a highlight on any face by what it is made of (`uGloss`: strength, tightness, how much of the face's own colour the
 *    highlight keeps): iron keeps a tight glint in its own colour, leather a broad soft one, painted and damp wood a faint one, slate a
 *    cold one under the moon, and stone none: stone is rough and drinks the light. Cloth has none either, and throws no streak where it
 *    lies on a floor (its tightness is 0). Rain and a realm's standing damp wet every face;
 *  - grime: rain's streaks down a wall and moss on its ledges (`uGrime`: streaks, moss), by where a face is in the world, so no two
 *    walls weather alike (the green at a wall's foot is baked into its vertices: render/meshKit.ts `groundShade`);
 *  - a road's wear (`uRoad`): cobbles gone where the earth shows through, dirt drifted in from its ragged edges, water standing in
 *    its hollows.
 * Pure GLSL; the numbers are `MATERIAL` in data/fxTuning.ts.
 */

export const MATERIAL_UNIFORMS = /* glsl */ `
uniform vec3 uFill; // the moon's fill: its share of the moon's light, how much of that a face turned down keeps, how far it is cooled
uniform vec3 uGloss; // this material's highlight: strength, tightness, the share of its own colour the highlight keeps (metal)
#ifdef FIGURE_LIT
#define uMoss vec3(1.0) // (nobody has moss on them: a person's material has no room for what it never asks)
#else
uniform vec3 uMoss; // what grows where the wet lies: what the stone's colour is multiplied by, the realm's own
#endif
uniform vec2 uGrime; // this material's weathering: streaks down what stands upright, moss on its ledges
uniform vec4 uRoad; // a road's wear: cobbles gone, dirt drifted in, standing water, how ragged its edge is
uniform vec3 uLeafGlow; // the light the realm's leaves give of themselves (a dreaming realm's luminous growth)
uniform float uSoak; // the realm's standing damp, 0..1 (a drowned city is never dry): as the rain's, with no rain
`;

/** The vertex shader's fill: `wn` the world normal. Cooler than the moon and stronger on what faces the sky. */
export const FILL_VERT = /* glsl */ `
vec3 moonFill(vec3 wn) {
  vec3 cool = mix(vec3(1.0), vec3(0.7, 0.9, 1.18), uFill.z);
  return uLightColor * cool * uFill.x * mix(uFill.y, 1.0, 0.5 + 0.5 * wn.y);
}
`;

export const MATERIAL_FRAG = /* glsl */ `
// Rain's streaks down an upright face and the moss on a ledge: what the texel is multiplied by.
vec4 grimeOf(vec3 p, vec3 n) {
  if (uGrime.x + uGrime.y < 0.001) return vec4(1.0);
  float upright = 1.0 - smoothstep(0.35, 0.7, abs(n.y));
  float along = dot(p.xz, vec2(n.z, -n.x)); // metres along the wall
  float run = vnoise(vec2(along * 1.9, p.y * 0.16 + 3.0)); // long down it, narrow across
  float fine = vnoise(vec2(along * 6.0 + 9.0, p.y * 0.7));
  float streak = smoothstep(0.5, 0.82, run) * (0.55 + 0.45 * fine);
  float blot = smoothstep(0.55, 0.8, vnoise(vec2(along * 0.45 + 31.0, p.y * 0.5 + 7.0))); // a broad stain here and there
  float dark = uGrime.x * upright * (0.34 * streak + 0.18 * blot);
  float ledge = uGrime.y * smoothstep(0.55, 0.9, n.y) * smoothstep(0.4, 0.7, 0.6 * vnoise(p.xz * 1.6 + 13.0) + 0.4 * vnoise(p.xz * 5.0 + p.y)); // moss where the wet lies: sills, steps, the tops of walls and stones
  return vec4(vec3(1.0 - dark) * mix(vec3(1.0), uMoss, ledge), 1.0);
}

// A highlight's strength on a face whose normal is n, for a light toward l seen from v.
float glossAt(vec3 n, vec3 l, vec3 v, float power) {
  return pow(max(dot(n, normalize(l + v)), 0.0), power) * step(0.0, dot(n, l));
}
`;
