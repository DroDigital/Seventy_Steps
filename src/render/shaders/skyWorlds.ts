/**
 * Skies that are not the earth's (2026-12-31; docs/SKIES.md): the seething blue roof of the world under the world; a neighbour globe with the sun a star beside it; another sky, seen through
 * an arch; a sky seen through a miasma, broken in great planes that do not meet; and, over the ice, the towers of a mirage hanging from their own feet.
 * (No place is named here: a comment in a shader ships with it.)
 */
import { GATE } from '../../data/skies';

export const SKY_WORLDS_GLSL = /* glsl */ `
uniform vec4 uWorldA; // the roof, the globe, the arch, the miasma
uniform float uMirage;

// The roof: no star and no cloud, but the air itself alight, threads of it that branch and crawl and gutter over one another, brightest where they knot; and over the place a grey haze with gold in it.
vec3 vaulted(vec3 d, vec3 col, float t) {
  float up = max(d.y, 0.0);
  vec2 p = d.xz / (up + 0.3) * 1.5;
  vec2 w = vec2(sf(p * 0.8 + t * 0.013, 1.0), sf(p * 0.8 + 5.0 - t * 0.011, 2.0)) - 0.5;
  float seethe = sf(p * 1.2 + 2.6 * w, 3.0 + t * 0.03);
  float v1 = 1.0 - abs(2.0 * sf(p * 0.95 + 1.9 * w + vec2(t * 0.012, 0.0), 5.0 + t * 0.035) - 1.0);
  float v2 = 1.0 - abs(2.0 * sf(p * 2.1 - 2.4 * w + 11.0, 8.0 - t * 0.05) - 1.0);
  float gust = smoothstep(0.34, 0.74, sn(p * 0.55 + vec2(0.0, t * 0.09), 4.0 + t * 0.12)); // it comes and goes in patches, like a fire's breath
  float flick = 0.72 + 0.28 * sn(vec2(t * 5.3, floor(p.x * 1.5) + 7.0 * floor(p.y * 1.5)), 2.0);
  float v3 = 1.0 - abs(2.0 * sf(p * 4.4 + 3.1 * w + vec2(0.0, t * 0.03), 2.0 + t * 0.07) - 1.0);
  float veins = 0.8 * pow(v1, 9.0) * (0.3 + 0.8 * gust) + 0.6 * pow(v2, 13.0) * (0.15 + gust) + 0.35 * pow(v3, 12.0) * gust;
  float body = smoothstep(0.3, 0.78, seethe);
  vec3 c = mix(vec3(0.008, 0.02, 0.07), vec3(0.036, 0.125, 0.33), body) * (0.55 + 0.65 * gust);
  c += vec3(0.2, 0.46, 0.78) * veins * flick * 0.54 + vec3(0.6, 0.85, 1.0) * pow(veins, 2.6) * flick * 0.34;
  c += vec3(0.1, 0.24, 0.42) * exp(-up * 6.0) * 0.22;
  float off = turnTo(atan(d.x, d.z), atan(uPlace.x, uPlace.z));
  float haze = exp(-off * off / 0.4) * exp(-up * 5.2) * (0.7 + 0.6 * sf(vec2(off * 4.0, up * 9.0 - t * 0.02), 6.0));
  c = mix(c, vec3(0.3, 0.34, 0.4), clamp(haze * 0.6, 0.0, 0.7));
  float glint = smoothstep(0.8, 0.95, sn(vec2(off * 60.0, up * 80.0), 3.0)) * haze;
  c += vec3(0.95, 0.76, 0.4) * (glint * 0.5 * (0.6 + 0.4 * sin(t * 1.9 + off * 90.0)) + 0.1 * haze);
  return mix(col, c, smoothstep(0.0, 0.06, d.y));
}

// The sun, no brighter than a star, and the globe. Which is lit is told by where the sun stands.
const vec3 SUN_AT = vec3(0.3015, 0.2588, 0.9177);
const vec3 GLOBE_AT = vec3(-0.6409, 0.4540, 0.6189);
#define GLOBE_WIDE 0.37
float globeHides(vec3 d) { return 1.0 - smoothstep(GLOBE_WIDE * 0.985, GLOBE_WIDE, acos(clamp(dot(d, normalize(GLOBE_AT)), -1.0, 1.0))); }
vec3 neighbour(vec3 d, vec3 col, float t) {
  vec3 s = normalize(SUN_AT);
  vec3 c = normalize(GLOBE_AT);
  float b = acos(clamp(dot(d, s), -1.0, 1.0));
  vec3 sx = normalize(cross(s, vec3(0.0, 1.0, 0.0)));
  vec3 sy = cross(sx, s);
  vec2 q = vec2(dot(d, sx), dot(d, sy)) * spun(0.2);
  float cross1 = exp(-abs(q.y) / 0.0022) * exp(-abs(q.x) * 15.0) + exp(-abs(q.x) / 0.0022) * exp(-abs(q.y) * 15.0);
  vec2 q2 = q * spun(0.7854);
  float cross2 = exp(-abs(q2.y) / 0.0018) * exp(-abs(q2.x) * 38.0) + exp(-abs(q2.x) / 0.0018) * exp(-abs(q2.y) * 38.0);
  float beat = 0.94 + 0.06 * sin(t * 3.1);
  vec3 sun = vec3(1.0, 0.94, 0.84) * (1.7 * (1.0 - smoothstep(0.005, 0.0085, b)) + (0.75 * cross1 + 0.4 * cross2) * beat * step(dot(d, -s), 0.0) + 0.3 * exp(-b * 26.0) + 0.07 * exp(-b * 5.0));
  float a = acos(clamp(dot(d, c), -1.0, 1.0));
  if (a > GLOBE_WIDE * 1.3) return col + sun;
  vec3 gx = normalize(cross(c, vec3(0.0, 1.0, 0.0)));
  vec3 gy = cross(gx, c);
  vec2 p = vec2(dot(d, gx), dot(d, gy)) / sin(GLOBE_WIDE);
  float r = length(p);
  float z = sqrt(max(1.0 - r * r, 0.0));
  vec3 n = normalize(gx * p.x + gy * p.y - c * z);
  float dayAt = dot(n, s);
  float sunward = dot(normalize(gx * p.x + gy * p.y + 1e-5), s);
  float limb = exp(-abs(a - GLOBE_WIDE) / 0.011);
  vec3 air = vec3(0.9, 0.66, 0.62) * limb * (0.62 * smoothstep(-0.25, 0.75, sunward) + 0.07); // its thin air: alight along the sunward limb, and a hair of it all the way round
  air += vec3(0.5, 0.3, 0.3) * exp(-max(a - GLOBE_WIDE, 0.0) / 0.05) * 0.1 * smoothstep(-0.1, 0.9, sunward);
  if (r >= 1.0) return col + sun + air;
  vec3 e = vec3(p, z);
  e.xz = e.xz * spun(0.5 + t * 0.0022); // it turns
  e.xy = e.xy * spun(0.35);
  vec3 lie = e * 1.9;
  float fold = sf3(lie * 0.9 + 4.0) - 0.5;
  float coast = sf3(lie * 1.05 + 1.3 * fold + 3.0) + 0.1 * (sf3(lie * 4.4) - 0.5);
  float land = smoothstep(0.485, 0.52, coast);
  float shelf = exp(-pow((coast - 0.487) / 0.018, 2.0)); // a paler shore
  float growth = sf3(lie * 3.1 + 2.0 * fold + 8.0);
  float field = sf3(lie * 1.7 - 11.0); // what sort of thing grows there: fields of rose, of ochre, of a cold blue
  float bands = smoothstep(0.5, 0.78, sf3(vec3(lie.x * 0.8 + t * 0.004, lie.y * 3.4 + 1.6 * fold, lie.z * 0.8) + 9.0)); // long cloud
  vec3 bloom = mix(mix(vec3(0.6, 0.4, 0.39), vec3(0.62, 0.53, 0.41), smoothstep(0.4, 0.5, field)), vec3(0.42, 0.5, 0.6), smoothstep(0.5, 0.62, field));
  vec3 ground = mix(vec3(0.1, 0.06, 0.1), bloom * (0.55 + 0.7 * smoothstep(0.34, 0.72, growth)), land) + vec3(0.3, 0.23, 0.21) * shelf * 0.5;
  ground = mix(ground, vec3(0.8, 0.7, 0.68), bands * 0.66);
  float day = smoothstep(-0.14, 0.5, dayAt);
  // its night: the fields shine of themselves, in threads along the valleys and in points, and go dim and bright again by whole countries
  float thread = pow(1.0 - abs(2.0 * sf3(lie * 2.3 + 2.4 * fold + 5.0) - 1.0), 7.0);
  float country = 0.45 + 0.55 * sin(t * 0.21 + field * 40.0);
  vec2 flat1 = vec2(atan(e.x, e.z), asin(clamp(e.y, -1.0, 1.0)));
  float points = sparks(flat1 * vec2(44.0, 50.0), 0.5 * smoothstep(0.44, 0.7, growth), skyPx / sin(GLOBE_WIDE) * 50.0 / max(z, 0.3), 5.0);
  float glow = land * (1.0 - 0.8 * bands) * (0.3 * smoothstep(0.42, 0.74, growth) + 0.75 * thread * smoothstep(0.36, 0.6, growth) + 0.9 * points) * country;
  vec3 body = ground * (day * 1.1 + 0.035) + bloom * glow * 0.8 * (1.0 - day);
  body += vec3(0.8, 0.42, 0.3) * 0.09 * exp(-pow((dayAt + 0.02) / 0.13, 2.0)) * (0.4 + 0.6 * bands); // the long red of its evening
  body *= 0.4 + 0.6 * z;
  float in1 = 1.0 - smoothstep(GLOBE_WIDE * 0.985, GLOBE_WIDE, a);
  return mix(col + sun, body, in1) + air;
}

// Light that comes down out of a sky in directions that contradict one another: five shafts, each from a side of its own.
vec3 crossed(vec3 d, float t) {
  vec3 light = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float az = fi * 1.9 + 0.5 + 0.07 * sin(t * 0.05 + fi * 2.0);
    float tip = 0.42 + 0.5 * hash(vec3(fi, 2.0, 7.0));
    vec3 n = normalize(vec3(sin(az) * sin(tip), 0.28 * cos(fi * 2.3), cos(az) * sin(tip))); // a plane through the eye: a straight shaft across the sky
    float off = dot(d, n);
    vec3 way = normalize(cross(n, vec3(0.0, 1.0, 0.0)));
    float along = dot(d, way) * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0);
    float wide = 0.02 + 0.09 * smoothstep(-0.6, 1.0, along); // it widens one way or the other
    float dust = 0.55 + 0.7 * sf(vec2(along * 5.0 + t * 0.02, off * 16.0 + fi * 5.0), 3.0);
    light += mix(vec3(0.42, 0.42, 0.62), vec3(0.62, 0.55, 0.5), hash(vec3(fi, 4.0, 4.0))) * exp(-off * off / (wide * wide)) * dust * smoothstep(-0.9, 0.2, along) * 0.13;
  }
  return light * smoothstep(0.0, 0.2, d.y);
}
// What is seen through the arch that stands over the place (the arch itself is a thing of the far land, and is drawn there): another sky, no part of this one. Metres, on the plane it stands in.
#define GATE_WIDE ${GATE.wide.toFixed(1)}
#define GATE_SPRING ${GATE.spring.toFixed(1)}
vec2 gateOf(vec3 d, out float far) {
  far = length(uPlace.xz);
  float off = turnTo(atan(d.x, d.z), atan(uPlace.x, uPlace.z));
  if (abs(off) > 1.4) return vec2(1e5);
  return vec2(tan(off) * far, d.y / max(length(d.xz), 0.05) / max(cos(off), 0.1) * far);
}
float gateFrom(vec2 p) { return p.y > GATE_SPRING ? length(vec2(p.x, p.y - GATE_SPRING)) : abs(p.x); } // how far from its middle, as a round arch measures it
float gateHides(vec3 d) {
  float far;
  return step(gateFrom(gateOf(d, far)), GATE_WIDE);
}
vec3 gated(vec3 d, vec3 col, float t) {
  col += crossed(d, t);
  float far;
  vec2 p = gateOf(d, far);
  if (abs(p.x) > 1e4 || d.y < -0.05) return col;
  float px = skyPx * far;
  float r = gateFrom(p);
  vec2 q = vec2(p.x, p.y - GATE_SPRING * 0.9) / GATE_WIDE;
  float s = length(q);
  float deep = exp(-s * s * 2.2);
  vec2 w = spun(1.9 * exp(-s * 1.1) + t * 0.011) * q; // wound in toward what is at the end of it
  float stream = sf(w * 1.7 + 1.9 * (sf(w * 1.1 + t * 0.01, 2.0) - 0.5), 5.0);
  float thread = pow(1.0 - abs(2.0 * sf(w * 2.5 + 2.2 * stream, 7.0 + t * 0.018) - 1.0), 9.0);
  float lane = smoothstep(0.5, 0.7, sf(w * vec2(2.2, 3.0) + 17.0 - t * 0.006, 9.0)); // dark between the streams
  vec3 other = mix(vec3(0.03, 0.035, 0.13), vec3(0.22, 0.23, 0.5), smoothstep(0.36, 0.72, stream)) * (1.0 - 0.7 * lane);
  other += vec3(0.95, 0.7, 0.36) * thread * (0.22 + 0.5 * smoothstep(0.4, 0.66, stream)) * (1.0 - 0.5 * lane) + vec3(1.0, 0.9, 0.72) * (0.34 * deep * deep + 0.1 * deep);
  float gold = sparks(w * 30.0, 0.05 + 0.3 * smoothstep(0.42, 0.7, stream), px / GATE_WIDE * 30.0, 3.0) * (0.6 + 0.4 * sin(t * 1.1 + 9.0 * s)) + 0.6 * sparks(w * 52.0 + 9.0, 0.06 + 0.4 * smoothstep(0.42, 0.7, stream), px / GATE_WIDE * 52.0, 8.0);
  other += vec3(1.0, 0.84, 0.52) * gold * 0.85;
  other *= 0.72 + 0.28 * smoothstep(1.0, 0.75, r / GATE_WIDE); // it lies deep behind the lip
  float inside = 1.0 - smoothstep(GATE_WIDE - px, GATE_WIDE + px, r);
  col = mix(col, other, inside);
  return col + vec3(0.5, 0.46, 0.5) * exp(-max(r - GATE_WIDE, 0.0) / 80.0) * 0.13 * (1.0 - inside); // and its light comes out past the stone
}

// The miasma: five great planes cut the sky, and past each everything is seen a little to one side. cut: how near one the pixel lies (less than nothing on its far side), and how far along it; pane: which piece it is.
vec3 broken(vec3 d, float t, out vec2 cut, out float pane) {
  vec3 off = vec3(0.0);
  pane = 0.0;
  cut = vec2(1.0, 0.0);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float turn = fi * 2.399 + 0.35 + 0.05 * sin(t * 0.021 + fi * 1.7);
    vec3 n = normalize(vec3(sin(turn), 0.16 + 0.34 * hash(vec3(fi, 1.0, 1.0)) * cos(fi * 1.3), cos(turn)));
    float at = 0.34 * (hash(vec3(fi, 6.0, 2.0)) - 0.5) + 0.02 * sin(t * 0.03 + fi);
    float s = dot(d, n) - at;
    if (abs(s) < abs(cut.x)) cut = vec2(s, dot(d, normalize(cross(n, vec3(0.31, 0.9, 0.2)))) + fi * 5.0);
    float over = s > 0.0 ? 1.0 : -1.0;
    off += over * vec3(hash(vec3(fi, 3.0, 9.0)) - 0.5, 0.7 * (hash(vec3(fi, 5.0, 9.0)) - 0.5), hash(vec3(fi, 7.0, 9.0)) - 0.5);
    pane = pane * 2.0 + step(0.0, s);
  }
  return normalize(d + 0.13 * uWorldA.w * off);
}
// and it polarises: what light there is comes through each piece in the slow colours of a strained glass, which crowd toward the cuts; and here and there a cut takes the light along its edge
vec3 miasma(vec3 d, vec2 cut, float pane, vec3 col, float t) {
  float k = smoothstep(0.02, 0.16, d.y) * min(uWorldA.w, 1.0);
  float own = hash(vec3(pane, 2.0, 4.0));
  float way = 6.2832 * hash(vec3(pane, 5.0, 1.0));
  vec2 p = d.xz / (d.y + 0.42);
  float near = abs(cut.x);
  float strain = 1.15 * dot(p, vec2(cos(way), sin(way))) + 1.5 * sf(p * 0.8 + pane * 3.7, 3.0 + t * 0.008) + 0.55 * exp(-near / 0.05) + own * 3.0;
  float order = 0.5 + 0.5 * sin(6.2832 * strain * 1.3);
  float half1 = 0.5 + 0.5 * sin(6.2832 * strain * 0.65 + 1.0);
  vec3 hue = mix(vec3(0.07, 0.23, 0.26), vec3(0.18, 0.185, 0.17), smoothstep(0.1, 0.55, half1));
  hue = mix(hue, vec3(0.3, 0.21, 0.09), smoothstep(0.55, 0.95, half1));
  float thick = smoothstep(0.26, 0.66, sf(p * 1.15 + 9.0, 6.0 + t * 0.01)) * (0.45 + 0.55 * own) * mix(1.9, 0.8, smoothstep(0.12, 0.75, d.y)); // (it is looked through the longer the lower one looks)
  col *= mix(1.0, 0.5 + 0.8 * own, k);
  col += hue * (0.1 + 0.9 * order * order) * thick * 0.44 * k;
  float glint = smoothstep(0.5, 0.86, sn(vec2(cut.y * 5.0, t * 0.03), 4.0)); // along the cut: here, and not there
  float bevel = cut.x > 0.0 ? exp(-cut.x / 0.017) : 0.0;
  col += (vec3(0.4, 0.5, 0.48) * bevel * (0.04 + 0.2 * glint) + vec3(0.6, 0.7, 0.66) * exp(-near / 0.0022) * 0.2 * glint) * k;
  return col * mix(1.0, 1.0 - 0.45 * (cut.x < 0.0 ? exp(cut.x / 0.014) : 0.0), k); // and its other side is in the shade of it
}
// the moons that are not there: where, and how bright
const vec4 FALSE_MOONS[2] = vec4[2](vec4(0.46, 0.13, 0.62, 1.22), vec4(-0.33, 0.27, 0.4, 0.8)); // how far round from the true one, how much higher, how bright, how large
vec3 falseMoon(int i, vec3 m) {
  vec4 F = FALSE_MOONS[i];
  float az = atan(m.x, m.z) + F.x;
  float el = asin(clamp(m.y, -1.0, 1.0)) + F.y;
  return vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el));
}

// A congeries of globes: where each hangs and how wide it is (radians). Eight keep together about a great one; the rest are strewn round the sky.
#define GLOBES 16
vec4 globeAt(int i, float t) {
  float fi = float(i);
  float h1 = hash(vec3(fi, 1.3, 7.1));
  float h2 = hash(vec3(fi, 4.7, 2.9));
  float h3 = hash(vec3(fi, 9.1, 5.3));
  bool kin = i < 8;
  float az = kin ? -0.42 + (i == 0 ? 0.0 : (0.24 + 0.13 * h3) * cos(fi * 0.9 + t * 0.012)) : fi * 0.8 + h1 * 6.0 + t * (0.004 + 0.008 * h2);
  float el = kin ? 0.44 + (i == 0 ? 0.0 : (0.2 + 0.1 * h3) * sin(fi * 0.9 + t * 0.012)) : 0.16 + 0.75 * h2 + 0.03 * sin(t * 0.07 + fi);
  return vec4(sin(az) * cos(el), sin(el), cos(az) * cos(el), i == 0 ? 0.17 : kin ? 0.045 + 0.055 * h1 : 0.02 + 0.09 * h3 * h3);
}

// The mirage: over a line in the vapour a city stands, and from another line over it the same city hangs head down, and where they meet they run together. It swims, and is gone, and comes again.
vec3 mirage(vec3 d, vec3 col, float t) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  if (el < 0.01 || el > 0.3) return col;
  float az = atan(d.x, d.z);
  float here = smoothstep(0.2, 0.55, 0.5 + 0.5 * sin(t * 0.045 + 0.9)) * uMirage;
  float bow = turnTo(az, -1.75);
  float reach = smoothstep(0.95, 0.4, abs(bow));
  if (reach * here <= 0.0) return col;
  float swim = 0.006 * sin(el * 150.0 + t * 0.9) * smoothstep(0.04, 0.16, el) + 0.004 * sin(el * 61.0 - t * 0.6);
  float x = (bow + swim) * 26.0;
  float line = 0.215 + 0.012 * sin(bow * 3.0 + t * 0.03);
  float hit = 0.0;
  float tone1 = 0.0;
  for (int k = 0; k < 3; k++) { // three depths of it
    float fk = float(k);
    float u = x * (0.75 + 0.4 * fk) + fk * 13.7;
    float cell = floor(u);
    float f = fract(u) - 0.5;
    float h = hash(vec3(cell, fk, 2.0));
    float h2 = hash(vec3(cell, fk, 5.0));
    float step1 = floor(abs(f) * 2.0 * (2.0 + 2.0 * h2)) / (2.0 + 2.0 * h2); // terraced, or a cone, or a drum with a thinner drum on it
    float taper = h2 < 0.45 ? 1.0 - step1 * 0.62 : h2 < 0.75 ? 1.0 - abs(f) * 1.3 : (abs(f) < 0.17 ? 1.0 : 0.55);
    float tall = (0.025 + 0.085 * h * h) * taper * (1.0 - 0.18 * fk) * (0.6 + 0.4 * reach);
    float up = step(el - 0.03, tall);
    float down = step(line - el, tall * 1.45) * step(el, line);
    float s = max(up, down);
    if (s > hit) { hit = s; tone1 = 0.55 + 0.2 * fk + 0.25 * (f + 0.5); }
  }
  float veil = exp(-pow((el - line) / 0.02, 2.0)) * 0.3;
  vec3 pale = mix(vec3(0.4, 0.42, 0.62), vec3(0.62, 0.54, 0.66), smoothstep(0.02, 0.2, el));
  float melt = smoothstep(0.01, 0.05, el) * (0.55 + 0.45 * sf(vec2(bow * 7.0 + t * 0.02, el * 22.0), 4.0));
  col += pale * veil * reach * here * 0.5;
  return mix(col, mix(col * 0.55, pale * 0.4, tone1 * 0.6), hit * reach * here * melt * 0.8);
}
`;
