/**
 * A petrifying gaze in the picture (2026-12-22; data/stoneGaze.ts has the numbers, render/stoneGaze.ts lays the uniforms), a chunk of the
 * post pass, which has the scene's depth. His sight is a light with one source, the very point the rule looks from (systems/reality.ts
 * `petrify`), and each solid thing about him is a wedge of shade: the two edges he sees of it, and its top. So a place is in his light just
 * when it is in his sight, and that is the whole of what the picture has to say. The wedges are laid once on a round of bearings about him
 * (`uGazeRound`, render/gazeRound.ts), so what a point costs does not grow with what stands in the hall. The investigator's own body casts
 * its shadow in it too. Nothing here flashes: every strength is eased where it is laid.
 * The dust's soft tiling noise is the alpha of `tPalette` (postPass.ts `keepPalette`): a picture may read sixteen textures, and the post pass has them all in use.
 * Needs, before it: tPalette, tDepth, uProjInv, uCamWorld, uCamPos, uRes, uTime, contactView and contactNormal (shaders/viewSpace.ts), LUMA, vnoise, hash21.
 */

import { STONE_GAZE } from '../../data/stoneGaze';
import { GRAIN_ACROSS } from '../gazeRound';

const { light, shafts, beams, crust, colour, chalk } = STONE_GAZE;
const f = (n: number): string => n.toFixed(4);
const v3 = (c: readonly number[]): string => `vec3(${c.map(f).join(', ')})`;

/** The alpha by which the post pass knows what burns by itself (his lava, the fire in the joints), between a body's mark, 0.75, and wet ground's, from 0.92 up. */
export const BURNING = 0.905;

export const STONE_GAZE_GLSL = /* glsl */ `
#define GAZE_STEPS 8
uniform vec4 uGaze; // how strong his sight shines (0: there is none), how pale what it lies on goes, how thick it stands in the dust, how far a stare is bent (0..1)
uniform vec3 uGazeEye; // the point the rule looks from
uniform vec4 uGazeAim; // the way he looks (a unit vector)
uniform sampler2D uGazeRound; // by bearing about him: the angle inside the nearest shade's edge (outside it: less than 0), how far off a look comes out of what casts it, its top over his eye. Two rows: what hides the whole of a person, and what is lower
uniform vec4 uGazeMan; // the investigator's feet, and how tall they stand
uniform vec4 uGazeBeam[3]; // each eye, and how bright its beam is
uniform vec4 uGazeTo; // where the beams meet, and the share of the way there that is open
uniform float uCrust; // the plates of stone over the edges of sight: 0 none, 1 shut

// The soft tiling noise the dust is broken by.
float gazeDust(vec2 q) { return textureLod(tPalette, vec2(q.x * ${f(1 / GRAIN_ACROSS)}, q.y), 0.0).a; }

// How the investigator's outline fills the light: s metres to their side, h metres up from their boots.
float gazeMan(float s, float h, float soft) {
  s = abs(s);
  float coat = mix(0.29, 0.17, smoothstep(0.3, 1.05, h)); // the skirts of the coat, in to the waist...
  coat = mix(coat, 0.235, smoothstep(1.05, 1.38, h)); // ...and out to the shoulders
  float d = max(s - coat, max(0.32 - h, h - 1.46));
  d = min(d, max(abs(s - 0.1) - 0.07, max(-h, h - 0.4))); // the legs
  d = min(d, length(vec2(s, h - 1.6)) - 0.115); // the head
  d = min(d, length(vec2(s * 0.24, h - 1.7)) - 0.045); // the brim of the hat, and its crown
  d = min(d, max(s - 0.1, max(1.7 - h, h - 1.83)));
  return 1.0 - smoothstep(-soft, soft, d);
}

float gazeShade(vec4 on, float d, float up) {
  if (d <= on.y) return 0.0; // before it
  float past = d / on.y - 1.0;
  float soft = 0.035 + ${f(light.edge)} * 10.0 * past;
  return smoothstep(-soft, soft, on.x * d) * smoothstep(-0.2, 0.2, on.z - up / (past + 1.0));
}

// The share of his light that reaches p: 1 in his sight, 0 behind what stands in its way, and between the two at a shadow's edge.
float gazeOpen(vec3 p, bool man) {
  vec3 v = p - uGazeEye;
  float d = length(v.xz);
  float bearing = atan(v.x, v.z) * 0.15915494;
  float open = 1.0 - gazeShade(textureLod(uGazeRound, vec2(bearing, 0.25), 0.0), d, v.y);
  open *= 1.0 - gazeShade(textureLod(uGazeRound, vec2(bearing, 0.75), 0.0), d, v.y);
  if (man && open > 0.0) {
    vec3 m = uGazeMan.xyz - uGazeEye;
    float far = length(m.xz);
    vec2 to = m.xz / far;
    float along = dot(v.xz, to);
    float t = far / max(along, 0.01);
    float side = (v.x * to.y - v.z * to.x) * t;
    if (along > far + 0.3 && abs(side) < 0.9) open *= 1.0 - 0.92 * gazeMan(side, (uGazeEye.y + t * v.y - uGazeMan.y) * 1.85 / uGazeMan.w, 0.02 + 0.05 * (1.0 / t - 1.0));
  }
  return open;
}

// How strong it is at v from his eye: from the edge of his own body, failing far off, and strongest the way he looks.
float gazeFalls(vec3 v) {
  float d = length(v.xz);
  float k = smoothstep(${f(light.clear[0])}, ${f(light.clear[1])}, d) * (1.0 - smoothstep(${f(light.reach[0])}, ${f(light.reach[1])}, d));
  return k * mix(${f(light.spill)}, 1.0, smoothstep(${f(light.cone[1])}, ${f(light.cone[0])}, dot(v, uGazeAim.xyz) / max(length(v), 0.001)));
}

// The shafts it is broken into, as light is that comes past lids and through dust: by the way it goes, so each runs whole from his eye outward.
float gazeStreaks(vec3 v) {
  float a = atan(v.x * uGazeAim.z - v.z * uGazeAim.x, dot(v.xz, uGazeAim.xz)); // off the way he looks
  float e = v.y / max(length(v.xz), 0.001);
  vec2 q = vec2(a * ${f(shafts.streaks[0])}, e * ${f(shafts.streaks[1])}) / 16.0; // (the grain repeats each sixteen)
  float n = 0.62 * gazeDust(q + vec2(uTime * ${f(shafts.drift / 16)}, 0.44)) + 0.38 * gazeDust(q * vec2(2.7, 1.9) - vec2(uTime * ${f((shafts.drift * 1.7) / 16)}, 0.19));
  return mix(1.0, smoothstep(0.28, 0.74, n) * 1.75, ${f(shafts.broken)});
}

// What his sight does to the thing at uv (lit: the picture there; p: where it is in the world; burning: marked so, BURNING).
vec3 gazeLight(vec3 lit, vec2 uv, vec3 p, bool person, bool burning) {
  vec3 v = p - uGazeEye;
  float falls = gazeFalls(v);
  if (falls <= 0.001) return lit;
  vec3 back = -v / max(length(v), 0.001);
  vec3 n = mat3(uCamWorld) * contactNormal(uv, contactView(uv, texture(tDepth, uv).x));
  float face = max(dot(n, back), 0.0);
  float open = gazeOpen(p + back * 0.12 + n * 0.06, !person);
  float k = falls * open;
  float l = dot(lit, LUMA);
  float burns = burning ? 1.0 : smoothstep(0.3, 0.62, lit.r - lit.b); // fire is nothing he can turn to stone
  float went = k * smoothstep(0.0, 0.35, face + (person ? 0.0 : 0.12)) * (1.0 - burns);
  if (!person) lit = mix(lit, ${v3(chalk)} * l * 1.12, uGaze.y * went); // a body keeps its own colours: the investigator's own stone is laid on them (shaders/figureStone.ts)
  float grain = 0.72 + 0.56 * gazeDust(p.xz * 0.19 + p.y * 0.14); // so light on a face in the dark is on something
  return lit + ${v3(colour)} * uGaze.x * k * (0.18 + 0.82 * face) * (l * 1.9 + 0.075 * grain) * (1.0 - 0.8 * burns);
}

// The dust of the hall in his light, from the lens to what is seen: a short march, its start turned by the picture's own dither.
vec3 gazeShafts(vec3 ray, float jitter) {
  float far = min(length(ray), ${f(shafts.reach)});
  vec3 dir = normalize(ray);
  float each = far / float(GAZE_STEPS);
  float sum = 0.0;
  for (int i = 0; i < GAZE_STEPS; i++) {
    float t = (float(i) + jitter) * each;
    vec3 p = uCamPos + dir * t;
    vec3 v = p - uGazeEye;
    float falls = gazeFalls(v);
    if (falls <= 0.002) continue;
    float d = length(v);
    float dust = 0.6 + 0.8 * gazeDust(p.xz * 0.026 + vec2(uTime * 0.008, p.y * 0.037 - uTime * 0.003));
    sum += falls * gazeOpen(p, true) * gazeStreaks(v) * dust * smoothstep(${f(shafts.near[0])}, ${f(shafts.near[1])}, t) / (1.0 + 0.0035 * d * d);
  }
  float toward = 0.5 + 0.5 * dot(dir, normalize(uGazeEye - uCamPos)); // the dust throws most of it on the way it was going: brightest looking into it
  return ${v3(colour)} * uGaze.z * sum * each * 0.085 * (0.35 + 1.0 * toward * toward * toward);
}

// The three beams of a bent look, each in closed form (its nearest pass to the line of sight), and the glare of each eye: what is bright of it shines, and its pupil stays a slit. under: how bright the picture is there.
vec3 gazeBeams(vec3 ray, float under) {
  float far = length(ray);
  vec3 dir = ray / max(far, 0.001);
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 e = uGazeBeam[i];
    if (e.w <= 0.001) continue;
    vec3 way = uGazeTo.xyz - e.xyz;
    float len = length(way);
    way /= max(len, 0.001);
    vec3 w0 = uCamPos - e.xyz;
    float b = dot(dir, way);
    float den = max(1.0 - b * b, 0.002);
    float d0 = dot(dir, w0);
    float e0 = dot(way, w0);
    float s = clamp((b * e0 - d0) / den, 0.0, far);
    float q = clamp(e0 + b * s, 0.0, len * uGazeTo.w);
    vec3 on = e.xyz + way * q;
    s = clamp(dot(on - uCamPos, dir), 0.0, far);
    float gap = length(uCamPos + dir * s - on);
    float x = q / max(len, 0.001);
    float wide = mix(${f(beams.wide[0])}, ${f(beams.wide[1])}, x);
    float run = min(wide / sqrt(den), 3.0); // how much of the beam is looked along
    float streak = 0.75 + 0.5 * vnoise(vec2(q * 0.7 - uTime * 2.2, float(i) * 9.0 + gap * 5.0));
    sum += e.w * ${f(beams.gain)} * exp(-gap * gap / (wide * wide) * 1.6) * run * streak * (1.0 - 0.45 * x) * mix(0.12, 1.0, smoothstep(0.0, 3.2, q)) * smoothstep(0.35, 1.6, s);
    float eye = length(cross(dir, e.xyz - uCamPos)); // and the eye itself, wherever the way to it is open
    float seen = step(length(e.xyz - uCamPos) - 1.6, far) * step(0.0, dot(dir, e.xyz - uCamPos));
    sum += e.w * seen * ${f(beams.glare)} * (exp(-eye * eye * 2.6) * smoothstep(0.06, 0.4, under) * (0.4 + under) + 0.2 * exp(-eye * eye * 0.45));
  }
  return ${v3(colour)} * sum;
}

// How far ahead or behind the stone's edge is of the round it closes by, and the roughness of its face.
float gazeRag(vec2 p) {
  return ${f(crust.ragged)} * ((vnoise(p * 2.2 + 11.0) - 0.5) * 1.5 + (vnoise(p * 5.6 + 5.0) - 0.5) * 0.5 + (vnoise(p * 17.0) - 0.5) * 0.22);
}
float gazeRough(vec2 p) {
  return 0.5 * vnoise(p * 9.0) + 0.3 * vnoise(p * 21.0 + 4.0) + 0.2 * vnoise(p * 47.0 + 8.0);
}

// Stone as it closes over the edges of sight: one skin of it, cracked through, that creeps in from the corners with a thick ragged lip, lit from the
// middle, where his light comes from. a: how much of the picture the stone has here (less than 0: how near it is).
vec4 stoneCrust(vec2 uv) {
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0); // in picture heights
  float r = length(p * vec2(0.6, 1.02)) * 1.36; // 0 in the middle, 1 in the corners
  vec2 e = vec2(0.012, 0.0);
  float rag = gazeRag(p);
  float come = 1.0 - ${f(1 - crust.from)} * pow(clamp(r, 0.0, 1.0), ${f(crust.open)}) + rag;
  float past = uCrust - 0.05 + ${f(0.06 + crust.ragged * 1.4)} * smoothstep(0.97, 1.05, uCrust) - come; // how long ago the stone came here (under 0: not yet); the middle is left open until the last
  if (past < -${f(crust.ahead)}) return vec4(0.0);
  vec2 warp = vec2(vnoise(p * 3.1 + 7.0), vnoise(p * 3.1 + 31.0)) - 0.5 + 0.3 * (vec2(vnoise(p * 12.0 + 3.0), vnoise(p * 12.0 + 19.0)) - 0.5);
  vec2 q = p * ${f(crust.across)} + warp * 0.62 + 40.0; // (so no crack runs straight)
  vec2 cell = floor(q), at = q - cell;
  float best = 9.0;
  vec2 to = vec2(0.0), own = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), id = cell + g;
    vec2 c = g + 0.08 + 0.84 * vec2(hash21(id), hash21(id + 31.7)) - at;
    float d = dot(c, c);
    if (d < best) { best = d; to = c; own = id; }
  }
  float edge = 9.0; // to the nearest crack, and the way to it
  vec2 seam = vec2(0.0);
  float wide = 1.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 id = own + vec2(float(i), float(j));
    vec2 c = id - cell + 0.08 + 0.84 * vec2(hash21(id), hash21(id + 31.7)) - at, w = c - to;
    if (dot(w, w) < 1e-4) continue;
    vec2 n = normalize(w);
    float d = dot(0.5 * (to + c), n);
    if (d < edge) { edge = d; seam = n; wide = hash21(own + id); } // (one crack gapes, another is a hair)
  }
  float crack = mix(0.012, 0.06, wide * wide) * (0.65 + 0.7 * vnoise(q * 4.0));
  float stone = smoothstep(0.0, 0.005, past);
  vec2 rough = vec2(gazeRough(p + e.xy) - gazeRough(p - e.xy), gazeRough(p + e.yx) - gazeRough(p - e.yx));
  vec2 lip = vec2(gazeRag(p + e.xy) - gazeRag(p - e.xy), gazeRag(p + e.yx) - gazeRag(p - e.yx)) / (2.0 * e.x) * 0.5 - normalize(p + 1e-4); // out of the stone, into what is still seen
  vec2 tilt = (vec2(hash21(own + 2.0), hash21(own + 9.0)) - 0.5) * 0.34; // each piece has shifted a little
  float over = 1.0 - smoothstep(0.0, ${f(crust.lip)}, past); // the round of the lip
  vec3 n = normalize(vec3(tilt - rough * 1.5 + seam * (1.0 - smoothstep(crack * 0.7, crack + 0.05, edge)) * 0.9 + normalize(lip) * over * over * 1.7, 1.0));
  vec3 l = normalize(vec3(-normalize(p + 1e-4) * 1.15, 0.62));
  float lit = max(dot(n, l), 0.0);
  float grain = 0.72 + 0.34 * gazeRough(p * 0.8 + 3.0) + 0.24 * gazeRough(p * 4.1 + 9.0); // its colour is blotched, and it is pitted
  float deep = mix(1.0, ${f(crust.deep)}, smoothstep(0.02, 0.5, past)); // and toward the corners his light no longer reaches it
  vec3 rock = ${v3(crust.colour)} * grain * (0.9 + 0.2 * hash21(own + 13.0)) * (0.3 + 0.6 * lit + 0.75 * over * lit * lit) * deep;
  rock *= mix(0.12, 1.0, smoothstep(crack * 0.45, crack, edge));
  float near = smoothstep(-${f(crust.ahead)}, 0.0, past) * (1.0 - stone); // before it, what is left of sight dries, and hairlines run on along the cracks to come
  float hair = near * near * (1.0 - smoothstep(0.006, 0.02, edge)) * step(0.35, wide);
  return stone > 0.0 ? vec4(rock, stone) : vec4(vec3(hair), -near);
}

// The picture under it; true where the stone has it (and what is there is stone, whoever stood there).
bool crusted(inout vec3 col, vec2 uv) {
  if (uCrust <= 0.0) return false;
  vec4 s = stoneCrust(uv);
  if (s.a > 0.0) {
    col = mix(col, s.rgb, s.a);
    return true;
  }
  float near = -s.a;
  col = mix(col, ${v3(chalk)} * dot(col, LUMA), near * 0.8);
  col *= (1.0 - 0.62 * near * near * near) * (1.0 - 0.7 * s.r); // under the lip's own shade
  return false;
}
`;
