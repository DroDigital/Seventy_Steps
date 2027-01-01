/**
 * Where a lamp's light does not reach (round 35; 2026-12-27: render/lampShadows.ts draws six faces about each of the nearest eight, all in one
 * atlas): the lamp's share of the light at a point. Pure GLSL.
 */

import { LAMP_SHADOWS as L } from '../../data/fxTuning';
import { SOFT_SHADOW_GLSL } from './softShadow';

const f = (n: number): string => n.toFixed(5);
/** A face's scale: a point as far across as it is along the face's axis lies this far from its picture's middle (1: at its edge). */
export const FACE_SCALE = 1 / Math.tan((L.fov * Math.PI) / 360);
/** The lamps' places in the atlas: so many across, each three faces broad and two tall. */
export const LAMP_BLOCKS = [2, Math.ceil(L.count / 2)] as const;
const TILES = [LAMP_BLOCKS[0] * 3, LAMP_BLOCKS[1] * 2] as const;

/** Where in the atlas a point is looked for, and one look at it: what the air asks (shaders/fogLamps.ts, render/paneShafts.ts), which needs no soft edge. */
export const LAMP_FACE_GLSL = /* glsl */ `
uniform highp sampler2D uLSAtlas; // the depths about every casting lamp, a face to a tile (render/lampShadows.ts)
uniform vec4 uLSAt[${L.count}]; // where each stood as its faces were drawn, and how far its shadow has come in
uniform vec4 uLSInfo[${L.count}]; // the nearest and the farthest its faces see, the half of its flame's breadth
uniform vec4 uLSBias; // strength, metres a point is held from its own shadow, metres it is pushed off its surface

struct LampFace {
  vec4 pane;
  vec2 at;
  vec2 slope;
  float near1;
};

// The face of lamp map k that looks at wp (surface normal n), and where in it: false where none does.
bool lampFace(int k, vec3 wp, vec3 n, out LampFace face) {
  vec4 info = uLSInfo[k];
  vec3 v = wp - uLSAt[k].xyz;
  vec3 a = abs(v);
  float z = max(a.x, max(a.y, a.z));
  if (z <= info.x || z >= info.y) return false;
  v += n * (uLSBias.z + ${f(1 / (FACE_SCALE * L.size))} * z);
  a = abs(v);
  vec2 q, m; // the point and the normal across the face
  float i;
  if (a.x >= a.y && a.x >= a.z) {
    float s = v.x < 0.0 ? -1.0 : 1.0;
    z = a.x, q = vec2(s * v.z, v.y), m = vec2(s * n.z, n.y), i = s > 0.0 ? 0.0 : 1.0;
  } else if (a.y >= a.z) {
    float s = v.y < 0.0 ? -1.0 : 1.0;
    z = a.y, q = vec2(s * v.x, v.z), m = vec2(s * n.x, n.z), i = s > 0.0 ? 2.0 : 3.0;
  } else {
    float s = v.z < 0.0 ? -1.0 : 1.0;
    z = a.z, q = vec2(-s * v.x, v.y), m = vec2(-s * n.x, n.y), i = s > 0.0 ? 4.0 : 5.0;
  }
  float off = dot(n, v); // the lamp's distance from the surface the point is on
  face.at = q / z * ${f(FACE_SCALE)};
  face.slope = m / (${f(FACE_SCALE)} * (abs(off) < 0.01 ? (off < 0.0 ? -0.01 : 0.01) : off));
  face.near1 = 1.0 / z + (uLSBias.y + 0.004 * z) / (z * z) + (abs(face.slope.x) + abs(face.slope.y)) * ${f(1 / L.size)};
  vec2 tile = vec2(mod(float(k), ${LAMP_BLOCKS[0].toFixed(1)}) * 3.0 + mod(i, 3.0), float(k / ${LAMP_BLOCKS[0]}) * 2.0 + floor(i / 3.0));
  face.pane = vec4((tile + 0.5) * ${`vec2(${f(1 / TILES[0])}, ${f(1 / TILES[1])})`}, ${`vec2(${f(0.5 / TILES[0])}, ${f(0.5 / TILES[1])})`});
  return true;
}

// Whether lamp map k's light comes to p, a point of the air: one look.
float lampReaches(int k, vec3 p) {
  LampFace face;
  if (uLSAt[k].w <= 0.0 || !lampFace(k, p, vec3(0.0), face)) return 1.0;
  vec2 span = uLSInfo[k].xy;
  float a = span.y / (span.y - span.x);
  return mix(1.0, step(a - span.x * a * face.near1, textureLod(uLSAtlas, face.pane.xy + face.pane.zw * clamp(face.at, -0.996, 0.996), 0.0).r), uLSBias.x * uLSAt[k].w);
}
`;

export const LAMP_SHADOW_GLSL = /* glsl */ `
${SOFT_SHADOW_GLSL}
${LAMP_FACE_GLSL}
// The share of lamp map k's light that reaches wp (surface normal n): 1 in the open, less behind something solid.
float lampShadowOf(int k, vec3 wp, vec3 n) {
  LampFace face;
  if (uLSAt[k].w <= 0.0 || !lampFace(k, wp, n, face)) return 1.0;
  float lit = softLit(uLSAtlas, face.pane, face.at, face.near1, face.slope, uLSInfo[k].xy, uLSInfo[k].z * ${f(FACE_SCALE)}, vec2(${f((2 * L.edge[0]) / L.size)}, ${f(L.edge[1])}), softTurn());
  return mix(1.0, lit, uLSBias.x * uLSAt[k].w);
}

// The same in four looks, for what only weighs one light against another (shaders/grounding.ts).
float lampShadowRough(int k, vec3 wp, vec3 n) {
  LampFace face;
  if (uLSAt[k].w <= 0.0 || !lampFace(k, wp, n, face)) return 1.0;
  vec2 span = uLSInfo[k].xy;
  float a = span.y / (span.y - span.x), lit = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = SOFT_SEEDS[i * 3] * ${f((3.46 * L.edge[0]) / L.size)};
    lit += step(a - span.x * a * (face.near1 + dot(face.slope, o)), textureLod(uLSAtlas, face.pane.xy + face.pane.zw * clamp(face.at + o, -0.996, 0.996), 0.0).r);
  }
  return mix(1.0, 0.25 * lit, uLSBias.x * uLSAt[k].w);
}
`;
