/**
 * 2026-11-29: a failing mind's stars, drawn in the night sky's shader (shaders/sky.ts; asked: "dramatically improve the look of the stars when sanity
 * drops"). The stars that go wrong take the three anomaly colours (render/palette.ts ANOMALY: the hues the post pass keeps vivid as the rest of the
 * picture drains), and a streak fades from its star's pale head into that colour. Among them the great stars kindle one by one as the mind sinks
 * (`greatStars`): each a white core in a halo of its hue with a four-pointed glint that breathes, and, once the sky spins, a long tapering arc
 * behind it: the places it passed, as a long exposure shows a star's trail. All of it turns about one axis (`WRONG_AXIS`, the pole the night's stars
 * wheel about: data/hours.ts), so the trails are rings about a hub low in the north and arcs over the rest of the sky, never the level dashes a spin
 * about the zenith drew. Numbers: data/skyAir.ts WRONG_STARS, GREAT_STARS. By direction alone: nothing here is lit or shadowed, and nothing reads it.
 */

import { HOURS } from '../../data/hours';
import { GREAT_STARS } from '../../data/skyAir';
import { ANOMALY } from '../palette';

const F = (n: number): string => n.toFixed(4);
const vec = (v: readonly number[]): string => `vec3(${v.map(F).join(', ')})`;
const unit = (v: readonly number[]): number[] => v.map((x) => x / Math.hypot(...v));
const cross = (a: readonly number[], b: readonly number[]): number[] => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];

/** The axis the wrong stars turn about, and two directions square to it (a right-handed frame: the great stars are laid out in it). */
export const WRONG_AXIS = unit(HOURS.pole);
const E1 = unit(cross([0, 1, 0], WRONG_AXIS));
const E2 = cross(WRONG_AXIS, E1);
const G = GREAT_STARS;

export const WRONG_GLSL = /* glsl */ `
#define TAU 6.2831853
#define GREAT_CELL ${F(G.cell)}
#define GREAT_COLS ${Math.ceil(G.sweep / G.cell) + 1}
uniform float uSweep; // radians of the spin a great star's arc shows behind it (0: none; at most GREAT_STARS.sweep)

// v turned about the unit axis k (the way the stars are carried: about(k, uTurn) is the night's wheel)
mat3 about(vec3 k, float ang) {
  float c = cos(ang);
  return mat3(c) + sin(ang) * mat3(0.0, k.z, -k.y, -k.z, 0.0, k.x, k.y, -k.x, 0.0) + (1.0 - c) * outerProduct(k, k);
}

// one of the three anomaly colours, by a star's own chance, lifted toward white by pale
vec3 wrongHue(float h, float pale) {
  vec3 c = h < 0.4 ? ${vec(ANOMALY.magenta)} : h < 0.72 ? ${vec(ANOMALY.green)} : ${vec(ANOMALY.purple)};
  return mix(c, vec3(1.0), pale);
}

// The great stars: the sky about the axis is laid in rings a cell deep, each ring in as many cells as go round it, and a cell may hold one star, which
// kindles at its own depth of the mind's failing. A pixel asks its own ring and the nearer one beside it, the cells either side of its own (a head's
// glint) and those ahead of it along the spin (a star whose arc lies back over it). The light to add.
vec3 greatStars(vec3 d, float spin) {
  vec3 k = ${vec(WRONG_AXIS)};
  float th = acos(clamp(dot(d, k), -1.0, 1.0));
  float azP = fract((atan(dot(d, ${vec(E2)}), dot(d, ${vec(E1)})) - spin) / TAU); // where the pixel is in the stars' own frame, in turns
  float row = floor(th / GREAT_CELL);
  float px = ${F(G.pixel)};
  float thick = clamp(uStars, 1e-4, 1.0); // as many of them as the realm has stars: none where it has none, few where the sky is thin
  vec3 light = vec3(0.0);
  for (int side = 0; side < 2; side++) {
    float r = side == 0 ? row : row + (fract(th / GREAT_CELL) > 0.5 ? 1.0 : -1.0);
    if (r < 0.0) continue;
    float n = max(3.0, floor(TAU * sin((r + 0.5) * GREAT_CELL) / GREAT_CELL));
    float col = floor(azP * n);
    float ahead = max(1.0, ceil(uSweep * n / TAU)); // as many cells as the longest arc lies back over
    for (int j = -1; j <= GREAT_COLS; j++) {
      if (float(j) > ahead) break;
      float c = col + float(j);
      vec3 id = vec3(mod(c, n), r, 91.7);
      float chance = hash(id) / (${F(G.share)} * thick) * ${F(G.by)};
      float lit = smoothstep(chance, chance + ${F(G.kindle)}, uWrong); // it kindles as the mind passes its own depth, and swells from nothing
      if (lit <= 0.0) continue;
      float thS = (r + 0.22 + 0.56 * hash(id + 1.3)) * GREAT_CELL;
      float turn = (c + 0.22 + 0.56 * hash(id + 2.9)) / n - azP; // turns the star is ahead of the pixel
      float ring = sin(thS);
      float along = turn * TAU * ring; // the same in radians of the sky
      float across = th - thS;
      float big = hash(id + 4.1);
      big *= sqrt(sqrt(big)); // a few are greater than the rest
      vec3 hue = wrongHue(hash(id + 6.7), 0.0);
      float breath = 0.7 + 0.3 * mix(sin(uTime * (0.5 + 0.9 * hash(id + 8.3)) + TAU * hash(id + 9.9)), uClaimKeeps.y, uClaimKeeps.x);
      float reach = px * ${F(G.glint[1])};
      if (abs(across) < reach && abs(along) < reach) { // the head: drawn as the picture's pixels lie, so its glint is a clean cross
        float azW = (azP + turn) * TAU + spin;
        vec3 sv = mat3(viewMatrix) * (k * cos(thS) + ring * (${vec(E1)} * cos(azW) + ${vec(E2)} * sin(azW)));
        vec3 dv = mat3(viewMatrix) * d;
        float fore = max(-sv.z, 0.1);
        vec2 q = (dv.xy / max(-dv.z, 0.1) - sv.xy / fore) * fore; // from the star to the pixel across the picture, in radians at the star
        float far = length(q);
        float size = 0.4 + 0.6 * lit;
        float core = 1.0 - smoothstep(px * 0.45, px * mix(${F(G.core[0])}, ${F(G.core[1])}, big) * size, far);
        float halo = exp(-far / (px * mix(${F(G.halo[0])}, ${F(G.halo[1])}, big) * size));
        float len = px * mix(${F(G.glint[0])}, ${F(G.glint[1])}, big) * size * breath;
        vec2 thin = 1.0 - smoothstep(px * 0.35, px * 0.8, abs(q));
        vec2 ray = max(1.0 - abs(q) / len, 0.0);
        ray *= 0.35 + 0.65 * ray; // bright at the core, a long faint point
        float glint = max(ray.x * thin.y, ray.y * thin.x);
        light += lit * (mix(hue, vec3(1.0), 0.72) * core + hue * halo * ${F(G.haloGain)} * breath + mix(hue, vec3(1.0), 0.4) * glint * ${F(G.glintGain)});
      }
      float arc = uSweep * ring * (0.6 + 0.4 * hash(id + 3.7)); // the arc behind it: the places it passed
      if (along > 0.0 && along < arc && arc > px) {
        float t = along / arc;
        float wide = px * mix(${F(G.tail[0])}, ${F(G.tail[1])}, big) * (1.0 - 0.7 * t);
        float body = (1.0 - smoothstep(wide * 0.4, wide, abs(across))) * (1.0 - t) * sqrt(1.0 - t);
        light += lit * mix(mix(hue, vec3(1.0), 0.4), hue * 0.7, smoothstep(0.0, 0.5, t)) * body * ${F(G.tailGain)};
      }
    }
  }
  return light;
}
`;
