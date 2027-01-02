/**
 * The light of a room on itself (2026-12-25, asked for: the films' "lighting, shadows, AO"; 2026-12-26: found by sectors). From each place the picture's depth is walked outward on
 * both sides of a line or two, and the half circle over the place is cut in thirty-two equal shares of its light: what stands in the way shuts the shares it covers, as thick as such a
 * thing would be, so that a rail shuts a sliver of it and a wall the half. (After Therrien, Levesque and Gilbert: "Screen Space Indirect Lighting with Visibility Bitmask", 2023.)
 * `OPEN_FRAG` finds how much is left open, before anything is lit, and the world's shader takes the light from everywhere by it (shaders/filmLook.ts): a corner is dark, a hand on a sleeve
 * has its shade under it, and what a lamp falls on straight stays as bright as it was. `BOUNCE_FRAG` finds what the shut shares throw back once all is lit: red leather warms the paper
 * beside it. The lines are turned a different way at each pixel of a block of four by four, and `CALM_FRAG` lays the block together without crossing an edge.
 */

import { LIGHT_GLSL, VIEW_GLSL } from './filmView';

/**
 * Which way each place faces, from the depth about it, in the lens's frame. To either side of a pixel there may be something else; the side is taken whose next two pixels foretell the depth of this one
 * (one over the depth goes evenly across whatever is flat). No depth can tell it along an edge: what is round goes away from the lens there, and one pixel of a shoulder is as deep as a hand is broad.
 * It was taken for a face turned to the lens and had the shoulder's own shade: a broken dark line about everything that is lit from behind (2027-01-02). So where neither side foretells it, or what is
 * drawn there says quite otherwise, it is taken at its word (`tWay`).
 */
export const FACING_FRAG = /* glsl */ `
${VIEW_GLSL}
uniform sampler2D tWay; // which way what is drawn there says that it faces, in the world, eight times over, and -8 in its alpha (shaders/world.ts); an alpha from nought up: nothing that says so
uniform mat4 uView;
vec2 px, uv;
float own; // one over the depth here
// The step to the pixel beside this one, toward whichever side is of the same face; in w how many metres off the foretold this is.
vec4 stepAlong(vec3 p, vec2 way) {
  vec3 a = viewAt(uv + way), b = viewAt(uv - way);
  float offA = abs(2.0 / a.z - 1.0 / viewAt(uv + 2.0 * way).z - own), offB = abs(2.0 / b.z - 1.0 / viewAt(uv - 2.0 * way).z - own);
  return offA < offB ? vec4(a - p, offA * p.z * p.z) : vec4(p - b, offB * p.z * p.z);
}
void main() {
  px = 1.0 / uRes;
  uv = gl_FragCoord.xy * px;
  vec3 p = viewAt(uv), v = normalize(-p);
  own = 1.0 / p.z;
  vec4 across = stepAlong(p, vec2(px.x, 0.0)), up = stepAlong(p, vec2(0.0, px.y));
  vec3 n = cross(across.xyz, up.xyz);
  n = dot(n, n) > 1e-18 ? normalize(n) : v;
  if (dot(n, v) < 0.0) n = -n;
  vec4 told = texelFetch(tWay, ivec2(gl_FragCoord.xy), 0);
  if (told.a < -1.5) {
    vec3 way = mat3(uView) * told.xyz / -told.a;
    float sure = length(way); // (an edge's mean of two that face differently is neither)
    way /= max(sure, 1e-4);
    bool lost = max(across.w, up.w) > 0.012 + 0.004 * -p.z;
    if (sure > 0.85 && (lost || dot(way, n) < 0.6)) {
      if (dot(way, v) < -0.35) way = -way; // (the inner side of a cloth)
      n = normalize(way + v * max(0.0, 0.03 - dot(way, v)));
    }
  }
  gl_FragColor = vec4(n, -p.z);
}
`;

const SECTORS_GLSL = /* glsl */ `
uniform mat4 uProj;
uniform vec3 uRoom; // metres it looks about, how thick what it sees is taken to be, metres from the lens it is gone by
const float PI = 3.14159265;

uint bits(uint v) {
  v = v - ((v >> 1u) & 0x55555555u);
  v = (v & 0x33333333u) + ((v >> 2u) & 0x33333333u);
  return (((v + (v >> 4u)) & 0x0F0F0F0Fu) * 0x01010101u) >> 24u;
}
// The shares of the half circle between two places in it, 0..1.
uint shares(float lo, float hi) {
  uint a = uint(clamp(lo, 0.0, 1.0) * 32.0 + 0.5), b = uint(clamp(hi, 0.0, 1.0) * 32.0 + 0.5);
  if (b <= a) return 0u;
  uint n = b - a;
  return n >= 32u ? 0xFFFFFFFFu : ((1u << n) - 1u) << a;
}
// The shares a point \`d\` off shuts, seen along the line from the side it stands on; \`lean\`: how far the face leans along it, from the eye at \`v\`.
uint shutBy(vec3 d, vec3 v, float side, float lean, float thick) {
  float near = acos(clamp(dot(normalize(d), v), -1.0, 1.0)), beyond = acos(clamp(dot(normalize(d - v * thick), v), -1.0, 1.0));
  vec2 span = clamp(side * vec2(near, beyond) - lean, vec2(-0.5 * PI), vec2(0.5 * PI));
  span = 0.5 + 0.5 * sin(span); // (each share is worth the same light: what comes from straight ahead counts for most)
  return shares(min(span.x, span.y), max(span.x, span.y));
}
// The line looked along: its lean, and how much of the face's light lies in its plane.
float leanOf(vec2 way, vec3 n, vec3 v, out float share) {
  vec3 along = vec3(way, 0.0);
  vec3 across = normalize(cross(along, v));
  vec3 level = n - across * dot(n, across);
  share = length(level);
  return sign(dot(along - v * dot(along, v), level)) * acos(clamp(dot(level, v) / max(share, 1e-4), 0.0, 1.0));
}
// Which way a pixel of a block of four by four looks, and how far along its first step is: 0..1 each.
vec2 turned(ivec2 cell) {
  return vec2(float((((cell.x + cell.y) & 3) << 2) + (cell.x & 3)) / 16.0, float((cell.y - cell.x) & 3) * 0.25 + 0.125);
}
`;

export const OPEN_FRAG = /* glsl */ `
${VIEW_GLSL}
${SECTORS_GLSL}
uniform sampler2D tFacing;
uniform mat4 uCamWorld;
uniform sampler2D tGround; // the shade under what stands on the floor (shaders/filmGround.ts)...
uniform mat4 uGroundFrom; // ...where it lies
uniform vec3 uGround; // ...the floor's height, how high it reaches, and the most it takes
const int LINES = 2;
const int STEPS = 9;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 n = texture(tFacing, uv).xyz;
  vec3 p = viewAt(uv);
  float z = -p.z;
  if (z > uRoom.z) { // (too far to tell)
    gl_FragColor = vec4(1.0, z, 0.0, 1.0);
    return;
  }
  vec3 v = normalize(-p);
  vec3 stands = (uCamWorld * vec4(p, 1.0)).xyz;
  float open = 1.0;
  if (abs(stands.y - uGround.x) < 0.05 && dot(mat3(uCamWorld) * n, vec3(0.0, 1.0, 0.0)) > 0.7) {
    vec2 on = (uGroundFrom * vec4(stands, 1.0)).xy;
    vec2 rim = smoothstep(vec2(0.0), vec2(0.06), min(on, 1.0 - on));
    open -= uGround.z * smoothstep(0.02, 0.62, texture(tGround, on).r) * rim.x * rim.y;
  }
  p += n * (0.0008 + 0.0011 * z); // (held off its own face)
  float reach = clamp(uRoom.x * 0.5 * uProj[1][1] / z * uRes.y, 8.0, 0.34 * uRes.y); // in pixels
  vec2 at = turned(ivec2(gl_FragCoord.xy));
  float seen = 0.0, whole = 0.0, thick = uRoom.y * (0.4 + 0.3 * z);
  for (int s = 0; s < LINES; s++) {
    float a = PI * (float(s) + at.x) / float(LINES);
    vec2 way = vec2(cos(a), sin(a));
    float share;
    float lean = leanOf(way, n, v, share);
    if (share < 1e-3) continue;
    uint shut = 0u;
    for (int side = -1; side <= 1; side += 2)
      for (int i = 0; i < STEPS; i++) {
        float k = (float(i) + at.y) / float(STEPS);
        vec2 to = uv + way * float(side) * (1.0 + float(i) + k * k * reach) / uRes;
        if (any(lessThan(to, vec2(0.0))) || any(greaterThan(to, vec2(1.0)))) break;
        vec3 d = viewAt(to) - p;
        float far = length(d);
        if (far < uRoom.x * 1.6 && far > 1e-5) shut |= shutBy(d, v, float(side), lean, thick);
      }
    seen += (1.0 - float(bits(shut)) / 32.0) * share;
    whole += share;
  }
  gl_FragColor = vec4(open * mix(seen / max(whole, 1e-3), 1.0, smoothstep(0.7, 1.0, z / uRoom.z)), z, 0.0, 1.0);
}
`;

export const BOUNCE_FRAG = /* glsl */ `
${VIEW_GLSL}
${LIGHT_GLSL}
${SECTORS_GLSL}
uniform sampler2D tFacing;
uniform sampler2D tLight; // the picture at half its size, in light, and in its alpha what is a flame
const int LINES = 2;
const int STEPS = 7;
void main() {
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 n = texture(tFacing, uv).xyz;
  vec3 p = viewAt(uv);
  float z = -p.z;
  if (z > uRoom.z) return;
  vec3 v = normalize(-p);
  p += n * (0.001 + 0.0015 * z);
  float reach = clamp(1.5 * uRoom.x * 0.5 * uProj[1][1] / z * uRes.y, 8.0, 0.45 * uRes.y);
  vec2 at = turned(ivec2(gl_FragCoord.xy));
  float thick = uRoom.y * (0.6 + 0.4 * z), whole = 0.0;
  vec3 light = vec3(0.0);
  for (int s = 0; s < LINES; s++) {
    float a = PI * (float(s) + at.x) / float(LINES);
    vec2 way = vec2(cos(a), sin(a));
    float share;
    float lean = leanOf(way, n, v, share);
    if (share < 1e-3) continue;
    uint shut = 0u;
    vec3 thrown = vec3(0.0);
    for (int side = -1; side <= 1; side += 2)
      for (int i = 0; i < STEPS; i++) {
        float k = (float(i) + at.y) / float(STEPS);
        vec2 to = uv + way * float(side) * (1.0 + float(i) + k * k * reach) / uRes;
        if (any(lessThan(to, vec2(0.0))) || any(greaterThan(to, vec2(1.0)))) break;
        vec3 d = viewAt(to) - p;
        float far = length(d);
        if (far > uRoom.x * 2.4 || far < 1e-5) continue;
        uint fresh = shutBy(d, v, float(side), lean, thick) & ~shut;
        if (fresh == 0u) continue;
        shut |= fresh;
        vec4 lit = texture(tLight, to);
        thrown += float(bits(fresh)) / 32.0 * smoothstep(-0.1, 0.25, dot(texture(tFacing, to).xyz, -d / far)) * min(lit.rgb, vec3(2.0)) * (1.0 - lit.a); // (a flame lights by its own lamp)
      }
    light += thrown * share;
    whole += share;
  }
  gl_FragColor.rgb = light / max(whole, 1e-3) * (1.0 - smoothstep(0.7, 1.0, z / uRoom.z));
}
`;

/** A block of four by four laid together, from the same face alone; \`uStep\` pixels apart. */
export const CALM_FRAG = /* glsl */ `
${VIEW_GLSL}
uniform sampler2D tFacing;
uniform sampler2D tFrom;
uniform float uStep;
void main() {
  vec2 px = 1.0 / uRes;
  vec2 uv = gl_FragCoord.xy * px;
  vec3 p = viewAt(uv);
  vec3 n = texture(tFacing, uv).xyz;
  vec4 sum = vec4(0.0);
  float count = 0.0;
  for (int y = 0; y < 4; y++)
    for (int x = 0; x < 4; x++) {
      vec2 at = uv + (vec2(float(x), float(y)) - (uStep > 1.5 ? 1.5 : 1.0)) * uStep * px;
      float w = max(1.0 - abs(dot(viewAt(at) - p, n)) / (0.004 + 0.006 * -p.z), 0.0) * smoothstep(0.5, 0.9, dot(n, texture(tFacing, at).xyz));
      sum += texture(tFrom, at) * w;
      count += w;
    }
  gl_FragColor = count > 0.01 ? sum / count : texture(tFrom, uv);
}
`;
