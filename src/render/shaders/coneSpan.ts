/**
 * How far a sight goes through a cone of light (render/lightShafts.ts). Along it, at `t` metres from the eye, the square of how far it is outside the
 * cone is a t² + 2 b t + c. Looking along the cone nearer to its axis than its own walls stand, `a` is less than nothing: it is inside to one side of a
 * root for good, and the other root is on the cone's image beyond its point. (Until 2026-12-25 `a` was held over nothing, and a sight up a shaft went
 * through as little as 55% of it.) Numbers alone: tests/coneSpan.test.ts runs this very text.
 */
export const CONE_SPAN_GLSL = /* glsl */ `
// where a sight is in the cone, of t0 to t1, which lie between its two ends; 'grow': by how much the cone widens to a metre of it. (1, 0) if nowhere
vec2 coneSpan(float a0, float b, float c, float grow, float t0, float t1) {
  float a = abs(a0) < 1e-6 ? (a0 < 0.0 ? -1e-6 : 1e-6) : a0;
  float disc = b * b - a * c;
  if (disc <= 0.0 && a > 0.0) return vec2(1.0, 0.0);
  float root = sqrt(max(disc, 0.0));
  float q = b < 0.0 ? root - b : -root - b; // (the two are added, never taken from each other: one root is good however small a is, and so is the other)
  float r0 = q / a;
  float r1 = abs(q) < 1e-9 ? 0.0 : c / q;
  if (a > 0.0) return vec2(max(t0, min(r0, r1)), min(t1, max(r0, r1)));
  return grow > 0.0 ? vec2(max(t0, max(r0, r1)), t1) : vec2(t0, min(t1, min(r0, r1)));
}
`;
