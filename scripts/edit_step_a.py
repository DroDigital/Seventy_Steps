import re,sys
ROOT='/home/user/Seventy_Steps/'
def edit(path, pairs):
    p=ROOT+path; s=open(p).read()
    for old,new in pairs:
        n=s.count(old)
        if n!=1: sys.exit(f'{path}: {n} times: {old[:90]!r}')
        s=s.replace(old,new)
    open(p,'w').write(s)

edit('src/render/shaders/gateWindow.ts',[
(""" * the edge: nothing is ever laid over it (2026-12-29, asked: "the portals should still have the cool lookthrough effect and your bright starburst covers the cool
 * effect"); the touch sends one swell through the skin, and what blazes is the rim. Where no picture is there (it has not come yet, or the gate leads nowhere that has
 * one: the demo's mist) the veil is all there is.
 *
 * Two draw it, so that it is one window from the first sight of it until one stands in that land: the gate where it stands in the world (shaders/portal.ts), and
 * the water between two places (render/deep/water.ts), in which it hangs while that land is made, and through which we go into it. GLSL only, and nothing of
 * the world's is loaded with it, for the water is drawn in a worker of its own.
 */""",
""" * the edge: nothing is ever laid over it (2026-12-29, asked: "the portals should still have the cool lookthrough effect and your bright starburst covers the cool
 * effect"); the touch sends one swell through the skin, and what blazes is the rim. Where no picture is there (it has not come yet, or the gate leads nowhere that has
 * one: the demo's mist) the veil is all there is.
 * Whoever goes through is seen beyond it, in that land, before its mist and under the skin (`themAt`), and their lantern lights the land: from before the gate through its
 * opening, whose shape lies on the ground there and widens as they come near, and all about them once they are in.
 *
 * Two draw it, so that it is one window from the first sight of it until one stands in that land: the gate where it stands in the world (shaders/portal.ts), and
 * the water between two places (render/deep/pane.ts), in which it hangs while that land is made, and through which we go into it. GLSL only, and nothing of
 * the world's is loaded with it, for the water is drawn in a worker of its own.
 */"""),
("""uniform sampler2D tOutline;
uniform sampler2D tView; // the land beyond in its upper two thirds, how far off it is in the lower
${NOISE_GLSL}
""",
"""uniform sampler2D tOutline;
uniform sampler2D tView; // the land beyond in its upper two thirds, how far off it is in the lower
uniform vec4 uWick; // the lantern of whoever goes through: where its flame is in the room beyond (metres across from the middle of the threshold there, up, and out from the pane: below 0 it is on this side still), and how much of it there is (0: none)
uniform vec4 uSoles; // where they stand in that room (across, up, out), and how far about them the ground is dark (m; 0: nobody does)
uniform vec3 uLanternColor; // its light, how far that reaches and how it thins (render/lantern.ts)
uniform float uLanternRange;
uniform float uLanternDecay;
${NOISE_GLSL}
"""),
("""float farAt(vec2 uv) {""",
"""/**
 * Whoever has gone through, where the ray from o along d (of length 1) meets them in the room beyond: their light, and whether anything of them is there (0 or 1). Each of the two that draw the
 * window says how; and in \`themPast\` how many metres past the pane that is, and in \`burns\` the light of their lantern's flame, as much of it as they do not hide.
 */
vec4 themAt(vec3 o, vec3 d, float front);
float themPast;
vec3 burns;
vec4 theirs; // what windowAt gave that is theirs, and no light of the window's own: it is graded as they are in the world

float farAt(vec2 uv) {"""),
("""/**
 * The window at p on its pane,""",
"""/** Where the land seen at uv in its picture stands in the room beyond. */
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
 * The window at p on its pane,"""),
("""  vec2 from = vec2(-front * p.x, p.y) + slope * vec2(-front, 1.0) * 0.08 * rim;
  vec3 col = uMist * 0.5;
  if (clear > 0.002) {
    vec2 at = land(from, vec3(-front * look.x, look.y, -front * look.z), past);
""",
"""  vec2 from = vec2(-front * p.x, p.y) + slope * vec2(-front, 1.0) * 0.08 * rim;
  vec3 col = uMist * 0.5, way = vec3(-front * look.x, look.y, -front * look.z);
  theirs = vec4(0.0);
  if (clear > 0.002) {
    vec2 at = land(from, way, past);
"""),
("""    col *= mix(1.0, 0.92 + 0.25 * uWake + 0.14 * min(stress, 1.0), skin);
    col += uLamp * exp(-r * r * 1.1) * 0.05 * skin;
  }
""",
"""    col *= mix(1.0, 0.92 + 0.25 * uWake + 0.14 * min(stress, 1.0), skin);
    if (uWick.w > 0.0 || uSoles.w > 0.0) {
      vec3 there = placeAt(at);
      col = col * (1.0 + uLanternColor * lanternAt(there, front) * ${f(PORTAL.lantern)});
      vec2 q = (there.xz - uSoles.xz) / max(uSoles.w, 0.01);
      col *= 1.0 - step(0.01, uSoles.w) * 0.6 * exp(-dot(q, q)) * smoothstep(0.8, 0.1, abs(there.y - uSoles.y));
    }
    col += uLamp * exp(-r * r * 1.1) * 0.05 * skin;
    // Whoever has gone through; and where the skin closes about them, a thread of light.
    themPast = 0.0;
    burns = vec3(0.0);
    vec4 them = themAt(vec3(from, 0.0), normalize(way), front);
    col = mix(col, vec3(0.0), them.a) + (uLamp * 1.3 + uEdge * 0.7) * them.a * exp(-max(themPast, 0.0) / 0.035) * skin + burns;
    theirs = vec4(them.rgb * them.a, them.a);
  }
"""),
("""  col = mix(col, veil, max(1.0 - clear, thin * rim * 0.8 * skin));
""",
"""  float over = max(1.0 - clear, thin * rim * 0.8 * skin);
  col = mix(col, veil, over);
  theirs *= 1.0 - over;
"""),
])

edit('src/data/portalTuning.ts',[
("""  out: 2.6, // seconds the coming-through blazes
""",
"""  out: 2.6, // seconds the coming-through blazes
  lantern: 0.85, // how much of the investigator's lantern the land beyond takes, against what they walk on
"""),
])

edit('src/render/shaders/portal.ts',[
("""/**
 * The veil of a gate where it stands in the world (2026-12-24; docs/PORTALS.md). It was a flat pane of swirled colour; it is a window now, onto the land the gate opens
 * on (gateWindow.ts, which the water between two places draws too, when one has gone through).
""",
"""/**
 * The veil of a gate where it stands in the world (2026-12-24; docs/PORTALS.md). It was a flat pane of swirled colour; it is a window now, onto the land the gate opens
 * on (gateWindow.ts, which the water between two places draws too, when one has gone through).
 * Whoever goes in is seen in it, from the first of them that is past the pane (2026-12-29): that much of them is pictured before the world is drawn, as the same eye sees it (render/stepThrough.ts),
 * and is laid into the land beyond, bent by the skin as that is.
"""),
("""${WINDOW_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}

void main() {
""",
"""${WINDOW_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
uniform float uThem; // 1: something of whoever walks into this gate is past it
uniform sampler2D tThem; // what of them that is, as they are seen from here, and how far off it is
uniform highp sampler2D tThemDepth;
uniform mat4 uThemTo; // the gate's own room to the picture, and back
uniform mat4 uThemFrom;

/** How many metres past the pane they are at a pixel of their picture (nobody there: below 0). */
float themPastAt(ivec2 px, vec2 size, float front) {
  float deep = texelFetch(tThemDepth, px, 0).r;
  if (deep > 0.99999) return -1.0;
  vec4 v = uThemFrom * vec4((vec2(px) + 0.5) / size * 2.0 - 1.0, deep * 2.0 - 1.0, 1.0);
  return max(-front * v.z / v.w, 0.0);
}
vec4 themAt(vec3 o, vec3 d, float front) {
  vec4 them = vec4(0.0);
  float hides = 1e3; // how far past the pane it is that hides what is behind it
  if (uThem > 0.5) {
    vec2 size = vec2(textureSize(tThem, 0));
    float past = themPastAt(ivec2(gl_FragCoord.xy), size, front); // (as if there were no skin; where nobody is, as far off as they would be about here)
    vec3 to = o + d * (past < 0.0 ? 0.5 : past) / max(d.z, 0.05);
    vec4 c = uThemTo * vec4(-front * to.x, to.y, -front * to.z, 1.0);
    ivec2 px = clamp(ivec2(floor((c.xy / c.w * 0.5 + 0.5) * size)), ivec2(0), ivec2(size) - 1);
    past = themPastAt(px, size, front);
    them = texelFetch(tThem, px, 0);
    them.a = past >= 0.0 && them.a > 0.5 ? 1.0 : 0.0;
    themPast = max(past, 0.0);
    if (them.a > 0.0) hides = themPast;
  }
  if (uWick.w > 0.0 && uWick.z > 0.0) { // their lantern's flame, and the haze of its light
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
  return them;
}

void main() {
"""),
("""  col = mix(col, uFogColor, vFog * 0.45);
  gl_FragColor = vec4(keepWhole(vec3(0.0), col, 1.0), ${(0.75 - OWN_MARK).toFixed(2)}); // (0.75: it keeps its colour through the realm's grade, as a body does)
}
""",
"""  col = mix(col, uFogColor, vFog * 0.45);
  theirs.rgb *= 1.0 - vFog * 0.45;
  gl_FragColor = vec4(keepWhole(theirs.rgb, col, 1.0), mix(${(0.75 - OWN_MARK).toFixed(2)}, 0.75, theirs.a)); // (0.75: it keeps its colour through the realm's grade, as a body does; and whoever is seen in it is one)
}
"""),
("""import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';
""",
"""import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

/** The lantern's flame as it is seen through the window (the world's own is hidden behind it): metres its foot is under the middle of its light, how tall it is, how far its haze goes, and how bright that is (render/lantern.ts, data/playTuning.ts `LIGHTS.lantern`). */
const WICK = { under: 0.062, tall: 0.2, halo: 0.34, haze: 0.78 } as const;
"""),
])

edit('src/render/worldMaterial.ts',[
("""  uClipY: { value: -1e9 }, // nothing below this height is drawn (the mirrored scene under the sea's surface: reflection.ts; round 35)
""",
"""  uClipY: { value: -1e9 }, // nothing below this height is drawn (the mirrored scene under the sea's surface: reflection.ts; round 35)
  uGone: { value: new THREE.Vector4(0, 0, 0, 1) }, // 2026-12-29: nothing past this plane is drawn (which way that lies, and how far off): whoever walks into a gate is in the land beyond it from its pane on (stepThrough.ts, which gives their own materials one of their own); here: there is none
"""),
])
edit('src/render/shaders/world.ts',[
("""uniform float uClipY;
uniform vec2 uWindDir;""",
"""uniform float uClipY;
uniform vec4 uGone; // what is past this plane is in another land (render/stepThrough.ts)
uniform vec2 uWindDir;"""),
("""if (vWorld.y < uClipY) discard; // under the sea's surface, in the mirrored scene (reflection.ts; round 35)""",
"""if (vWorld.y < uClipY || dot(vWorld, uGone.xyz) > uGone.w) discard; // under the sea's surface, in the mirrored scene (reflection.ts; round 35); or gone through a gate"""),
])
