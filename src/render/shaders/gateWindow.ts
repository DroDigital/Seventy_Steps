/**
 * The window in a gate (2026-12-24; docs/PORTALS.md), as it is seen from anywhere: the land beyond it, the far realm's mist over that, and the light about its
 * edge. Through it lies the land the gate opens onto, seen from where one will stand there: a picture taken in the game from behind the twin gate, with how far off
 * everything in it is, so the far columns pass before the far hills as the eye moves, and it widens as one comes near (`land`: the ray through the pixel is carried
 * through the gate and followed into the picture). Over the window lies the veil itself, the far realm's mist in slow arms about the heart, which draws back to
 * the stone as the investigator comes near, its edge burning in the far realm's lamplight and, at the last of it, Cosmic Purple. The skin of it bends what is seen
 * through it as water does: most at the stone, and in rings from whoever stands before it. Stepping in, the veil draws back altogether and the land comes clear to
 * the edge: nothing is ever laid over it (2026-12-29, asked: "the portals should still have the cool lookthrough effect and your bright starburst covers the cool
 * effect"); the touch sends one swell through the skin, and what blazes is the rim. Where no picture is there (it has not come yet, or the gate leads nowhere that has
 * one: the demo's mist) the veil is all there is.
 * Whoever goes through is seen beyond it, in that land, before its mist and under the skin (`themAt`), and their lantern lights the land: from before the gate through its
 * opening, whose shape lies on the ground there and widens as they come near, and all about them once they are in.
 *
 * Two draw it, so that it is one window from the first sight of it until one stands in that land: the gate where it stands in the world (shaders/portal.ts), and
 * the water between two places (render/deep/pane.ts), in which it hangs while that land is made, and through which we go into it. GLSL only, and nothing of
 * the world's is loaded with it, for the water is drawn in a worker of its own.
 */

import { FAR_VIEW, FIELD, PORTAL } from '../../data/portalTuning';
import { NOISE_GLSL } from './noise';

const f = (n: number): string => n.toFixed(4);
const HALF = Math.tan((FAR_VIEW.fov * Math.PI) / 360);
/** The lantern's flame as it is seen through the window (the world's own is hidden behind it): metres its foot is under the middle of its light, how tall it is, how far its haze goes, and how bright that is (render/lantern.ts, data/playTuning.ts `LIGHTS.lantern`). */
const WICK = { under: 0.062, tall: 0.2, halo: 0.34, haze: 0.78 } as const;
/** How much of what the skin bends the land by bends whoever is in it: they are looked at, and a back that leans and swells with every ring reads as a pose of theirs (2026-12-30). */
const BENDS = 0.2;

export const WINDOW_GLSL =/* glsl */ `
uniform float uTime;
uniform float uTurn; // radians its arms have gone round (render/portalViews.ts adds them up: they go the faster the wider it is awake)
uniform float uWake; // 0 asleep .. 1 wide awake
uniform float uFlare; // stepping in (0 .. 1.4), or just come through: the rim blazes, and what is seen through it does not
uniform float uTouch; // metres that the swell of the touch has run out from who stepped in (0: nobody has)
uniform float uBurst; // 0 .. 1: a ring running out from the heart as one comes through (0: none)
uniform float uSeen; // 0 .. 1: the picture of the land beyond is there
uniform vec3 uSky; // the far realm's sky, its lamplight, its mist
uniform vec3 uLamp;
uniform vec3 uMist;
uniform vec3 uEdge;
uniform vec3 uBody; // the investigator before the pane: across, up, and how near (0 .. 1)
uniform vec4 uOutline; // the box the outline is kept over: its corner, and 1 over its sides
uniform sampler2D tOutline;
uniform sampler2D tView; // the land beyond in its upper two thirds, how far off it is in the lower
uniform vec4 uWick; // the lantern of whoever goes through: where its flame is in the room beyond (metres across from the middle of its sill there, up, and out from the pane: below 0 it is on this side still), and how much of it there is (0: none)
uniform vec4 uSoles; // where they stand in that room (across, up, out), and how far about them the ground is dark (m; 0: nobody does)
uniform vec3 uLanternColor; // its light, how far that reaches and how it thins (render/lantern.ts)
uniform float uLanternRange;
uniform float uLanternDecay;
${NOISE_GLSL}

/** Metres inside the opening at p (metres across it and up from its threshold; below 0: outside it). */
float inside(vec2 p) {
  vec2 at = (p - uOutline.xy) * uOutline.zw;
  return texture2D(tOutline, at).r * ${f(FIELD.span)} - ${f(FIELD.low)} - length(max(abs(at - 0.5) - 0.5, 0.0) / uOutline.zw);
}
/** Its edge frays: tongues of the veil lick the stone, and are never still. */
float lickAt(vec2 p) { return (vnoise(p * 5.0 + vec2(0.0, -uTime * 0.9)) - 0.5) * 0.09 + (vnoise(p * 13.0 + vec2(uTime * 0.7, uTime * 0.5)) - 0.5) * 0.04; }

float fbm3(vec2 p) {
  float s = 0.5 * vnoise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 11.7;
  s += 0.27 * vnoise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.01 + 5.3;
  return (s + 0.15 * vnoise(p)) / 0.92;
}

const vec2 HALF = vec2(${f(HALF * FAR_VIEW.aspect)}, ${f(HALF)});
const float BACK = ${f(FAR_VIEW.back)};
const vec2 PIXELS = vec2(${f(FAR_VIEW.wide / 2)}, ${f(FAR_VIEW.wide / FAR_VIEW.aspect / 2)}); // half the picture, in its own pixels

/**
 * Whoever has gone through, where the ray from o along d (of length 1) meets them in the room beyond: their light, and whether anything of them is there (0 or 1). Each of the two that draw the
 * window says how; and in \`closes\` how much that is the line where the skin closes about them, and in \`burns\` the light of their lantern's flame, as much of it as they do not hide.
 */
vec4 themAt(vec3 o, vec3 d, float front);
float closes;
vec3 burns;
vec4 theirs; // what windowAt gave that is theirs, and no light of the window's own: it is graded as they are in the world
float landOut; // how far out from the pane the land is that is seen there

/** Their lantern's flame, and the haze of its light, on the ray from o along d, laid into \`burns\`: as much as is not hidden by what stands \`hides\` metres out from the pane. */
void wickAt(vec3 o, vec3 d, float hides) {
  if (uWick.w <= 0.0 || uWick.z <= 0.0) return;
  vec3 by = o + d * dot(uWick.xyz - o, d) - uWick.xyz; // from the wick to the ray, where that goes by it
  float aside = dot(by, normalize(vec3(d.z, 0.0, -d.x))), up = by.y, r = length(by) / ${WICK.halo.toFixed(3)};
  vec3 warm = uLanternColor / max(max(uLanternColor.r, uLanternColor.g), max(uLanternColor.b, 0.01));
  float before = clamp((hides - uWick.z) / ${WICK.halo.toFixed(3)} + 1.0, 0.0, 1.0);
  if (r < 1.0) burns += warm * (pow(1.0 - r, 2.5) * 0.85 + pow(1.0 - r, 6.0) * 0.35) * before * uWick.w * ${WICK.haze.toFixed(3)};
  float k = (up + ${WICK.under.toFixed(3)}) / ${WICK.tall.toFixed(3)}; // 0 at the wick, 1 at the flame's point
  aside += sin(uTime * 9.0 + k * 4.0) * 0.012 * k * k + sin(uTime * 23.0 + k * 7.0) * 0.005 * k;
  float wide = 0.034 * sqrt(clamp(k * 5.0, 0.0, 1.0)) * (1.0 - clamp(k, 0.0, 1.0));
  burns += mix(warm, vec3(1.0), 0.25) * smoothstep(wide + 0.010, wide * 0.4, abs(aside)) * step(0.0, k) * step(k, 1.0) * step(uWick.z, hides) * uWick.w * 1.9;
}

float farAt(vec2 uv) { return texture2D(tView, vec2(uv.x, clamp(uv.y, 0.004, 0.996) / 3.0)).r; } // BACK over how far off: 1 at the veil, 0 the sky
vec3 landAt(vec2 uv) { return texture2D(tView, vec2(uv.x, (1.0 + 2.0 * clamp(uv.y, 0.002, 0.998)) / 3.0)).rgb; }

// The land where a ray meets it: through p on the pane, along d (z: out of the twin), from an eye so far past the pane already. In the picture a ray is a straight line, run from the eye, or the veil where that is before it (s 1), to the sky (s 0).
vec2 land(vec2 p, vec3 d, float past) {
  vec2 run = d.xy / max(d.z, 0.04);
  vec2 far = vec2(-run.x, run.y) / HALF;
  vec2 near = vec2(-(p.x - run.x * BACK), p.y - ${f(FAR_VIEW.up)} - run.y * BACK) / BACK / HALF;
  float s = BACK / (BACK + past), was = s, gap = 1.0;
  // A step is no longer than two pixels of the picture, so that no thin thing near the pane is stepped over: it stands whole, and not in stripes.
  float steps = clamp(length(near * s * PIXELS) / 2.0, 24.0, 128.0), each = s / steps;
  for (int i = 0; i < 128; i++) {
    float g = s - farAt(0.5 + 0.5 * (far + near * s)); // over nothing: the ray is still before what stands there
    if (g <= 0.0) break;
    was = s;
    gap = g;
    s -= each;
    if (s <= 0.0) break;
  }
  s = max(s, 0.0);
  float g1 = s - farAt(0.5 + 0.5 * (far + near * s));
  if (g1 < 0.0) s = mix(was, s, clamp(gap / max(gap - g1, 1e-4), 0.0, 1.0));
  return 0.5 + 0.5 * (far + near * s);
}

/** Where the land seen at uv in its picture stands in the room beyond. */
vec3 placeAt(vec2 uv) {
  float off = BACK / max(farAt(uv), 0.004);
  vec2 k = (uv * 2.0 - 1.0) * HALF * off;
  return vec3(-k.x, k.y + ${f(FAR_VIEW.up)}, off - BACK);
}
/** How much of the lantern's light falls there: all round it once it is through; until then what the opening lets in. */
float lanternAt(vec3 there, float front) {
  float d = distance(there, uWick.xyz), x = min(d / uLanternRange, 1.0), win = 1.0 - x * x * x * x;
  float lets = 1.0;
  if (uWick.z < 0.0) {
    vec3 by = mix(uWick.xyz, there, clamp(-uWick.z / max(there.z - uWick.z, 1e-3), 0.0, 1.0));
    lets = smoothstep(-0.12, 0.28, inside(vec2(-front * by.x, by.y)));
  }
  return uWick.w * lets * win * win / (1.0 + uLanternDecay * d * d);
}

/**
 * The window at p on its pane, looked at along \`look\` (in the gate's own frame), from before its face (\`front\` 1) or from behind it (-1): either way one looks out of the twin.
 * d: metres inside its opening there; lick: how far its edge is frayed there. \`kindled\`: how much of its light the rim has (1: all). \`skin\`: how much of the skin is still
 * before the eye (1; 0 once one is through it), and \`past\` the metres that the eye is past it. Light as the world's is, more than white and not yet toned.
 */
vec3 windowAt(vec2 p, vec3 look, float front, float d, float lick, float kindled, float skin, float past) {
  vec2 heart = p - vec2(0.0, ${f(PORTAL.heart)});
  float r = length(heart);
  vec2 out2 = heart / max(r, 1e-3);
  vec2 e = vec2(0.06, 0.0);
  vec2 lean = vec2(inside(p + e.xy) - inside(p - e.xy), inside(p + e.yx) - inside(p - e.yx)) / 0.12; // toward the middle, across the rim
  float rim = exp(-max(d, 0.0) / 0.20);
  float stress = min(uFlare, 1.4);

  // The skin: slow swells, a lens at the stone, rings from whoever stands before it, the touch of one stepping in, and the ring of one come through.
  vec2 slope = vec2(vnoise(p * 1.7 + uTime * 0.21) - vnoise(p * 1.7 + 9.0 - uTime * 0.17), vnoise(p * 1.9 + 31.0 - uTime * 0.19) - vnoise(p * 1.9 + 17.0 + uTime * 0.23)) * 0.16;
  slope += lean * rim * (0.55 + 0.2 * sin(uTime * 1.3 + p.y * 3.0));
  vec2 b = p - uBody.xy;
  float bd = length(b);
  slope += b / max(bd, 1e-3) * sin(bd * 11.0 - uTime * 6.5) * exp(-bd * 1.1) * 0.22 * uBody.z;
  float crest = (bd - uTouch) / 0.55; // a few crests that run out from them through the skin, once
  vec2 swell = b / max(bd, 1e-3) * sin(crest * 5.0) * exp(-crest * crest) * smoothstep(0.0, 0.3, uTouch) * exp(-bd * 0.35);
  float ringAt = uBurst * 3.4;
  float ring = uBurst > 0.0 ? exp(-pow((r - ringAt) / 0.22, 2.0)) * (1.0 - uBurst) : 0.0;
  slope = (slope + out2 * ring * 0.6) * skin;
  swell *= skin;

  // The veil's own mist, in arms about the heart: it turns, and folds into itself as it goes.
  float turn = 1.5 / (r + 0.55) + uTurn;
  mat2 whirl = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  vec2 q = whirl * heart;
  vec2 fold = vec2(fbm3(q * 1.1 + uTime * 0.05), fbm3(q * 1.1 + 7.3 - uTime * 0.06));
  float body = fbm3(q * 1.5 + fold * 2.2);
  float vein = 1.0 - abs(2.0 * fbm3(q * 2.3 - fold * 1.7 + 3.0) - 1.0);
  vein *= vein * vein;

  // How far it has drawn back: from the heart outward, its edge torn by its own folds.
  float open = clamp(0.30 + 0.85 * uWake + stress, 0.0, 1.6) * uSeen;
  float deep = clamp(d / 1.35, 0.0, 1.0); // 0 at the stone, 1 at the heart
  float torn = deep + (body - 0.5) * 0.55 + (vein - 0.3) * 0.12;
  float line = 1.02 - open * 1.05;
  float clear = mix(uSeen, smoothstep(line - 0.03, line + 0.11, torn) * step(0.001, open), skin);
  float burn = exp(-pow((torn - line) / 0.045, 2.0)) * smoothstep(0.02, 0.2, open) * (1.0 - smoothstep(0.96, 1.3, open)) * skin;

  // The land beyond.
  vec2 bent = slope * (0.055 + 0.3 * rim + 0.2 * uBody.z * exp(-bd * 1.4) + 0.3 * ring) + swell * 0.05; // hardly at all in the middle, that the land is seen for what it is; strongly at the stone
  vec3 toward = vec3(look.xy + bent * ${BENDS.toFixed(2)}, look.z);
  look.xy += bent;
  vec2 from = vec2(-front * p.x, p.y) + slope * vec2(-front, 1.0) * 0.08 * rim;
  vec3 col = uMist * 0.5, way = vec3(-front * look.x, look.y, -front * look.z);
  theirs = vec4(0.0);
  if (clear > 0.002) {
    vec2 at = land(from, way, past);
    vec2 split = slope * vec2(1.0, 0.8) * (0.004 + 0.035 * rim);
    col = vec3(landAt(at + split).r, landAt(at).g, landAt(at - split).b);
    vec2 over = max(abs(at - 0.5) - 0.44, 0.0) / 0.06;
    col = mix(col, uMist * (0.4 + 0.5 * body), clamp(max(over.x, over.y), 0.0, 1.0)); // past what the picture holds, its mist
    col *= mix(1.0, 0.92 + 0.25 * uWake + 0.14 * min(stress, 1.0), skin);
    landOut = 1e3;
    if (uWick.w > 0.0 || uSoles.w > 0.0) {
      vec3 there = placeAt(at);
      landOut = there.z;
      col = col * (1.0 + uLanternColor * lanternAt(there, front) * ${f(PORTAL.lantern)});
      vec2 q = (there.xz - uSoles.xz) / max(uSoles.w, 0.01);
      col *= 1.0 - step(0.01, uSoles.w) * 0.6 * exp(-dot(q, q)) * smoothstep(0.8, 0.1, abs(there.y - uSoles.y));
    }
    col += uLamp * exp(-r * r * 1.1) * 0.05 * skin;
    // Whoever has gone through; and where the skin closes about them, a thread of light.
    closes = 0.0;
    burns = vec3(0.0);
    vec4 them = themAt(vec3(mix(vec2(-front * p.x, p.y), from, ${BENDS.toFixed(2)}), 0.0), normalize(vec3(-front * toward.x, toward.y, -front * toward.z)), front);
    col = mix(col, vec3(0.0), them.a) + (uLamp * 1.3 + uEdge * 0.7) * closes * skin + burns;
    theirs = vec4(them.rgb * them.a, them.a);
  }

  vec3 veil = mix(uEdge * 0.10 + uSky * 0.10, uSky * 0.95 + uMist * 0.15, smoothstep(0.22, 0.78, body));
  veil += uLamp * vein * (0.16 + 0.42 * smoothstep(1.7, 0.2, r)) * (0.7 + 0.5 * uWake);
  veil += uLamp * exp(-r * r * 1.7) * (0.20 + 0.25 * uWake);
  vec2 cell = floor(q * 6.0);
  float star = step(0.93, hash12(cell)) * smoothstep(0.30, 0.0, length(fract(q * 6.0) - 0.5)) * (0.55 + 0.45 * sin(uTime * 2.6 + hash12(cell + 7.0) * 40.0));
  veil += vec3(0.95, 0.94, 1.0) * star * 0.8;
  float thin = 0.12 + 0.55 * smoothstep(0.15, 0.6, body); // a breath of it lies over the window still, thickest at the stone
  float over = max(1.0 - clear, thin * rim * 0.8 * skin);
  col = mix(col, veil, over);
  theirs *= 1.0 - over;

  // The burning edge: lamplight at its heart, purple where it dies.
  col += (uLamp * 1.25 + 0.25) * burn * burn * (0.75 + 0.5 * uWake) + uEdge * burn * 0.55;
  // The rim, where it meets the stone: a bright thread, and threads of light that run about it.
  float along = atan(heart.x, heart.y) * 3.0;
  float runs = pow(vnoise(vec2(along * 2.2 + uTime * 0.7, d * 9.0 - uTime * 0.35)) * vnoise(vec2(along * 4.1 - uTime * 0.9, d * 6.0)), 1.5) * 3.2;
  float thread = exp(-max(d + lick, 0.0) / 0.045);
  col += mix(uEdge, uLamp, 0.35 + 0.4 * runs) * thread * (0.55 + 0.75 * uWake + 1.2 * stress) * kindled;
  col += mix(uEdge, uSky, 0.35) * rim * runs * (0.35 + 0.7 * uWake) * kindled;
  // The light on its skin.
  slope += swell * 0.22;
  vec3 n = normalize(vec3(-slope * 1.6, 1.0));
  col += (uLamp * 0.6 + 0.4) * pow(max(dot(n, normalize(vec3(-0.35, 0.62, 0.7))), 0.0), 60.0) * (0.10 + 0.35 * uWake) * smoothstep(0.02, 0.12, length(slope));
  // Stepping in, and coming through: its light leaps from the stone, a hand's breadth into the opening and no farther.
  float rays = pow(vnoise(vec2(along * 5.0, uTime * 1.4 - r * 1.2)), 3.0);
  col += mix(uEdge, uLamp, 0.6) * stress * rays * exp(-max(d, 0.0) / 0.13) * 1.6 * kindled;
  return max(col + (uLamp + 0.3) * ring * 0.9, 0.0);
}
`;
