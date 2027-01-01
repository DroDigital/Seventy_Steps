/**
 * Cumulus round the horizon (2026-12-31; docs/SKIES.md): towers heaped of round billows, each billow a ball that takes the moon on one side and the low light on its belly, as the painters of about 1900 had
 * them (Parrish's evenings are the pattern). One bank behind another. On one of them the pink marble city of the clouds; and high over them, small and black, the galleys that row up to the moon.
 */
export const SKY_HEAPS_GLSL = /* glsl */ `
uniform vec3 uHeapLit;
uniform vec3 uHeapShade;
uniform vec3 uHeapUnder;
uniform vec4 uHeapLook; // how tall, how high their feet, how many go round, the lightning in them
uniform vec3 uCloudCity; // the city's strength and bearing, and the galleys'
// The small billows a cloud is made of, as a cauliflower is: the way each faces (xy) and how far it stands out (z).
#define ROUND_15 14.9606
#define ROUND_37 36.9239
vec3 curds(vec2 q, float seed, float round1) {
  vec2 cell = floor(q);
  float best = 0.0;
  vec2 face = vec2(0.0);
  for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
    vec2 c = cell + vec2(float(i), float(j));
    vec2 id = vec2(mod(c.x, round1), c.y);
    float h = hash(vec3(id, seed));
    vec2 e = q - c - 0.5 - 0.6 * (vec2(h, hash(vec3(id, seed + 3.0))) - 0.5);
    float r = 0.62 + 0.3 * h;
    float z = r * r - dot(e, e);
    if (z > best) { best = z; face = e / r; }
  }
  return vec3(face, sqrt(best));
}
vec4 heaped(vec3 d, vec3 tone, vec3 mc, vec3 m, float a) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  float top = 0.7 * uHeapLook.x;
  if (el < uHeapLook.y - 0.05 || el > top) return vec4(0.0);
  float az = atan(d.x, d.z);
  float maz = atan(m.x, m.z);
  float mel = asin(m.y);
  float toMoon = turnTo(maz, az);
  vec3 l = normalize(vec3(sin(toMoon), 0.55 + 0.5 * (mel - el), 0.3 - 0.34 * cos(toMoon))); // it comes from the moon's side and from over them; those before it are lit from behind
  vec3 light = vec3(0.0);
  float through = 1.0;
  vec2 q = vec2(az + uTime * 0.0004, el);
  vec3 big = curds(q * ROUND_15, 3.0, 94.0); // (a whole number of them go round, so that there is no seam)
  vec3 small = curds(q * ROUND_37 + vec2(0.0, 5.0), 7.0, 232.0);
  float ruffle = 0.62 * big.z + 0.3 * small.z + 0.25 * (fogNoise(d * 60.0) - 0.5); // how far the billows stand out, for their edges
  for (int layer = 0; layer < 2; layer++) { // the nearer bank first
    float fl = float(layer);
    float count = uHeapLook.z + 6.0 * fl;
    float step1 = 2.0 * PI / count;
    float turn = az + uTime * (0.0011 - 0.0005 * fl) + fl * 1.7;
    float cell0 = floor(turn / step1);
    float best = -1.0;
    vec3 bn = vec3(0.0);
    float all = 0.0;
    float bh = 0.0;
    float own = 0.0;
    for (int i = -1; i < 2; i++) {
      float cell = cell0 + float(i);
      float id = mod(cell + 4.0 * count, count);
      float h = hash(vec3(id, 3.0 + fl, 1.0));
      if (h < 0.24 - 0.12 * fl) continue; // a gap
      float tall = (0.1 + 0.42 * h * h) * uHeapLook.x * (1.0 - 0.3 * fl);
      float mid = (cell + 0.5 + 0.4 * (hash(vec3(id, 5.0, fl)) - 0.5)) * step1;
      float x = turn - mid;
      if (abs(x) > step1 * 1.4) continue;
      for (int k = 0; k < 10; k++) { // its great billows: broad at the foot, a crown at the top, leaning a little
        float fk = float(k);
        float up = fk < 4.0 ? 0.1 : fk < 7.0 ? 0.42 : fk < 9.0 ? 0.7 : 0.9;
        float across = fk < 4.0 ? (fk - 1.5) * 0.6 : fk < 7.0 ? (fk - 5.0) * 0.56 : fk < 9.0 ? (fk - 7.5) * 0.46 : 0.0;
        float h2 = hash(vec3(id + 20.0 * fl, fk, 8.0));
        float h3 = hash(vec3(id + 20.0 * fl, fk, 9.0));
        vec2 c = vec2((across + 0.3 * (h2 - 0.5) + 0.3 * (h - 0.6) * up) * step1 * 0.5, uHeapLook.y + tall * (up + 0.16 * (h3 - 0.5)));
        float r = (0.19 + 0.1 * h2 - 0.07 * up) * (0.58 * step1 + 0.5 * tall);
        vec2 e = vec2(x, el) - c;
        float dist = length(e) * (1.16 - 0.34 * ruffle);
        float z = r * r - dist * dist;
        if (z <= 0.0) continue;
        z = sqrt(z) + 0.012 * (3.0 - up * 3.0);
        best = max(best, z);
        float weight = exp(z * 46.0); // (they run into one another: no crease where two meet)
        bn += weight * vec3(e / r, sqrt(max(1.0 - dot(e, e) / (r * r), 0.0)));
        bh += weight * (el - uHeapLook.y) / max(tall, 0.01);
        own += weight * h2;
        all += weight;
      }
    }
    if (best < 0.0) continue;
    bn /= all;
    bh /= all;
    own /= all;
    float cotton = sf3(d * 24.0) - 0.5;
    vec3 n = normalize(vec3(bn.xy * 1.05 + big.xy * 0.34 * smoothstep(0.1, 0.5, big.z) + small.xy * 0.14 + 0.5 * cotton, bn.z * 0.7 + 0.3));
    float day = smoothstep(-0.25, 1.0, dot(n, l));
    float folds = 0.78 + 0.22 * smoothstep(0.0, 0.6, big.z) + 0.25 * cotton; // it is darker between the billows
    float belly = smoothstep(0.25, -0.7, n.y) * smoothstep(1.25, 0.0, bh);
    float sideways = 0.28 + 0.72 * pow(0.5 + 0.5 * cos(az - uSide.w), 1.5);
    float dim = min(1.0, 0.24 + dot(uMoonColor, vec3(0.36)) * step(0.001, uMoon) * 0.6);
    vec3 c = uHeapShade * (0.42 + 0.5 * bh + 0.16 * own) * folds + uHeapLit * day * folds * dim * (0.5 + 0.6 * exp(-a * 1.6)) + uHeapUnder * belly * sideways * (0.6 + 0.4 * folds);
    c += uHeapLit * 0.7 * exp(-a * 4.0) * smoothstep(0.6, 0.05, bn.z); // and their edges before the moon
    if (uHeapLook.w > 0.0) { // lightning inside one of them
      float turn1 = floor(uTime / 2.3);
      float when = fract(uTime / 2.3);
      float at = hash(vec3(turn1, 5.0, 8.0)) * 2.0 * PI - PI;
      float flash = (exp(-when * 7.0) + 0.6 * exp(-pow((when - 0.22) / 0.04, 2.0))) * step(0.42, hash(vec3(turn1, 2.0, 3.0)));
      c += vec3(1.0, 0.86, 0.56) * flash * exp(-pow(turnTo(az, at) / 0.34, 2.0)) * (0.35 + 0.65 * (1.0 - day)) * uHeapLook.w;
    }
    float far = 0.1 + 0.34 * fl + 0.5 * smoothstep(0.4, 0.0, bh); // the air before them
    c = mix(c, tone, clamp(far, 0.0, 0.85));
    float op = smoothstep(0.0, 0.012, best) * (0.98 - 0.08 * fl) * smoothstep(uHeapLook.y - 0.05, uHeapLook.y + 0.03, el);
    light += through * op * c;
    through *= 1.0 - op;
  }
  return vec4(light, 1.0 - through);
}

// The city on the cloud: slim towers and domes of pale rose marble on a bank with a flat foot, a lamp in a window here and there.
vec4 cloudCity(vec3 d, vec3 tone, vec3 m) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  vec2 p = vec2(turnTo(atan(d.x, d.z), uCloudCity.y) * cos(el), el - 0.37) / 0.16;
  if (abs(p.x) > 2.1 || p.y < -0.9 || p.y > 1.15) return vec4(0.0);
  float city = 0.0;
  float shade = 0.0;
  float gold = 0.0;
  for (int i = 0; i < 11; i++) {
    float fi = float(i);
    float h = hash(vec3(fi, 3.0, 6.0));
    float x = (fi - 5.0) * 0.135 + 0.05 * (h - 0.5);
    float crown = 1.0 - pow(abs(fi - 5.0) / 6.4, 1.6);
    float tall = (0.24 + 0.62 * h) * crown;
    float w = 0.032 + 0.04 * hash(vec3(fi, 8.0, 1.0));
    vec2 e = vec2(p.x - x, p.y);
    float body = step(abs(e.x), w) * step(e.y, tall) * step(-0.1, e.y);
    float cap = h > 0.45 ? step(abs(e.x), w * 1.25 * (1.0 - (e.y - tall) / (0.1 + 0.12 * h))) * step(tall, e.y) * step(e.y, tall + 0.1 + 0.12 * h) : step(length(vec2(e.x, (e.y - tall) * 0.9)), w * 1.2) * step(tall, e.y); // a spire, or a dome
    float hit = max(body, cap);
    if (hit > 0.0) {
      city = 1.0;
      shade = 0.62 + 0.38 * smoothstep(-w, w, e.x * sign(turnTo(atan(m.x, m.z), uCloudCity.y))) + 0.06 * crown;
      gold = body * step(0.8, hash(vec3(floor(e.y * 34.0), fi, 2.0))) * step(abs(e.x), w * 0.45);
    }
  }
  float foot = 0.1 * sf(vec2(p.x * 2.4, 1.0), 4.0) - 0.03 + 0.12 * exp(-p.x * p.x * 1.4);
  float drop = 0.2 + 0.24 * (1.0 - p.x * p.x / 4.4) * sf(vec2(p.x * 3.0, 4.0), 2.0);
  float bank = smoothstep(foot + 0.05, foot - 0.03, p.y) * smoothstep(-drop, -drop + 0.16, p.y) * smoothstep(2.1, 1.3, abs(p.x));
  float puffs = sf(p * vec2(3.0, 5.0), 6.0);
  vec3 marble = vec3(0.86, 0.62, 0.62) * shade * 0.78 + vec3(1.0, 0.8, 0.46) * gold * 0.7;
  vec3 cloud = mix(uHeapShade * 1.25, uHeapLit * 0.72, smoothstep(0.35, 0.7, puffs + 0.4 * (p.y - foot) + 0.25)) + uHeapUnder * 0.35 * smoothstep(0.0, -drop, p.y);
  float op = max(city * smoothstep(-0.12, 0.02, p.y) * 0.92, bank);
  vec3 c = mix(marble, cloud, bank);
  return vec4(mix(c, tone, 0.24) * op, op);
}

// The galleys: small and high, black, two in company and one a long way behind them; they go up by a great bow from the west to the moon, and into her light, their oars going, and the dark is a little silvered where they have been.
vec4 galleys(vec3 d, vec3 m) {
  vec4 outc = vec4(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float go = fract(uTime / 280.0 + 0.3 + (i == 0 ? 0.0 : i == 1 ? 0.052 : 0.53));
    vec3 from = normalize(vec3(sin(1.2 + 0.05 * fi), 0.34 + 0.03 * fi, cos(1.2 + 0.05 * fi)));
    vec3 at = normalize(mix(from, m, go) + vec3(0.0, 0.2 * sin(PI * go), 0.0));
    if (dot(d, at) < 0.982) continue;
    float on = min(go + 0.02, 1.04);
    vec3 next = normalize(mix(from, m, on) + vec3(0.0, 0.2 * sin(PI * on), 0.0));
    vec3 x = normalize(next - at);
    vec3 y = normalize(vec3(0.0, 1.0, 0.0) - at * at.y);
    vec3 side = normalize(cross(y, at));
    float ahead = sign(dot(x, side) + 1e-4);
    float size = mix(0.027, 0.0095, smoothstep(0.0, 1.0, go));
    float px = skyPx / size;
    vec2 p = vec2(dot(d, side) * ahead, dot(d - at * dot(d, at), y)) / size;
    p *= spun(-0.7 * dot(x, y) - 0.05 * sin(uTime * 0.6 + fi * 2.0)); // it pitches a little, as on a swell
    float seen = smoothstep(0.0, 0.05, go) * smoothstep(1.0, 0.97, go);
    float wake = exp(-pow((p.y + 0.12) / (0.07 + 0.05 * max(-p.x, 0.0)), 2.0)) * smoothstep(-0.9, -1.3, p.x) * exp((p.x + 1.0) * 0.7);
    outc.rgb += vec3(0.5, 0.52, 0.66) * wake * 0.2 * seen * (1.0 - outc.a);
    if (abs(p.x) > 1.3 || abs(p.y) > 1.4) continue;
    float keel = -0.2 + 0.22 * p.x * p.x + 0.12 * smoothstep(0.7, 1.0, p.x);
    float rail = 0.03 + 0.15 * p.x * p.x + 0.28 * smoothstep(0.62, 1.0, -p.x) + 0.16 * smoothstep(0.8, 1.0, p.x); // the high stern, the raking prow
    float hull = smoothstep(-px, px, p.y - keel) * smoothstep(px, -px, p.y - rail) * smoothstep(px, -px, abs(p.x) - 1.0);
    float masts = max(smoothstep(px, 0.0, abs(p.x - 0.12)) * step(0.0, p.y) * step(p.y, 1.12), smoothstep(px, 0.0, abs(p.x + 0.46)) * step(0.0, p.y) * step(p.y, 0.8)) * min(1.0, 0.07 / px);
    float fill = 0.14 * (1.0 - pow((p.y - 0.64) / 0.36, 2.0));
    float great = smoothstep(px, -px, abs(p.y - 0.62) - 0.36) * smoothstep(-px, px, p.x + 0.22 - fill) * smoothstep(px, -px, p.x - 0.44 - 1.5 * fill); // the great sail, bellied before the mast
    float small = smoothstep(px, -px, abs(p.y - 0.48) - 0.22) * smoothstep(-px, px, p.x + 0.66 - 0.5 * fill) * smoothstep(px, -px, p.x + 0.34 - fill);
    float sail = max(great, small);
    float beat = sin(uTime * 1.7 + fi);
    float oar = abs(fract((p.x + 0.2 * beat * (p.y + 0.1) - 0.3 * p.y) * 4.6) - 0.5);
    float oars = smoothstep(px, -px, abs(p.x + 0.02) - 0.62) * smoothstep(px, -px, p.y + 0.06) * smoothstep(-px, px, p.y + 0.46 + 0.07 * beat) * smoothstep(4.6 * px, 0.0, oar - 0.06) * 0.8;
    float black = clamp(max(max(hull, masts), max(sail, oars)), 0.0, 1.0) * seen;
    vec2 l = p - vec2(-0.98, 0.5);
    float lamp = exp(-dot(l, l) / (0.006 + px * px * 0.6));
    vec3 c = vec3(0.02, 0.016, 0.034) + vec3(0.09, 0.08, 0.13) * sail * (0.35 + 0.65 * smoothstep(-0.3, 0.6, p.x));
    outc.rgb = mix(outc.rgb, c, black) + vec3(1.0, 0.66, 0.28) * lamp * 0.6 * seen;
    outc.a = mix(outc.a, 1.0, black);
  }
  return outc;
}
`;
