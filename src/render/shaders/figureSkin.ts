/**
 * A figure's skin in the world's material (2026-12-06, Phase 6c; `FIGURE_SKIN` in shaders/world.ts, render/figureSkin.ts): the vertex
 * stage alone. A point of the investigator or of one of the people is placed by its joints, blended as dual quaternions by the creatures'
 * own `skinBlend` (shaders/skin.ts) from the figure's texture of joints (render/figureBones.ts: row 0), in the figure's own frame; the
 * model matrix then carries it into the world as it carried the rigid parts, a person's build with it. Nothing of a creature's model is
 * taken (`CREATURE_MODEL`: its light, its grade, its wounds, its death): the fragment stage is the figures' own, untouched.
 */

import { SKIN_BLEND, SKIN_HEADER, SKIN_PARTS } from './skin';

export const FIGURE_SKIN_VERT = /* glsl */ `
#ifdef FIGURE_BIND
varying vec3 vBind;
#endif
uniform highp sampler2D uBones;
uniform vec4 uJoint[${SKIN_PARTS.most}]; // (named by the creatures' blend for what is cut away: a figure has none, and never reads it)
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
${SKIN_BLEND}
`;

/** The vertex in the figure's frame, then the world: `wp`, `wn` as the rigid path declares them. */
export const FIGURE_SKIN_PLACE = /* glsl */ `
#ifdef FIGURE_BIND
  vBind = position;
#endif
  vec3 figureAt, figureNormal;
  skinBlend(position, normal, 0, aSkinIndex, aSkinWeight, 1.0, figureAt, figureNormal);
#ifndef FITTED_FIGURE
  if (aSkinIndex.z > -0.5) figureNormal = skinTurn(texelFetch(uBones, ivec2(${SKIN_HEADER} + int(aSkinIndex.z + 0.5) * 2, 0), 0), normal); // a shoulder's bend is lit as its own part was: the cloth is sheared about the pivot, and its faces keep their light
#endif
  vec4 wp = modelMatrix * vec4(figureAt, 1.0);
  vec3 wn = normalize(mat3(modelMatrix) * figureNormal);
`;
