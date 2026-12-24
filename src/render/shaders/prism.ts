/**
 * Cloth that splits the light that falls on it (Nyarlathotep, "gay with prismatic robes": docs/creature_models/nyarlathotep.md, 2026-12-24,
 * Phase 20e; `SKIN_PRISM`, data/creatureFx.ts `PRISM`). The linen is nearly white and has no colour of its own: on each pleat the light is
 * parted into its colours, from red to blue in a narrow band, and the bands move across the pleats as he turns, as the eye goes round him, and as
 * the light does. Where no light falls there are none. The band ends at blue: violet is an anomaly's, and is not in him either.
 */

const glf = (n: number): string => n.toFixed(4);

/** Pleats to the round; how deep the colours go into the white; how far a band goes across its pleat as the eye goes round him; how light a texel must be to be linen (the gold and the skin split nothing). */
export const PRISM_LOOK = { pleats: 7, deep: 0.46, slides: 0.8, linen: [0.10, 0.24] as const, wanders: 0.10 };

export const PRISM_FRAG_HEAD = /* glsl */ `
#ifdef SKIN_PRISM
varying float vPrism;
uniform vec2 uPrism; // its parts as bits by part, and the share of the colours it has (a grey, wet cloth has little)
/** The light parted: \`t\` across the band, 0 red, 1 blue; nothing past either end. */
vec3 prismBand(float t) {
  vec3 d = (vec3(t) - vec3(0.16, 0.46, 0.80)) / vec3(0.24, 0.24, 0.23);
  return exp(-d * d);
}
/** The lit colour \`col\` of cloth whose own is \`tex\`, with the light on it parted: \`n\` its normal, \`toEye\` the way to the eye. */
vec3 prismed(vec3 col, vec3 tex, vec3 n, vec3 toEye) {
  float pale = min(min(tex.r, tex.g), tex.b), full = max(max(tex.r, tex.g), tex.b);
  float linen = smoothstep(${glf(PRISM_LOOK.linen[0])}, ${glf(PRISM_LOOK.linen[1])}, pale) * (1.0 - smoothstep(0.30, 0.50, (full - pale) / max(full, 0.01)));
  if (linen <= 0.0) return col;
  float round = atan(vRest.x, vRest.z) * ${glf(PRISM_LOOK.pleats / 6.2832)};
  round += ${glf(PRISM_LOOK.wanders)} * sin(vRest.y * 5.1 + round * 1.7) + 0.5 * ${glf(PRISM_LOOK.wanders)} * sin(vRest.y * 13.0 - round * 2.3); // (a pleat does not hang as a ruler)
  float way = dot(n.xz, vec2(toEye.z, -toEye.x)); // which way the cloth turns from the eye, and how far
  float across = fract(round + ${glf(PRISM_LOOK.slides)} * way + 0.35 * n.y + 0.12 * vRest.y);
  vec3 band = prismBand(across * 1.75 - 0.12); // (the colours lie on over half of a pleat, and the rest of it is white)
  float light = dot(col, vec3(0.299, 0.587, 0.114));
  float there = max(max(band.r, band.g), band.b);
  vec3 hue = band / max(dot(band, vec3(0.299, 0.587, 0.114)), 0.12); // (as bright as the white it is parted from)
  vec3 parted = light * mix(vec3(1.0), min(hue, vec3(2.2)), ${glf(PRISM_LOOK.deep)});
  return mix(col, parted, there * linen * uPrism.y);
}
#endif
`;
