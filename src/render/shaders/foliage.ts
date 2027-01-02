/**
 * Round 125, what grows, lit as leaves are (the world shader's FOLIAGE: the material `foliage` of render/propMeshes.ts, the near field's
 * grass): its normals are its crown's (render/floraKit.ts: a leaf faces out of the crown it is part of, not along its own card), so a
 * crown is lit as one soft mass; the moon wraps round it, as light gets in among leaves; seen against the moon, its leaves glow at their
 * edge as the light comes through them; the lantern lights a leaf turned from it a little too. A leaf card is cut out by its texel's
 * cover (render/textureFoliage.ts). 2027-01-02: where leaves cover most of it, it is closed, and it opens where they part: by the ordered
 * dither alone a far crown was a screen door, with the same hole in every fourth pixel and the sky's light in each.
 */

import { FLORA_LIGHT as L } from '../../data/floraTuning';

const f = (x: number): string => x.toFixed(4);

/**
 * What a leaf or a blade of grass adds to its pixel's mark in the picture's alpha (1.17 to 1.25, where a surface's is 0.92 to 1): what darkens the places where things meet has to know a tuft from
 * a wall (shaders/grounding.ts). The last pass takes a leaf for a surface like another, and a dry one (shaders/post.ts).
 */
export const LEAF_MARK = 0.25;

/** The moon on a leaf: wrapped about the crown, and through it when the eye looks toward the moon. */
export const FOLIAGE_VERT = /* glsl */ `
vec3 foliageMoon(vec3 wn, vec3 at) {
  float nl = dot(wn, uLightDir);
  float wrapped = max((nl + ${f(L.wrap)}) / ${f(1 + L.wrap)}, 0.0);
  vec3 look = normalize(at - cameraPosition);
  float through = pow(max(dot(look, uLightDir), 0.0), ${f(L.throughPower)}) * (1.0 - max(nl, 0.0) * 0.6);
  float disc = moonDisc();
  return uLightColor * (mix(1.3 * moonVeiled(wn), wrapped, disc) + ${f(L.through)} * through * disc); // (2026-12-31: behind a cloud she lights a crown from above, and not through it: shaders/moonFalls.ts)
}
`;

/** The cut of a leaf card by its texel's cover (1: there; less, in a far mip: closed where that is most of it, and dithered where it is little), and the lantern's wrapped facing. */
export const FOLIAGE_FRAG = /* glsl */ `
void foliageCut(float cover) {
  cover = max(cover, smoothstep(${f(L.closes[0])}, ${f(L.closes[1])}, cover));
  if (cover > 0.996) return;
  ivec2 cell = ivec2(mod(gl_FragCoord.xy, 4.0));
  if (cover < (BAYER4[cell.x + cell.y * 4] + 0.5) / 16.0) discard;
}
/** 2026-12-23: how much of a crown's card is left as it turns its edge to the eye, where it would be drawn as a plank of squeezed leaves. */
float foliageEdge(vec3 dpx, vec3 dpy, vec3 at, float card) {
  if (card < 0.5) return 1.0;
  vec3 n = cross(dpx, dpy);
  return smoothstep(${f(L.edge[0])}, ${f(L.edge[1])}, abs(dot(n, cameraPosition - at)) / max(length(n) * distance(cameraPosition, at), 1e-9));
}
float foliageFacing(vec3 n, vec3 toLamp) {
  return max((dot(n, toLamp) + ${f(L.lanternWrap)}) / ${f(1 + L.lanternWrap)}, 0.0);
}
`;
