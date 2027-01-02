/**
 * The single fullscreen post pass (spec §2): sanity warp (UV ripple + chromatic split),
 * the realm's gradient-map grade (round 32) with colour isolation, palette quantisation with 4×4 Bayer dithering, and a red
 * vignette on the side a blow came from, near death (round 23) a dark red edge that swells with the
 * heart and a colour that drains, and (round 22) a failing mind's soft focus at the edges of sight. It renders at the low-res size; the browser upscales the canvas nearest-neighbour. Scene alpha below 0.5 marks a hue outside the palette (the Colour Out of
 * Space), which is neither graded nor quantised. Round 16: volumetric fog (fog.ts) lies between the lens
 * and the scene, marched against the scene's depth. The dark where things meet and the shadows at their feet are in the scene by then (render/grounding.ts). 2026-12-22: a petrifying gaze is a light with shadows, and plates of stone (stoneGaze.ts).
 */

import { FOG_GLSL } from './fog';
import { LIGHTING_GLSL } from './lighting';
import { BURNING, STONE_GAZE_GLSL } from './stoneGaze';
import { VIEW_SPACE_GLSL } from './viewSpace';
import { MIST_MIRROR_GLSL } from './mistMirror';
import { WET_REFLECT_GLSL } from './wetReflect';
import { TONE_GLSL } from './tone';

export const POST_VERT = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const POST_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tRain; // what is laid over the mist: what falls, its colour weighed by its alpha (2026-12-31: render/rainPass.ts), and the lights of eyes, which have none (2027-01-01: render/eyeLights.ts)
uniform float uRainLaid; // whether there is any
uniform vec2 uRes;
uniform float uTime;
uniform float uRipple;
uniform float uChroma;
uniform float uGhost; // a failing mind's second picture, a little to one side (round 58)
uniform float uTear; // the chance the picture tears in slices now (the edge of Unmoored, at a surge's height)
uniform float uSurge; // 0..1: how strong this moment of the warp is: it swells and lulls
uniform vec2 uShock; // the ring a band lost sends out of the middle: x how far it pushes the picture (UV units), y how far it has gone (picture heights)
uniform float uIsolate;
uniform float uDesat;
uniform float uAnomalyProximity;
uniform float uAnomalyStress;
uniform float uHueWidth;
uniform float uMinSat;
uniform vec3 uInk; // the realm's grade (data/looks.ts): four colours, each normalised to its own brightness, that the picture's darks, shadows, middle and lights are pushed toward
uniform vec3 uShade;
uniform vec3 uMid;
uniform vec3 uHigh;
uniform vec4 uAilWarp; // what ails him moves the picture (2027-01-02: data/ailPicture.ts), in UV: x the hot air about him, y how its edges swim, z how its uprights lean, w how it is pressed on a beat
uniform vec3 uAilTone; // and its colours: x how sallow its lights are, y how it has paled, z how much of it the cold has taken
uniform vec4 uHurt; // the investigator's recent wound: x strength, yz the screen direction it came from
uniform vec2 uFaint; // near death: x how red the edge of the picture is, y how much of its colour the picture has lost
uniform float uFade; // a fall into the dark (round 54): 0..1 to black, the edges first
uniform float uBlur; // low-res pixels the edges blur by
uniform vec3 uAnomalyHues;
uniform vec2 uChar; // a character (alpha 0.75: render/shaders/world.ts and sprite.ts; round 34) keeps its own colours: x the share of the realm's grade it takes, y the levels each colour is quantised to
uniform float uQuantize;
uniform float uDither;
uniform float uGamma; // inverse of the scaled brightness setting: below 1 lifts the dark
uniform int uTones; // how many tones of its own land the realm has (render/realmPalette.ts TONES)
uniform highp sampler2D tPalette; // the realm's colours in a row (2026-12-22: they were uniforms, and with fire's own there are more of them than a device must hold), and in its alpha the noise of the gaze's dust (stoneGaze.ts)
${TONE_GLSL}
${FOG_GLSL}
${LIGHTING_GLSL}
${VIEW_SPACE_GLSL}
${WET_REFLECT_GLSL}
${MIST_MIRROR_GLSL}

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

vec3 rgb2hsv(vec3 c) {
  vec4 k = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, k.wz), vec4(c.gb, k.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
}

float hueNear(float h, float target) {
  float d = abs(h - target);
  d = min(d, 1.0 - d);
  return 1.0 - smoothstep(uHueWidth * 0.5, uHueWidth, d);
}

// How far a colour's hue is an anomaly's: 0 none of it, 1 wholly.
float anomalyHue(float h) {
  return max(max(hueNear(h, uAnomalyHues.x), hueNear(h, uAnomalyHues.y)), hueNear(h, uAnomalyHues.z));
}

// The realm's grade at brightness l (render/realmPalette.ts mirrors it): a gradient map over four stops.
vec3 gradeTint(float l) {
  vec3 t = mix(uInk, uShade, smoothstep(0.0, 0.08, l));
  t = mix(t, uMid, smoothstep(0.08, 0.35, l));
  return mix(t, uHigh, smoothstep(0.35, 0.8, l));
}

// 1. Grade and colour isolation (round 32: each realm's own gradient map, not the one cold-to-warm
// split of all of them) everywhere except anomaly hues, which anomalyProximity boosts.
vec3 isolate(vec3 c, float share) {
  vec3 hsv = rgb2hsv(c);
  float mask = anomalyHue(hsv.x) * smoothstep(uMinSat, uMinSat + 0.15, hsv.y) * smoothstep(0.03, 0.1, hsv.z);
  float l = dot(c, LUMA);
  vec3 graded = mix(c, l * gradeTint(l), uDesat * share);
  float boost = clamp(uAnomalyProximity + uAnomalyStress, 0.0, 1.0);
  vec3 vivid = clamp(mix(vec3(l), c, 1.0 + boost) * (1.0 + 0.6 * boost), 0.0, 1.0);
  return mix(graded, vivid, mask);
}

// 2. A wound: the screen's edge darkens toward red, most on the side the blow came from.
vec3 hurt(vec3 col, vec2 uv) {
  if (uHurt.x <= 0.0) return col;
  vec2 c = uv - 0.5;
  float edge = smoothstep(0.25, 0.75, length(c * vec2(1.0, 0.8)) * 1.35);
  float side = 0.55 + 0.45 * max(0.0, dot(normalize(c + 1e-4), uHurt.yz));
  float k = clamp(uHurt.x * edge * side, 0.0, 0.85);
  return mix(col, vec3(0.28, 0.02, 0.03) * (0.5 + dot(col, LUMA)), k);
}

// 2a. Near death (round 23): the edge of the picture stays a dark red that swells with the heart, and the colour drains.
vec3 faint(vec3 col, vec2 uv) {
  if (uFaint.x <= 0.0 && uFaint.y <= 0.0) return col;
  float l = dot(col, LUMA);
  col = mix(col, vec3(l), uFaint.y);
  float edge = smoothstep(0.18, 0.8, length((uv - 0.5) * vec2(1.0, 0.8)) * 1.35);
  return mix(col, vec3(0.3, 0.02, 0.03) * (0.4 + l), clamp(uFaint.x * edge, 0.0, 0.75));
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 plunge(vec3 col, vec2 uv) {
  if (uFade <= 0.0) return col;
  float edge = length(uv - 0.5) * 1.6; // 0 at the middle, a little over 1 in the corners
  float dark = clamp(uFade * 1.35 - (1.0 - edge) * 0.35, 0.0, 1.0);
  return col * (1.0 - dark * dark * (3.0 - 2.0 * dark));
}

// What ails him, as far as it moves the picture (2027-01-02). Nothing of it is felt in the middle, where a fight is read. \`ca\`: from the middle, in picture heights.
vec2 ailPush(vec2 ca, float r) {
  vec2 push = vec2(0.0);
  float rim = smoothstep(0.14, 0.5, r);
  if (uAilWarp.x > 0.0) { // hot air: it goes up, quickest and thickest from below, and bends what is behind it
    float hot = rim * max(1.0 - smoothstep(-0.5, 0.12, ca.y), 0.75 * smoothstep(0.42, 0.88, abs(ca.x)));
    float big = vnoise(vec2(ca.x * 7.0, ca.y * 9.0 - uTime * 1.7)) * 2.0 - 1.0;
    float small = vnoise(vec2(ca.x * 21.0 + big, ca.y * 24.0 - uTime * 3.9)) * 2.0 - 1.0;
    push += vec2(big + 0.7 * small, -0.9 - 0.9 * big) * uAilWarp.x * hot;
  }
  if (uAilWarp.y > 0.0) { // sick: the picture rolls like a deck, and its edges swim out of step with one another
    float t = uTime * 1.3;
    push += vec2(sin(t + ca.y * 3.1), 0.7 * sin(t * 0.73 + ca.x * 2.3 + 1.0)) * uAilWarp.y * rim;
    push += vec2(-ca.y, ca.x) * uAilWarp.y * 1.4 * sin(uTime * 0.61);
  }
  if (uAilWarp.z > 0.0) push.x += (ca.y * (0.75 + 0.25 * sin(uTime * 0.47)) + 0.35 * ca.x * ca.y * sin(uTime * 0.31)) * uAilWarp.z; // out of his mind: no upright stands
  return push - ca * vec2(uRes.y / uRes.x, 1.0) * uAilWarp.w; // bleeding: pressed inward on each beat
}
// And its colours.
vec3 ailTone(vec3 col, float r) {
  if (uAilTone.x + uAilTone.y + uAilTone.z <= 0.0) return col;
  float l = dot(col, LUMA);
  float rim = 0.4 + 0.6 * smoothstep(0.15, 0.6, r);
  col = mix(col, l * vec3(1.14, 1.05, 0.52), uAilTone.x * smoothstep(0.14, 0.55, l) * rim); // the lights alone go sallow
  col = mix(col, (l + 0.035) * vec3(1.05, 1.0, 0.94), uAilTone.y * rim);
  return mix(col, l * vec3(0.9, 1.0, 1.13), uAilTone.z * rim);
}

${STONE_GAZE_GLSL}
// 2b. A failing mind (round 22): the edges of sight lose their focus (never the middle of the picture).
float edgeOf(vec2 uv) {
  return smoothstep(0.28, 0.78, length((uv - 0.5) * vec2(1.0, 0.82)) * 1.45);
}

// 3. Palette quantisation with 4x4 Bayer dithering.
float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0,
                                3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0 - 0.5;
}

/** The nearest colour to \`c\` in a stretch of the palette, each dearer to match by \`dear\`, if it is nearer than what was found before: a stretch dearer than that is not read at all. */
void nearer(int from, int to, float dear, vec3 c, inout vec3 best, inout float least) {
  if (dear >= least) return;
  for (int i = from; i < to; i++) {
    vec3 q = texelFetch(tPalette, ivec2(i, 0), 0).rgb;
    vec3 d = c - q;
    float dist = dot(d * d, vec3(0.3, 0.5, 0.2)) + dear;
    if (dist < least) {
      least = dist;
      best = q;
    }
  }
}

// (Its twin in code is matched, in realmPalette.ts. 2026-12-23: stretch by stretch, the cheapest first, and only those a pixel may take: it was one loop over them all.)
vec3 quantize(vec3 c, vec2 cell, bool flame) {
  c += bayer4(cell) * uDither;
  vec3 best = vec3(0.0);
  float least = 1e9;
  if (flame) { // a flame is the colours of fire, whatever the realm, unless something has laid itself over it
    nearer(FIRE_FROM, PALETTE_SIZE, 0.0, c, best, least);
    nearer(0, FIRE_FROM, FLAME_DEAR, c, best, least);
    return best;
  }
  nearer(0, ANOMALY_FROM, 0.0, c, best, least);
  nearer(ANOMALY_TO, PLAIN_FROM, 0.0, c, best, least);
  if (uTones > 0) nearer(TONES_FROM, TONES_FROM + uTones, 0.0, c, best, least); // what its land is, where it is all of one matter (2026-12-23: snow)
  nearer(PLAIN_FROM, TONES_FROM, PLAIN_DEAR, c, best, least); // the plain colours are for what the realm has none for
  if (c.r > c.b) nearer(FIRE_FROM, FIRE_TO, FIRE_DEAR * max(0.0, 1.0 - FIRE_EASE * (c.r - c.b)), c, best, least); // the common fire's, all warm, for what a flame lit, not for the moonlit night
  float near = anomalyHue(rgb2hsv(c).x); // an anomaly's colour, and its light where it lies on something, is matched only by a pixel nearly of its hue, and never by one of another
  if (near > ANOMALY_DEAR) {
    nearer(ANOMALY_LIT_FROM, FIRE_FROM, ANOMALY_LIT_DEAR / near, c, best, least);
    nearer(ANOMALY_FROM, ANOMALY_TO, ANOMALY_DEAR / near, c, best, least);
  }
  return best;
}

// 3a. A character is not held to the realm's palette (round 34: the grade and the palette took the hue from every
// creature and person and left them grey, white about the head): its colours are posterised instead, finer in the
// dark, and dithered like the rest, so the horrors keep what they were drawn in.
vec3 posterize(vec3 c, vec2 cell) {
  float n = uChar.y;
  vec3 s = sqrt(max(c, 0.0));
  if (uDither > 0.0) s += bayer4(cell) / n;
  return pow(floor(s * n + 0.5) / n, vec3(2.0));
}

// How far what lies at \`p\` (view space) stands in the lantern's light: 1 about the flame, less toward the rim of its pool, 0 past it, in the sky, and as the flame goes out.
float inLantern(vec3 p, float depth) {
  if (depth > 0.99999) return 0.0;
  float away = distance((uCamWorld * vec4(p, 1.0)).xyz, uLanternPos) / uLanternRange;
  return (1.0 - smoothstep(OWN_RIM, 1.0, away)) * min(1.0, OWN_FROM * dot(uLanternColor, LUMA));
}

// What stands in the lantern's light keeps its own colour, as people do (2026-12-28), and is held to steps of brightness alone. In the realm's few colours a warm light over
// cold ground wore rings of rose, tan and green: it passes through hundreds of colours, others on every ground and by every oil, and a palette has a handful for them.
vec3 trueStep(vec3 c, vec2 cell) {
  float l = max(dot(c, LUMA), 1e-5);
  float s = floor(sqrt(l) * OWN_STEPS + 0.5 + bayer4(cell) * min(1.0, uDither * OWN_GRAIN)) / OWN_STEPS;
  return min(c * (s * s / l), 1.0);
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 uv = (cell + 0.5) / uRes;

  // 4. A failing mind's picture (round 58: it was two sines laid over the whole screen, and a split that turned about, a filter). The middle of the
  // picture holds, where a fight is read; its edges flow, as warm air does, in patches that come and go; the lens splits the colours outward; a faint
  // second picture drifts to one side at a surge's height; at the edge of Unmoored the picture may tear in slices, rarely; and a band lost sends a ring
  // out of the middle. All of it swells and lulls with uSurge, so it comes in waves, not as a constant.
  vec2 c = uv - 0.5;
  vec2 ca = c * vec2(uRes.x / uRes.y, 1.0); // the picture's true shape: a ring is round
  float r = length(ca);
  float edge = smoothstep(0.2, 0.78, r);
  vec2 push = vec2(0.0);
  if (uRipple > 0.0) {
    vec2 q = ca * 2.4 + vec2(uTime * 0.05, -uTime * 0.038);
    vec2 f1 = vec2(vnoise(q + 1.7), vnoise(q + 5.2)) * 2.0 - 1.0;
    vec2 f2 = vec2(vnoise(q * 2.3 + 9.1 - uTime * 0.07), vnoise(q * 2.3 + 3.3 + uTime * 0.06)) * 2.0 - 1.0;
    float blotch = smoothstep(0.3, 0.75, vnoise(ca * 1.7 + vec2(-uTime * 0.03, uTime * 0.026) + 11.0));
    push += (f1 + 0.45 * f2) * uRipple * (0.3 + 0.7 * uSurge) * edge * (0.35 + 0.65 * blotch);
  }
  if (uShock.x > 0.0) {
    float d = (r - uShock.y) / 0.075;
    push += (ca / max(r, 1e-3)) * vec2(uRes.y / uRes.x, 1.0) * exp(-d * d) * uShock.x;
  }
  uv += push + ailPush(ca, r);
  if (uTear > 0.0) {
    float band = floor(uv.y * uRes.y / 9.0);
    float beat = floor(uTime * 7.0);
    float on = step(0.955, hash21(vec2(band, beat))) * uTear;
    uv.x += on * (hash21(vec2(band + 7.0, beat + 3.0)) - 0.5) * 0.06 * (0.35 + 0.65 * edge);
  }
  vec2 split = c * uChroma * 2.6 * (0.5 + 0.5 * uSurge); // the lens: nothing at the middle, the colours apart at the edge
  float ghostK = uGhost * (0.35 + 0.65 * smoothstep(0.3, 0.9, uSurge));
  vec2 ghostAt = vec2(0.0045 + 0.0035 * sin(uTime * 0.31), 0.0012 * sin(uTime * 0.23 + 1.0)) * (0.55 + 0.9 * edge);

  vec4 centre = texture(tScene, uv);
  if (centre.a > 1.1 && centre.a < 1.5) centre.a = 1.0; // (a leaf or a blade, LEAF_MARK in foliage.ts: here it is a surface like another, and a dry one. Rain or haze drawn over it leaves its mark somewhere between the two, so with the leaf's share taken off again it would read as a wet floor or a person)
  if (centre.a < 0.5) {
    gl_FragColor = vec4(pow(plunge(toneMap(centre.rgb), uv), vec3(uGamma)), 1.0); // outside the palette: no grade, no quantising
    return;
  }
  bool person = centre.a < 0.9; // marked 0.75; the Colour's own mark (0.31) was dealt with above
  bool flame = centre.a > 1.5; // marked 2 (render/flames.ts): it is no surface, and its colours are its own in every realm
  // 2026-12-12: the scene holds more than white (render/pipeline.ts); each sample is brought within it, its hue kept (shaders/tone.ts), before anything else reads it
  vec3 a = toneMap(texture(tScene, uv + split).rgb);
  vec3 b = toneMap(centre.rgb);
  vec3 e = toneMap(texture(tScene, uv - split).rgb);
  if (ghostK > 0.002) {
    vec3 gh = toneMap(texture(tScene, uv + ghostAt).rgb); // the second picture
    a = mix(a, gh, ghostK);
    b = mix(b, gh, ghostK);
    e = mix(e, gh, ghostK);
  }
  float soft = uBlur * edgeOf(uv); // the edges of sight lose their focus
  if (soft > 0.05) {
    vec2 o = vec2(soft) / uRes;
    vec3 s = 0.25 * (toneMap(texture(tScene, uv + vec2(o.x, 0.0)).rgb) + toneMap(texture(tScene, uv - vec2(o.x, 0.0)).rgb) + toneMap(texture(tScene, uv + vec2(0.0, o.y)).rgb) + toneMap(texture(tScene, uv - vec2(0.0, o.y)).rgb));
    float k = min(1.0, soft);
    b = mix(b, s, k * 0.7);
    a = mix(a, b, k);
    e = mix(e, b, k);
  }
  if (uIsolate > 0.5) {
    float share = person ? uChar.x : flame ? clamp((uDesat - KEEP_MOST) / (1.0 - KEEP_MOST), 0.0, 1.0) / max(uDesat, 1e-3) : 1.0; // (a failing mind drains the fire too, as it does all lamplight: shaders/lightKeep.ts)
    a = isolate(a, share);
    b = isolate(b, share);
    e = isolate(e, share);
  }
  float jitter = bayer4(cell) + 0.5;
  float depth = texture(tDepth, uv).r;
  vec3 p = contactView(uv, depth);
  // Keep outdoor mist independent of the palette's dither and stable between frames.
  float fogJitter = fract(52.9829189 * fract(dot(cell, vec2(0.06711056, 0.00583715))));
  vec4 fog = fogAlong(p, uFogAir.w > 0.0 ? fogJitter : jitter);
  vec3 lit = vec3(a.r, b.g, e.b);
  bool burning = abs(centre.a - ${BURNING}) < 0.006; // his lava, the fire in the joints (stoneGaze.ts)
  bool wet = !person && !burning && centre.a < 0.995 && uWetMirror.x > 0.0;
  if (wet && depth < 0.99999 && !flame) {
    float shine = (1.0 - centre.a) / 0.08, reach, cosV;
    vec3 way;
    vec4 mirrored = wetReflect(p, contactNormal(uv, p), shine, jitter, way, reach, cosV);
    lit = mix(lit, mirrored.rgb, mirrored.a);
    float pool = smoothstep(0.55, 0.9, shine) * dot(way, way);
    if (pool > 0.0) { // 2026-12-31: standing water shows the mist over it, and the lamps' halos in that (shaders/mistMirror.ts)
      vec4 mist = mistFrom((uCamWorld * vec4(p, 1.0)).xyz, mat3(uCamWorld) * way, reach);
      lit = mix(lit, lit * mist.a + mist.rgb, pool * puddleMirror(cosV));
    }
  }
  // And what shines spills over what is about it, as far as there is room under white: laid on whole, pale ground in the lantern's light (snow, marble, sand), which is
  // itself bright enough to be gathered, bloomed over itself into one flat disc (2026-12-23). A flame's heart may burn out.
  vec3 glow = bloomAt(uv);
  lit += flame ? glow : glow * max(1.0 - lit, 0.0);
  vec3 gazed = vec3(0.0);
  if (uGaze.x > 0.0) { // a petrifying gaze: his sight is a light, stopped by what stands in it (2026-12-22: shaders/stoneGaze.ts)
    vec3 ray = (uCamWorld * vec4(contactView(uv, min(depth, 0.99995)), 1.0)).xyz - uCamPos;
    if (depth < 0.9999) lit = gazeLight(lit, uv, uCamPos + ray, person, burning || flame);
    gazed = gazeShafts(ray, jitter) + gazeBeams(ray, dot(lit, LUMA));
  }
  vec3 air = lit * fog.a + fog.rgb + bloomThrough(uv, 1.0 - fog.a, length(p)) + gazed;
  float eyes = 0.0; // how much of what is seen here is the light of an eye
  if (uRainLaid > 0.5) { // over the mist: a drop falls before it, and is dimmed by no more of it than lies between (shaders/rain.ts)
    vec4 rain = texture(tRain, uv);
    air = air * (1.0 - rain.a) + rain.rgb;
    eyes = max(0.0, max(max(rain.r, rain.g), rain.b) - 1.5 * rain.a) / max(max(max(air.r, air.g), air.b), 0.02);
  }
  vec3 seen = faint(hurt(ailTone(air, r), uv), uv);
  bool stone = crusted(seen, uv); // the plates of stone over the edges of sight, whoever stands behind them: they are the lens's own, and keep their grey as a body keeps its colours
  vec3 col = pow(plunge(seen, uv) * vignette((cell + 0.5) / uRes), vec3(uGamma));
  if (uQuantize > 0.5) {
    if (!stone && bayer4(cell.yx + vec2(3.0, 1.0)) + 0.5 < smoothstep(0.12, 0.5, eyes)) col = trueStep(col, cell); // (its colour is the tale's, in every realm: 2027-01-01)
    else if (person || stone) col = posterize(col, cell);
    else if (!flame && bayer4(cell.yx + vec2(1.0, 2.0)) + 0.5 < inLantern(p, depth)) col = trueStep(col, cell);
    else col = quantize(col, cell, flame);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;
