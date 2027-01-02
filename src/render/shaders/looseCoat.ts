/**
 * The coat above his belt, laid as its cloth has it (2026-12-31; `LOOSE_COAT`, render/coatTop.ts, render/coatTopRig.ts): each point of it goes as far as the cloth about it has gone, rises with the
 * folds it lies in, and is lit as the cloth leans there, before its bones carry it. The cloth's nodes are the second row of the figure's own texture of joints (`uBones`), three texels a node:
 * how far, the turn, and how high the wool is folded each of its four ways.
 * And the skirt below the belt where the lantern lies on it (lanternBulk.ts), once his bones have carried it.
 */

import { HOLLOW_VERT } from '../lanternBulk';
import { TOP_COLUMNS, TOP_ROWS, WAYS } from '../coatTop';
import { TOP_TEXELS } from '../coatTopRig';

const vec4 = (of: (w: (typeof WAYS)[number]) => number): string => `vec4(${WAYS.map((w) => of(w).toFixed(4)).join(', ')})`;

export const LOOSE_COAT_VERT = /* glsl */ `
#ifdef LOOSE_COAT
attribute vec4 aLoose; // how far round him and up the cloth this point lies, and how much of the cloth's going it takes; and whether the lantern at his belt lies on it (hollowed)
${HOLLOW_VERT}void looseCoat(out vec3 gone, out vec3 leans) {
  gone = leans = vec3(0.0);
  if (aLoose.z <= 0.0) return;
  vec2 at = aLoose.xy * vec2(${TOP_COLUMNS}.0, ${TOP_ROWS.length - 1}.0);
  ivec2 cell = ivec2(at);
  vec2 f = fract(at);
  f = f * f * (3.0 - 2.0 * f);
  vec4 high = vec4(0.0);
  for (int k = 0; k < 4; k++) {
    ivec2 to = ivec2(k & 1, k >> 1);
    int node = ${TOP_TEXELS} * (min(cell.y + to.y, ${TOP_ROWS.length - 1}) * ${TOP_COLUMNS} + (cell.x + to.x) % ${TOP_COLUMNS});
    float share = (to.x == 1 ? f.x : 1.0 - f.x) * (to.y == 1 ? f.y : 1.0 - f.y) * aLoose.z;
    gone += share * texelFetch(uBones, ivec2(node, 1), 0).xyz;
    leans += share * texelFetch(uBones, ivec2(node + 1, 1), 0).xyz;
    high += share * texelFetch(uBones, ivec2(node + 2, 1), 0);
  }
  if (high.x + high.y + high.z + high.w < 1e-5) return;
  float turn = 6.2831853 * aLoose.x, up = position.y;
  // no two folds alike: they wander, and are not evenly apart
  vec4 seed = vec4(0.0, 1.7, 3.1, 4.6), a = 2.0 * turn + 9.0 * up + seed, b = 3.0 * turn - 14.0 * up + 1.7 * seed;
  vec4 phase = ${vec4((w) => w.round)} * turn + ${vec4((w) => 2 * Math.PI * w.up)} * up + 0.8 * sin(a) + 0.5 * sin(b) + seed;
  vec4 round = ${vec4((w) => w.round)} + 1.6 * cos(a) + 1.5 * cos(b), rises = ${vec4((w) => 2 * Math.PI * w.up)} + 7.2 * cos(a) - 7.0 * cos(b);
  // a fold stands out from him, narrower than the wool between it and the next
  vec4 crest = 0.5 + 0.5 * cos(phase), falls = -crest * sin(phase) * high;
  vec3 out_ = vec3(-sin(turn), 0.0, -cos(turn)), beside = vec3(-cos(turn), 0.0, sin(turn));
  gone += out_ * dot(high, crest * crest);
  leans += cross(out_, -beside * dot(falls, round) / 0.165 - vec3(0.0, dot(falls, rises), 0.0));
}
#endif
`;

/** Before `skinBlend`: `loose`, where the point is in the bind now, and `looseLeans`, the cloth's turn there. */
export const LOOSE_COAT_PLACE = /* glsl */ `
  vec3 loose = position, looseLeans = vec3(0.0);
#ifdef LOOSE_COAT
  vec3 looseGone;
  looseCoat(looseGone, looseLeans);
  loose += looseGone;
#endif
`;

/** After it: the skirt put in from under the lantern, which lies on it. `at`: the point, in his own frame. */
export const HOLLOW_PLACE = (at: string): string => /* glsl */ `
#ifdef LOOSE_COAT
  ${at} = hollowed(${at}, aLoose.w);
#endif
`;
