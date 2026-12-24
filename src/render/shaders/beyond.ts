/**
 * An opening on somewhere else (docs/creature_models/zann_window_thing.md: "The depth is the thing to get right"; `SKIN_BEYOND` beside
 * `CREATURE_MODEL`, render/models/modelBeyond.ts). A body may carry a window: a plane across one of its bones, with an outline, and parts
 * that stand on the far side of it. What is past the plane is really there, metres past it, so it slides behind the sill as the lens
 * goes round as anything far off does; it is only never let out of the outline, and it is set, in the depth the lens keeps, just behind
 * the plane, so that the garret's own wall and floor, which are nearer than it, do not cover it.
 *
 * All of it is told in the window frame's own rest place (`vIn`, and the lens there, `vEyeIn`), so the window may turn and lean. A
 * bone, `deep`, carries the state of the dark by how far a clip has moved it from its rest: x, a light behind the window; y, how far
 * the dark has drawn in from the rim, bare boards showing where it was (0: whole, 1: none left); z, a flash of lightning far in it.
 * A vertex's `aBeyond` says what its part is (render/models/modelBeyond.ts BEYOND):
 *   1 it goes past the plane, and is seen there only through the outline;
 *   2 the pane: the dark itself, drawn from the plane inward;
 *   3 the boards that are there when the dark is not;
 *   4 cloth before the window, which a light behind it comes through, and which is as 1 where it is drawn out past the plane;
 *   5 it hangs on the far side but outside too (a shutter): through the outline as 1, past its edge as anything in the room.
 */

import { SKIN_HEADER } from './skin';

const glf = (n: number): string => n.toFixed(4);

/** What the dark is like: how much of a thing's own colour is left for each metre in, the light of its own that a thing
 * keeps there, that of a pale one, and the smoke in it: how many sheets are seen at once, how fast each goes away and how much farther
 * each is than the last; and how much of the smoke's light is left to one who looks in from behind. */
export const BEYOND_LOOK = { dim: 0.34, own: 0.30, keeps: 0.105, pale: 0.80, sheets: 7, leaves: 0.13, apart: 0.62, set: 0.03, behind: 0.45 };

export const BEYOND_VERT = /* glsl */ `
#ifdef SKIN_BEYOND
attribute float aBeyond;
uniform vec4 uBeyondAt; // the plane's z in the frame's rest place, the frame's bone, the bone that holds the dark's state
uniform vec3 uBeyondDeep; // where that bone's joint is at rest
flat varying float vBeyond;
varying vec3 vIn;
flat varying vec3 vEyeIn;
flat varying vec3 vDeep;
flat varying vec2 vDepthBy; // the lens's own depth from a distance w: x + y / w

/** A point measured from the body's place, in the window frame's own rest place. */
vec3 beyondIn(vec3 at, int row) {
  int x = ${SKIN_HEADER} + int(uBeyondAt.y + 0.5) * SKIN_STEP;
  vec4 q = texelFetch(uBones, ivec2(x, row), 0);
  vec4 t = texelFetch(uBones, ivec2(x + 1, row), 0);
  return skinTurn(vec4(-q.xyz, q.w), at - t.xyz) / t.w;
}
/** How far the clip has moved the bone that holds the dark's state, in the frame's own place. */
vec3 beyondState(int row) {
  int x = ${SKIN_HEADER} + int(uBeyondAt.z + 0.5) * SKIN_STEP;
  vec4 q = texelFetch(uBones, ivec2(x, row), 0);
  vec4 t = texelFetch(uBones, ivec2(x + 1, row), 0);
  return beyondIn(t.w * skinTurn(q, uBeyondDeep) + t.xyz, row) - uBeyondDeep;
}
#endif
`;

/** In the vertex stage, once the vertex stands in the world. */
export const BEYOND_VERT_LAID = /* glsl */ `
#ifdef SKIN_BEYOND
  {
    int row = int(aRow + 0.5);
    vec3 place = texelFetch(uBones, ivec2(3, row), 0).xyz;
    vBeyond = aBeyond;
    vIn = beyondIn(vWorld - place, row);
    vEyeIn = beyondIn(cameraPosition - place, row);
    vDeep = beyondState(row);
    vDepthBy = vec2(0.5 - 0.5 * projectionMatrix[2][2], 0.5 * projectionMatrix[3][2]);
  }
#endif
`;

/** Whether the outline is open to the dark at a place on the plane: whole, or drawn in from the rim, raggedly, as far as `shut` (0..1). */
const OPEN = /* glsl */ `
bool beyondOpen(vec2 p, float shut) {
  vec2 mid = 0.5 * (uBeyondRect.xy + uBeyondRect.zw);
  vec2 off = abs(p - mid) / (0.5 * (uBeyondRect.zw - uBeyondRect.xy));
  float out_ = max(off.x, off.y);
  if (shut <= 0.001) return out_ < 1.0;
  float angle = atan(p.y - mid.y, p.x - mid.x);
  float torn = 0.10 * sin(angle * 5.0 + 1.3) + 0.07 * sin(angle * 11.0 - 2.1) + 0.04 * sin(angle * 23.0);
  return mix(out_, length(off) * 0.86, smoothstep(0.0, 0.35, shut)) + torn * smoothstep(0.0, 0.2, shut) < 1.0 - 1.12 * shut;
}
`;

export const BEYOND_FRAG = /* glsl */ `
#ifdef SKIN_BEYOND
uniform vec4 uBeyondAt;
uniform vec4 uBeyondRect; // the outline on the plane: its low corner and its high one
uniform float uFogNear;
uniform float uFogFar;
flat varying float vBeyond;
varying vec3 vIn;
flat varying vec3 vEyeIn;
flat varying vec3 vDeep;
flat varying vec2 vDepthBy;
float beyondFar = 0.0; // metres past the plane, along the look (0: on this side of it)
vec2 beyondAt = vec2(0.0); // where the look goes through the plane
vec2 beyondWay = vec2(0.0); // how far aside it goes for each metre in
float beyondFog = 0.0; // the mist as far as the plane
${OPEN}
/** Whether this is seen at all, and how deep it is set: called first of all. */
void beyondGate() {
  float w = 1.0 / gl_FragCoord.w;
  gl_FragDepth = gl_FragCoord.z;
  beyondFog = clamp((w - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  if (vBeyond < 0.5) return;
  float before = vEyeIn.z - uBeyondAt.x; // how far the lens stands before the plane (below 0: behind it)
  vec3 way = vIn - vEyeIn;
  float shut = vDeep.y;
  if (vBeyond > 2.5 && vBeyond < 3.5) { // the boards
    if (shut <= 0.001 || beyondOpen(vIn.xy, shut)) discard;
    return;
  }
  if (vBeyond > 1.5 && vBeyond < 2.5) { // the dark
    if (!beyondOpen(vIn.xy, shut)) discard;
    beyondAt = vIn.xy;
    beyondWay = way.xy / max(abs(way.z), 0.05);
    if (before > 0.0) gl_FragDepth = min(vDepthBy.x + vDepthBy.y / (w * ${glf(1 + BEYOND_LOOK.set * 1.04)}), 1.0); // (behind all that stands in it; from behind there is nothing in it)
    return;
  }
  float past = uBeyondAt.x - vIn.z;
  if (past <= 0.0) return; // on this side of the sill
  float s = before / (before + past);
  vec2 at = vEyeIn.xy + way.xy * s;
  if (before <= 0.0 || !beyondOpen(at, shut)) {
    if (vBeyond > 4.5) return; // (past the window's edge it hangs in the room)
    discard;
  }
  beyondFar = length(way) * (1.0 - s);
  beyondAt = at;
  beyondWay = way.xy / max(abs(way.z), 0.05);
  w *= s;
  beyondFog = clamp((w - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_FragDepth = min(vDepthBy.x + vDepthBy.y / (w * (1.0 + ${glf(BEYOND_LOOK.set)} * (1.0 - exp(-0.2 * beyondFar)))), 1.0);
}

float beyondLimb(vec2 p, vec2 a, vec2 b, float r) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)) - r;
}
/** One of the "shadowy satyrs and Bacchanals dancing and whirling insanely": how far this place, by its feet, is out of its shape. */
float beyondDancer(vec2 p, float t) {
  float turn = cos(t * 2.3);
  float hop = abs(sin(t * 3.1));
  p.y -= 0.16 * hop;
  p.x /= 0.45 + 0.55 * abs(turn); // (whirling: narrower as it comes side on)
  float lean = 0.22 * sin(t * 3.1);
  vec2 hip = vec2(0.0, 0.62), neck = vec2(lean, 1.12), head = vec2(lean * 1.5, 1.32);
  float kick = sin(t * 3.1 + 0.6);
  float d = beyondLimb(p, hip, neck, 0.13);
  d = min(d, length(p - head) - 0.11);
  d = min(d, beyondLimb(p, head + vec2(0.05, 0.08), head + vec2(0.12, 0.20), 0.025));
  d = min(d, beyondLimb(p, head + vec2(-0.05, 0.08), head + vec2(-0.12, 0.20), 0.025));
  vec2 knee = hip + vec2(0.26 * kick, -0.26 - 0.08 * kick), other = hip + vec2(-0.12 - 0.1 * kick, -0.31);
  d = min(d, min(beyondLimb(p, hip, knee, 0.075), beyondLimb(p, knee, knee + vec2(-0.12 * kick - 0.04, -0.30), 0.045)));
  d = min(d, min(beyondLimb(p, hip, other, 0.075), beyondLimb(p, other, vec2(-0.02, 0.0), 0.045)));
  vec2 up = neck + vec2(0.30, 0.16 + 0.2 * kick), side = neck + vec2(-0.32, 0.10 - 0.25 * kick);
  d = min(d, min(beyondLimb(p, neck, up, 0.05), beyondLimb(p, up, up + vec2(0.10, 0.26), 0.035)));
  return min(d, min(beyondLimb(p, neck, side, 0.05), beyondLimb(p, side, side + vec2(-0.16, 0.18), 0.035)));
}
/** The dark along this look, as far in as \`most\` metres: the smoke's own faint light, and (w) how much of what is behind it is seen. */
vec4 beyondDark(float most) {
  vec3 sum = vec3(0.0);
  float left = 1.0;
  float faint = vEyeIn.z < uBeyondAt.x ? ${glf(BEYOND_LOOK.behind)} : 1.0;
  float run = uTime * ${glf(BEYOND_LOOK.leaves)};
  float part = fract(run), gone = floor(run);
  float far = vnoise(vec2(uTime * 0.21, 4.7));
  float bolt = pow(max(0.0, vnoise(vec2(uTime * 7.0, 1.3)) - 0.35) * 1.6, 2.0) * smoothstep(0.66, 0.80, far) + vDeep.z; // now and then of itself, and as its blows call for it
  vec2 seat = vec2(sin(uTime * 0.13), 1.3 + 0.8 * cos(uTime * 0.17)); // (where in it the light is)
  for (int k = 0; k < ${BEYOND_LOOK.sheets}; k++) {
    float i = float(k) + part;
    float h = 0.45 * (exp(i * ${glf(BEYOND_LOOK.apart)}) - 0.95);
    if (h > most) break;
    float id = float(k) - gone; // (each sheet keeps its own shape as it goes away)
    vec2 q = beyondAt + beyondWay * h;
    float a = 2.4 * sin(id * 1.7) + uTime * (mod(id, 2.0) < 0.5 ? 0.045 : -0.06) + h * 0.05;
    vec2 r = mat2(cos(a), -sin(a), sin(a), cos(a)) * (q - vec2(0.0, 1.0)) * (1.5 / (0.7 + 0.28 * h)) + vec2(id * 7.31, id * 3.17);
    r += 0.55 * vec2(vnoise(r * 0.9 + uTime * 0.05), vnoise(r * 0.9 + 9.0)); // (curled)
    float n = 0.55 * vnoise(r * 1.6) + 0.30 * vnoise(r * 3.9 + 5.0) + 0.15 * vnoise(r * 9.1);
    float puff = smoothstep(0.50, 0.78, n) * smoothstep(0.0, 0.9, i) * (1.0 - smoothstep(${glf(BEYOND_LOOK.sheets - 1.4)}, ${glf(BEYOND_LOOK.sheets)}, i));
    vec3 lit = faint * vec3(0.040, 0.043, 0.047) * (0.5 + n) / (1.0 + 0.05 * h);
    lit += vec3(0.30, 0.33, 0.36) * bolt * exp(-0.5 * dot(q - seat * vec2(3.0, 1.0), q - seat * vec2(3.0, 1.0)) / (4.0 + h)) * smoothstep(2.0, 9.0, h);
    sum += left * puff * lit;
    left *= 1.0 - 0.42 * puff;
  }
  if (most > 17.0 && bolt > 0.01) { // a sky of it lit far off, and what dances before it
    vec2 q = beyondAt + beyondWay * 17.0;
    float sky = exp(-dot(q - seat * vec2(4.0, 1.5), q - seat * vec2(4.0, 1.5)) / 34.0) * (0.45 + 0.55 * vnoise(q * 0.7 + uTime * 0.1));
    float shape = 1.0;
    for (int k = 0; k < 3; k++) {
      float f = float(k);
      vec2 p = beyondAt + beyondWay * (12.0 + 1.6 * f);
      vec2 foot = vec2(3.1 * sin(uTime * (0.31 + 0.07 * f) + f * 2.2), -0.9 + 1.0 * f + 0.5 * sin(uTime * 0.43 + f));
      shape *= smoothstep(-0.02, 0.07, beyondDancer(p - foot, uTime * (1.0 + 0.13 * f) + f * 1.9));
    }
    sum += left * vec3(0.26, 0.29, 0.33) * bolt * sky * shape;
  }
  return vec4(sum, left);
}

/** The light behind it, "no lamp": cold, and not still. */
vec3 beyondLight(vec2 p) {
  vec2 mid = 0.5 * (uBeyondRect.xy + uBeyondRect.zw) + vec2(0.16 * sin(uTime * 0.7), 0.22 * sin(uTime * 0.43 + 1.0));
  float glow = exp(-dot(p - mid, p - mid) * 1.5) * (0.80 + 0.20 * vnoise(vec2(uTime * 1.9, p.y * 1.5)));
  return vec3(0.70, 0.76, 0.80) * glow * max(vDeep.x, 0.0);
}
/** What the opening does to the colour of what is in it, before it and across it. */
vec3 beyondColour(vec3 col, vec4 tex4) {
  if (vBeyond > 1.5 && vBeyond < 2.5) return beyondDark(1e3).rgb + beyondLight(beyondAt);
  if (beyondFar > 0.0) {
    vec4 dark = beyondDark(beyondFar);
    vec3 own = tex4.rgb * ${glf(BEYOND_LOOK.own)} * smoothstep(0.0, 1.6, beyondFar) * exp(-${glf(BEYOND_LOOK.keeps)} * beyondFar);
    float pale = smoothstep(0.36, 0.56, dot(tex4.rgb, vec3(0.3, 0.6, 0.1))); // (his bald head is the first of him to be seen)
    own = max(own, tex4.rgb * pale * ${glf(BEYOND_LOOK.pale)} * smoothstep(0.0, 1.6, beyondFar) / max(dark.a, 0.6)); // (as light far in as near: the smoke does not hide it)
    vec3 kept = max(col * exp(-${glf(BEYOND_LOOK.dim)} * beyondFar), own);
    return mix(kept, tex4.rgb, tex4.a) * dark.a + dark.rgb;
  }
  if (vBeyond > 3.5 && vBeyond < 4.5 && vDeep.x > 0.0) {
    vec2 out_ = max(max(uBeyondRect.xy - vIn.xy, vIn.xy - uBeyondRect.zw), vec2(0.0));
    return col + (0.25 + tex4.rgb) * beyondLight(vIn.xy) * exp(-14.0 * dot(out_, out_)) * 0.9;
  }
  return col;
}
#endif
`;

/** First of all in the fragment stage. */
export const BEYOND_FRAG_GATE = /* glsl */ `
#ifdef SKIN_BEYOND
  beyondGate();
#endif
`;

/** The caster's: what stands past the plane throws no shadow in the room, and the boards none; the dark stops a light. */
export const BEYOND_CAST_VERT = /* glsl */ `
#ifdef SKIN_BEYOND
attribute float aBeyond;
uniform vec4 uBeyondAt;
varying vec2 vPast; // how far on this side of the plane it is, and what it is
#endif
`;
export const BEYOND_CAST_LAID = /* glsl */ `
#ifdef SKIN_BEYOND
  {
    int x = ${SKIN_HEADER} + int(uBeyondAt.y + 0.5) * SKIN_STEP;
    vec4 q = texelFetch(uBones, ivec2(x, row), 0);
    vec4 t = texelFetch(uBones, ivec2(x + 1, row), 0);
    vPast = vec2((skinTurn(vec4(-q.xyz, q.w), at - t.xyz) / t.w).z - uBeyondAt.x, aBeyond);
  }
#endif
`;
export const BEYOND_CAST_FRAG = /* glsl */ `
#ifdef SKIN_BEYOND
varying vec2 vPast;
bool beyondCasts() { return !(vPast.x < 0.0 && vPast.y > 0.5 && vPast.y < 1.5) && !(vPast.y > 2.5 && vPast.y < 3.5); }
#else
bool beyondCasts() { return true; }
#endif
`;
