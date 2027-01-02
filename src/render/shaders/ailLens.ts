/**
 * What the investigator's afflictions lay on the lens (render/ailLens.ts; data/ailPicture.ts `AIL_LENS`): ice, blood, bile, smoke and embers, each in the cells of the picture and broken by its dither, lit by what
 * is behind it. The ice and the blood come and go by their maps (render/lensMaps.ts): a place has as much of them as the gauge has moments. Pure GLSL.
 */

import { AIL_LENS as L } from '../../data/ailPicture';
import { TONE_GLSL } from './tone';

const f = (n: number): string => n.toFixed(4);
const v3 = (c: readonly number[]): string => `vec3(${c.map(f).join(', ')})`;
const ramp = (s: readonly (readonly number[])[], k: string): string => `mix(mix(${v3(s[0]!)}, ${v3(s[1]!)}, min(1.0, ${k} * 2.0)), ${v3(s[2]!)}, max(0.0, ${k} * 2.0 - 1.0))`;

/** The light behind the lens, in a few cells: what the matter on it is lit by. */
export const LENS_LIGHT_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform vec2 uCells;
uniform float uFollow; // how much of the way it goes after the light this frame
${TONE_GLSL}
void main() {
  vec2 at = floor(gl_FragCoord.xy);
  vec3 sum = vec3(0.0);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) sum += toneMap(texture(tScene, (at + (vec2(float(i), float(j)) + 0.5) / 4.0) / uCells).rgb);
  gl_FragColor = vec4(sum / 16.0, uFollow);
}
`;

export const AIL_LENS_FRAG = /* glsl */ `
uniform sampler2D tIce;
uniform sampler2D tBlood;
uniform sampler2D tLight;
uniform vec2 uRes;
uniform float uClock; // the seconds all that moves here goes by
uniform vec4 uLies; // how much there is of ice, blood, bile, fire
uniform vec4 uTook; // the surge of each as it takes hold
uniform vec4 uWash; // how far each has been washed off, from the middle outward
uniform vec4 uHeart; // x the beat of his heart, y where his breath on the glass is (0..1, under 0: none), z which way he looks, for what glints
uniform vec2 uChar; // y: the levels a colour is held to
uniform float uGamma;
uniform float uFade;

float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0,
                                3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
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

vec3 lies = vec3(0.0); // the colour of what lies here, weighed by how much of the picture it hides
float hides = 0.0;
void lay(vec3 c, float a) {
  lies = mix(lies, c, a);
  hides = mix(hides, 1.0, a);
}

// How much of it has been washed off at \`r\` picture heights from the middle.
float gone(float wash, float r) {
  return wash <= 0.0 ? 0.0 : 1.0 - smoothstep(wash * 1.05, 0.3 + wash * 1.05, r);
}

// Bile: a sallow film that creeps in from below and the sides, its edge a dried rim; it blisters, and the blisters burst.
void bile(float a, vec2 uv, vec2 p, float dither, vec3 lit) {
  vec2 way = vec2(min(uv.x, 1.0 - uv.x) * uRes.x / uRes.y, min(uv.y * 1.7, (1.0 - uv.y) * 3.2));
  float d = 0.3 - length(max(vec2(0.3) - way, 0.0)); // from the frame, rounded into the corners
  float t = uClock * ${f(L.bile.creeps)};
  vec2 tilted = mat2(0.8, 0.6, -0.6, 0.8) * p; // (off the noise's own grid, whose squares would show in its edge)
  vec2 q = tilted * 2.7 + vec2(t, -t * 0.7);
  float lobes = 0.7 * vnoise(q + 1.5 * vnoise(q * 1.7 - t)) + 0.24 * vnoise(p * 9.5 - vec2(0.0, t * 2.0)) + 0.06 * vnoise(p * 31.0);
  float there = smoothstep(0.36, 0.72, vnoise(tilted * 2.6 + 0.9 * vnoise(p * 4.1 + 9.0) + vec2(31.0 - t * 0.6, t * 0.4)) + 0.3 * (0.5 - uv.y)); // much of the edge has none
  float much = max(0.0, 4.6 * lobes * there - 0.9);
  float far = 1.8 * much / (1.0 + much); // (however it swells, he and what he fights stay clear of it)
  float past = a * ${f(L.bile.reach)} * far * (1.0 + 0.3 * uTook.z) - 0.012 * (1.0 - there) - d;
  if (past <= 0.0) return;
  // Its edge stands up, as a drop's does: on the side the light comes from it is dark within and bright at its foot, and where it turns to the light it shines. One even line round it read as a coast on a map.
  vec2 slope = vec2(dFdx(past), dFdy(past));
  float turned = dot(slope / max(length(slope), 1e-5), vec2(-0.45, 0.89)); // (1: its edge below, whose lip has the light from above; -1: its edge above)
  float swells = 0.55 + 0.9 * vnoise(p * 7.0 + 5.0); // thicker here and thinner there
  float lip = 1.0 - smoothstep(0.35, 1.0, past / (0.016 * swells));
  float within = 1.0 - smoothstep(0.006, 0.06 * swells, past);
  float body = vnoise(p * 7.0 + vec2(0.0, t * 1.5));
  vec3 c = mix(${v3(L.bile.shades[1]!)}, ${v3(L.bile.shades[0]!)}, 0.35 * body + 0.65 * within);
  float cover = ${f(L.bile.covers)} * (0.7 + 0.6 * body) + 0.34 * within;
  c = mix(c, ${v3(L.bile.shades[0]!)} * 0.7, lip * smoothstep(0.35, -0.5, turned));
  c = mix(c, ${v3(L.bile.shades[2]!)}, lip * 0.85 * smoothstep(0.25, 0.9, turned) * smoothstep(0.3, 0.6, swells));
  cover = mix(cover, 0.92, lip * max(smoothstep(0.35, -0.5, turned) * 0.8, smoothstep(0.25, 0.9, turned)));
  float come = smoothstep(0.0, 0.5, a); // (at the first it is thinner than it is narrow)
  for (int k = 0; k < 2; k++) { // blisters, small and great
    float fine = k == 0 ? 11.0 : 23.0;
    vec2 cells = p * fine + 7.0;
    vec2 cell = floor(cells);
    float own = hash21(cell + 3.0);
    float life = fract(uClock * (0.05 + 0.07 * own) + own * 7.0);
    float big = (0.2 + 0.16 * hash21(cell + 23.0)) * smoothstep(0.0, 0.8, life) * smoothstep(0.012, 0.05, past) * step(0.56, own);
    vec2 at = fract(cells) - 0.5 - 0.24 * (vec2(hash21(cell + 9.0), hash21(cell + 17.0)) - 0.5);
    float off = length(at) / max(big, 1e-3);
    if (off >= 1.0 || big * uRes.y / fine < 1.3) continue;
    float burst = smoothstep(0.9, 0.94, life);
    float lights = dot(at / big, vec2(-0.5, 0.75)); // round, lit from above
    c = mix(${v3(L.bile.shades[1]!)} * (0.95 + 0.5 * lights), ${v3(L.bile.shades[0]!)} * 0.85, smoothstep(0.72, 0.95, off));
    c = mix(c, ${v3(L.bile.shades[2]!)} * 1.15, max(step(length(at / big - vec2(-0.32, 0.4)), 0.26), burst * step(0.62, off)));
    cover = mix(0.88, 0.8 * step(0.62, off), burst) * (1.0 - smoothstep(0.97, 1.0, life));
  }
  lay(c * lit, floor(cover * come * 5.0 + dither) / 5.0);
}

// Blood: it wells at the edge on the beat, and runs.
void blood(float a, vec2 uv, float dither, vec3 lit) {
  float in_ = a * (1.0 + ${f(L.blood.beat)} * uHeart.x * (1.0 - 0.8 * uLies.x) + 0.35 * uTook.y);
  vec4 m = texture(tBlood, uv);
  float past = in_ - m.r;
  if (past <= 0.0 || m.r > 0.998) return;
  vec2 e = 1.0 / vec2(640.0, 360.0);
  float thick = m.g * smoothstep(0.0, 0.09, past);
  vec2 slope = vec2(texture(tBlood, uv + vec2(e.x, 0.0)).g - texture(tBlood, uv - vec2(e.x, 0.0)).g, texture(tBlood, uv + vec2(0.0, e.y)).g - texture(tBlood, uv - vec2(0.0, e.y)).g);
  float lip = 1.0 - smoothstep(0.0, 0.045, past); // where it stands up at its edge
  vec3 c = ${ramp(L.blood.shades, '(1.0 - thick)')};
  c = mix(c, ${v3(L.blood.shades[0]!)}, 0.55 * lip);
  float wet = smoothstep(0.1, 0.34, dot(slope, vec2(0.6, -0.8)) + 0.1 * uHeart.x);
  if (m.b > 0.0) { // a run, and the drops that go down it
    float at = (m.b * 255.0 - 1.0) / 192.0;
    wet = max(wet * 0.6, smoothstep(0.86, 0.97, fract(at - uClock * ${f(L.blood.runs)} * (1.0 - uLies.x) + m.a * 9.0)) * step(0.45, m.g));
  }
  c *= 0.25 + 0.85 * lit;
  c = mix(c, vec3(0.95, 0.74, 0.62) * (0.2 + 0.8 * lit), wet * 0.6 * step(0.3, thick + lip));
  lay(c, floor(min(1.0, 0.56 + 0.6 * thick + 0.25 * lip) * 4.0 + dither) / 4.0);
}

// Ice: needles first, then the grey between them; each glints as he turns.
void ice(float a, vec2 uv, vec2 p, float dither, vec3 lit) {
  vec4 m = texture(tIce, uv);
  float red = hides * step(lies.b + 0.02, lies.r); // what it has grown over
  float past = a - m.r;
  float grey = a - m.b;
  if (grey > 0.0) { // it is white with the light it stops, so it is the brighter for what is behind it
    float cover = ${f(L.rime.hoar)} * smoothstep(0.0, 0.26, grey) * (0.45 + 0.9 * vnoise(p * 17.0) + 0.3 * vnoise(p * 61.0));
    lay(mix(mix(${v3(L.rime.shades[0]!)}, ${v3(L.rime.shades[1]!)}, smoothstep(0.1, 0.9, grey)), vec3(0.3, 0.13, 0.09), 0.6 * red) * lit, floor(cover * 4.0 + dither) / 4.0);
  }
  float breath = uHeart.y; // his breath: it comes up the glass from below, and goes back from its edge inward
  if (breath >= 0.0) {
    vec2 b = (p - vec2(0.06, -0.55)) / vec2(0.5, 0.26);
    float wide = smoothstep(0.0, 0.16, breath) * (1.0 - 0.75 * smoothstep(0.3, 1.0, breath));
    float fog = smoothstep(wide, wide * 0.45, length(b) + 0.3 * (vnoise(p * 9.0) - 0.5)) * (1.0 - smoothstep(0.45, 1.0, breath));
    lay(${v3(L.rime.shades[1]!)} * lit, floor(fog * ${f(L.rime.breath.covers)} * a * 5.0 + dither) / 5.0);
  }
  if (past <= 0.0 || m.r > 0.998) return;
  float face = min(1.0, m.g + 0.35 * (1.0 - smoothstep(0.0, 0.05, past))); // (its tips are the clearest)
  vec3 c = ${ramp(L.rime.shades, 'face')};
  c = mix(c, c * vec3(0.9, 0.5, 0.42), 0.7 * red); // frozen blood
  c *= lit;
  float facet = abs(fract(m.a * 3.0 + uHeart.z) - 0.5);
  float hard = smoothstep(0.455, 0.5, facet) * smoothstep(0.45, 0.8, m.g);
  float crack = uTook.x * (1.0 - smoothstep(0.0, 0.09, abs(m.r - (1.0 - uTook.x) * 1.1))); // as it takes hold, a light runs in along the needles
  float clear = 0.5 + 0.62 * m.g + 0.4 * max(hard, crack); // the finest of it is half air
  lay(mix(c, ${v3(L.rime.shades[2]!)} * (0.45 + 0.75 * lit), max(hard, crack)), floor(min(1.0, clear) * 4.0 + dither) / 4.0);
}

// Fire: the light of it from below, smoke up both sides, sparks. No fire on the glass.
void burning(float a, vec2 uv, vec2 p, float dither, vec3 lit) {
  float t = uClock;
  float side = smoothstep(0.34, 0.9, abs(p.x) + 0.16 * (0.5 - uv.y));
  float waves = 0.6 * vnoise(vec2(p.x * 4.0, t * 0.55)) + 0.4 * vnoise(vec2(p.x * 11.0 + 7.0, t * 1.3)); // (slower than any flicker)
  float high = ${f(L.ember.glow)} * (0.45 + 0.9 * waves) * (0.6 + 0.5 * abs(p.x)) * (1.0 + 0.7 * uTook.w);
  float glow = exp(-uv.y / max(high * 0.45, 1e-3)) * a;
  vec2 q = vec2(p.x * 2.9, p.y * 2.1 - t * ${f(L.ember.rises)} * 2.6);
  vec2 bent = vec2(vnoise(q * 1.3 + vec2(0.0, -t * 0.16)), vnoise(q * 1.3 + 17.0)) - 0.5;
  vec2 w = q + bent * 1.5;
  w += 0.42 * (vec2(vnoise(w * 3.7 + 5.0), vnoise(w * 3.7 + 29.0)) - 0.5); // (curled again within its curls, so that no edge of it runs smooth)
  float curls = 0.42 * vnoise(w * 1.4) + 0.24 * (1.0 - abs(vnoise(w * 3.1 + 3.0) * 2.0 - 1.0)) + 0.21 * vnoise(w * 6.0 - vec2(0.0, t * 0.4)) + 0.13 * vnoise(w * 15.0); // rolls of it, one before another
  float thin = smoothstep(1.0, 0.15, uv.y);
  float smoke = smoothstep(0.52 - 0.24 * side * thin, 0.74 - 0.2 * side * thin, curls) * smoothstep(0.0, 0.4, side) * (0.3 + 0.7 * thin);
  lay(${v3(L.ember.smoke)} * (0.35 + lit) * (0.7 + 0.9 * smoothstep(0.5, 0.75, curls)) + ${v3(L.ember.shades[0]!)} * glow * 0.9, floor(min(1.0, smoke) * ${f(L.ember.covers)} * a * 6.0 + dither) / 6.0);
  lies += mix(${v3(L.ember.shades[0]!)}, ${v3(L.ember.shades[1]!)}, clamp(glow * 1.3 - 0.15, 0.0, 1.0)) * glow * (0.5 + 0.4 * waves) * (1.0 - 0.6 * hides);
  for (int i = 0; i < 2; i++) { // sparks, in two depths
    float n = float(i);
    float wide = 19.0 + 14.0 * n;
    vec2 cell = floor(gl_FragCoord.xy * (360.0 / uRes.y));
    float column = floor(cell.x / wide);
    float own = hash21(vec2(column, 5.0 + n));
    float rise = cell.y / 360.0 - t * (0.16 + 0.17 * own) - own * 9.0;
    float row = floor(rise * 1.6);
    float life = fract(rise * 1.6); // (0 at its foot: it is there as its own cell comes by)
    float it = hash21(vec2(column + 31.0 * n, row));
    float x = (0.2 + 0.6 * it) * wide + 5.0 * sin(t * (1.5 + 2.0 * own) + it * 20.0 + uv.y * 7.0);
    float off = abs(mod(cell.x, wide) - floor(x));
    float up = (life - 0.5) * 225.0; // over its head, in cells; under it, its tail
    float size = it > 0.6 ? 1.5 : 0.9;
    float fades = 1.0 - smoothstep(0.2, 0.9, uv.y + 0.3 * it);
    if (hash21(vec2(row, column * 3.0)) > (0.62 + 0.38 * uTook.w) * (0.3 + 0.7 * side)) continue;
    if (off < size && abs(up) < size) lay(mix(${v3(L.ember.shades[1]!)}, ${v3(L.ember.shades[2]!)}, fades * (0.4 + 0.6 * it)), step(dither, a * fades * 1.8));
    else if (off < 0.6 && up < 0.0 && up > -3.0 - 5.0 * own) lay(mix(${v3(L.ember.shades[0]!)}, ${v3(L.ember.shades[1]!)}, 0.5), step(dither, a * fades * (0.9 + up * 0.11)));
  }
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 uv = (cell + 0.5) / uRes;
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float r = length(p);
  float dither = bayer4(cell);
  if (smoothstep(${f(L.clear[0])}, ${f(L.clear[1])}, r) < dither) discard; // the middle is never touched
  vec3 behind = texture(tLight, uv).rgb;
  float l = dot(behind, vec3(0.2126, 0.7152, 0.0722));
  vec3 lit = min(vec3(1.0), ${f(L.light.least)} + ${f(L.light.gain)} * mix(vec3(l), behind, 0.35));
  if (uLies.z > 0.0 && gone(uWash.z, r) < dither) bile(uLies.z, uv, p, dither, lit);
  if (uLies.w > 0.0 && gone(uWash.w, r) < dither) burning(uLies.w, uv, p, dither, lit);
  if (uLies.y > 0.0 && gone(uWash.y, r) < dither) blood(uLies.y, uv, dither, lit);
  if (uLies.x > 0.0 && gone(uWash.x, r) < dither) ice(uLies.x, uv, p, dither, lit);
  float dark = clamp(uFade * 1.35 - (1.0 - length(uv - 0.5) * 1.6) * 0.35, 0.0, 1.0); // (as the picture under it goes black: shaders/post.ts \`plunge\`)
  lies = pow(max(lies, 0.0) * (1.0 - dark * dark * (3.0 - 2.0 * dark)), vec3(uGamma));
  float n = uChar.y;
  lies = pow(floor(sqrt(lies) * n + dither) / n, vec3(2.0)); // held to steps as a body's colours are
  gl_FragColor = vec4(lies, hides);
}
`;
