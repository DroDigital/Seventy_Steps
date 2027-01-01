/**
 * 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): the world shader's vertex stage drawing a patch of the near field
 * (render/displaceField.ts, render/displaceTess.ts) in place of a mesh's flat face, every point of its grid moved into the face by the
 * relief's form as the colour lays it there, so a joint is a groove and the edge of a wall, a jamb or a kerb is notched against what is
 * behind it.
 *  - A patch is one instance of a grid of A by B (`position`: i, j, both counts); what it is drawn from, its corners, the creases and the
 *    pins near it, is read from the table by its block (`nearCell`: the block, then each side's own count). A point on a side is taken along
 *    it from its lesser end at the side's own count, so the patch beside it, whatever its grid, has the very same points there.
 *  - The form is read as the fragment stage reads the colour (shaders/world.ts sampleMap and the road, border and patch blends), filtered
 *    between texels and mips by the grid's spacing (a vertex has no derivatives), finer toward a ridge, where it is seen from the side.
 *  - Where faces meet at an angle (a crease, render/displaceMesh.ts) a point on it goes to where all their displaced planes cross, the same
 *    from every face; near a ridge, a point standing out of the neighbour's displaced face is drawn back to that face, along its own face or,
 *    on a crease, along the crease. Beside an open edge or a seam (a pin) nothing moves; toward the field's rim, and the edge of the view it
 *    was cut for, the form eases out, where the flat faces take over (`aNearCut`).
 *  - 2026-12-22, each pixel lit once: the patches are drawn to targets of the field's own, telling of each pixel only which patch it shows and
 *    where on it (NEAR_TOLD_FRAG), and the world shader then lights the picture from that, once a pixel (\`NEAR_SHADE\`: nearResolve). Drawn
 *    straight into the picture, triangles of a pixel or two had the whole of that shader run three and four times a pixel, and thirty
 *    numbers a point handed on to it. Which patches the camera sees is found before they are drawn (render/displaceField.ts \`draw\`).
 *  - What sways (a tree's bark) is carried by the wind as its flat face is: that goes at its own corners alone, and straight between them.
 *  - What is lit, shadowed and patterned is the flat face (vWorld): the form's own slopes, cavity and shadow are read as ever.
 */
import { CART_ROAD_GLSL } from './cartRoad';
import { PATCHES_GLSL } from './patches';
import { MATERIAL } from '../../data/fxTuning';
import { SCAN_SIZE } from '../../data/groundScans';
import { SURFACE_RELIEF } from '../../data/surfaceRelief';
import { LEAN_MOST } from '../displaceMesh';
import { RELIEF_SIZE, TEXTURE_SIZE } from '../textures';
import { CORNER_TEXELS, FOREIGN, HEAD_TEXELS, LADDER, PLACE_AT, PLACE_ONE, REFS_AT, TABLE_WIDTH } from '../displaceTess';
import { NOISE_GLSL } from './common';
import { PUDDLE_LEVEL_GLSL } from './puddle';
import { RELIEF_SHARED_GLSL } from './relief';
import { SNOW_SHARED_GLSL } from './snow';

const D = SURFACE_RELIEF.displace;
const f = (x: number): string => x.toFixed(6);

/** One of eight copies of a tile (shaders/world.ts tileCopy): the shift of copy `i` (0..9), the same in either stage. */
export const TILE_OFFSETS: readonly (readonly [number, number])[] = Array.from({ length: 10 }, (_, i) =>
  [3.1, 7.7].map((k) => {
    const x = Math.sin(k * (i + 1)) * 43758.5453;
    return Math.round((x - Math.floor(x)) * 1e4) / 1e4;
  }) as [number, number]);

export const TILE_GLSL = /* glsl */ `
const vec2 TILE_OFF[10] = vec2[10](${TILE_OFFSETS.map(([u, v]) => `vec2(${u.toFixed(4)}, ${v.toFixed(4)})`).join(', ')});
vec2 tileOff(float i) { return TILE_OFF[int(clamp(i, 0.0, 9.0))]; }
float bombed; // 1: what is sampled now is organic (uBomb, or a laid ground's own; shaders/world.ts sampleMap); 2 (2026-12-31): and combed one way, as wind or a tide leaves sand: its copies are turned right about, never across
mat2 tileTurn(float i) {
  float r = bombed > 1.5 ? 2.0 * mod(i, 2.0) : mod(i, 4.0);
  return r < 1.0 ? mat2(1.0, 0.0, 0.0, 1.0) : r < 2.0 ? mat2(0.0, 1.0, -1.0, 0.0) : r < 3.0 ? mat2(-1.0, 0.0, 0.0, -1.0) : mat2(0.0, -1.0, 1.0, 0.0);
}
`;

/** An ordered dither's threshold at a pixel (0..1): what is thinned before the lens is thinned alike by the world shader and the near field. */
export const BAYER_GLSL = /* glsl */ `
const float BAYER4[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
float bayerAt(vec2 pixel) {
  ivec2 cell = ivec2(mod(pixel, 4.0));
  return (BAYER4[cell.x + cell.y * 4] + 0.5) / 16.0;
}
`;

const V = D.view;
const rad = (deg: number): string => f((deg * Math.PI) / 180);

/** Shared by both stages: where the near field stands, and the view it was cut for. */
export const NEAR_UNIFORMS = /* glsl */ `
uniform vec4 uNearRelief; // the eye the patches were cut about (xyz) and their reach (metres; 0: no near field)
uniform float uNearReach; // the share of that reach this material is drawn displaced to: the shallower its form, the nearer it is lost to the eye
uniform vec4 uNearCone; // the view they were cut for: its axis times how far its apex stands behind the eye, and its half angle (more than pi: none)
// how far from the view's axis \`p\` lies, seen from the cone's apex (radians; 0 with no cone)
float nearAngle(vec3 p) {
  if (uNearCone.w > 3.2) return 0.0;
  vec3 axis = normalize(uNearCone.xyz);
  return acos(clamp(dot(normalize(p - (uNearRelief.xyz - uNearCone.xyz)), axis), -1.0, 1.0));
}
`;

/** The originals' part (a material with NEAR_CUT): which of their faces the near field draws in their place. */
export const NEAR_CUT_VERT = /* glsl */ `
#ifdef NEAR_CUT
attribute float aNearCut; // 1: this mesh's faces near the eye are drawn by the near field (render/displaceField.ts)
varying float vNearCut;
#endif
`;

export const NEAR_CUT_FRAG = /* glsl */ `
#ifdef NEAR_CUT
varying float vNearCut;
#endif
`;

/**
 * The fragment's own test, before anything is lit: each face drawn by one of the two, both over the rim's few centimetres and the cone's edge. A
 * one-sided face the eye stood more than \`back\` behind as the field was cut has no patch (displaceTess.ts \`choose\`): its flat face is drawn
 * there, should the eye have come round before it since, as through a doorway before the field is cut again. Its plane is the one the
 * cut found, from the derivatives (the side the eye sees: a one-sided face is drawn from its front alone), held a few centimetres to the
 * flat face's side so that no face is left with neither.
 * 2026-12-22: what is not drawn is parted from what is by a branch, not discarded and then run on with: some GPUs run a discarded pixel to its
 * end, which was the whole of the lighting for every flat face about the eye. The derivatives are taken before it, where every pixel is run.
 */
export const NEAR_LEFT_GLSL = /* glsl */ `
#if defined(NEAR_SHADE) || defined(NEAR_CUT)
vec2 nearUvX, nearUvY; // the derivatives of vUv and vWorld, across and up
vec3 nearWorldX, nearWorldY;
vec2 nearSplatBy; // and those of vSplat

// whether the other of the two draws the pixel
bool nearLeft() {
#ifdef NEAR_SHADE
  return distance(vWorld, uNearRelief.xyz) > uNearRelief.w * uNearReach || nearAngle(vWorld) > uNearCone.w;
#else
  nearUvX = dFdx(vUv);
  nearUvY = dFdy(vUv);
  nearWorldX = dFdx(vWorld);
  nearWorldY = dFdy(vWorld);
  nearSplatBy = vec2(dFdx(vSplat), dFdy(vSplat));
  if (vNearCut < 0.5) return false;
#if !defined(DOUBLE_SIDED) && !defined(FLIP_SIDED)
  vec3 plane = cross(nearWorldX, nearWorldY);
  plane *= dot(plane, cameraPosition - vWorld) < 0.0 ? -1.0 : 1.0;
  if (dot(uNearRelief.xyz - vWorld, normalize(plane)) <= ${f(-D.back + D.backSlack)}) return false; // (it has no patch)
#endif
  return distance(vWorld, uNearRelief.xyz) < uNearRelief.w * uNearReach - ${f(D.overlap)} && nearAngle(vWorld) < uNearCone.w - ${rad(V.overlap)};
#endif
}
#endif
`;

/**
 * The fragment stage's reading of a texel, crisp as ever but on a displaced form's flank. A texel lies flat on the face: drawn down a flank
 * it is stretched as far as the flank goes, and the staircase a stone's rim runs in (its colour's, its slope's) hung from it as the teeth of a
 * comb. There each texel is blended into those beside it, the more the steeper the flank, so a stone darkens evenly into its joint; what
 * lies flat, and every face the near field does not draw, keeps its texels whole.
 */
export const NEAR_SOFT_GLSL = /* glsl */ `
#ifdef NEAR_SHADE
float nearSoft = 0.0; // how much of a texel is blended into its neighbours here: 0 none, 1 from middle to middle

// by how steeply the form goes into the face here: its rise (\`sinks\`: how much deeper a pixel on, across and up) over the flat face's own run (dpx, dpy: vWorld's derivatives)
void nearFlank(vec3 dpx, vec3 dpy, vec2 sinks) {
  vec3 face = cross(dpx, dpy);
  float area = max(length(face), 1e-12);
  face /= area;
  nearSoft = smoothstep(${f(D.flank[0])}, ${f(D.flank[1])}, length(cross(dpy, face) * sinks.x + cross(face, dpx) * sinks.y) / area);
}

// the four texels about \`uv\` at the mip the gradients ask for, and how they share it (x, y); w: the mip
vec4 nearShares(vec2 uv, vec2 gx, vec2 gy, float size, out vec2 at) {
  float lod = max(floor(0.5 * log2(max(max(dot(gx, gx), dot(gy, gy)) * size * size, 1e-12)) + 0.5), 0.0);
  float n = max(size * exp2(-lod), 1.0);
  vec2 x = uv * n - 0.5, i = floor(x);
  at = (i + 0.5) / n;
  return vec4(clamp((x - i - 0.5) / nearSoft + 0.5, 0.0, 1.0), 1.0 / n, lod);
}

vec4 texelAt(sampler2D map, vec2 uv, vec2 gx, vec2 gy) {
  if (nearSoft <= 0.0 || textureSize(map, 0).x >= ${SCAN_SIZE}) return textureGrad(map, uv, gx, gy); // (a photographed ground is blended everywhere, by its own filter)
  vec2 a;
  vec4 s = nearShares(uv, gx, gy, float(textureSize(map, 0).x), a);
  return mix(mix(textureLod(map, a, s.w), textureLod(map, a + vec2(s.z, 0.0), s.w), s.x),
    mix(textureLod(map, a + vec2(0.0, s.z), s.w), textureLod(map, a + s.zz, s.w), s.x), s.y);
}

// a painted kind's relief, whose own texels are its layer's first mip (render/reliefAtlas.ts layerOf)
vec4 texelAt(highp sampler2DArray map, vec3 uv, vec2 gx, vec2 gy) {
  vec2 a;
  vec4 s = nearShares(uv.xy, gx, gy, ${TEXTURE_SIZE.toFixed(1)}, a) + vec4(0.0, 0.0, 0.0, 1.0);
  return mix(mix(textureLod(map, vec3(a, uv.z), s.w), textureLod(map, vec3(a + vec2(s.z, 0.0), uv.z), s.w), s.x),
    mix(textureLod(map, vec3(a + vec2(0.0, s.z), uv.z), s.w), textureLod(map, vec3(a + s.zz, uv.z), s.w), s.x), s.y);
}
#else
#define texelAt textureGrad
#endif
`;

/** Both stages' reading of the table. */
const NEAR_TABLE_GLSL = /* glsl */ `
// the table (render/displaceTess.ts), ${TABLE_WIDTH} texels a row, a float by its bits
uniform highp usampler2D uNearData;

uvec4 nearTexel(int i) { return texelFetch(uNearData, ivec2(i % ${TABLE_WIDTH}, i / ${TABLE_WIDTH}), 0); }

// a normal from its octahedron (displaceTess.ts packNormal)
vec3 nearDirection(uint w) {
  vec2 o = vec2(float(w & 0xffffu), float(w >> 16)) / 32767.0 - 1.0;
  vec3 n = vec3(o, 1.0 - abs(o.x) - abs(o.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(o.yx)) * vec2(o.x < 0.0 ? -1.0 : 1.0, o.y < 0.0 ? -1.0 : 1.0);
  return normalize(n);
}
`;

/**
 * The vertex stage's near field, placed after the world shader's attributes: `nearSetup()` is all its main does but to place the
 * point: where on its patch it stands goes on to NEAR_TOLD_FRAG, and nothing else.
 */
export const NEAR_VERT = /* glsl */ `
#ifdef NEAR_RELIEF
${NEAR_TABLE_GLSL}
uniform vec2 uNearStep; // metres between the points of the grids for each metre from the eye: on a face, and along a ridge
uniform sampler2D uMap;
uniform sampler2D uMap3;
uniform sampler2D uMap4;
uniform float uHasMap2;
uniform float uHasMap3;
uniform float uHasMap4;
uniform float uHasMap5;
uniform float uPatchFade;
uniform float uBomb;
#ifdef LAID_GROUND
uniform sampler2D uMap2;
uniform sampler2D uMap5;
uniform vec2 uLaid;
#endif
uniform vec2 uPatternOffset;
attribute uvec2 nearCell; // the patch's block in the table; each side's count (four bits each, by the ladder), then whether its grid is turned a quarter
const int NEAR_LADDER[${LADDER.length}] = int[${LADDER.length}](${LADDER.join(', ')});
${NOISE_GLSL}
uniform float uWet;
uniform float uDamp;
${PUDDLE_LEVEL_GLSL}
${RELIEF_SHARED_GLSL}
${SNOW_SHARED_GLSL}
${TILE_GLSL}
${PATCHES_GLSL}${CART_ROAD_GLSL}vec3 nearPosition, nearNormal, nearFlat;
vec2 nearUv;
float nearSplat, nearEdge, nearDens; // (the density by its logarithm)
float nearRoom; // how much of its form's depth the point may go in, by what lies right behind it (render/displaceRoom.ts)
uvec4 nearOwn[4]; // its face's own corners: where they stand, and what the wind does with them (displaceMesh.ts packBend)
uvec4 nearPlace; // where on that face each corner of the patch lies (displaceTess.ts packPlace)
vec4 nearOn; // how much of the point each corner of the face has
varying vec2 vNearBlock; // its block, by its column and its row (whole numbers both: not a flat number, for which some drivers write every grid's index anew at each draw)
varying vec3 vNearShare; // where on the patch the point is: the shares its second, third and fourth corner have of it, the rest its first's
varying float vNearSink; // how far it goes into the face
#ifdef NEAR_FADES
varying float vNearKeep; // how much of it is drawn so near the lens (shaders/world.ts uNearFade)
uniform vec3 uNearFade;
#endif

vec4 nearFloats(int i) { return uintBitsToFloat(nearTexel(i)); }

// the block's \`k\`-th crease or pin: two in its head, the rest four a texel past its corners
uint nearRef(int block, uvec4 head, int k) {
  if (k < 2) return k == 0 ? head.z : head.w;
  uvec4 four = nearTexel(block + ${REFS_AT} + (k - 2) / 4);
  int s = (k - 2) % 4;
  return s == 0 ? four.x : s == 1 ? four.y : s == 2 ? four.z : four.w;
}

bool nearLess(vec3 a, vec3 b) {
  return a.x < b.x || (a.x == b.x && (a.y < b.y || (a.y == b.y && a.z < b.z)));
}

// corner \`k\` of the block (its first texel \`c\`) added to the point by its weight
void nearAdd(int block, int k, uvec4 c, float w) {
  uvec4 d = nearTexel(block + ${HEAD_TEXELS + 1} + ${CORNER_TEXELS} * k);
  nearFlat += uintBitsToFloat(c.xyz) * w;
  nearNormal += nearDirection(c.w) * w;
  nearUv += uintBitsToFloat(d.xy) * w;
  vec4 shares = vec4(d.w & 255u, (d.w >> 8) & 255u, (d.w >> 16) & 255u, d.w >> 24) / 255.0; // (displaceTess.ts packShares)
  nearSplat += shares.x * w;
  nearEdge += shares.y * w;
  nearDens += (shares.z * 12.0 - 6.0) * w;
  nearRoom += shares.w * w;
#ifndef SWAY
  if (uDisplace <= 0.0) return;
#endif
  uint at = k == 0 ? nearPlace.x : k == 1 ? nearPlace.y : k == 2 ? nearPlace.z : nearPlace.w;
  uint x = at & 0xffffu, y = at >> 16, all = ${PLACE_ONE}u; // (whole numbers till the last, so that the two faces beside an edge have the same shares of it to the bit)
  nearOn += vec4(x >= y ? uvec4(all - x, x - y, y, 0u) : uvec4(all - y, 0u, x, y - x)) / ${PLACE_ONE}.0 * w;
}

// a form's texels at \`level\`, wrapped and filtered between the four about \`uv\`
float nearBilinear(float layer, vec2 uv, int level) {
  int size = ${RELIEF_SIZE} >> level;
  vec2 x = uv * float(size) - 0.5;
  vec2 i0 = floor(x);
  vec2 fr = x - i0;
  ivec2 a = ivec2(i0) & (size - 1), b = (ivec2(i0) + 1) & (size - 1);
  int l = int(layer + 0.5);
  float t00 = texelFetch(uReliefMaps, ivec3(a.x, a.y, l), level).a;
  float t10 = texelFetch(uReliefMaps, ivec3(b.x, a.y, l), level).a;
  float t01 = texelFetch(uReliefMaps, ivec3(a.x, b.y, l), level).a;
  float t11 = texelFetch(uReliefMaps, ivec3(b.x, b.y, l), level).a;
  return mix(mix(t00, t10, fr.x), mix(t01, t11, fr.x), fr.y);
}

// a form at \`uv\`, between the two mips about \`lod\`
float nearForm(vec4 slot, vec2 uv, float lod) {
  if (textureSize(uReliefMaps, 0).x < ${RELIEF_SIZE}) return 1.0; // (no layer made yet: the stand-in's one texel)
  if (slot.y >= 0.0) lod = max(lod, 1.0); // (a painted kind's own texels: render/reliefAtlas.ts layerOf)
  float l0 = floor(lod);
  return mix(nearBilinear(slot.x, uv, int(l0)), nearBilinear(slot.x, uv, int(l0) + 1), lod - l0);
}

// a slot's form and how far it sinks (metres) where the colour's sampleMap reads it: its offset copy, or its turned copies, blended as the
// colour blends them (form -1: the slot has none)
vec2 nearSampled(sampler2D map, vec2 uv, vec4 slot, float lod, vec3 p) {
  if (slot.x < -0.5) return vec2(-1.0, 0.0);
  float h;
  if (bombed < 0.5) {
    h = nearForm(slot, uv, lod);
    if (uPatternOffset != vec2(0.0)) {
      float ho = nearForm(slot, uv + uPatternOffset, lod);
      h = mix(h, ho, heightShare(smoothstep(0.25, 0.75, vnoise(p.xz * 0.27 + p.y * vec2(0.17, 0.21) + 13.0)), h, ho));
    }
  } else {
    float idx = (0.6 * vnoise(p.xz * 0.11 + 11.0) + 0.4 * vnoise(p.xz * 0.31 + 3.0)) * 8.0;
    float i = floor(idx);
    vec2 ua = tileTurn(i) * uv + tileOff(i), ub = tileTurn(i + 1.0) * uv + tileOff(i + 1.0);
    float ha = nearForm(slot, ua, lod), hb = nearForm(slot, ub, lod);
    if (tileRow > -0.5) ua = inRow(ua), ub = inRow(ub);
    float fine = lod + log2(float(textureSize(map, 0).x) * ${(1 / RELIEF_SIZE).toFixed(7)}); // (the same grain of the colour, which has more texels than the form)
    vec3 ca = textureLod(map, ua, fine).rgb, cb = textureLod(map, ub, fine).rgb;
    h = mix(ha, hb, heightShare(smoothstep(0.2, 0.8, idx - i - 0.1 * dot(ca - cb, vec3(1.0))), ha, hb));
  }
  return vec2(h, slot.z * (1.0 - h));
}

vec2 nearPlain(vec4 slot, vec2 uv, float lod) {
  if (slot.x < -0.5) return vec2(-1.0, 0.0);
  float h = nearForm(slot, uv, lod);
  return vec2(h, slot.z * (1.0 - h));
}

// how far the face sinks at \`p\` (metres), its layers met as the fragment stage meets them: the base, the region beside, the road and the
// patches; \`uv\` the mesh's own, \`dens\`: its uv a metre (the logarithm), by which the form is read at a grid of \`spacing\` metres; \`up\`: the upright
// share of its normal. 2026-12-31: and no deeper than the water that stands on it (shaders/puddle.ts), which is level: a puddle had the stones' own shape
float nearSink(vec3 p, vec2 uv, float dens, float spacing, float splat, float edge, float up) {
  uv = uv * uUvScale + uUvScroll * uTime; // (as the vertex stage hands the fragment its uv)
  bombed = uBomb;
  float lod = clamp(log2(spacing * 0.5 * (uUvScale.x + uUvScale.y) * ${RELIEF_SIZE.toFixed(1)}) + dens, 0.0, ${(Math.log2(RELIEF_SIZE) - 0.001).toFixed(3)});
  vec2 at = nearSampled(uMap, uv, uReliefSlot[0], lod, p);
  float relH = at.x, sink = at.y, relMean = reliefMean(uReliefSlot[0]), rut = 0.0;
  vec2 ground = uReliefSlot[0].zw; // how deep its form goes, and how much water it holds
  if (uHasMap4 > 0.5 && edge > 0.003) {
    vec2 b = nearSampled(uMap4, uv, uReliefSlot[3], lod, p);
    float bm = reliefMean(uReliefSlot[3]);
    float e = heightShareAbout(edge, relH, relMean, b.x, bm);
    relH = formMix(relH, b.x, e);
    relMean = mix(relMean, bm, e);
    sink = mix(sink, b.y, e);
    ground = mix(ground, uReliefSlot[3].zw, e);
  }
#ifdef LAID_GROUND
  if (splat > 0.003) {
    bombed = uLaid.x;
    vec2 r = nearSampled(uMap2, uv, uReliefSlot[1], lod, p);
    float rm = reliefMean(uReliefSlot[1]);
    vec2 over = uReliefSlot[1].zw;
    if (uHasMap5 > 0.5 && edge > 0.003) {
      vec2 b = nearSampled(uMap5, uv, uReliefSlot[4], lod, p);
      float bm = reliefMean(uReliefSlot[4]);
      float e = heightShareAbout(edge, r.x, rm, b.x, bm);
      r = vec2(formMix(r.x, b.x, e), mix(r.y, b.y, e));
      rm = mix(rm, bm, e);
      over = mix(over, uReliefSlot[4].zw, e);
    }
    float lay = heightShareAbout(splat, relH, relMean, r.x, rm);
    relH = formMix(relH, r.x, lay);
    relMean = mix(relMean, rm, lay);
    sink = mix(sink, r.y, lay);
    ground = mix(ground, over, lay);
    bombed = uBomb;
  }
  float underPatch = uLaid.y < 0.0 ? 1.0 - smoothstep(0.1, 0.5, splat) : 1.0 - uLaid.y * 4.0 * splat * (1.0 - splat);
#else
  float told = splat;
  splat = roadHere(told);
  float underPatch = 1.0 - smoothstep(0.1, 0.5, splat);
  if (uHasMap2 > 0.5 && splat > 0.01) {
    float rim = splat + 0.35 * (vnoise(p.xz * 0.9) - 0.5) + roadRagged() * (vnoise(p.xz * 2.9 + 4.0) - 0.5) * (1.0 - smoothstep(0.6, 1.0, splat));
    vec2 r = nearPlain(uReliefSlot[1], uv, lod);
    float rm = reliefMean(uReliefSlot[1]);
    vec2 over = uReliefSlot[1].zw;
    if (uHasMap5 > 0.5 && edge > 0.003) {
      vec2 b = nearPlain(uReliefSlot[4], uv, lod);
      float bm = reliefMean(uReliefSlot[4]);
      float e = heightShareAbout(edge, r.x, rm, b.x, bm);
      r = vec2(formMix(r.x, b.x, e), mix(r.y, b.y, e));
      rm = mix(rm, bm, e);
      over = mix(over, uReliefSlot[4].zw, e);
    }
    float on = smoothstep(0.35, 0.65, rim);
    float worn = 0.6 * vnoise(p.xz * 0.31 + 51.0) + 0.4 * vnoise(p.xz * 1.7 + 8.0);
    bool carts = uRoad.w > 1.0;
    Cart cart = Cart(0.0, 0.0, 0.0, 0.0);
    if (carts) cart = cartAt(p.xz, told, 1.0 - uHasMap5 * smoothstep(0.1, 0.45, edge));
    if (uRoad.z > 0.0) rut = carts ? cart.water * on : uRoad.z * on * smoothstep(0.66, 0.74, 0.55 * worn + 0.45 * vnoise(p.xz * 0.6 + 77.0));
    float lay = heightShareAbout(on * (1.0 - (carts ? cart.crown : uRoad.x * smoothstep(0.6, 0.68, worn) * on)), relH, relMean, r.x, rm);
    relH = formMix(relH, r.x, lay);
    relMean = mix(relMean, rm, lay);
    sink = mix(sink, r.y, lay);
    ground = mix(ground, over, lay);
    if (carts) {
      sink = max(sink * (1.0 - 0.7 * max(cart.deep, 0.0) * on) + ${f(MATERIAL.cart.deep)} * cart.deep * on, 0.0);
      ground.x += ${f(MATERIAL.cart.deep)} * on;
    }
  }
#endif
  if (uHasMap3 > 0.5) {
    float pm = patchShare(p, up, tileRow) * underPatch * (1.0 - uPatchFade * 4.0 * edge * (1.0 - edge));
    if (pm > 0.01) {
      vec4 slot = tileRow > 0.5 ? uReliefSlot[5] : uReliefSlot[2];
      if (tileRow > -0.5) bombed = patchCombed();
      vec2 b = nearSampled(uMap3, uv * 0.9 + vec2(0.31, 0.57), slot, max(lod - 0.152, 0.0), p);
      float lay = heightShareAbout(pm, relH, relMean, b.x, reliefMean(slot));
      sink = mix(sink, b.y, lay);
      ground = mix(ground, slot.zw, lay);
    }
    tileRow = -1.0;
  }
  if (max(max(uWet, uSoak), max(uDamp, rut)) > 0.01) sink = min(sink, ground.x * (1.0 - clamp(puddleLevel(p.xz, up, ground.y, rut), 0.0, 1.0)));
  return sink;
}

#ifdef SNOW
// how much of the ground at \`p\` is snow, its layers met as the fragment stage meets them
float nearSnow(vec3 p, float splat, float edge) {
  vec4 is = vec4(uReliefSlot[0].x < -1.5, uReliefSlot[1].x < -1.5, uReliefSlot[3].x < -1.5, uReliefSlot[4].x < -1.5);
  float s = mix(is.x, is.z, uHasMap4 * edge);
#ifdef LAID_GROUND
  return mix(s, mix(is.y, is.w, uHasMap5 * edge), splat);
#else
  splat = roadHere(splat);
  if (uHasMap2 < 0.5 || splat <= 0.01) return s;
  float rim = splat + 0.35 * (vnoise(p.xz * 0.9) - 0.5) + roadRagged() * (vnoise(p.xz * 2.9 + 4.0) - 0.5) * (1.0 - smoothstep(0.6, 1.0, splat));
  return mix(s, mix(is.y, is.w, uHasMap5 * edge), smoothstep(0.35, 0.65, rim));
#endif
}
#endif

// the same on side \`o\` of the crease at \`at\`, \`t\` of the way along it: where its displaced plane lies there
float nearCreaseSink(vec3 p, int at, int o, float t, float dens, float spacing) {
  vec4 ends = nearFloats(at + 4 + o);
  return nearSink(p, mix(ends.xy, ends.zw, t), log2(max(dens, 1e-6)), spacing, 0.0, 0.0, nearFloats(at + 2 + o).y);
}

float nearSegT(vec3 p, vec3 a, vec3 b) {
  vec3 d = b - a;
  return clamp(dot(p - a, d) / max(dot(d, d), 1e-12), 0.0, 1.0);
}

// how far to go for every plane gathered to be met: the sum of their n x n (\`d\` its diagonal, \`o\` xy, xz, yz) solved for \`b\`; what the planes
// say nothing of is left as it is (three or more planes: their crossing; two: the nearest point of their line)
vec3 nearMeet(vec3 d, vec3 o, vec3 b) {
  d += 0.001;
  vec3 c0 = vec3(d.y * d.z - o.z * o.z, o.y * o.z - o.x * d.z, o.x * o.z - o.y * d.y);
  vec3 c1 = vec3(c0.y, d.x * d.z - o.y * o.y, o.x * o.y - d.x * o.z);
  vec3 c2 = vec3(c0.z, c1.z, d.x * d.y - o.x * o.x);
  return vec3(dot(c0, b), dot(c1, b), dot(c2, b)) / (d.x * c0.x + o.x * c0.y + o.y * c0.z);
}

#ifdef SWAY
float nearLean(uint bend) { // a corner's lean at a gust's height (metres)
  float q = float(bend & 255u) / 255.0;
  return q * q * ${f(LEAN_MOST)};
}
#endif

// how far a corner of the flat face is carried from where it stands: by the wind if it sways (shaders/world.ts swayed; what the wind does with
// it is packed in the texel's last number: displaceMesh.ts packBend), then by a failing mind's warp (shaders/common.ts displace)
vec3 nearGone(uvec4 corner) {
  vec3 a = uintBitsToFloat(corner.xyz), p = a;
#ifdef SWAY
  float gust;
  p = swayed(a, a, nearLean(corner.w), vec4((corner.w >> 8) & 255u, (corner.w >> 16) & 255u, 0u, corner.w >> 24) / 255.0, nearNormal, gust);
#endif
  if (uDisplace > 0.0) p = displace(p);
  return p - a;
}

// how far the flat face is carried where the point is: the face goes at its own corners alone and straight between them, and its patches go with it.
// Each corner's share is known from the cut and never less than none nor more than all, so no point is carried further than the face's corners are
vec3 nearCarried() {
  vec3 gone = vec3(0.0);
#ifndef SWAY
  if (uDisplace <= 0.0) return gone;
#endif
  int a = -1, b = -1;
  for (int k = 0; k < 4; k++) if (nearOn[k] > 0.0) {
    if (a < 0) a = k;
    else if (b < 0) b = k;
    else gone += nearGone(nearOwn[k]) * nearOn[k];
  }
  if (b >= 0 && nearLess(uintBitsToFloat(nearOwn[b].xyz), uintBitsToFloat(nearOwn[a].xyz))) { // (on a side: from its lesser end, as the face beside it has it)
    int x = a;
    a = b;
    b = x;
  }
  if (a >= 0) gone += nearGone(nearOwn[a]) * nearOn[a];
  if (b >= 0) gone += nearGone(nearOwn[b]) * nearOn[b];
  return gone;
}

void nearSetup() {
  reliefK = 1.0;
  nearPosition = vec3(0.0, -1e5, 0.0); // (nothing drawn, if it is given up here)
  nearFlat = nearNormal = vec3(0.0);
  nearUv = vec2(0.0);
  nearOn = vec4(0.0);
  vNearShare = vec3(0.0);
#ifdef NEAR_FADES
  vNearKeep = 1.0;
#endif
  nearSplat = nearEdge = nearDens = nearRoom = vNearSink = 0.0;
  int block = int(nearCell.x);
  vNearBlock = vec2(block % ${TABLE_WIDTH}, block / ${TABLE_WIDTH});
  uvec4 head = nearTexel(block);
  int face = int(head.y & 0x7fffffffu), next = (head.y >> 31) != 0u ? ${CORNER_TEXELS} : 1; // (a face of one patch that stands still: that patch's own corners)
#ifndef SWAY
  if (uDisplace > 0.0)
#endif
  {
    for (int k = 0; k < 4; k++) nearOwn[k] = nearTexel(face + k * next);
    nearPlace = nearTexel(block + ${PLACE_AT});
  }
  float sunk = nearFloats(int(head.x & 0xffffu)).x; // how far its mesh's faces are sunk: 0 once it has moved or gone since it was cut
  uvec4 c[4];
  for (int k = 0; k < 4; k++) c[k] = nearTexel(block + ${HEAD_TEXELS} + ${CORNER_TEXELS} * k);
  vec3 q0 = uintBitsToFloat(c[0].xyz), q1 = uintBitsToFloat(c[1].xyz), q2 = uintBitsToFloat(c[2].xyz), q3 = uintBitsToFloat(c[3].xyz);
  if (sunk <= 0.0) return;

  // the point of the flat face
  int i = int(position.x + 0.5), j = int(position.y + 0.5), sizes = int(position.z + 0.5);
  int A = sizes / 64, B = sizes % 64;
  int turn = int(nearCell.y >> 16);
  int side = j == 0 ? 0 : i == A ? 1 : j == B ? 2 : i == 0 ? 3 : -1;
  if (side >= 0) { // on the patch's rim: along its side from the lesser end, at the side's own count
    int n = side % 2 == 0 ? A : B;
    int s = side == 0 ? i : side == 1 ? j : side == 2 ? A - i : B - j;
    int a = (side + turn) % 4, b = (a + 1) % 4;
    int ne = NEAR_LADDER[int((nearCell.y >> uint(4 * a)) & 15u)];
    if (!nearLess(uintBitsToFloat(c[a].xyz), uintBitsToFloat(c[b].xyz))) {
      int x = a;
      a = b;
      b = x;
      s = n - s;
    }
    float t = float((2 * s * ne + n) / (2 * n)) / float(ne);
    nearAdd(block, a, c[a], 1.0 - t);
    nearAdd(block, b, c[b], t);
    vNearShare = mix(vec3(a == 1, a == 2, a == 3), vec3(b == 1, b == 2, b == 3), t);
  } else {
    float u = float(i) / float(A), v = float(j) / float(B);
    if (turn == 1) {
      float x = u;
      u = 1.0 - v;
      v = x;
    }
    vec4 w = u >= v ? vec4(1.0 - u, u - v, v, 0.0) : vec4(1.0 - v, 0.0, u, v - u); // the triangle the flat face has there
    if (q0 == q1 || q1 == q2 || q2 == q3 || q3 == q0) w = vec4((1.0 - u) * (1.0 - v), u * (1.0 - v), u * v, (1.0 - u) * v); // (of three corners)
    vNearShare = w.yzw;
    for (int k = 0; k < 4; k++) if (w[k] > 0.0) nearAdd(block, k, c[k], w[k]);
  }
  nearNormal = normalize(nearNormal);
#ifdef NEAR_FADES
  if (nearNormal.y < uNearFade.z) vNearKeep = (distance(cameraPosition, nearFlat) - uNearFade.x) / (uNearFade.y - uNearFade.x);
#endif
  vec3 p = nearFlat;
  nearPosition = p;
  if ((head.x >> 28) != 0u) return; // still: too thin or too round for its form to be cut into it

  float away = distance(p, uNearRelief.xyz), reach = uNearRelief.w * uNearReach;
  float hold = sunk * (1.0 - smoothstep(reach * ${f(1 - D.fade)} - ${f(D.overlap)}, reach - ${f(D.overlap)}, away)); // eased out toward the rim
  hold *= 1.0 - smoothstep(uNearCone.w - ${rad(V.overlap + V.fade)}, uNearCone.w - ${rad(V.overlap)}, nearAngle(p)); // and toward the view's edge
#ifdef SNOW
  // 2026-12-23: what is pressed into the snow, straight down whatever else holds the face: it goes by where the point is in the world alone, so the
  // patches either side of a pin (a chunk's edge) have it alike. Where the ground is all snow there is no more to do
  float pressed = snowSunk(p.xz) * hold;
  if (pressed != 0.0) pressed *= nearSnow(p, nearSplat, nearEdge);
  nearPosition.y -= pressed;
  vNearSink = pressed * nearNormal.y;
  if (max(max(uReliefSlot[0].z, uReliefSlot[1].z), max(uReliefSlot[2].z, max(uReliefSlot[3].z, uReliefSlot[4].z))) <= 0.0) return;
#endif
  hold *= nearRoom; // 2026-12-22: and no further than what lies right behind it
  int creases = int((head.x >> 16) & 63u), refs = creases + int((head.x >> 22) & 63u);
  float faceStep = clamp(uNearStep.x * away, ${f(D.spacing[0])}, ${f(D.spacing[2])}), ridgeStep = clamp(uNearStep.y * away, ${f(D.spacing[0])}, ${f(D.spacing[2])}); // (the grid's own, so that the form is read as finely as it can carry)
  // the creases and pins near the patch: the planes of those creases it lies on, the ridges it lies near, how far a pin holds it
  vec3 diagonal = vec3(0.0), across = vec3(0.0), sum = vec3(0.0), along = vec3(0.0);
  float deepest = 0.0, ridge = ${f(D.band)};
  bool on = false, corner = false;
  uint joins = 0u;
  int ridges = 0, ridgeAt[${D.creases}], ridgeSide[${D.creases}];
  float ridgeT[${D.creases}];
  for (int k = refs - 1; k >= 0; k--) { // (the pins first: they are the last)
    uint ref = nearRef(block, head, k);
    if (k >= creases) {
      vec3 a = nearFloats(int(ref)).xyz, b = nearFloats(int(ref) + 1).xyz;
      hold = min(hold, sunk * smoothstep(0.0, ${f(D.pinWidth)}, distance(p, mix(a, b, nearSegT(p, a, b)))));
      continue;
    }
    if (hold <= 0.0) return;
    int at = int(ref & 0x3fffffffu), own = int(ref >> 30);
    vec4 e0 = nearFloats(at);
    uvec4 e1 = nearTexel(at + 1);
    vec3 b = uintBitsToFloat(e1.xyz);
    float t = nearSegT(p, e0.xyz, b), d = distance(p, mix(e0.xyz, b, t));
    if (d > 0.001) {
      if (e0.w < 0.5 || d > ${f(D.band)}) continue; // (a hollow: the faces part as they sink)
      ridgeAt[ridges] = at;
      ridgeSide[ridges] = own;
      ridgeT[ridges++] = t;
      if (own != ${FOREIGN}) ridge = min(ridge, d);
      continue;
    }
    vec3 dir = normalize(b - e0.xyz);
    if (!on) {
      along = dir;
      joins = e1.w;
    } else if (e1.w != joins || abs(dot(dir, along)) < 0.99) corner = true;
    on = true;
    for (int o = 0; o < 2; o++) {
      vec4 n = nearFloats(at + 2 + o);
      float s = nearCreaseSink(p, at, o, t, n.w, e0.w > 0.5 ? ridgeStep : faceStep);
      diagonal += n.xyz * n.xyz;
      across += n.xxy * n.yzz;
      sum -= n.xyz * s;
      deepest = max(deepest, s);
    }
  }
  if (hold <= 0.0) return;

  vec3 x; // how far the point goes
  if (on) { // to where the displaced planes of the faces that meet there cross
    x = nearMeet(diagonal, across, sum);
    x *= min(1.0, 4.0 * deepest / max(length(x), 1e-6)) * hold; // (faces near level with each other cross far off)
  } else x = -nearNormal * nearSink(p, nearUv, nearDens, mix(ridgeStep, faceStep, ridge / ${f(D.band)}), nearSplat, nearEdge, nearNormal.y) * hold; // within a face: along its normal
  if (corner) ridges = 0; // (where three faces meet there is no way left to go)
  for (int k = 0; k < ridges; k++) { // and no further out than the displaced face over each ridge near it, as two faces of one solid cut each other
    int at = ridgeAt[k], o = 1 - ridgeSide[k];
    vec3 way = along;
    if (on) { // a point on a crease: held by the third face, where one of its two meets it
      uint r = nearTexel(at + 1).w, r0 = joins & 0xffffu, r1 = joins >> 16;
      bool a = (r & 0xffffu) == r0 || (r & 0xffffu) == r1, b = (r >> 16) == r0 || (r >> 16) == r1;
      if (a == b) continue;
      o = a ? 1 : 0;
    } else if (o < 0) continue;
    vec4 n = nearFloats(at + 2 + o);
    if (!on) {
      vec3 own = nearFloats(at + 3 - o).xyz;
      way = n.xyz - own * dot(n.xyz, own);
      way /= max(length(way), 1e-4);
    }
    float into = dot(way, n.xyz);
    if (abs(into) < 0.1) continue;
    float over = dot(p + x - nearFloats(at).xyz, n.xyz) + nearCreaseSink(p, at, o, ridgeT[k], n.w, ridgeStep) * hold;
    if (over > 0.0) x -= way * (over / into);
  }
#ifdef SNOW
  x.y -= pressed;
#endif
  nearPosition = p + x;
  vNearSink = -dot(x, nearNormal);
}
#endif
`;

/** The bits of a pixel's first number that say its patch's block in the table; those above them, its material's (0: no patch is seen there). */
export const NEAR_BLOCK_BITS = 20;

/**
 * What the patches tell of each pixel, in two targets of four whole numbers (render/displaceField.ts): the patch it shows and whose material that
 * has; where on the patch it is, by its corners' shares of it; how much deeper into the face the pixels beside it go; its depth; and how those
 * shares change to the pixels beside it.
 * NEAR_LAID: a material laid on another (three's polygonOffset, \`uNearLaid\` its factor and units), whose depth is moved here as the GPU
 * moves a flat face's: whether a fragment is shown its depth before or after that is not said.
 */
export const NEAR_TOLD_FRAG = /* glsl */ `
varying vec2 vNearBlock;
varying vec3 vNearShare;
varying float vNearSink;
uniform uint uNearId;
uniform vec2 uNearLaid;
layout(location = 0) out highp uvec4 told;
layout(location = 1) out highp uvec4 beside;
#ifdef NEAR_FADES
varying float vNearKeep;
${BAYER_GLSL}
#endif
// two shares in one number, sixteen bits each (as packUnorm2x16 has them; nearShareOf, which reads them, says why not by that)
uint nearShareBits(vec2 share) {
  uvec2 w = uvec2(clamp(share, 0.0, 1.0) * 65535.0 + 0.5);
  return w.x | (w.y << 16);
}
void main() {
#ifdef NEAR_FADES
  if (vNearKeep < 1.0 && vNearKeep < bayerAt(gl_FragCoord.xy)) discard;
#endif
  float z = gl_FragCoord.z;
#ifdef NEAR_LAID
  z += uNearLaid.x * max(abs(dFdx(z)), abs(dFdy(z))) + uNearLaid.y / 16777216.0;
  gl_FragDepth = z;
#endif
  uint block = uint(vNearBlock.x + 0.5) + uint(vNearBlock.y + 0.5) * ${TABLE_WIDTH}u;
  vec3 across = dFdx(vNearShare), up = dFdy(vNearShare);
  told = uvec4(block | (uNearId << ${NEAR_BLOCK_BITS}u), nearShareBits(vNearShare.xy), packHalf2x16(vec2(dFdx(vNearSink), dFdy(vNearSink))), floatBitsToUint(z));
  beside = uvec4(packHalf2x16(vec2(across.x, up.x)), packHalf2x16(vec2(across.y, up.y)), packHalf2x16(vec2(across.z, up.z)), nearShareBits(vNearShare.zz));
}
`;

/** The picture lit from that: a rectangle about what is seen of a material's patches (its corners, of the picture's -1..1). */
export const NEAR_SHADE_VERT = /* glsl */ `
uniform vec4 uNearRect;
varying vec2 vNearLens; // what the camera makes a depth of
void main() {
  gl_Position = vec4(mix(uNearRect.xy, uNearRect.zw, position.xy), 0.0, 1.0);
  vNearLens = vec2(projectionMatrix[2][2], projectionMatrix[3][2]);
}
`;

/**
 * The fragment stage's near field: \`nearResolve()\`, called first in main, finds the pixel's patch and gives the names the vertex stage hands
 * a flat face's pixel (vUv, vWorld and the rest, here no varyings: \`FROM_VERTEX\` in shaders/world.ts) what they are there, and the
 * derivatives the shader takes of them; false: the pixel is another material's, or no patch is seen there, and it is left alone (asked before
 * the rest is run, not discarded in its midst: what is discarded some GPUs run to the end all the same).
 */
export const NEAR_SHADE_GLSL = /* glsl */ `
#ifdef NEAR_SHADE
${NEAR_TABLE_GLSL}
uniform highp usampler2D uNearTold;
uniform highp usampler2D uNearBeside;
uniform uint uNearId;
varying vec2 vNearLens;
vec2 nearSinks;

// the two shares of a number (NEAR_TOLD_FRAG nearShareBits). By plain arithmetic, not unpackUnorm2x16: on a Mac that is answered by Apple's own
// shader library, and there some cards' fragment stage gives nothing for it. Every pixel then had its patch's first corner for its place, and the
// ground about the eye was blocks of one colour (2026-12-23, 1.9.9; WebKit bug 237600, Chromium bug 449576833)
vec2 nearShareOf(uint w) { return vec2(float(w & 0xffffu), float(w >> 16)) / 65535.0; }

bool nearResolve() {
  ivec2 pixel = ivec2(gl_FragCoord.xy);
  uvec4 told = texelFetch(uNearTold, pixel, 0);
  gl_FragDepth = uintBitsToFloat(told.w);
  if (told.x >> ${NEAR_BLOCK_BITS}u != uNearId) return false;
  uvec4 beside = texelFetch(uNearBeside, pixel, 0);
  vec2 d1 = unpackHalf2x16(beside.x), d2 = unpackHalf2x16(beside.y), d3 = unpackHalf2x16(beside.z);
  vec4 w = vec4(0.0, nearShareOf(told.y), nearShareOf(beside.w).x); // each corner's share of the pixel, and how it changes across and up
  vec4 across = vec4(-d1.x - d2.x - d3.x, d1.x, d2.x, d3.x), up = vec4(-d1.y - d2.y - d3.y, d1.y, d2.y, d3.y);
  w.x = 1.0 - w.y - w.z - w.w;
  nearSinks = unpackHalf2x16(told.z);

  int block = int(told.x & ${(1 << NEAR_BLOCK_BITS) - 1}u);
  bool still = (nearTexel(block).x >> 28) != 0u;
  float moon = 0.0;
  vWorld = vNormal = nearWorldX = nearWorldY = vec3(0.0);
  vec3 tint = vec3(0.0);
  vUv = nearUvX = nearUvY = vec2(0.0);
  vSplat = vEdge = 0.0;
  nearSplatBy = vec2(0.0);
  vLocal = vec3(0.0); // (a body's alone, and none is drawn here)
  for (int k = 0; k < 4; k++) {
    uvec4 c = nearTexel(block + ${HEAD_TEXELS} + ${CORNER_TEXELS} * k), d = nearTexel(block + ${HEAD_TEXELS + 1} + ${CORNER_TEXELS} * k);
    vec3 p = uintBitsToFloat(c.xyz), n = nearDirection(c.w);
    vec2 uv = uintBitsToFloat(d.xy);
    vWorld += p * w[k];
    nearWorldX += p * across[k];
    nearWorldY += p * up[k];
    vUv += uv * w[k];
    nearUvX += uv * across[k];
    nearUvY += uv * up[k];
    vNormal += n * w[k];
    moon += moonFalls(n) * w[k];
    tint += vec3(float(d.z & 511u), float((d.z >> 9) & 511u), float((d.z >> 18) & 511u)) * (exp2(float(d.z >> 27) - 16.0) / 512.0) * w[k]; // (displaceTess.ts packColour)
    float share = float(d.w & 255u) / 255.0; // (packShares)
    vSplat += share * w[k];
    nearSplatBy += share * vec2(across[k], up[k]);
    vEdge += float((d.w >> 8) & 255u) / 255.0 * w[k];
  }
  vec3 facing = vNormal;
  vNormal = normalize(vNormal);
  if (!still) { // (what is too thin or too round to be cut into is lit as its flat face is: at its corners, and evenly between them)
    facing = vNormal;
    moon = moonFalls(vNormal);
  }
  vUv = vUv * uUvScale + uUvScroll * uTime; // (as the vertex stage hands a flat face's on)
  nearUvX *= uUvScale;
  nearUvY *= uUvScale;
#ifndef USE_COLOR
  tint = vec3(1.0);
#endif
  gouraud(facing, vWorld, uLightColor * moon, tint);
  float ahead = vNearLens.y / (gl_FragDepth * 2.0 - 1.0 + vNearLens.x); // (metres before the camera)
  vFog = clamp((ahead - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  return true;
}
#endif
`;
