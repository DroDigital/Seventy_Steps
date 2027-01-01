/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): the world shader's reading of a texture's relief set (render/reliefAtlas.ts), sampled
 * beside its colour at the colour's own coordinates and blended by the colour's own masks.
 *  - The slope turns the normal the moon, the lantern and the lamps light a face by (`nl`, unnormalised: a tile keeps its mean; 2026-12-21:
 *    each light takes it as the ratio of the turned facet's light to the flat face's, so a slope turned from the light is dark in it, at the
 *    light's full weight; the review: no facet past a face turned full to the light, shaders/common.ts turnedShare) and their highlights
 *    (`nh`); the weather, the coat, every shadow's offset and every mask keep the face's own normal.
 *  - 2026-12-21, the review: the form the eye sees also parts the layers that meet (a road's edge, a patch, a region's border, the ground's
 *    turned copies: the higher shows, `heightShare`), takes a highlight only toward its crests, and in the wet holds water in its hollows
 *    to a level (`fillShare`: a puddle, flat and a mirror), as a road's joints hold its drifted dirt.
 *  - The cavity scales only the sky's and the mist's share of the light (vLight less the moon's), never a light, never what shines of itself.
 *  - 2026-12-21: from where the form lies under the face, the key light's ray (the lantern's, the lamps' and the moon's directions weighed by
 *    their light here) is tested against the form (`reliefMarch`), so a crest throws its shadow into the hollow beside it. The eye's own ray,
 *    the parallax that moved the uv to where it met the form, was taken out the same day: up close the faces are displaced in truth
 *    (shaders/displace.ts), and far off it only fattened the joints.
 * The slope is texels over texels, read along the face's own u and v (the surface gradient of Mikkelsen, from the screen's derivatives, as
 * shaders/parallax.ts finds its ray), so it needs no tangents and is as steep on a face of any texture scale.
 */
import { SURFACE_RELIEF } from '../../data/surfaceRelief';
import { RELIEF_SIZE, TEXTURE_SIZE } from '../textures';
import { LAMP_SLOTS } from './common';

const f = (x: number): string => x.toFixed(3);
const D = SURFACE_RELIEF.deep;

/** What the vertex stage shares (shaders/displace.ts: the near field's form, read as the colour's is): the maps, each slot, how two layers meet. */
export const RELIEF_SHARED_GLSL = /* glsl */ `
uniform highp sampler2DArray uReliefMaps;
uniform vec4 uReliefOn; // on (1), the debug view, the near fade (metres)
uniform vec4 uReliefSlot[6]; // each map slot's (and last that of the second of its two patches) layer (-1: none), the slope a byte of 1 means there (below nothing: the set is read smoothly), its form's depth (metres), the share of the wettest level its hollows hold
float reliefK = 0.0; // how much of the slopes and the cavity shows at this pixel: 0 takes no tap at all (the near field's vertices: 1, shaders/displace.ts)
// 2026-12-21, the review: where two layers meet at b's share \`w\`, the share of b by how far b's form stands over a's (\`d\`, shares of the
// form) at the point the eye sees: the higher shows, over a band \`blend\` deep, and w alone settles it at either end; eased in by the
// relief's own share (reliefK)
float heightPart(float w, float d) {
  if (reliefK <= 0.0) return w;
  return mix(w, smoothstep(-${f(SURFACE_RELIEF.blend)}, ${f(SURFACE_RELIEF.blend)}, d + (2.0 * w - 1.0) * ${f(1 + SURFACE_RELIEF.blend)}), reliefK);
}

// two copies of one layer by their forms (ha, hb: 0..1, -1 a layer with none): the ground's turned copies part along their own forms where a
// cross-fade showed both at once
float heightShare(float w, float ha, float hb) {
  return min(ha, hb) < 0.0 ? w : heightPart(w, hb - ha);
}

// two layers by their forms, each about its own mean (ma, mb: reliefMean), so neither takes more of the ground than its share because its
// form lies higher as a whole (the review: a dirt patch's form lies a fifth lower than the grass's, and the turf ate it): a stone of the road
// stands out of the turf at its edge, a patch fills the ground's hollows first
float heightShareAbout(float w, float ha, float ma, float hb, float mb) {
  return min(ha, hb) < 0.0 ? w : heightPart(w, (hb - mb) - (ha - ma));
}

// a slot's form averaged over its tile: the array's last mip, one texel (a layer not yet made is level at its top, 1; a slot with none, 1, as
// formMix counts it)
float reliefMean(vec4 slot) {
  return slot.x > -0.5 ? textureLod(uReliefMaps, vec3(0.5, 0.5, slot.x), ${Math.log2(RELIEF_SIZE).toFixed(1)}).a : 1.0;
}

// how much of a form a matter filling its hollows to \`level\` (a share of the form) covers at \`h\`: all below the level, none above
float fillShare(float level, float h) {
  return 1.0 - smoothstep(level - ${f(SURFACE_RELIEF.blend)}, level, h);
}

// the form where two layers blend at \`w\` (-1: neither has one; a layer with none lies at its top)
float formMix(float a, float b, float w) {
  return max(a, b) < 0.0 ? -1.0 : mix(a < 0.0 ? 1.0 : a, b < 0.0 ? 1.0 : b, w);
}
`;

export const RELIEF_GLSL = /* glsl */ `
${RELIEF_SHARED_GLSL}float reliefDeep = 0.0; // how much of the form's own shadow: 0 marches none
vec2 reliefKey = vec2(0.0); // the uv the key light's ray moves for each metre it rises off the face (none: no key light, or it is behind the face)
const vec4 RELIEF_NONE = vec4(0.0, 0.0, 1.0, 1.0); // no slope, a cavity of 1, all the key light

// a set's four bytes at \`uv\`. 2027-01-01: a photographed ground's are blended between its texels, as its colour is (its slope is told below nothing, which says so:
// render/reliefAtlas.ts); any other's are taken a texel at a time, each a facet on its colour's own grid, which is the layer's first mip (reliefAtlas.ts layerOf)
vec4 reliefTexel(vec4 slot, vec2 uv, vec2 gx, vec2 gy) {
  if (slot.y < 0.0) return textureGrad(uReliefMaps, vec3(uv, slot.x), gx, gy);
#ifdef NEAR_SHADE
  if (nearSoft > 0.0) return texelAt(uReliefMaps, vec3(uv, slot.x), gx, gy);
#endif
  float lod = max(floor(0.5 * log2(max(max(dot(gx, gx), dot(gy, gy)) * ${(TEXTURE_SIZE * TEXTURE_SIZE).toFixed(1)}, 1e-12)) + 0.5), 0.0);
  float n = max(${TEXTURE_SIZE.toFixed(1)} * exp2(-lod), 1.0);
  return textureLod(uReliefMaps, vec3((floor(uv * n) + 0.5) / n, slot.x), lod + 1.0);
}

// slope along u and v, the cavity (1 the tile's mean), the form
vec4 reliefTap(vec4 slot, vec2 uv, vec2 gx, vec2 gy) {
  vec4 t = reliefTexel(slot, uv, gx, gy);
  return vec4((t.rg * 255.0 - 128.0) / 127.0 * abs(slot.y), t.b * (255.0 / 128.0), t.a);
}

// as near as the eye reads a texel, and only where a texel still covers more than a fraction of a pixel (by its area on the screen, which a
// glancing look stretches along one side only), so nothing crawls under the dither
float reliefShare(vec2 gx, vec2 gy) {
  float lod = 0.5 * log2(max(length(gx) * length(gy) * ${(TEXTURE_SIZE * TEXTURE_SIZE).toFixed(1)}, 1e-12));
  return (1.0 - smoothstep(uReliefOn.z, uReliefOn.w, distance(cameraPosition, vWorld))) * (1.0 - smoothstep(${f(SURFACE_RELIEF.lod[0])}, ${f(SURFACE_RELIEF.lod[1])}, lod));
}

// the slope (texels over texels along the face's u and v) as a gradient in the world, on the face; dpx, dpy: vWorld's derivatives,
// taken where every pixel of the quad takes them (main's head), never in the branch that calls this
vec3 reliefGradient(vec3 n, vec2 gx, vec2 gy, vec3 dpx, vec3 dpy, vec2 s) {
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);
  float det = dot(dpx, r1);
  if (abs(det) < 1e-12) return vec3(0.0);
  vec3 gu = (r1 * gx.x + r2 * gy.x) / det;
  vec3 gv = (r1 * gx.y + r2 * gy.y) / det;
  return s.x * gu / max(length(gu), 1e-9) + s.y * gv / max(length(gv), 1e-9);
}

// 2026-12-21: the way the light here mostly comes from, each light weighed by how much of it reaches this point: the lantern, the lamps
// and the moon (a sum of directions: two lights either side of a point share out its shadows). The review's second look: each weighed as
// the lighting weighs it, by its falloff, the face's turn to it and what of it the solid between lets reach the point (the lantern's and the
// moon's shadows, given: \`lantern\`, \`moon\`; each lamp's map, lampShades, and a window's glass and opening), the lamps' sum eased as
// lampLightGloss eases it, so a light kept from here (a torch behind a wall, a window shining the other way) steers none of the shadows of
// the lights that do reach it. \`n\`: the face's normal; \`facing\`: how much a lamp's light goes by the face's turn to it (lampLightGloss's).
vec3 reliefKeyLight(vec3 n, float lantern, float moon, float facing) {
  vec3 to = uLanternPos - vWorld;
  float d = length(to);
  vec3 dir = to / max(d, 0.001);
  vec3 key = dir * lanternFalloff(d) * mix(1.0, max(dot(n, dir), 0.0), uLanternFacing) * lantern * dot(uLanternColor, vec3(0.3, 0.5, 0.2));
  if (!outsideLamps(vWorld)) {
    vec3 lamps = vec3(0.0), sum = vec3(0.0);
    for (int i = 0; i < ${LAMP_SLOTS}; i++) {
      vec4 l = uLamps[i];
      if (l.w <= 0.0) continue;
      vec3 tl = l.xyz - vWorld;
      float dl = length(tl);
      if (dl >= l.w) continue;
      float x = dl / l.w;
      float x2 = x * x;
      float win = 1.0 - x2 * x2;
      vec3 dirL = tl / max(dl, 0.001);
      vec3 c = uLampColors[i] * (win * win / (1.0 + lampDecay(i) * dl * dl) * mix(1.0, max(dot(n, dirL), 0.0), facing)
        * lampShade[i] * paneLight(i, vWorld));
      sum += c;
      lamps += dirL * dot(c, vec3(0.3, 0.5, 0.2));
    }
    key += lamps / (1.0 + 0.55 * max(max(sum.r, sum.g), sum.b));
  }
  return key + uLightDir * dot(vMoon, vec3(0.3, 0.5, 0.2)) * moon;
}

// the key light's ray as uv along the face (the inverse of the surface gradient, as shaders/parallax.ts reliefRay) for each metre it rises
// off it, and how much of the form's shadow this pixel takes: eased out with distance
void reliefRays(vec2 gx, vec2 gy, vec3 dpx, vec3 dpy, vec3 key) {
  vec3 face = cross(dpx, dpy); // toward the eye, whatever the triangle's winding
  float area = length(face);
  float dist = distance(cameraPosition, vWorld);
  if (area < 1e-12) return;
  face /= area;
  reliefDeep = 1.0 - smoothstep(${f(D.near[0])}, ${f(D.near[1])}, dist);
  float kl = length(key);
  if (reliefDeep <= 0.0 || kl < 1e-5) return;
  key /= kl;
  float cosK = dot(key, face);
  if (cosK < 0.02) return; // behind the face as the eye sees it: the face's own light already has none of it
  reliefKey = (gx * dot(key, cross(dpy, face)) + gy * dot(key, cross(face, dpx))) / (area * max(cosK, ${f(D.tilt)}));
}

// 2026-12-21: how much of the key light's ray (\`key\`, uv a metre) reaches the slot's form under the face at \`uv\`: (uv, lit), the uv as it
// came (the eye's ray, which once moved it, was taken out: shaders/displace.ts). The mip stays the face's (gx, gy), as the colour's does.
vec3 reliefMarch(vec4 slot, vec2 uv, vec2 gx, vec2 gy, vec2 key) {
  if (slot.x < -0.5 || slot.z <= 0.0 || reliefDeep <= 0.0 || dot(key, key) <= 0.0) return vec3(uv, 1.0);
  float t = 1.0 - reliefTexel(slot, uv, gx, gy).a; // how far under the top the form lies here, in shares of the depth
  if (t <= 0.002) return vec3(uv, 1.0);
  float texel = max(max(length(gx), length(gy)) * ${TEXTURE_SIZE.toFixed(1)}, 1.0); // (2026-12-21, the review) the tile's texels to one of the mip the form is read at: a step finer than it finds nothing more
  vec2 up = key * slot.z * reliefDeep; // the uv the key light's ray moves rising the whole depth
  float upSpan = length(up) * t * ${TEXTURE_SIZE.toFixed(1)};
  if (upSpan > ${D.shadow.reach.toFixed(1)}) up *= ${D.shadow.reach.toFixed(1)} / upSpan;
  float shade = 0.0;
  float sn = clamp(ceil(min(upSpan, ${D.shadow.reach.toFixed(1)}) * 1.5 / texel), 3.0, ${D.shadow.steps.toFixed(1)});
  for (int j = 1; j <= ${D.shadow.steps}; j++) {
    float s = t * float(j) / sn;
    float over = (t - s) - (1.0 - reliefTexel(slot, uv + up * s, gx, gy).a); // the form standing over the light's ray here, in shares of the depth
    shade = max(shade, over * (1.0 - float(j - 1) / sn)); // a crest near casts a hard edge, one far a soft
    if (float(j) >= sn) break;
  }
  return vec3(uv, 1.0 - clamp(shade * ${D.shadow.soft.toFixed(1)}, 0.0, 1.0));
}

// 2026-12-21: what a light at \`dir\` gives this pixel for its relief, against the flat face's: the facet's (\`nl\`, n less the slope) light over
// the flat face's (shaders/common.ts turnedShare; the review: never past \`most\`, a face turned full to the light, where a ratio held only at
// 2.5 lit a joint's wall half as much again as any wall and drew a glowing seam), and the key light's shadow
float reliefLight(vec3 n, vec3 nl, vec3 dir, float most, float lit) {
  return turnedShare(n, nl, dir, most) * lit;
}

`;

/** Development builds only: the relief's two halves seen apart (the views 'normals only' and 'cavity only'). */
export const RELIEF_VIEW_SPLIT_GLSL = /* glsl */ `
    if (uReliefOn.y > 0.5 && uReliefOn.y < 1.5) cav = 1.0;
    if (uReliefOn.y > 1.5 && uReliefOn.y < 2.5) grad = vec3(0.0);
`;

/** Development builds only: what the debug panel shows of the relief (render/reliefAtlas.ts RELIEF_VIEWS), drawn over the finished pixel. */
export const RELIEF_VIEW_GLSL = /* glsl */ `
  if (max(reliefK, reliefDeep) > 0.0 && uReliefOn.y > 2.5) {
    vec3 shown = uReliefOn.y < 3.5 ? vec3(rel.w) : uReliefOn.y < 4.5 ? vec3(rel.z * 0.5) : nh * 0.5 + 0.5; // (rel.w: the key light's share, the self-shadow)
    col = mix(col, shown, uReliefOn.y < 3.5 ? reliefDeep : reliefK);
  }
`;
