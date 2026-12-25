/**
 * The boughs that move with no wind (data/boughTuning.ts): a term of the world shader's SWAY block, beside the wind's. A point of a
 * marked tree (render/propMeshes.ts: no sway of the wind's, and its height up the tree in `aWind.w`) is thrown about in fits, each tree
 * on its own time, upward more than aside, where `uTwitch` (the yard's middle, its reach, how hard) says so and nowhere else.
 */

import { BOUGHS } from '../../data/boughTuning';

const f = (x: number): string => x.toFixed(4);

export const TWITCH_GLSL = /* glsl */ `
uniform vec4 uTwitch; // (x, z) the yard's middle, its reach in metres, how hard (0: nothing moves; render/atm/boughs.ts)

vec3 twitchMove(vec3 p, float sway, vec4 w) {
  if (uTwitch.w <= 0.0 || sway > 0.0001 || w.y > 0.0 || w.z > 0.0 || w.w <= 0.0) return vec3(0.0);
  float near = 1.0 - smoothstep(uTwitch.z * 0.9, uTwitch.z, distance(p.xz, uTwitch.xy));
  if (near <= 0.0) return vec3(0.0);
  float tree = w.x * 6.2832 * 3.0;
  float t = uTime;
  float fit = pow(max(0.0, sin(t * ${f(BOUGHS.fit)} + tree)), 3.0) + 0.6 * pow(max(0.0, sin(t * ${f(BOUGHS.fit * 1.83)} + tree * 2.3)), 6.0);
  float jerk = sin(t * ${f(BOUGHS.jerk)} + p.y * 1.4 + tree * 5.0) * 0.6 + sin(t * ${f(BOUGHS.jerk * 2.31)} + (p.x + p.z) * 0.5 + tree) * 0.4; // (slow across a tree: its neighbouring points go together, and no face is torn)
  float slow = sin(t * 1.3 + p.y * 0.7 + tree);
  float a = tree * 3.0 + p.y * 0.5;
  float k = w.w * w.w * uTwitch.w * near * ${f(BOUGHS.metres)};
  float live = ${f(BOUGHS.rest)} + min(1.0, fit);
  return k * live * vec3(cos(a) * (jerk + 0.5 * slow), ${f(BOUGHS.lift)} * (abs(jerk) + 0.4 * fit), sin(a) * (jerk + 0.5 * slow));
}
`;
