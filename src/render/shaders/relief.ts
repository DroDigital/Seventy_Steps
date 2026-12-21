/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): the world shader's reading of a texture's relief set (render/reliefAtlas.ts), sampled
 * beside its colour at the colour's own coordinates and blended by the colour's own masks.
 *  - The slope turns only the normal the lantern and the lamps light a face by (`nl`, kept unnormalised so a tile lit evenly keeps its mean)
 *    and their highlights (`nh`); the moon, the weather, the coat, every shadow's offset and every mask keep the face's own normal.
 *  - The cavity scales only the sky's and the mist's share of the light (vLight less the moon's), never a light, never what shines of itself.
 * The slope is texels over texels, read along the face's own u and v (the surface gradient of Mikkelsen, from the screen's derivatives, as
 * the parallax finds its ray: shaders/parallax.ts), so it needs no tangents and is as steep on a face of any texture scale.
 */
import { SURFACE_RELIEF } from '../../data/surfaceRelief';
import { TEXTURE_SIZE } from '../textures';

const f = (x: number): string => x.toFixed(3);

export const RELIEF_GLSL = /* glsl */ `
uniform highp sampler2DArray uReliefMaps;
uniform vec4 uReliefOn; // on (1), the debug view, the near fade (metres)
uniform vec2 uReliefSlot[5]; // each map slot's layer (-1: none) and the slope a byte of 1 means there
float reliefK = 0.0; // how much of the relief shows at this pixel: 0 takes no tap at all

// slope along u and v, the cavity (1 the tile's mean), the form
vec4 reliefTap(vec2 slot, vec2 uv, vec2 gx, vec2 gy) {
  vec4 t = textureGrad(uReliefMaps, vec3(uv, slot.x), gx, gy);
  return vec4((t.rg * 255.0 - 128.0) / 127.0 * slot.y, t.b * (255.0 / 128.0), t.a);
}

// as near as the parallax reaches, and only where a texel still covers more than a quarter of a pixel, so nothing crawls under the dither
float reliefShare(vec2 gx, vec2 gy) {
  float lod = log2(max(max(length(gx), length(gy)) * ${TEXTURE_SIZE.toFixed(1)}, 1e-6));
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
`;

/** Development builds only: the relief's two halves seen apart (the views 'normals only' and 'cavity only'). */
export const RELIEF_VIEW_SPLIT_GLSL = /* glsl */ `
    if (uReliefOn.y > 0.5 && uReliefOn.y < 1.5) cav = 1.0;
    if (uReliefOn.y > 1.5 && uReliefOn.y < 2.5) grad = vec3(0.0);
`;

/** Development builds only: what the debug panel shows of the relief (render/reliefAtlas.ts RELIEF_VIEWS), drawn over the finished pixel. */
export const RELIEF_VIEW_GLSL = /* glsl */ `
  if (reliefK > 0.0 && uReliefOn.y > 2.5) {
    vec3 shown = uReliefOn.y < 3.5 ? vec3(rel.w) : uReliefOn.y < 4.5 ? vec3(rel.z * 0.5) : nh * 0.5 + 0.5;
    col = mix(col, shown, reliefK);
  }
`;
