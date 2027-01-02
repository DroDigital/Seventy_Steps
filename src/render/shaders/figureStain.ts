/**
 * The blood of what he struck, on the investigator's weapon and his clothes (docs/IMPACT.md §3; `FIGURE_STAIN` in shaders/world.ts; render/stains.ts lays
 * it): on a weapon a wet coat from its point up, breaking into runs and drops; on his front, flecks and a few larger splashes, more of them the more he
 * has spilt. Each is placed by where a point is on the thing at rest, so it goes with it. Needs, before it: vnoise, hash12, `tex`, and `sheen` where he is lit.
 */

import { STAINS } from '../../data/stains';

const f = (n: number): string => n.toFixed(4);

/** Before the vertex stage's main, and the fragment stage's. */
export const FIGURE_STAIN_VARY = /* glsl */ `
#ifdef FIGURE_STAIN
#ifdef FIGURE_BIND
#define STAIN_AT vBind
#else
#define STAIN_AT vStainAt
varying vec3 vStainAt;
#endif
#endif
`;

export const FIGURE_STAIN_PLACE = /* glsl */ `
#if defined(FIGURE_STAIN) && !defined(FIGURE_BIND)
  vStainAt = position;
#endif
`;

export const FIGURE_STAIN_HEAD = /* glsl */ `
${FIGURE_STAIN_VARY}
#ifdef FIGURE_STAIN
uniform vec4 uStain; // its colour, and how much of it there is (0..1)
uniform vec4 uStainOn; // the height of the thing's point and how much of it above that it covers (0: his clothes), how dry it is
#endif
`;

export const FIGURE_STAIN_FRAG = /* glsl */ `
#ifdef FIGURE_STAIN
  if (uStain.w > 0.004) {
    vec3 sp = STAIN_AT;
    float there = 0.0;
    if (uStainOn.y > 0.0) { // a weapon: thick at its point, in runs above
      float up = (sp.y - uStainOn.x) / uStainOn.y;
      float run = vnoise(vec2(sp.x * 90.0 + sp.z * 55.0, sp.y * 9.0));
      float fleck = vnoise(vec2(sp.x * 160.0 + sp.z * 130.0, sp.y * 120.0));
      float edge = uStain.w * 1.15 - up + (run - 0.5) * 0.7 + (fleck - 0.5) * 0.25;
      there = smoothstep(0.0, 0.12, edge) * step(up, 1.0) * (0.72 + 0.28 * run);
    } else {
      float front = smoothstep(-0.02, 0.09, sp.z) * smoothstep(${f(STAINS.height[0] - 0.2)}, ${f(STAINS.height[0] + 0.1)}, sp.y) * (1.0 - smoothstep(${f(STAINS.height[1] - 0.08)}, ${f(STAINS.height[1] + 0.06)}, sp.y));
      float sleeve = smoothstep(0.24, 0.4, abs(sp.x)); // his arms are nearest what he strikes
      vec2 on = vec2(sp.x + sp.z * 0.6, sp.y);
      vec2 cell = floor(on * 46.0);
      vec2 in_ = fract(on * 46.0) - 0.5 - 0.5 * (vec2(hash12(cell + 3.1), hash12(cell + 8.7)) - 0.5);
      float drop = step(length(in_ * vec2(1.0, 0.75)), 0.12 + 0.3 * hash12(cell + 5.3)) * step(1.0 - uStain.w * (0.22 + 0.2 * sleeve), hash12(cell));
      float splash = vnoise(on * 11.0 + 2.3) * 0.7 + vnoise(on * 37.0) * 0.3;
      float line = 1.02 - uStain.w * (0.36 + 0.12 * sleeve);
      there = max(drop, smoothstep(line, line + 0.05, splash)) * max(front, sleeve * smoothstep(-0.12, 0.0, sp.z));
    }
    vec3 wet = uStain.rgb * mix(0.85, 0.42, uStainOn.z);
    tex = mix(tex, mix(wet, tex * wet * 3.0, uStainOn.y > 0.0 ? 0.15 : 0.4), there * 0.92);
#ifdef FIGURE_LIT
    sheen.x = mix(sheen.x, mix(0.5, 0.06, uStainOn.z), there * 0.85); // it shines while it is wet, and takes the metal's own shine as it dries
#endif
  }
#endif
`;
