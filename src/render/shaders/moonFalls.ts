/**
 * How the moon's light falls on a face (2026-12-31, asked: "buildings and trees continue to cast harsh shadows from the moon, even when the moon is obscured by clouds"). A bare moon lights what is
 * turned to her and nothing else. Behind a cloud she has no side: the whole cloud is pale, most of it overhead, and a house is lit softly from above on every wall. Without its shadows alone the wall toward
 * the hidden moon stood as white as ever beside a black one. Ground lies as light as it did either way (`uMoonRound` is the share a low moon gives it).
 * `moonDisc`: how much of the moon herself is out (0..1), for what only the bare moon gives: a glint, her path on the water (render/moonShadow.ts writes it into `uShadowFar.x`).
 * Needs `uLightDir`, `uMoonRound` and `uShadowFar`.
 */
export const MOON_DISC_GLSL = /* glsl */ `
float moonDisc() {
  return uShadowFar.x >= 1.0 ? uShadowFar.x - 1.0 : 1.0;
}
`;

export const MOON_FALLS_GLSL = /* glsl */ `
/** The light of a hidden moon on a face, for each of the bare one's straight on. */
float moonVeiled(vec3 n) {
  return uMoonRound * (0.62 + 0.38 * dot(n, normalize(uLightDir + vec3(0.0, 1.2, 0.0))));
}
float moonFalls(vec3 n) {
  float disc = moonDisc();
  float bare = max(dot(n, uLightDir), 0.0);
  return disc < 1.0 ? mix(moonVeiled(n), bare, disc) : bare;
}
`;
