/**
 * Cloud by its kinds (2026-12-31; docs/SKIES.md). One soft march of cloud stood over every realm, told apart by how much of it there was; each kind here has a form one knows it by, and a realm has the one its
 * tale asks for: mares' tails; rings about a place; the scales of a mackerel sky; lenses that hang over hills; a lid with a hole in it; bars across a sunset; a wheel about an eye.
 * Every deck answers with its light (already times its opacity) and its opacity, by the direction alone: the dome lays them over the stars, and each star asks how much of them lies before it.
 */
export const SKY_DECKS_GLSL = /* glsl */ `
uniform vec4 uDeckA; // mares' tails, rings, scales, lenses
uniform vec4 uDeckB; // the lid, the bars, the wheel, cumulus
#define PI 3.14159265

// How moonlit cloud is: a: how far off the moon, thick: how thick it is there, edge: how much of the moon's side it shows.
vec3 deckLight(vec3 tone, vec3 mc, float a, float thick, float edge) {
  float near = exp(-a * 3.0);
  return tone * (1.25 - 0.55 * thick) + mc * step(0.001, uMoon) * (0.05 + 0.62 * near) * mix(edge, 1.0 - 0.6 * thick, 0.35);
}

vec4 mareTails(vec3 d, vec3 tone, vec3 mc, float a) {
  if (d.y < 0.02) return vec4(0.0);
  vec2 p = d.xz / (d.y + 0.2) * spun(0.62) + uTime * vec2(0.0016, 0.0004);
  float bend = sf(p * 0.62, 2.0) - 0.5;
  p.y += 0.9 * bend + 0.12 * sin(p.x * 1.6);
  float where = smoothstep(0.4, 0.66, sf(p * vec2(0.42, 0.7) + 7.0, 5.0));
  float comb = sf(vec2(p.x * 0.9, p.y * 5.4 + 1.6 * bend), 1.0);
  float hair = sn(vec2(p.x * 2.6 + comb * 2.0, p.y * 30.0), 8.0);
  float dens = where * smoothstep(0.38, 0.8, comb) * (0.5 + 0.7 * hair);
  float opacity = clamp(dens * 0.62, 0.0, 0.62) * smoothstep(0.02, 0.2, d.y);
  return vec4(deckLight(tone, mc, a, 0.3, 1.0) * opacity, opacity);
}

// Rings of cloud over the place, one in another and each broken into its stones like the circle under them, drawing in; what burns there lights them from below.
vec4 ringed(vec3 d, vec3 tone, vec3 mc, float a) {
  if (d.y < 0.012) return vec4(0.0);
  vec2 q = d.xz * (uPlace.y / (d.y + 0.045)) - uPlace.xz;
  float r = length(q);
  float ang = atan(q.y, q.x);
  float warp = sf(q / 170.0 + 3.0, uTime * 0.012) - 0.5;
  float k = pow(max(r + 90.0 * warp, 0.0) / 58.0, 0.86) + uTime * 0.009; // closer together the nearer the eye
  float id = floor(k);
  float f = fract(k);
  float own = hash(vec3(mod(id, 17.0), 3.0, 5.0));
  float torn = sf(q / 30.0, 4.0 + uTime * 0.01);
  float fine = sf(q / 11.0 + 5.0, 8.0);
  float stones = 5.0 + floor(9.0 * own) + min(id, 9.0);
  float s = ang * stones / (2.0 * PI) + own * 7.0 + (own - 0.5) * uTime * 0.012 + 0.5 * (torn - 0.5);
  float gap = abs(fract(s) - 0.5);
  float open = step(0.3, hash(vec3(floor(s), mod(id, 17.0), 2.0))); // not every one of them is parted from the next
  float body = smoothstep(0.52, 0.24, abs(f - 0.5) + 0.62 * (torn - 0.45) + 0.2 * (fine - 0.5)) * mix(1.0, smoothstep(0.5, 0.38, gap + 0.2 * (fine - 0.5)), open);
  float keep = smoothstep(26.0, 80.0, r) * smoothstep(1700.0, 500.0, r);
  float opacity = clamp(body * 0.94, 0.0, 0.94) * keep * smoothstep(0.012, 0.09, d.y);
  float under = exp(-r / 230.0);
  float lip = smoothstep(0.62, 0.08, f + 0.5 * (torn - 0.5)); // the fire catches the side of each that is turned to it
  vec3 fire = vec3(1.0, 0.33, 0.1) * under * (0.1 + 0.85 * lip * lip) * (0.84 + 0.16 * sin(uTime * 1.7 + 3.0 * torn));
  return vec4((deckLight(tone * 0.62, mc, a, 0.75, f) + fire) * opacity, opacity);
}
// the glow that stands in the eye of the rings, over the hill
vec3 ringedFire(vec3 d) {
  vec3 to = normalize(vec3(uPlace.x, uPlace.y * 0.45, uPlace.z));
  float off = acos(clamp(dot(d, to), -1.0, 1.0));
  return vec3(0.8, 0.25, 0.09) * (0.34 * exp(-off * 5.0) + 0.16 * exp(-max(d.y, 0.0) * 9.0) * exp(-off * 1.3)) * (0.9 + 0.1 * sin(uTime * 0.9));
}

// A mackerel sky: small round clouds in rows that ride over one another as scales do, thick and pale on the side of the moon, worn thin at the foot; in shoals, with the deep of the sky between them.
vec4 scaled(vec3 d, vec3 tone, vec3 mc, vec3 m, float a) {
  if (d.y < 0.02) return vec4(0.0);
  vec2 p = d.xz / (d.y + 0.16) * spun(-0.5) + uTime * vec2(0.0024, 0.001);
  vec2 warp = vec2(sf(p * 0.9, 1.0), sf(p * 0.9 + 7.0, 1.0)) - 0.5;
  float shoal = smoothstep(0.4, 0.62, sf(p * vec2(0.36, 0.6) + 2.0 + 0.8 * warp, 3.0)) ;
  if (shoal <= 0.0) return vec4(0.0);
  vec2 g = (p + 0.42 * warp) * vec2(6.0, 9.4);
  vec2 toMoon = normalize((m.xz / (m.y + 0.16) - d.xz / (d.y + 0.16)) * spun(-0.5) + 1e-4);
  vec3 light = vec3(0.0);
  float through = 1.0;
  float torn = sn(g * 1.7, 6.0) - 0.5;
  float fine = sn(g * 4.3 + 3.0, 9.0) - 0.5;
  for (int j = 0; j < 3; j++) { // the row before it lies over the next
    float row = floor(g.y) + 1.0 - float(j);
    float off = 0.5 * mod(row, 2.0) + 0.22 * (hash(vec3(row, 3.0, 3.0)) - 0.5);
    float col = floor(g.x - off);
    float own = hash(vec3(col, row, 3.0));
    vec2 c = vec2(col + 0.5 + off + 0.24 * (own - 0.5), row + 0.34 + 0.2 * (hash(vec3(col, row, 5.0)) - 0.5));
    vec2 e = (g - c) * vec2(1.0, 0.92);
    float r = length(e) + 0.3 * torn + 0.16 * fine;
    float size = 0.58 * (0.72 + 0.5 * own) * mix(0.5, 1.0, shoal);
    float puff = smoothstep(size, size * 0.42, r) * shoal * (0.5 + 0.5 * own);
    float day = 0.5 + 0.5 * dot(e / max(size, 0.1), toMoon);
    float thick = smoothstep(size, 0.0, r);
    vec3 c3 = deckLight(tone * (0.85 + 0.3 * thick), mc, a, 0.5 * thick, clamp(0.15 + 0.95 * day, 0.0, 1.0)) * (0.8 + 0.5 * day);
    light += through * puff * c3;
    through *= 1.0 - puff;
  }
  float fade = smoothstep(0.02, 0.16, d.y);
  return vec4(light, 1.0 - through) * fade;
}

// Lenses: smooth cloud that stands over hills and does not drift: one body, turned as on a wheel, of plates that lie so close one sees them only at the rim. (bearing, height, half its width, half its height for that; none about 2.4, where the Milky Way comes down to the hills: one stood before it and left two blots of it)
const vec4 LENSES[7] = vec4[7](vec4(0.12, 0.47, 0.44, 0.27), vec4(1.02, 0.35, 0.36, 0.3), vec4(-1.14, 0.4, 0.38, 0.27), vec4(3.18, 0.42, 0.46, 0.24), vec4(-2.3, 0.35, 0.38, 0.29), vec4(1.72, 0.7, 0.28, 0.26), vec4(-1.72, 0.78, 0.34, 0.25));
vec4 lensed(vec3 d, vec3 tone, vec3 mc, vec3 m, float a) {
  if (d.y < 0.05) return vec4(0.0);
  float az = atan(d.x, d.z);
  float el = asin(clamp(d.y, -1.0, 1.0));
  float maz = atan(m.x, m.z);
  vec3 light = vec3(0.0);
  float through = 1.0;
  for (int i = 0; i < 7; i++) {
    vec4 L = LENSES[i];
    float fi = float(i);
    vec2 q = vec2(turnTo(az, L.x) * cos(el), el - L.y) / (L.z * (1.0 + 0.03 * sin(uTime * 0.05 + fi * 2.0)));
    if (abs(q.x) > 1.15 || abs(q.y) > 0.6) continue;
    float px = skyPx / (L.z * L.w);
    q.y += 0.03 * (sn(vec2(q.x * 1.6 + fi, uTime * 0.012), fi) - 0.5) + 0.05 * q.x * sin(fi * 2.1); // the wave of air it stands in
    float y = q.y / L.w - 0.34 * (1.0 - q.x * q.x); // seen from under it every plate is a bow
    float wide = y > -0.5 ? pow(max(1.0 - pow((y + 0.5) / 1.4, 1.5), 0.0), 0.85) : pow(max(1.0 - pow((-0.5 - y) / 0.5, 2.0), 0.0), 0.5); // broadest low down
    float plate = (y + 1.0) * 2.1 + 0.3 * sin(fi * 3.0);
    float f = fract(plate);
    float id = floor(plate);
    float rim = sqrt(max(1.0 - pow(2.0 * f - 1.0, 2.0), 0.0));
    wide *= 0.84 + 0.16 * rim - 0.07 * hash(vec3(id, fi, 3.0));
    float in1 = wide - abs(q.x + 0.05 * sin(id * 2.3 + fi)); // how far within its edge
    if (in1 <= 0.0) continue;
    float moonward = turnTo(maz, L.x);
    float before = smoothstep(1.5, 0.2, abs(moonward)); // 1: it stands before her, and is seen dark
    float toward = smoothstep(-0.9, 0.9, q.x * sign(moonward)); // the end of it that is on her side
    float back = smoothstep(-0.9, 0.7, y); // its back takes her light, and its belly none
    float fray = sn(vec2(q.x * 7.0 + fi * 5.0, plate * 1.3), 7.0);
    float op = smoothstep(0.0, 0.05 + 0.16 * fray + px * 0.2, in1) * smoothstep(1.02, 0.84, abs(q.x)) * smoothstep(-1.0, -0.94, y) * 0.95;
    float seam = exp(-pow((f - 0.02) / 0.12, 2.0)) * smoothstep(0.55, 0.05, in1 / max(wide, 0.1)); // between two plates, and only toward the rim
    float grain = 0.5 + 0.5 * sin(y * 17.0 + 2.0 * sn(vec2(q.x * 1.8, fi), 3.0));
    vec3 c = tone * (0.42 + 0.34 * back + 0.07 * grain);
    c += mc * 0.42 * mix(1.0, 0.3, before) * back * back * mix(0.45, 1.0, toward) * (0.88 + 0.16 * grain);
    c *= 1.0 - 0.6 * seam;
    c += mc * (0.07 + 0.72 * exp(-a * 2.4)) * smoothstep(0.16, 0.0, in1) * (0.35 + 0.65 * back) * (0.5 + 0.5 * rim); // the silver of its edge
    light += through * op * c;
    through *= 1.0 - op;
  }
  return vec4(light, 1.0 - through);
}

// A lid of dirty wool in long waves, and a hole in it over the place, as round as if it were cut.
float lidWave(vec2 q) {
  vec2 w = q / 150.0;
  float n = sf(w * 0.7 + uTime * vec2(0.004, 0.002), 2.0);
  w += 1.5 * vec2(n, sf(w * 0.7 + 9.0, 4.0)) - 0.75;
  float ridge = 1.0 - abs(2.0 * sf(w * vec2(1.0, 2.3) + uTime * vec2(0.003, 0.0), 6.0) - 1.0);
  return 0.62 * smoothstep(0.45, 1.0, ridge) + 0.38 * sf(w * 3.4, 3.0);
}
float lidHole(vec2 q, out float r) {
  r = length(q) + 5.0 * (sn(q / 40.0, uTime * 0.05) - 0.5);
  return 62.0 * (1.0 + 0.06 * sin(uTime * 0.13));
}
vec4 lidded(vec3 d, vec3 tone, vec3 mc, vec3 m, float a) {
  if (d.y < 0.0) return vec4(0.0);
  float k = uPlace.y / (d.y + 0.055);
  vec2 q = d.xz * k - uPlace.xz;
  float r;
  float R = lidHole(q, r);
  if (r < R - 1.0) return vec4(0.0);
  float turn = 1.5 * exp(-(r - R) / 60.0); // the wool is drawn round the hole's lip
  vec2 s = spun(turn) * q;
  float h = lidWave(s);
  vec2 l = normalize(m.xz + 1e-4) * 22.0;
  float slope = lidWave(s + spun(turn) * l) - h;
  float day = clamp(0.5 - slope * 2.6, 0.0, 1.0);
  float lip = exp(-(r - R) / 9.0);
  float worn = exp(-a * a / 0.03); // where the moon stands it is worn thin
  float opacity = (0.95 - 0.5 * worn * (1.0 - 0.5 * h)) * smoothstep(R - 1.0, R + 5.0, r) * smoothstep(0.0, 0.07, d.y);
  vec3 c = tone * (0.42 + 1.05 * h * (0.35 + 0.9 * day)) + mc * (0.42 * exp(-a * 3.4) + 0.03) * (0.25 + 0.75 * day) * (1.0 - 0.4 * h);
  c += vec3(0.5, 0.52, 0.36) * lip * (0.2 + 0.34 * day) + vec3(0.12, 0.13, 0.085) * exp(-(r - R) / 44.0) * (0.5 + 0.7 * h);
  return vec4(c * opacity, opacity);
}

// Stratus that bars the lit side of the sky: long level banks, black before the light, their bellies burning: gold low down, and up through red to a dull rose.
float barsAt(vec2 p) {
  float w = sn(p * vec2(1.3, 5.0) + 3.0, 2.0) - 0.5;
  float y = p.y + 0.02 * w;
  return 0.6 * sf(vec2(p.x * 0.85 + uTime * 0.0012, y * 11.0), 5.0) + 0.4 * sf(vec2(p.x * 2.4 + uTime * 0.0018, y * 34.0 + 3.0), 8.0);
}
vec4 barred(vec3 d, vec3 tone, vec3 mc, float a) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  if (el < 0.0 || el > 0.7) return vec4(0.0);
  float off = turnTo(atan(d.x, d.z), uSide.w);
  vec2 p = vec2(off, el);
  float n = barsAt(p);
  float cut = 0.455 + 0.24 * smoothstep(0.1, 0.6, el) + 0.3 * smoothstep(1.3, 2.7, abs(off)); // (none at the back of the sky)
  float body = smoothstep(cut - 0.012, cut + 0.06, n);
  if (body <= 0.0) return vec4(0.0);
  float under = smoothstep(0.0, 0.075, n - barsAt(p - vec2(0.0, 0.016))); // it is its belly where there is less of it lower down
  float thin = 1.0 - smoothstep(cut + 0.02, cut + 0.15, n);
  float broken1 = smoothstep(0.34, 0.62, sf(vec2(off * 3.1 + 5.0, el * 9.0), 4.0)); // and the light does not find all of it
  float glow = exp(-off * off / 0.8) * exp(-el * 3.4);
  vec3 fire = mix(vec3(1.0, 0.56, 0.2), vec3(0.72, 0.17, 0.14), smoothstep(0.02, 0.24, el));
  vec3 c = tone * mix(0.26, 0.6, smoothstep(0.15, 0.6, el)) + fire * under * thin * (0.2 + 0.8 * broken1) * 0.8 * glow + vec3(0.1, 0.03, 0.035) * glow + mc * 0.24 * exp(-a * 3.5);
  float opacity = body * 0.92 * smoothstep(0.0, 0.03, el) * smoothstep(0.7, 0.4, el) * (1.0 - 0.5 * thin * smoothstep(0.14, 0.4, el));
  return vec4(c * opacity, opacity);
}
// the light that stands up out of it: a shaft, and the red reek about its foot
vec3 shafted(vec3 d) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  float off = turnTo(atan(d.x, d.z), uSide.w - 0.42) * cos(el) + el * 0.05;
  float beat = 0.72 + 0.28 * sn(vec2(uTime * 0.21, 3.0), 1.0) + 0.12 * sin(uTime * 2.3) * sn(vec2(uTime * 0.6, 9.0), 4.0);
  float wide = 0.011 + 0.028 * el;
  float reek = sf(vec2(off * 9.0, el * 5.0 - uTime * 0.03), 2.0);
  return (vec3(1.0, 0.8, 0.6) * exp(-off * off / (wide * wide)) * exp(-el * 1.9) * 0.3 + vec3(0.7, 0.16, 0.1) * exp(-off * off / 0.018) * exp(-el * 4.2) * smoothstep(0.3, 0.75, reek) * 0.32) * beat * smoothstep(-0.01, 0.03, el);
}

// Cloud that turns about an eye, wound in: the eye is the clear window of a broken sky, and it stands there wherever one goes (it is measured round that, not over the land).
vec4 wheeling(vec3 d, vec3 tone, vec3 mc, vec3 m, float a) {
  if (d.y < 0.0) return vec4(0.0);
  float from = acos(clamp(dot(d, PANE_TO), -1.0, 1.0));
  vec2 q = vec2(dot(d, PANE_BY), dot(d, PANE_ON));
  float r = 75.0 * pow(from / 0.6, 1.55); // (so the further out, the broader)
  q *= r / max(length(q), 1e-4);
  float wind = 3.1 * log(max(r, 12.0) / 60.0);
  vec2 s = spun(wind - uTime * 0.018) * q;
  float n = sf(s / 170.0 + 3.0, 2.0);
  float arm = 0.5 + 0.5 * cos(2.0 * (atan(s.y, s.x)) + 5.0 * (n - 0.5));
  float dens = 0.62 * sf(s / 120.0 + 1.6 * n, 5.0) + 0.42 * arm * exp(-r / 1300.0);
  float eye = smoothstep(52.0, 82.0, r + 22.0 * (n - 0.5));
  float body = smoothstep(0.4, 0.72, dens) * eye;
  vec2 l = spun(0.6) * vec2(0.0, -26.0); // the light is the moon's, from below
  float slope = 0.62 * (sf((s + spun(wind) * l) / 120.0 + 1.6 * n, 5.0) - sf(s / 120.0 + 1.6 * n, 5.0));
  float day = clamp(0.45 - slope * 3.4, 0.0, 1.0);
  float opacity = body * 0.94 * smoothstep(0.0, 0.08, d.y);
  vec3 c = tone * (0.3 + 1.25 * day + 0.4 * (1.0 - body)) + mc * (0.15 + 0.6 * exp(-a * 2.6)) * day + vec3(0.42, 0.52, 0.42) * exp(-abs(r - 84.0) / 26.0) * 0.4 * eye;
  return vec4(c * opacity, opacity);
}
`;
