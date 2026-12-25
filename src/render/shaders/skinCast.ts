/**
 * A creature model's depth alone, for the moon's, the lantern's and the lamps' shadow maps (render/models/modelBatch.ts): the same skin
 * as its picture (shaders/skin.ts), the same texels gone as it dies, and a horror's own death moving it as it moves the picture
 * (shaders/deathModel.ts). What stands past an opening it carries casts nothing here (shaders/beyond.ts).
 */

import { BEYOND_CAST_FRAG, BEYOND_CAST_LAID, BEYOND_CAST_VERT } from './beyond';
import { DEATH_MODEL_FRAG, DEATH_MODEL_VERT } from './deathModel';
import { SKIN_BLEND, SKIN_PARTS } from './skin';

/** Depth only, for the moon's, the lantern's and the lamps' maps (render/models/modelBatch.ts): the same skin, the same texels gone. */
export const SKIN_CAST_VERT = /* glsl */ `
uniform highp sampler2D uBones;
uniform float uSkinDual;
uniform vec4 uJoint[${SKIN_PARTS.most}];
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
attribute float aPart;
attribute float aRow;
uniform float uTime;
uniform float uBodyScale;
uniform vec3 uCamPos;
varying vec2 vUv;
varying vec4 vBody;
varying vec3 vRest;
varying vec4 vOwn;
${SKIN_BLEND}
${BEYOND_CAST_VERT}
${DEATH_MODEL_VERT}
void main() {
  int row = int(aRow + 0.5);
  vBody = texelFetch(uBones, ivec2(0, row), 0);
  vBody.y = skinGhost(row, aPart, vBody.y); // (a part shown or hidden of itself casts as it is drawn: render/models/modelShows.ts)
  vOwn = texelFetch(uBones, ivec2(2, row), 0);
  vec4 place = texelFetch(uBones, ivec2(3, row), 0);
  vec3 at, nrm;
  skinBlend(skinMorph(position, row, vOwn.z, uTime), vec3(0.0, 1.0, 0.0), row, aSkinIndex, aSkinWeight, uSkinDual, at, nrm);
  vec3 stump;
  if (skinCut(row, aPart, stump)) at = stump;
  if (vBody.z > 0.0) at = deathMoved(at, position, vBody.z, vOwn.x, uBodyScale, normalize(vec3(uCamPos.z - place.z, 0.0, place.x - uCamPos.x) + vec3(1e-4, 0.0, 0.0)), vOwn.z, uTime);
${BEYOND_CAST_LAID}  vUv = uv;
  vRest = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(at + place.xyz, 1.0);
}
`;

export const SKIN_CAST_FRAG = /* glsl */ `
uniform vec2 uPage; // the page's size in texels
uniform float uCastLeast; // a body dithered further away than this casts nothing
uniform float uTime;
uniform float uBodyScale;
varying vec2 vUv;
varying vec4 vBody;
varying vec3 vRest;
varying vec4 vOwn;
${DEATH_MODEL_FRAG}
${BEYOND_CAST_FRAG}
void main() {
  if (vBody.y > uCastLeast || !beyondCasts()) discard;
  if (vBody.z > 0.0) {
    vec2 texel = floor(vUv * uPage);
    vec3 c = vec3(0.5);
    if (uDeath >= 0.0 ? !deathModelKeep(c, vRest, texel, vBody.z, uBodyScale, vOwn.w, vOwn.z, uTime) : dHash(texel * 0.37 + 3.1) < vBody.z) discard;
  }
  gl_FragColor = vec4(1.0);
}
`;
