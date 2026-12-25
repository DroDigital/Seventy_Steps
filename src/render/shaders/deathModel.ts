/**
 * A horror's own death on its model (2026-12-04; data/bossDeaths.ts, docs/CREATURE_MODELS.md §8): the picture's tables
 * (shaders/deathFx.ts) read by a body. Its motion moves the vertices as the picture's moved its texels: what streams up rises, what
 * runs down drips to the ground, what sinks is pressed into it, what spirals is turned about its middle and drawn in, across the lens
 * where the picture's went aside; its order says which of its texels go first, by where they lie on the body in its rest pose (the
 * crown first or the feet, in blocks of the art's texels, from the middle out...), with its tint coming first and its rim at the edge
 * of what is going. `uDeath` is the death's row of the tables, or -1 for a body that goes as any does (shaders/skin.ts).
 */

import { DEATH_TABLES_GLSL, deathMotionAt as M, deathOrderAt as O } from './deathFx';

const SHARED = /* glsl */ `
${DEATH_TABLES_GLSL}
uniform float uDeath;
float dHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float dNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dHash(i), dHash(i + vec2(1.0, 0.0)), f.x), mix(dHash(i + vec2(0.0, 1.0)), dHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

/** The vertex stage's: where its own death has carried a vertex. */
export const DEATH_MODEL_VERT = /* glsl */ `
${SHARED}
/** \`at\` from its place on the ground (the world's axes and metres), \`rest\` where it lies in the rest pose, \`s0\` how far gone, \`h\` its
 * height in the world and \`restH\` in the rest pose, \`across\` the lens's right, \`seed\` its own. */
vec3 deathMoved(vec3 at, vec3 rest, float s0, float h, float restH, vec3 across, float seed, float time) {
  if (uDeath < 0.0 || s0 <= 0.0) return at;
  int k = int(uDeath + 0.5);
  vec4 body = DEATH_BODY[k];
  float s = deathGoing(s0, body);
  float a = s * body.z;
  float m = body.y;
  float up = clamp(rest.y / restH, 0.0, 1.0);
  float col = dHash(vec2(floor((rest.x + rest.z * 0.7) / (0.05 * restH)), 7.0 + seed)); // a column of the body, as the picture's columns of texels
  vec3 mid = vec3(0.0, 0.5 * h, 0.0);
  if (m < ${M('none')}) return at;
  if (m < ${M('fall')}) { at.y = max(at.y - a * a * (0.18 + 0.7 * col) * h, 0.0); return at; }
  if (m < ${M('sink')}) { at.y *= max(1.0 - 0.78 * a, 0.06); return at; }
  if (m < ${M('scatter')}) { vec3 c = floor(rest / (0.1 * restH)); return at + (vec3(dHash(c.xy + c.z * 3.1 + seed), dHash(c.yz + 7.7), dHash(c.zx + 1.3)) - 0.5) * 0.25 * a * h; }
  if (m < ${M('rise')}) { at.y += a * a * (0.25 + 0.75 * col) * h; return at; }
  if (m < ${M('spiral')}) {
    float turn = a * (2.4 + 3.0 * (1.0 - min(1.0, length(at.xz) * 2.0 / h)));
    at.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * at.xz * max(1.0 - 0.7 * a, 0.08);
    at.y = mid.y + (at.y - mid.y) * max(1.0 - 0.7 * a, 0.08);
    return at;
  }
  if (m < ${M('shrink')}) return mid + (at - mid) * max(1.0 - 0.9 * a, 0.06);
  if (m < ${M('ripple')}) return at + across * sin(at.y / h * 24.0 + time * 9.0 + seed * 7.0) * 0.045 * a * h;
  if (m < ${M('tatter')}) { // the wind takes it: it streams out along it and up, in folds
    float fold = dNoise(vec2((rest.x + rest.z * 0.7) / (0.11 * restH), up * 2.4 - time * 1.3 + seed));
    float torn = a * a * (0.08 + 0.92 * fold);
    return at + (across * DEATH_DIR[k] * torn + vec3(0.0, 0.32 * torn, 0.0)) * h;
  }
  if (m < ${M('spread')}) { at.y *= max(1.0 - 0.8 * a, 0.1); at.xz /= max(1.0 - 0.45 * a, 0.1); return at; }
  if (m < ${M('narrow')}) { at.xz *= max(1.0 - 0.95 * a, 0.04); return at; }
  if (m < ${M('drip')}) { at.y = max(at.y - a * a * (0.08 + 0.55 * col) * (0.35 + 0.65 * up) * h, 0.0); return at; } // (it runs down from the head: what is highest runs furthest)
  if (m < ${M('boil')}) return at + (vec3(dNoise(at.xy * 7.0 / h + time * 2.3), dNoise(at.zy * 7.0 / h + 9.1 - time * 1.9), dNoise(at.xz * 7.0 / h + 4.7 + time * 1.7)) - 0.5) * 0.09 * a * (1.0 - 0.5 * s) * h;
  if (m < ${M('flicker')}) return at;
  if (m < ${M('diffuse')}) return mid + (at - mid) / max(1.0 - 0.3 * a, 0.2) + (vec3(dHash(rest.xy * 91.0), dHash(rest.yz * 77.0), dHash(rest.zx * 63.0)) - 0.5) * 0.1 * a * h;
  return at * max(1.0 - 0.9 * a, 0.06); // drain: drawn down into a hole under its middle
}
`;

/** The fragment stages': whether a texel is still there, and its colour as it goes. */
export const DEATH_MODEL_FRAG = /* glsl */ `
${SHARED}
/** When a texel goes, 0 first to 1 last: \`p\` across its body (0 its right, 1 its left) and down it (0 its crown, 1 its feet), \`px\` its
 * art's texel there, \`cell\` that texel's depth in the body, \`t\` a hash of its own. */
float deathModelOrder(int k, vec2 p, vec2 px, float cell, float t, float seed) {
  float o = DEATH_BODY[k].x;
  if (o < ${O('top')}) return 0.78 * p.y + 0.22 * t;
  if (o < ${O('feet')}) return 0.78 * (1.0 - p.y) + 0.22 * t;
  if (o < ${O('char')}) return 0.3 * t + 0.55 * dNoise(px * 0.16 + seed * 9.0) + 0.15 * p.y;
  if (o < ${O('blocks')}) return dHash(floor(px / 3.0) + cell * 17.0 + seed * 5.0);
  float r = clamp(length((p - vec2(0.5, 0.55)) * vec2(1.0, 0.8)) / 0.6, 0.0, 1.0);
  if (o < ${O('centre')}) return 0.75 * r + 0.25 * t;
  if (o < ${O('rim')}) return 0.75 * (1.0 - r) + 0.25 * t;
  if (o < ${O('sweep')}) { float d = DEATH_DIR[k]; return 0.8 * clamp(dot(vec2(p.x - 0.5, 0.5 - p.y), vec2(cos(d), sin(d))) + 0.5, 0.0, 1.0) + 0.2 * t; }
  if (o < ${O('rows')}) return 0.75 * dHash(vec2(floor(px.y / 3.0), 3.0 + seed * 13.0)) + 0.25 * t;
  if (o < ${O('cells')}) {
    vec2 q = p * 6.0;
    vec2 id = floor(q);
    vec2 inCell = fract(q) - 0.5 - (vec2(dHash(id + 2.3), dHash(id + 7.1)) - 0.5) * 0.4;
    return 0.7 * dHash(id + seed * 3.0) + 0.3 * clamp(length(inCell) * 1.6, 0.0, 1.0);
  }
  if (o < ${O('columns')}) return 0.75 * dHash(vec2(floor(px.x / 3.0), 5.0 + seed * 17.0)) + 0.25 * t;
  if (o < ${O('lids')}) return 0.85 * (1.0 - abs(p.y - 0.5) * 2.0) + 0.15 * t;
  if (o < ${O('doors')}) return 0.85 * (1.0 - abs(p.x - 0.5) * 2.0) + 0.15 * t;
  if (o < ${O('strips')}) { // torn into long strips, each ragged down its sides, from the hem up
    float strip = floor((px.x + 3.0 * dNoise(vec2(px.y * 0.22, 5.0 + seed))) / 4.0);
    float piece = floor(px.y / 17.0 + dHash(vec2(strip, 3.0 + seed)));
    return 0.42 * (1.0 - p.y) + 0.46 * dHash(vec2(strip, piece + seed * 13.0)) + 0.12 * t;
  }
  return t; // even
}

/** A body that sets into what it turns to (data/bossDeaths.ts \`sets\`): over the first share of its going its paint becomes it from the
 * feet up, before any light falls on it, its own light and dark kept faintly. What its death leaves sets with it: a row that is never gone
 * is told how far the rest is by a number under nought (render/models/modelRemains.ts). */
void deathSet(inout vec4 paint, vec3 rest, vec2 texel, float s0, float h) {
  if (uDeath < 0.0 || s0 == 0.0) return;
  int k = int(uDeath + 0.5);
  if (DEATH_SETS[k] < 0.5) return;
  float risen = abs(s0) / max(DEATH_BODY[k].w, 0.05);
  float at = 0.84 * clamp(rest.y / h, 0.0, 1.0) + 0.12 * dNoise(vec2(atan(rest.z, rest.x) * 3.0, rest.y * 9.0 / h)) + 0.04 * dHash(texel);
  if (at >= risen) return;
  float lum = max(dot(paint.rgb, vec3(0.299, 0.587, 0.114)), 0.004);
  paint = vec4(DEATH_TINT[k].rgb * (0.56 + 0.44 * clamp(0.5 + 0.2 * log2(lum / 0.1), 0.0, 1.0)), 0.0);
}

/** False where its own death has taken the texel at \`texel\` (of its page), lying at \`rest\` in the rest pose of a body \`h\` high whose
 * art's texel is \`art\` metres; what is left takes on its tint first, and at its edge the death's own rim (lit of itself, or by its light). */
bool deathModelKeep(inout vec3 col, vec3 rest, vec2 texel, float s0, float h, float art, float seed, float time) {
  int k = int(uDeath + 0.5);
  vec4 body = DEATH_BODY[k];
  vec4 tint = DEATH_TINT[k];
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  float turned = DEATH_SETS[k] > 0.5 ? 0.0 : tint.w * (body.w > 0.01 ? smoothstep(0.0, body.w, s0) : s0); // (one that sets has it as its paint: deathSet)
  col = mix(col, tint.rgb * clamp(lum * 1.5, 0.0, 1.1), turned);
  float s = deathGoing(s0, body);
  if (s <= 0.0) return true;
  if (s >= 0.995) return false;
  if (body.y > ${M('boil')} && body.y < ${M('flicker')} && dHash(vec2(floor(time * 16.0), seed * 31.0 + 3.0)) < 0.2 + 0.75 * s) return false;
  vec2 p = vec2(clamp(0.5 - rest.x / (0.8 * h), 0.0, 1.0), clamp(1.0 - rest.y / h, 0.0, 1.0));
  vec2 px = floor(vec2(-rest.x, -rest.y) / max(art, 0.002));
  float o = deathModelOrder(k, p, px, floor(rest.z / max(3.0 * art, 0.006)), dHash(texel + seed * 17.0), seed);
  if (o < s) return false;
  vec4 rim = DEATH_RIM[k];
  float edge = 1.0 - smoothstep(0.0, 0.08, o - s);
  float flick = 0.7 + 0.3 * dHash(texel * 1.7 + floor(time * 14.0));
  vec3 lit = rim.w > 0.5 ? rim.rgb * (0.8 + 0.45 * flick) : rim.rgb * clamp(0.45 + 1.4 * lum, 0.0, 1.3);
  col = mix(col, lit, edge * (rim.w > 0.5 ? 1.0 : 0.75));
  return true;
}
`;
