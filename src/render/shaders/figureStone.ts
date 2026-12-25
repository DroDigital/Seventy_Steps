/**
 * The investigator going to stone (2026-12-22; data/stoneGaze.ts `body`; `FIGURE_STONE` in shaders/world.ts), a chunk of their own
 * material's fragment stage. The stone climbs them from the boots, by where a point is on them at rest (so it does not run about as they
 * move), with a ragged edge that pales as it takes hold and veins that run on before it; what it has taken keeps its folds, as a carving
 * keeps them, and loses its colour. Needs, before it: vnoise, `tex`; and, on the figure's one skin, vBind (shaders/figureSkin.ts).
 */

import { STONE_GAZE } from '../../data/stoneGaze';

const { body } = STONE_GAZE;
const f = (n: number): string => n.toFixed(4);
const v3 = (c: readonly number[]): string => `vec3(${c.map(f).join(', ')})`;

export const FIGURE_STONE_HEAD = /* glsl */ `
#ifdef FIGURE_STONE
uniform vec4 uStoneBody; // how far to stone (0..1), the height of the ground they stand on
#endif
`;

/** After the texture is read: `stoned`, the share of this point that is stone. */
export const FIGURE_STONE_FRAG = /* glsl */ `
#ifdef FIGURE_STONE
  float stoned = 0.0;
  if (uStoneBody.x > 0.0) {
#ifdef FITTED_FIGURE
    vec3 bare = vBind;
#else
    vec3 bare = vec3(vUv.x, vWorld.y - uStoneBody.y, vUv.y); // (a thing they carry: by where it hangs)
#endif
    float lump = vnoise(bare.xy * 13.0 + bare.z * 8.0);
    float chip = vnoise(bare.zy * 34.0 + bare.x * 21.0);
    float up = bare.y + (lump - 0.5) * ${f(body.ragged * 2)} + (chip - 0.5) * ${f(body.ragged * 0.7)};
    float line = uStoneBody.x * ${f(body.top + body.ragged * 2.4)} - ${f(body.ragged * 1.2)};
    stoned = smoothstep(0.008, -0.008, up - line);
    float ridge = 1.0 - abs(vnoise(bare.xy * 8.5 + vec2(bare.z * 6.0, 3.0)) * 2.0 - 1.0);
    float crack = smoothstep(0.9, 0.985, ridge);
    float fold = dot(tex, vec3(0.2126, 0.7152, 0.0722));
    vec3 rock = ${v3(body.colour)} * (0.42 + 1.25 * fold) * (0.74 + 0.34 * chip + 0.2 * lump) * (1.0 - 0.62 * crack);
    rock += ${v3(body.vein)} * 0.42 * smoothstep(-0.1, 0.0, up - line) * (1.0 - smoothstep(0.93, 1.0, uStoneBody.x)); // it is palest where it has just taken hold
    tex = mix(tex, ${v3(body.vein)} * 0.8, crack * (1.0 - stoned) * (1.0 - smoothstep(0.0, 0.26, up - line)) * 0.85); // and its veins run on before it
    tex = mix(tex, rock, stoned);
#ifdef FIGURE_LIT
    sheen.x *= 1.0 - stoned; // (nor does leather or brass shine that is stone: shaders/playerShade.ts)
#endif
  }
#endif
`;

/** After the light is gathered: stone takes it more evenly than cloth does, and gives a little back. */
export const FIGURE_STONE_LIT = /* glsl */ `
#ifdef FIGURE_STONE
  lit = mix(lit, vec3(dot(lit, vec3(0.2126, 0.7152, 0.0722))) * 1.12 + 0.035, stoned * 0.6);
#endif
`;
