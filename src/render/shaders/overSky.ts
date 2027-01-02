/**
 * What the far land leaves in the picture's alpha where the thing in the night sky is behind it (2026-12-29; docs/OUTSIDENESS.md 4). That thing's pixels carry a mark of their
 * own there (shaders/claimDome.ts), by which they leave their realm's grade, and a pixel can be marked for the one or for the other, never for half of each. So while it is open,
 * what covers the sky in part covers a pixel or leaves it, by the 4 by 4 pattern. At every other time this changes nothing.
 */

export const OVER_SKY_GLSL = /* glsl */ `
uniform float uClaimed; // 1 while there is any of it in the sky (render/claimSky.ts)
vec4 overSky(vec4 c) {
  if (uClaimed < 0.5 || c.a <= 0.0 || c.a >= 1.0) return c;
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(gl_FragCoord.xy, 4.0));
  return c.a > (m[q.x + q.y * 4] + 0.5) / 16.0 ? vec4(c.rgb / c.a, 1.0) : vec4(0.0);
}
`;
