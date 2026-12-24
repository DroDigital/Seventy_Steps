/**
 * A light carried inside a thing of dark metal, and what it does to the body that carries it (docs/creature_models/umr_at_tawil.md;
 * `SKIN_GLEAM` beside `CREATURE_MODEL`, render/models/modelGleam.ts). The thing has a film of colours on it, as oil has, by the way it is
 * looked at; as the light in it comes up it goes dull, then deep, then is lit from within, brightest where the eye looks deepest into it. What is
 * near it takes the light on whatever faces it. Behind the head the nimbus lights the cloth's edges. And a blade that opens the cloth
 * opens it on the same light, and the cut closes.
 */

import { SKIN_GLEAM } from './skin';

const glf = (n: number): string => n.toFixed(4);

/** The film's strength on the unlit metal and how fast it runs through its colours; how far the light reaches, metres, and how strong it is on what it reaches; the nimbus on the cloth's edges. */
export const GLEAM_LOOK = { film: 0.30, runs: 1.6, reach: 0.95, sheds: 1.15, wraps: 0.22, edges: 0.55 };

export const GLEAM_VERT = /* glsl */ `
#ifdef SKIN_GLEAM
attribute float aGleam;
flat varying float vGleam;
flat varying vec4 vGleamLit; // the light's colour at its brightness; how far the nimbus is up
flat varying vec4 vGleamAt; // where it is in the world; metres from its middle to its rim
#endif
`;

/** In the vertex stage, once the vertex stands in the world. */
export const GLEAM_VERT_LAID = /* glsl */ `
#ifdef SKIN_GLEAM
  {
    int row = int(aRow + 0.5);
    vGleam = aGleam;
    vGleamLit = texelFetch(uBones, ivec2(${SKIN_GLEAM}, row), 0);
    vGleamAt = texelFetch(uBones, ivec2(${SKIN_GLEAM + 1}, row), 0) + vec4(texelFetch(uBones, ivec2(3, row), 0).xyz, 0.0);
  }
#endif
`;

export const GLEAM_FRAG = /* glsl */ `
#ifdef SKIN_GLEAM
flat varying float vGleam;
flat varying vec4 vGleamLit;
flat varying vec4 vGleamAt;

/** A film's colours at \`depth\`, a pale run of them from a cold grey to a warm one: none stays long enough to be named, and it never goes to violet, which is an anomaly's. */
vec3 gleamFilm(float depth) {
  float warm = cos(6.2832 * depth);
  float pale = cos(6.2832 * depth * 1.63 + 1.1);
  return vec3(0.60, 0.68, 0.74) + vec3(0.17, 0.05, -0.15) * warm + vec3(0.13, 0.14, 0.14) * pale;
}

/** The body's colour with the light in it laid on: \`tex\` its own, \`lit\` the light of the world there. */
vec3 gleamed(vec3 col, vec3 tex, vec3 lit, vec3 n, vec3 toEye) {
  float level = max(max(vGleamLit.r, vGleamLit.g), vGleamLit.b);
  float facing = max(dot(n, toEye), 0.0);
#ifdef CREATURE_FORM
  return col * mix(vec3(1.0), vGleamLit.rgb / max(level, 0.001), step(0.01, level)); // (the nimbus is of the light's own colour)
#else
  if (vGleam > 0.5) {
    float uneven = vnoise((vWorld.xy - vGleamAt.xy) * 9.0 + 3.0) + vnoise((vWorld.zy - vGleamAt.zy) * 9.0 + 8.0);
    float depth = ${glf(GLEAM_LOOK.runs)} * (1.0 - facing) + 0.45 * uneven + 0.6 * level;
    float woken = smoothstep(0.0, 0.35, level);
    float graze = 0.30 + 0.70 * pow(1.0 - facing, 1.5);
    vec3 film = gleamFilm(depth) * (dot(lit, vec3(0.333)) + 0.06) * graze * ${glf(GLEAM_LOOK.film)};
    vec3 within = vGleamLit.rgb * (0.17 + 0.50 * facing * facing) * mix(vec3(1.0), gleamFilm(depth * 0.6) * 1.35, 0.32); // (at a blow's height it burns white: not before)
    return col * (1.0 - 0.55 * woken) * (1.0 - 0.5 * min(level, 1.0)) + film * (1.0 + woken) + within;
  }
  vec3 to = vGleamAt.xyz - vWorld;
  float d = max(length(to), 0.001);
  float near = max(d - vGleamAt.w, 0.0) / ${glf(GLEAM_LOOK.reach)};
  float falls = 1.0 / (1.0 + 2.2 * near + 3.5 * near * near);
  float takes = max((dot(n, to / d) + ${glf(GLEAM_LOOK.wraps)}) / ${glf(1 + GLEAM_LOOK.wraps)}, 0.0);
  col += tex * vGleamLit.rgb * falls * takes * ${glf(GLEAM_LOOK.sheds)};
  float edge = pow(1.0 - facing, 2.5) * smoothstep(-0.9, 0.7, vWorld.y - vGleamAt.y);
  return col + tex * vGleamLit.w * edge * vec3(0.80, 0.875, 0.965) * ${glf(GLEAM_LOOK.edges)};
#endif
}

/** A cut in the cloth, \`r\` from its middle and \`way\` the way the blade went, \`wide\` its breadth and \`shut\` how far it has closed: the light behind it, drawn in to a thread from its ends and its lips. */
vec3 gleamCut(vec3 col, vec3 r, vec3 way, float wide, float shut, float grit) {
  float along = dot(r, way) / wide;
  float across = length(r - way * along * wide) / wide;
  float ends = (1.0 - shut) * 2.0;
  if (ends < 0.02) return col;
  float lips = 0.34 * (1.0 - shut) * sqrt(max(1.0 - (along * along) / (ends * ends), 0.0));
  float inside = 1.0 - smoothstep(lips * 0.75, lips + 0.05, across + grit * 0.05);
  float near = (1.0 - smoothstep(lips, lips + 0.55, across)) * step(abs(along), ends + 0.2);
  col += vec3(0.80, 0.875, 0.965) * near * 0.22 * (1.0 - shut);
  return mix(col, vec3(0.90, 0.95, 1.02), inside * step(0.004, lips));
}
#endif
`;
