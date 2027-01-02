/**
 * What seats a thing on its ground (2026-12-27, asked: assets, walls and props stood detached; docs/DECISIONS.md): three passes over the world
 * as it was just drawn, before the halos and the particles (render/grounding.ts runs them).
 *  - `HOLLOW`: how much of the sky and of the room about it a point still sees past what stands near it. The horizon is looked for on both
 *    sides along a few lines through the point (ground-truth ambient occlusion: Jimenez and others, 2016), metres out, its steps closest
 *    together at the point itself, so the foot of a wall is dark a hand's breadth out and dim for two metres. A flat floor comes to exactly
 *    1. What rises over the horizon also gives back some of its own light (one bounce).
 *  - `REACHED`: how much of its direct light a point still gets, each light by what it gives there, as the world shader reckons it: the
 *    moon, the lantern, and every lamp, fire, window and great light. The way to the strongest few is followed a short way over what is
 *    drawn. The shadow maps have a texel of centimetres and hold a point a little off its own surface, which left a lit seam under
 *    everything; and what has no map (all lamps but the nearest few) threw no shadow at all.
 *  - `SEAT`: both, smoothed over their own dither along the surface, made into what the picture is multiplied by and what is added to it.
 * A flame is light, and the Colour is no colour of the realm's: neither is touched. A body takes a share of the first alone. What grows is a
 * thousand slips, each narrower than the pixels its slant would be read from: a tuft whose blades hid each other's light, and lent each other
 * their own, was one grey smudge. A leaf is shaded by what is no leaf, lent nothing, and hides from the ground a part of what a stone would.
 */

import { GROUNDING } from '../../data/fxTuning';
import { LAMP_SLOTS, LAMPS_GLSL, LANTERN_GLSL, OWN_MARK } from './common';
import { SKY_REACH } from '../../data/moonlight';
import { MOON_FALLS_GLSL } from './moonFalls';
import { SHADOW_GLSL } from './shadow';
import { SKY_KEEPS_GLSL, SKY_MAP_GLSL } from './skyMap';
import { TONE_GLSL } from './tone';
import { VIEW_SPACE_GLSL } from './viewSpace';

const f = (n: number): string => n.toFixed(4);

/** What every pass reads: the picture's depth and colour, and the lens it was drawn through. */
const PICTURE_GLSL = /* glsl */ `
uniform highp sampler2D tDepth;
uniform sampler2D tScene;
uniform vec2 uRes;
uniform mat4 uProjInv;
${VIEW_SPACE_GLSL}
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

/** What a pixel is, by its mark in alpha (shaders/world.ts, sprite.ts, flames.ts): 0 neither shaded nor a thing that shades (a flame, the Colour), 1 a surface, 2 a body, 3 a leaf or a blade of grass. */
int kindOf(float mark) {
  return mark > 1.5 || mark < 0.5 ? 0 : mark > 1.1 ? 3 : mark < 0.9 ? 2 : 1;
}

/** How much of what is seen of a surface or a body is its own light, by its mark (OWN_MARK). */
float ownShare(int kind, float mark) {
  return kind == 3 ? 0.0 : clamp((kind == 2 ? 0.75 - mark : mark - 1.0) / ${OWN_MARK.toFixed(2)}, 0.0, 1.0);
}

/** The way it faces: a leaf, half to the eye and half to the sky, so that neither the wall it grows on nor the ground it stands in is taken to stand over it. */
vec3 faceOf(int kind, vec2 uv, vec3 p) {
  return kind == 3 ? normalize(normalize(-p) + 0.9 * (mat3(uView) * vec3(0.0, 1.0, 0.0))) : contactNormal(uv, p);
}
`;

export const HOLLOW_FRAG = /* glsl */ `
${PICTURE_GLSL}
${TONE_GLSL}
uniform vec4 uHollow; // metres it looks about, the most pixels that may be, metres from the lens it is gone by, how much light what is near gives back

const float HALF_PI = 1.5707963;

// The light that reaches past a horizon at angle h on one side of a line whose face leans by g: the cosine lobe's integral.
float arcOf(float h, float g, float cosG, float sinG) {
  return 0.25 * (cosG + 2.0 * h * sinG - cos(2.0 * h - g));
}

void main() {
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 uv = (cell + 0.5) / uRes;
  float depth = textureLod(tDepth, uv, 0.0).r;
  if (depth >= 0.99999) return;
  int kind = kindOf(textureLod(tScene, uv, 0.0).a);
  vec3 p = contactView(uv, depth);
  float away = -p.z;
  if (kind == 0 || away >= uHollow.z) return;
  vec3 n = faceOf(kind, uv, p);
  vec3 v = normalize(-p);
  float scale = 0.5 * uRes.y * uProj[1][1] / max(away, 0.05); // pixels to a metre there
  float reach = min(uHollow.x * scale, uHollow.y);
  if (reach < 1.5) return;
  float metres = reach / scale;
  p += v * (0.0008 * away + 0.002); // (off its own surface by what the depth can tell apart)
  // Sixteen turns and as many beginnings, one to each pixel of a tile of four by four: the smoothing adds up a whole tile (SEAT).
  ivec2 q = ivec2(cell) & 3;
  float turn = float(((q.x + q.y) & 3) * 4 + q.x) / 16.0; // (the lines turn from pixel to pixel along a diagonal...)
  float begin = float(((q.y - q.x) & 3)) * 0.25 + 0.125; // (...and their steps begin along the other)
  float open = 0.0, flat_ = 0.0;
  vec3 bounce = vec3(0.0);
  for (int s = 0; s < ${GROUNDING.lines}; s++) {
    float phi = (float(s) + turn) * 3.14159265 / float(${GROUNDING.lines});
    vec2 line = vec2(cos(phi), sin(phi));
    vec3 along = vec3(line, 0.0);
    vec3 side = along - dot(along, v) * v;
    vec3 axis = normalize(cross(side, v));
    vec3 lean = n - axis * dot(n, axis); // the face's normal in the plane of the line and the eye
    float len = length(lean);
    float cosG = clamp(dot(lean, v) / max(len, 1e-4), -1.0, 1.0);
    float g = (dot(side, lean) < 0.0 ? -1.0 : 1.0) * acos(cosG);
    float sinG = sin(g);
    vec2 low = vec2(cos(g + HALF_PI), cos(g - HALF_PI)); // where the horizon of a flat face lies, either way along the line
    vec2 top = low;
    for (int k = 0; k < ${GROUNDING.steps}; k++) {
      float t = (float(k) + begin) / float(${GROUNDING.steps});
      vec2 o = line * (1.0 + float(k) * 0.35 + t * t * reach);
      for (int w = 0; w < 2; w++) {
        vec2 at = (floor(gl_FragCoord.xy + (w == 0 ? o : -o)) + 0.5) / uRes;
        if (any(lessThan(at, vec2(0.0))) || any(greaterThan(at, vec2(1.0)))) continue;
        float d = textureLod(tDepth, at, 0.0).r;
        if (d >= 0.99999) continue;
        vec3 to = contactView(at, d) - p;
        float far = length(to);
        float near = 1.0 - smoothstep(0.35, 1.0, far / metres); // what stands far off, or before it nearer the lens, hides less and less
        if (near <= 0.0) continue;
        vec4 what = textureLod(tScene, at, 0.0);
        if (what.a > 1.5) continue; // (a flame: no body stands there)
        bool leaf = what.a > 1.1;
        if (leaf && kind == 3) continue;
        if (leaf) near *= ${f(GROUNDING.leaf)};
        float was = w == 0 ? top.x : top.y;
        float rise = mix(w == 0 ? low.x : low.y, dot(to, v) / far, near);
        if (rise <= was) continue;
        if (w == 0) top.x = rise;
        else top.y = rise;
        if (kind == 1 && what.a >= 0.9 && !leaf) bounce += toneMap(what.rgb) * (rise - was) * max(dot(n, to) / far, 0.0) * near; // (no light thrown back by a body, nor on one: they have their own: data/bodyLight.ts)
      }
    }
    float right = acos(clamp(top.x, -1.0, 1.0)), left = -acos(clamp(top.y, -1.0, 1.0));
    open += len * (arcOf(left, g, cosG, sinG) + arcOf(right, g, cosG, sinG));
    flat_ += len * (cosG + g * sinG); // (what a flat face would have: the measure of the rest)
  }
  float fade = 1.0 - smoothstep(0.55 * uHollow.z, uHollow.z, away);
  gl_FragColor = vec4(bounce * (uHollow.w * fade / float(${GROUNDING.lines})), mix(1.0, clamp(open / max(flat_, 1e-3), 0.0, 1.0), fade));
}
`;

export const REACHED_FRAG = /* glsl */ `
${PICTURE_GLSL}
uniform mat4 uCamWorld;
uniform vec3 uLightDir; // toward the moon, its light, the sky's and how much of that a face turned up and a face turned down takes, and the lit mist's (the world's own: render/worldMaterial.ts)
uniform vec3 uLightColor;
uniform vec3 uAmbient;
uniform vec2 uHemi;
uniform vec3 uFill;
uniform float uLanternFacing;
uniform vec4 uReached; // the share of a light it takes at most (0: no shadows now), metres it follows the way to the moon or the lantern, metres deep a thing is taken to be, metres from the lens it is gone by
uniform float uReachedGreat; // metres it follows the way to a lamp
${LANTERN_GLSL}
${SHADOW_GLSL}
uniform float uMoonRound; // (worldMaterial.ts)
${MOON_FALLS_GLSL}
${LAMPS_GLSL}
${SKY_MAP_GLSL}
${SKY_KEEPS_GLSL}

// How much of a light along \`dir\` what is drawn keeps from p, a point of the kind \`of\`, within \`len\` metres: 1 where it stands at p itself, less the farther along the way.
float across(vec3 p, int of, vec3 dir, float len, float begin, bool bodies) {
  float away = -p.z;
  for (int i = 0; i < ${GROUNDING.march}; i++) {
    float s = (float(i) + begin) / float(${GROUNDING.march});
    float t = len * s * sqrt(s);
    vec3 q = p + dir * t;
    vec4 c = uProj * vec4(q, 1.0);
    if (c.w <= 0.05) break;
    vec2 at = c.xy / c.w * 0.5 + 0.5;
    if (any(lessThanEqual(at, vec2(0.0))) || any(greaterThanEqual(at, vec2(1.0)))) break;
    float d = textureLod(tDepth, at, 0.0).r;
    if (d >= 0.99999) continue;
    float behind = contactView(at, d).z - q.z; // metres the way runs behind what is drawn there
    if (behind < 0.012 + 0.0035 * away + 0.02 * t || behind > uReached.z + 0.25 * t) continue;
    int kind = kindOf(textureLod(tScene, at, 0.0).a);
    if (kind == 0 || (kind == 2 && !bodies) || (kind == 3 && of == 3)) continue; // (a flame throws no shadow, and whoever carries the lantern none from it: render/lanternShadow.ts; nor do the blades of a tuft on one another)
    return 1.0 - smoothstep(0.45, 1.0, s);
  }
  return 0.0;
}

// r: the share of a point's light that comes from all round; g: the share that comes from a light and still reaches it; b: how far any of this is laid on it; a: 0 for a leaf (SEAT).
void main() {
  gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 uv = (cell + 0.5) / uRes;
  float depth = textureLod(tDepth, uv, 0.0).r;
  if (depth >= 0.99999) return;
  vec4 drawn = textureLod(tScene, uv, 0.0);
  int kind = kindOf(drawn.a);
  if (kind == 0) return;
  float lit = 1.0 - ownShare(kind, drawn.a);
  if (kind == 2) { // (2026-12-31: whoever stands in an alley or under a cloud's shadow is darker for it, and yet to be seen)
    vec3 at = (uCamWorld * vec4(contactView(uv, depth), 1.0)).xyz;
    float sky = dot(uAmbient + uLightColor * uFill.x, LUMA), beam = dot(uLightColor, LUMA) * 0.5;
    vec2 cloud = cloudsLeave(at).yz;
    float seen = skyKeeps(skySeen(at), ${f(SKY_REACH.least[0])});
    cloud.x *= mix(seen, 1.0, moonDisc());
    float left = (sky * seen * cloud.y + beam * cloud.x + 0.02) / (sky + beam + 0.02);
    left = mix(${f(SKY_REACH.body)}, 1.0, left);
    float others = dot(uLanternColor, LUMA) * lanternFalloff(length(uLanternPos - at)); // (a lantern's light on him is no moon's)
    gl_FragColor.rb = vec2(1.0 - (1.0 - left) * (sky + beam) / (sky + beam + others + 1e-4), ${f(GROUNDING.body)} * lit);
    return;
  }
  float shone = lit - lit * smoothstep(${f(GROUNDING.shines[0])}, ${f(GROUNDING.shines[1])}, max(max(drawn.r, drawn.g), drawn.b)); // (a lit pane, a rune: what shines of itself is not shaded)
  vec3 p = contactView(uv, depth);
  float away = -p.z;
  vec3 n = faceOf(kind, uv, p);
  float leaf = kind == 3 ? 1.0 : 0.0; // (it is taken to face every light: they get in among leaves: shaders/foliage.ts)
  vec3 wp = (uCamWorld * vec4(p, 1.0)).xyz;
  vec3 wn = normalize(mat3(uCamWorld) * n);
  float up = 0.5 + 0.5 * wn.y;
  float round_ = dot(uAmbient, LUMA) * mix(uHemi.x, uHemi.y, up) + dot(uLightColor, LUMA) * uFill.x * mix(uFill.y, 1.0, up) + 0.004;
  vec3 stands = wp + wn * 0.9; // (a wall sees the sky the ground before it sees)
  vec2 cloud = cloudsLeave(wp).yz;
  float disc = moonDisc();
  float sky = skyKeeps(skySeen(stands), ${f(SKY_REACH.least[0])});
  cloud.x *= mix(sky, 1.0, disc); // (2026-12-31: a hidden moon's light comes from the whole lit cloud, and where little of the sky is seen there is little of it: its own shadows, that have no edge)
  sky *= cloud.y; // 2026-12-31: how much of the light from all round comes to this place at all (render/skyMap.ts)
  vec3 off = p + n * (0.008 + 0.0035 * away); // (held off its own surface)
  bool follow = uReached.x > 0.0 && away < uReached.w;
  float worth = follow ? 1.0 - smoothstep(0.6 * uReached.w, uReached.w, away) : 0.0;
  ivec2 tile = ivec2(cell) & 1;
  float begin = float((tile.x ^ tile.y) * 2 + tile.y) * 0.25 + 0.125; // four beginnings, one to each pixel of a pair by a pair (SEAT smooths them out)

  float ndl = max(dot(wn, uLightDir), 0.0);
  float moon = dot(uLightColor, LUMA) * moonFalls(wn);
  if (moon > 0.0 && uShadow.x > 0.0) moon *= 1.0 - uShadow.x * (1.0 - moonLit(wp, wn, ndl));
  vec3 toLantern = uLanternPos - wp;
  float ld = length(toLantern);
  float lantern = dot(uLanternColor, LUMA) * lanternFalloff(ld);
  if (lantern > 0.0) lantern *= mix(1.0, max(dot(wn, toLantern / max(ld, 0.001)), leaf), uLanternFacing) * mix(1.0, lanternLit(wp, wn), uLShadow.x) * lanternSlab(wp);

  // The lamps, as lampLight adds them up (shaders/common.ts): the two that give the most are followed.
  float lamps = 0.0;
  vec2 most = vec2(0.0);
  ivec2 which = ivec2(-1);
  if (!outsideLamps(wp)) for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec4 l = uLamps[i];
    if (l.w <= 0.0) continue;
    vec3 to = l.xyz - wp;
    float d = length(to);
    if (d >= l.w) continue;
    float x = d / l.w, x2 = x * x, win = 1.0 - x2 * x2;
    float give = dot(uLampColors[i], LUMA) * win * win / (1.0 + lampDecay(i) * d * d) * mix(1.0, max(dot(wn, to / max(d, 0.001)), leaf), 0.92) * paneLight(i, wp);
    if (give <= 0.0005) continue;
    if (uLampSlot[i] > -0.5) give *= lampShadowRough(int(uLampSlot[i] + 0.5), wp, wn);
    lamps += give;
    if (give > most.x) { most = vec2(give, most.x); which = ivec2(i, which.x); }
    else if (give > most.y) { most.y = give; which.y = i; }
  }
  float ease = 1.0 / (1.0 + 0.55 * lamps);
  lamps *= ease;
  most *= ease;

  float direct = moon + lantern + lamps;
  float whole = round_ + direct;
  float lost = 0.0;
  if (worth > 0.0) {
    float least = 0.05 * whole; // (a light that gives no more than that is not worth the way)
    vec3 to = mat3(uView) * uLightDir;
    if (moon > least && uShadow.x > 0.0) lost += moon * cloud.x * disc * smoothstep(0.04, 0.2, max(dot(n, to), leaf)) * across(off, kind, to, uReached.y, begin, true);
    to = (uView * vec4(uLanternPos, 1.0)).xyz - p;
    float d = length(to);
    if (lantern > least && d > 0.35) lost += lantern * smoothstep(0.04, 0.2, max(dot(n, to) / d, leaf)) * across(off, kind, to / d, min(uReached.y, d - 0.3), begin, false);
    for (int k = 0; k < 2; k++) {
      int i = k == 0 ? which.x : which.y;
      float give = k == 0 ? most.x : most.y;
      if (i < 0 || give <= least) break;
      to = (uView * vec4(uLamps[i].xyz, 1.0)).xyz - p;
      d = length(to);
      if (d > 0.4) lost += give * smoothstep(0.04, 0.2, max(dot(n, to) / d, leaf)) * across(off, kind, to / d, min(uReachedGreat, d - 0.35), begin, true);
    }
  }
  gl_FragColor = vec4(round_ * sky / whole, (direct - moon * (1.0 - cloud.x) - lost * uReached.x * worth) / whole, shone, 1.0 - leaf);
}
`;

export const SEAT_FRAG = /* glsl */ `
${PICTURE_GLSL}
${TONE_GLSL}
uniform sampler2D tHollow;
uniform sampler2D tReached;
uniform vec3 uSeat; // how much of what is hidden is taken from the light from all round, and from a light's; the power that deepens it

// rgb: what is added to the picture there, a: what the picture is multiplied by.
void main() {
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 uv = (cell + 0.5) / uRes;
  float depth = textureLod(tDepth, uv, 0.0).r;
  if (depth >= 0.99999) return;
  vec4 mine = textureLod(tReached, uv, 0.0);
  bool leaf = mine.a < 0.5;
  vec3 p = contactView(uv, depth);
  vec3 n = leaf ? vec3(0.0) : contactNormal(uv, p); // (a leaf's surface is the leaves about it, near or far)
  float slack = 0.02 + 0.006 * -p.z; // metres off its own plane a neighbour may lie and be of the same surface
  vec4 hollow = vec4(0.0);
  vec3 reached = vec3(0.0);
  float whole = 0.0, near = 0.0;
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { // the four by four of the hollow's own tile, and within it the three by three, weighed as a tent, of the other's
    vec2 at = uv + vec2(x, y) / uRes;
    float d = textureLod(tDepth, at, 0.0).r;
    if (d >= 0.99999 || any(lessThan(at, vec2(0.0))) || any(greaterThan(at, vec2(1.0)))) continue;
    vec4 theirs = textureLod(tReached, at, 0.0);
    if ((theirs.a < 0.5) != leaf) continue;
    float same = max(1.0 - abs(dot(contactView(at, d) - p, n)) / slack, x == 0 && y == 0 ? 1.0 : 0.0);
    hollow += textureLod(tHollow, at, 0.0) * same;
    whole += same;
    if (x < -1 || y < -1) continue;
    float tent = same * (2.0 - abs(float(x))) * (2.0 - abs(float(y)));
    reached += theirs.rgb * tent;
    near += tent;
  }
  hollow /= whole;
  reached /= near;
  float shut = 1.0 - pow(clamp(hollow.a, 0.0, 1.0), uSeat.z);
  float keeps = reached.r * (1.0 - uSeat.x * shut) + reached.g * (1.0 - uSeat.y * shut);
  vec3 own = min(toneMap(textureLod(tScene, uv, 0.0).rgb), vec3(1.0));
  gl_FragColor = vec4(hollow.rgb * (0.32 + min(own, vec3(0.5))) * (1.0 - own) * mine.b, mix(1.0, keeps, mine.b));
}
`;

/** Lays it on the world: the picture's own alpha, which marks what a pixel is, is left as it was (the blending: render/grounding.ts). */
export const LAY_FRAG = /* glsl */ `
uniform sampler2D tSeat;
void main() {
  gl_FragColor = texelFetch(tSeat, ivec2(gl_FragCoord.xy), 0);
}
`;

export const GROUNDING_VERT = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
