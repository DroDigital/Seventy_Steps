/**
 * A figure's skin in the world's material (2026-12-06, Phase 6c; `FIGURE_SKIN` in shaders/world.ts, render/figureSkin.ts): the vertex
 * stage alone. A point of the investigator or of one of the people is placed by its joints, blended as dual quaternions by the creatures'
 * own `skinBlend` (shaders/skin.ts) from the figure's texture of joints (render/figureBones.ts: row 0), in the figure's own frame; the
 * model matrix then carries it into the world as it carried the rigid parts, a person's build with it. Nothing of a creature's model is
 * taken (`CREATURE_MODEL`: its light, its grade, its wounds, its death): the fragment stage is the figures' own, untouched.
 */

import { HOLLOW_PLACE, LOOSE_COAT_PLACE, LOOSE_COAT_VERT } from './looseCoat';
import { PLAYER_SHADE_PLACE, PLAYER_SHADE_VERT } from './playerShade';
import { SKIN_BLEND, SKIN_HEADER, SKIN_PARTS } from './skin';

export const FIGURE_SKIN_VERT = /* glsl */ `
#ifdef FIGURE_BIND
varying vec3 vBind;
#endif
#ifdef UNDER_COAT
attribute float aUnder; // 1: what his coat lies over (render/playerBody.ts)
#endif
uniform highp sampler2D uBones;
uniform vec4 uJoint[${SKIN_PARTS.most}]; // (named by the creatures' blend for what is cut away: a figure has none, and never reads it)
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
${SKIN_BLEND}
${LOOSE_COAT_VERT}
${PLAYER_SHADE_VERT}
`;

/** The vertex in the figure's frame, then the world: `wp`, `wn` as the rigid path declares them. */
export const FIGURE_SKIN_PLACE = /* glsl */ `
#ifdef FIGURE_BIND
  vBind = position;
#endif
  vec3 figureAt, figureNormal;
  ${LOOSE_COAT_PLACE}
  skinBlend(loose, normal + cross(looseLeans, normal), 0, aSkinIndex, aSkinWeight, 1.0, figureAt, figureNormal);
  ${HOLLOW_PLACE('figureAt')}
#ifndef FITTED_FIGURE
  if (aSkinIndex.z > -0.5) figureNormal = skinTurn(texelFetch(uBones, ivec2(${SKIN_HEADER} + int(aSkinIndex.z + 0.5) * 2, 0), 0), normal); // a shoulder's bend is lit as its own part was: the cloth is sheared about the pivot, and its faces keep their light
#endif
  vec4 wp = modelMatrix * vec4(figureAt, 1.0);
  vec3 wn = normalize(mat3(modelMatrix) * figureNormal);
${PLAYER_SHADE_PLACE}
`;

/** What the coat lies over is drawn a little farther off than it is, along the eye's own ray: heavy cloth is thicker than its drawn sheet, and a thigh that presses into a fold does not come through it. */
export const UNDER_COAT_PLACE = /* glsl */ `
#ifdef UNDER_COAT
  vec4 behind = projectionMatrix * vec4(vp.xyz * (1.0 + 0.06 * aUnder / max(length(vp.xyz), 0.2)), 1.0);
  clip.z = behind.z / behind.w * clip.w;
#endif
`;

/** How many steps of each colour the table has that says what a figure's colours become (render/figureSheet.ts `tintTable`). */
export const TINT_SIDE = 64;

/** What a colour becomes on the companion or the tall man, who wear the investigator's body in other colours: read between the table's steps in all three. */
export const FIGURE_TINT_GLSL = /* glsl */ `
#ifdef FIGURE_TINT
vec3 figureTint(sampler2D table, vec3 colour) {
  const float n = ${TINT_SIDE}.0;
  vec3 at = clamp(colour, 0.0, 1.0) * (n - 1.0);
  float square = floor(at.b);
  vec2 uv = (vec2(at.r, at.g) + 0.5) / vec2(n * n, n);
  vec3 less = textureLod(table, uv + vec2(square / n, 0.0), 0.0).rgb;
  return mix(less, textureLod(table, uv + vec2(min(square + 1.0, n - 1.0) / n, 0.0), 0.0).rgb, at.b - square);
}
#endif
`;

/** Painted detail under the brim at portrait distance. Fade before the
 * iris becomes subpixel. Use the same coordinates on all three meshes. */
export const PLAYER_EYES_FRAG = /* glsl */ `
  float detail = 1.0 - smoothstep(0.003, 0.009, fwidth(vBind.y));
  if (detail > 0.0 && vBind.z > 0.12 && vBind.z < 0.22) {
    vec2 eye = vBind.x < 0.0 ? uEyes.xy : uEyes.zw;
    vec2 local = (vBind.xy - eye) * 1000.0;
    float arch = 1.0 - pow(abs(local.x) / 16.0, 2.0);
    float h = local.y - 0.085 * sign(vBind.x) * local.x;
    float upper = mix(5.0, -4.0, uBlink) * max(0.0, arch);
    float line = 1.0 - smoothstep(0.5, 2.0, abs(h - upper));
    float opening = smoothstep(0.0, 1.6, min(h + 4.0 * arch, upper - h));
    vec2 iris = local - uGaze * 1000.0 - vec2(0.0, 1.1);
    vec3 pigment = mix(vec3(0.075, 0.061, 0.046), vec3(0.39, 0.31, 0.24), smoothstep(5.4, 6.7, length(iris)));
    pigment += 0.34 * (1.0 - smoothstep(0.5, 1.6, length(iris - vec2(-1.7, 1.0))));
    vec3 lid = mix(tex, vec3(0.34, 0.21, 0.155), 0.48 * uBlink);
    vec3 surface = mix(lid, pigment, opening) * (1.0 - 0.55 * line);
    float mask = smoothstep(-0.2, 0.25, arch) * (1.0 - smoothstep(6.0, 10.0, abs(h)));
    tex = mix(tex, surface, detail * mask);
  }
`;
