/**
 * The skies of the Outer Dark (round 73; data/cosmos.ts says which hangs where): the GLSL that shaders/sky.ts takes in. Each feature is a function of the direction alone, so
 * it is the same from every place in its dimension and costs the sphere nothing but its own pixels, and each is scaled by its uniform, which render/sky.ts eases as a gate is
 * crossed. Gas behind the stars; a wood that closes overhead with eyes in it; a scaffold of crystal hung overhead; a pipe's open end and the ribbons of sound that wind out of it; iridescent globes; a black
 * hole, its ring of fire and the stars it draws in (2026-12-31: the gas, the wood, the globes and the infall were made anew; the wall of storm is cumulus now, skyHeaps.ts). Where a feature draws a colour it keeps it pale or dim, so the post pass's 64 colours take it whole and no anomaly hue is made by accident. Render only.
 */

export const COSMOS_GLSL = /* glsl */ `
uniform float uNebula;
uniform vec3 uNebA;
uniform vec3 uNebB;
uniform float uCanopy;
uniform float uLattice;
uniform float uStaff;
uniform float uOrbs;
uniform float uHole;
uniform float uInfall;


// A circle of direction about the vertical, for noise that has no seam at the back of the sky.
vec2 around(vec3 d) { return normalize(d.xz + 1e-4); }

// Gas: folded over itself till it draws out in threads, in two colours, with lanes of dust across it and knots where threads cross.
vec3 nebula(vec3 d, float t) {
  vec2 p = vec2(d.x * 1.7 + d.y * 1.1, d.z * 1.7 - d.y * 1.5);
  vec2 w = vec2(sf(p * 0.9 + vec2(t * 0.003, 0.0), 2.0), sf(p * 0.9 + 7.0 - vec2(0.0, t * 0.004), 4.0)) - 0.5;
  float a = sf(p * 1.15 + 2.4 * w, 1.0);
  float b = sf(p * 2.4 - 1.9 * w + 11.0, 6.0);
  float thread = pow(1.0 - abs(2.0 * sf(p * 1.7 + 3.1 * w + 3.0, 8.0) - 1.0), 6.0);
  float knot = pow(1.0 - abs(2.0 * sf(p * 3.9 - 2.2 * w, 3.0) - 1.0), 11.0);
  float dens = smoothstep(0.36, 0.76, a);
  float dust = 1.0 - 0.75 * smoothstep(0.5, 0.68, sf(p * 2.0 + 1.6 * w + 23.0, 9.0));
  vec3 gas = mix(uNebA, uNebB, smoothstep(0.38, 0.68, b));
  return gas * (dens * (0.32 + 0.6 * b) + (thread * 0.62 + knot * 0.5) * (0.2 + dens)) * dust;
}

// A canopy: the trunks of a wood that lean in from every side, and fork, and fork again, until they close overhead; three rows of them, the farther the redder with the light behind. An eye opens in it now and
// then, with a goat's pupil, level whichever way the limb runs.
// x: how much of a limb is there; y: how far out from its middle it is, 1 at its rim; z: how its bark lies there
vec3 limbs(vec2 p, float seed, float t, float px) {
  vec3 hit = vec3(0.0, 0.0, 0.5);
  float wide = 0.062 + 0.03 * seed;
  float len = 0.36 + 0.1 * fract(seed * 5.1);
  p.x += 0.045 * sin(p.y * 6.0 + seed * 9.0) + 0.02 * sin(p.y * 15.0 + seed * 4.0);
  float bark = sn(p * vec2(26.0, 9.0) + seed * 17.0, 3.0) - 0.5;
  for (int i = 0; i < 7; i++) {
    float y = clamp(p.y / len, 0.0, 1.0);
    float w = wide * (1.0 - 0.42 * y) * (1.0 + 0.5 * bark) + (i == 0 ? 0.07 * exp(-max(p.y, 0.0) * 16.0) : 0.0); // it spreads at the root
    float dist = length(vec2(p.x, p.y - y * len));
    float here = smoothstep(w + px, w - px, dist);
    if (here > hit.x) {
      float s = p.x / w;
      float turn = s * 1.9 + 0.55 * sin(p.y * 21.0 + seed * 30.0) + seed * 31.0; // its plates and its sinews run up it, and wind
      float run = p.y / wide * 0.34 + seed * 11.0;
      hit = vec3(here, abs(s), 0.6 * sf(vec2(turn, run), 5.0 + float(i)) + 0.4 * sn(vec2(turn * 5.3, run * 2.4), 9.0));
    }
    if (hit.x > 0.99) break;
    if (i < 5) { // the twigs that stand out of it on both sides, long and short, each forked once
      float off = abs(p.x) - w * 0.8;
      float row = (p.y - off * (0.35 + 0.8 * fract(seed * 3.3))) * 15.0;
      float h2 = hash(vec3(floor(row), seed, p.x < 0.0 ? 1.0 : 2.0));
      float long1 = (0.03 + 0.17 * h2 * h2) * (1.0 - 0.14 * float(i));
      if (off > 0.0 && off < long1 && h2 > 0.34 && row > 0.5 && row < len * 15.0) {
        float go = off / long1;
        float bow1 = fract(row) - 0.5 + 0.16 * sin(off * 48.0 + h2 * 20.0) * go;
        float fork = 0.5 * max(go - 0.4, 0.0) * (h2 > 0.67 ? 1.0 : -1.0);
        float thin = 0.0042 * (1.0 - go) + 0.3 * px;
        float twig = smoothstep(thin + px, thin - px * 0.5, min(abs(bow1), abs(bow1 - fork)) / 15.0);
        if (twig > hit.x) hit = vec3(twig, 0.6, 0.5);
      }
    }
    p.y -= len * (0.7 + 0.2 * fract(seed * 7.3));
    float h = hash(vec3(seed, float(i), sign(p.x)));
    float side = p.x < 0.0 ? -1.0 : 1.0;
    seed = fract(seed * 1.7 + 0.31 * side + 0.13);
    p.x = abs(p.x);
    p = spun(0.36 + 0.4 * h + 0.015 * sin(t * 0.31 + seed * 20.0)) * p;
    p.x += 0.09 * sin(p.y * 9.0 / len + seed * 40.0) * len;
    wide *= 0.6;
    len *= 0.76;
  }
  return hit;
}
const vec4 EYES[7] = vec4[7](vec4(0.18, 0.5, 0.05, 0.0), vec4(-0.62, 0.36, 0.034, 2.0), vec4(1.5, 0.6, 0.044, 4.1), vec4(2.5, 0.42, 0.036, 1.0), vec4(-1.7, 0.55, 0.052, 5.2), vec4(-2.7, 0.33, 0.03, 3.3), vec4(0.9, 0.9, 0.04, 2.7));
vec3 canopy(vec3 d, float t, vec3 col) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  if (el < 0.0) return col;
  float az = atan(d.x, d.z);
  float glow = 0.4 + 0.75 * sf(vec2(d.x, d.z) * 1.9 + 3.0, 2.0 + t * 0.01);
  col += vec3(0.34, 0.075, 0.045) * glow * (0.35 + 0.65 * smoothstep(1.3, 0.1, el));
  for (int k = 2; k >= 0; k--) { // the farthest row first
    float fk = float(k);
    float count = 7.0 + 6.0 * fk;
    float u = (az + fk * 0.7) / 6.2832 * count;
    vec3 limb = vec3(0.0, 0.0, 0.5);
    for (int j = 0; j < 2; j++) {
      float cell = floor(u) + (j == 0 ? 0.0 : (fract(u) < 0.5 ? -1.0 : 1.0));
      float id = mod(cell + count, count);
      float h = hash(vec3(id, fk, 3.0));
      float dphi = (u - cell - 0.5 - 0.5 * (h - 0.5)) / count * 6.2832;
      float far = 1.0 + 0.42 * fk;
      vec2 p = vec2(dphi * cos(el) * 0.92, el / 1.5708 * 1.15 - 0.02 + 0.05 * fk) * far;
      p.x += (h - 0.5) * 0.5 * p.y; // it leans
      vec3 one = limbs(p / (1.0 + 0.3 * h), h, t, skyPx * 1.1 * far);
      if (one.x > limb.x) limb = one;
    }
    vec3 dark = mix(vec3(0.06, 0.02, 0.017), vec3(0.165, 0.036, 0.026), fk * 0.5); // (the farther, the nearer to the light behind)
    float plate = smoothstep(0.34, 0.66, limb.z);
    dark *= (0.4 + 1.1 * plate) * (1.15 - 0.45 * limb.y * limb.y);
    dark += vec3(0.3, 0.07, 0.042) * glow * smoothstep(0.62, 1.0, limb.y) * (0.25 + 0.75 * plate) * (0.5 - 0.1 * fk); // and that light comes round the rim of each, and catches on its bark
    col = mix(col, dark, limb.x * (0.985 - 0.06 * fk));
    if (k == 1) for (int i = 0; i < 7; i++) { // between the rows, so that limbs cross them
      vec4 E = EYES[i];
      vec2 q = vec2(turnTo(az, E.x) * cos(el), el - E.y) / E.z;
      if (dot(q, q) > 6.0) continue;
      float life = sin(t * (0.21 + 0.03 * float(i)) + E.w * 2.0);
      float open = smoothstep(-0.1, 0.25, life) * (1.0 - smoothstep(0.93, 1.0, sin(t * 0.9 + E.w * 7.0)));
      float lid = open * 0.62 * (1.0 - q.x * q.x);
      float ball = smoothstep(lid, lid - 0.14, abs(q.y)) * step(abs(q.x), 1.0) * step(0.02, open);
      float r = length(q * vec2(0.9, 1.0));
      vec2 pq = q - vec2(0.16 * sin(t * 0.17 + E.w), 0.0);
      float slot = smoothstep(0.03, -0.03, max(abs(pq.x) - 0.46, abs(pq.y) - 0.13 - 0.03 * cos(pq.x * 6.0)));
      vec3 iris = mix(vec3(1.0, 0.62, 0.24), vec3(0.62, 0.17, 0.07), smoothstep(0.1, 0.85, r)) * (0.8 + 0.4 * sn(vec2(atan(q.y, q.x) * 6.0, r * 2.0), 3.0));
      col = mix(col, iris * (1.0 - 0.96 * slot) + vec3(0.7) * exp(-dot(q - vec2(-0.3, 0.22), q - vec2(-0.3, 0.22)) * 90.0) * open, ball);
      col += vec3(0.5, 0.17, 0.06) * exp(-dot(q, q) * 1.1) * 0.16 * open * (1.0 - ball);
    }
  }
  return col;
}

// The stars themselves drawn in to the black centre: long arcs of their light, wound the way it turns, quicker and closer as they near it.
vec3 infall(vec3 d, float t) {
  vec3 c = normalize(vec3(-0.18, 0.3, 1.0));
  float a = acos(clamp(dot(d, c), -1.0, 1.0));
  vec3 t1 = normalize(cross(c, vec3(0.0, 1.0, 0.0)));
  vec3 t2 = cross(t1, c);
  float phi = atan(dot(d, t2) * 1.7, dot(d, t1)) / 6.2832;
  float k = log(max(a, 0.05));
  vec3 light = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float lanes = 34.0 + 26.0 * fi;
    float s = (phi + k * (0.42 + 0.05 * fi)) * lanes; // across the arcs
    float lane = floor(s);
    float own = hash(vec3(mod(lane, lanes), fi, 4.0));
    float run = k * (2.4 + 1.3 * own) + t * (0.05 + 0.07 * own) + own * 19.0; // along them, inward
    float seg = floor(run);
    float f = fract(run);
    float lit = step(0.62, hash(vec3(mod(lane, lanes), seg, 7.0 + fi)));
    float thin = exp(-pow((fract(s) - 0.5) / (0.1 + 0.05 * own), 2.0));
    float tail = f * f * (1.0 - smoothstep(0.93, 1.0, f));
    light += mix(vec3(1.0, 0.86, 0.78), vec3(1.0, 0.5, 0.42), own * 0.8) * lit * thin * tail * (0.2 + 0.5 * own);
  }
  return light * smoothstep(0.24, 0.6, a) * smoothstep(2.9, 1.2, a) * smoothstep(0.0, 0.14, d.y) * (0.35 + 0.6 * exp(-a * 0.9));
}

// uLattice, THE GLASS ROOF (2026-12-24; no realm is named here: a comment in a shader is shipped, in the demo too): a net of clear panes, joint to joint, roofs the whole land over, and from its joints hang spires of crystal, each a true body of six sides cut to a
// point: singly here, there in clusters like great lamps. All is seen in depth, a ray walked from joint to joint under the roof and then through it, so what is behind is seen through
// what is before and the farthest of it goes into the pale air. Time does not pass there: only the eye moves in it. (Its unit is the way from joint to joint.)
#define LAT_ROOF 3.1
#define LAT_LONG 2.7
#define LAT_AIR 0.052
vec2 latSkew(vec2 p) { return vec2(p.x + p.y * 0.57735, p.y * 1.1547); }
vec2 latPlace(vec2 q) { return vec2(q.x - q.y * 0.5, q.y * 0.86603); }
// how far down the crystal hangs from a joint: nothing in the open places, long in the thick of a cluster
float latLength(vec2 joint) {
  vec2 p = latPlace(joint);
  float mass = smoothstep(0.42, 0.8, vnoise(p * 0.42 + vec2(3.0, 41.0)) * 0.75 + 0.25 * vnoise(p * 1.1 + 17.0));
  float h = hash(vec3(joint, 3.0));
  return LAT_LONG * mass * (0.45 + 0.55 * h * h) * step(0.3, mass) + 1.1 * step(0.94, h) * step(mass, 0.3);
}
// one spire: the ray's way in and out of it (none: x > y), the face it goes in by, the one it comes out by, and how near an edge it goes in
vec2 latSpire(vec3 rd, vec3 top, vec3 ax, float len, float wide, float seed, out vec3 nIn, out vec3 nOut, out float edge) {
  vec3 b1 = normalize(cross(ax, vec3(0.31, 0.2, 0.93)));
  vec3 b2 = cross(ax, b1);
  float tIn = -1e5;
  float tOut = 1e5;
  nIn = nOut = vec3(0.0, -1.0, 0.0);
  for (int k = 0; k < 12; k++) {
    float side = float(k < 6 ? k : k - 6);
    float an = side * 1.0472 + seed * 6.0;
    float own = hash(vec3(side, seed, k < 6 ? 1.0 : 2.0));
    vec3 n = normalize(b1 * cos(an) + b2 * sin(an) + ax * (k < 6 ? 0.05 : 0.26 + 0.24 * own));
    float h = k < 6 ? wide * (0.78 + 0.34 * own) : len * dot(n, ax) - wide * 0.12 * own; // six sides drawn in a little toward the end, and the six of the point
    float dn = dot(rd, n);
    float t = (h + dot(top, n)) / (abs(dn) < 1e-5 ? 1e-5 : dn);
    if (dn < 0.0) { if (t > tIn) { tIn = t; nIn = n; } }
    else if (t < tOut) { tOut = t; nOut = n; }
  }
  edge = 1e5;
  if (tIn < tOut) {
    vec3 p = rd * tIn - top;
    for (int k = 0; k < 12; k++) {
      float side = float(k < 6 ? k : k - 6);
      float an = side * 1.0472 + seed * 6.0;
      float own = hash(vec3(side, seed, k < 6 ? 1.0 : 2.0));
      vec3 n = normalize(b1 * cos(an) + b2 * sin(an) + ax * (k < 6 ? 0.05 : 0.26 + 0.24 * own));
      float h = k < 6 ? wide * (0.78 + 0.34 * own) : len * dot(n, ax) - wide * 0.12 * own;
      if (dot(n, nIn) < 0.9999) edge = min(edge, (h - dot(p, n)) / max(sqrt(1.0 - dot(n, nIn) * dot(n, nIn)), 0.05));
    }
  }
  return vec2(tIn, tOut);
}
vec3 lattice(vec3 d, float t, vec3 col) {
  float low = smoothstep(0.03, 0.12, d.y);
  if (low <= 0.0) return col;
  vec3 m = normalize(uMoonDir);
  vec3 air = col;
  vec3 lit = vec3(0.0);
  float through = 1.0;
  float roof = LAT_ROOF / d.y;
  // under the roof: from joint to joint
  float s = (LAT_ROOF - LAT_LONG) / d.y;
  vec2 q0 = latSkew(vec2(0.37, 0.21)) + 0.5;
  vec2 qd = latSkew(d.xz);
  qd += vec2(lessThan(abs(qd), vec2(1e-4))) * 2e-4;
  vec2 way = sign(qd);
  vec2 cell = floor(q0 + qd * s);
  for (int i = 0; i < 40; i++) {
    if (s > roof || s > 30.0 || through < 0.04) break;
    float len = latLength(cell);
    vec2 foot = latPlace(cell + 0.5 - q0);
    vec2 lay = d.xz / max(length(d.xz), 1e-4);
    if (len > 0.05 && abs(foot.x * lay.y - foot.y * lay.x) < 0.46) {
      for (int k = 0; k < 4; k++) { // the great one, and those that grew beside it
        float fk = float(k);
        vec3 h = vec3(hash(vec3(cell, 11.0 + fk)), hash(vec3(cell, 21.0 + fk)), hash(vec3(cell, 31.0 + fk)));
        if (k > 0 && h.z * len < 0.32) continue;
        float L = k == 0 ? len : len * (0.3 + 0.5 * h.z);
        float wide = (k == 0 ? 0.045 + 0.055 * len : 0.032 + 0.045 * L) * (0.75 + 0.45 * h.y);
        float turn = h.x * 6.2832 + fk * 2.1;
        vec2 aside = vec2(cos(turn), sin(turn));
        vec3 ax = normalize(vec3(aside * (k == 0 ? 0.04 : 0.07 + 0.11 * h.y), -1.0).xzy);
        vec3 top = vec3(foot, LAT_ROOF).xzy + vec3(aside * (k == 0 ? 0.0 : 0.075 + 0.045 * len), 0.0).xzy;
        vec3 nIn;
        vec3 nOut;
        float edge;
        vec2 hit = latSpire(d, top, ax, L, wide, h.x + fk, nIn, nOut, edge);
        hit.y = min(hit.y, roof);
        if (hit.x >= hit.y || hit.x < 0.0) continue;
        float w = skyPx * hit.x;
        float cover = smoothstep(0.0, 3.0 * w, hit.y - hit.x) * min(1.0, wide / (w * 0.7)); // thin as it goes out of it by the side
        vec3 p = d * hit.x - top;
        float v = clamp(dot(p, ax) / L, 0.0, 1.0); // from the joint to the point
        float key = max(dot(nIn, m), 0.0);
        float back = max(dot(-nOut, m), 0.0); // what comes to it through the far side
        float facing = clamp(-dot(d, nIn), 0.0, 1.0);
        float fres = 0.04 + 0.96 * pow(1.0 - facing, 4.0);
        vec3 r = reflect(d, nIn);
        float glint = pow(max(dot(r, m), 0.0), 60.0);
        float thick = 1.0 - exp(-(hit.y - hit.x) / wide * 0.55);
        float inner = 0.5 + 0.5 * dot(nOut, vec3(0.6, 0.35, -0.7)); // the far facets, seen through the near
        float flaw = smoothstep(0.52, 0.62, vnoise(vec2(dot(p, vec3(9.0, 2.0, 5.0)), v * L * 7.0) + h.xy * 30.0)); // a veil or two in the depth of it
        vec3 hue = 0.94 + 0.06 * cos(6.2832 * (h.y + v * 0.35 + vec3(0.0, 0.3, 0.6)));
        vec3 body = vec3(0.17, 0.165, 0.24) + vec3(0.66, 0.67, 0.76) * key + vec3(0.42, 0.41, 0.54) * inner * (0.35 + 0.65 * v) + vec3(0.2, 0.2, 0.26) * flaw * thick;
        body += vec3(0.7, 0.7, 0.84) * (back * 0.55 + 0.55 * pow(max(dot(d, m), 0.0), 5.0) * (0.3 + 0.7 * v)); // and the moon behind it, all through it
        body = body * hue * (0.66 + 0.85 * v * v) * (1.0 - 0.3 * smoothstep(0.55, 0.95, d.y)) + mix(vec3(0.7, 0.68, 0.8), vec3(0.24, 0.22, 0.34), clamp(r.y, 0.0, 1.0)) * fres;
        float ground = 1.0 - smoothstep(0.004 + 0.02 * wide, 0.004 + 0.02 * wide + 1.5 * w, edge); // where two faces meet
        body = mix(body, vec3(0.86, 0.87, 1.0) * (0.5 + 0.5 * v + 0.3 * key), ground * 0.62);
        float a = cover * clamp(0.62 + 0.3 * thick + 0.4 * fres + 0.25 * ground, 0.0, 0.97);
        a *= smoothstep(0.0, 0.16, v + 0.02); // it grows out of the roof as frost does, from nothing
        float seen = exp(-hit.x * LAT_AIR);
        lit += through * (a * mix(air, body, seen) + cover * vec3(1.0, 0.98, 0.95) * glint * 1.1 * seen);
        through *= 1.0 - a;
      }
    }
    vec2 when = (cell + max(way, 0.0) - q0) / qd;
    if (when.x < when.y) { s = when.x; cell.x += way.x; }
    else { s = when.y; cell.y += way.y; }
  }
  // the roof, and another over it: panes that lie each a little out of true, their leads a hairline, their joints alight
  for (int i = 0; i < 2; i++) {
    float far = roof * (i == 0 ? 1.0 : 1.75);
    float seen = exp(-far * LAT_AIR * 1.7) * (i == 0 ? 1.0 : 0.5);
    if (through < 0.04 || seen < 0.02) break;
    vec2 q = q0 + qd * far + (i == 0 ? vec2(0.5) : vec2(0.17, 0.83)); // (a joint is at the middle of a cell of the walk)
    vec2 id = floor(q);
    vec2 f = fract(q);
    float turned = step(1.0, f.x + f.y);
    vec3 e = turned < 0.5 ? vec3(f, 1.0 - f.x - f.y) : vec3(1.0 - f, f.x + f.y - 1.0);
    float edge = min(e.x, min(e.y, e.z));
    float w = skyPx * far / max(d.y, 0.12) * 0.5;
    float h = hash(vec3(id, turned + 6.0 + float(i)));
    vec3 n = normalize(vec3((h - 0.5) * 0.34, -1.0, (hash(vec3(id, turned + 9.0)) - 0.5) * 0.34));
    float fres = pow(1.0 - clamp(-dot(d, n), 0.0, 1.0), 3.0);
    float glow = pow(max(dot(refract(d, n, 0.97), m), 0.0), 14.0); // the moon's light, broken a little differently by each
    float grade = 0.6 + 0.8 * dot(e, vec3(0.6, 0.1, 0.3));
    float pane = (0.035 + 0.1 * h * h + 0.26 * fres * h) * grade * seen;
    lit += through * (pane * vec3(0.78, 0.77, 0.92) + vec3(0.9, 0.9, 1.0) * glow * (0.12 + 0.3 * h) * seen);
    through *= 1.0 - pane;
    float lead = (1.0 - smoothstep(0.006, 0.006 + 1.4 * w, edge)) * min(1.0, 0.012 / w);
    float joint = exp(-(1.0 - max(e.x, max(e.y, e.z))) * 30.0);
    float a = clamp(lead * 0.34 + joint * 0.8, 0.0, 1.0) * seen;
    lit += through * a * mix(vec3(0.6, 0.6, 0.74), vec3(1.0, 0.99, 1.0), joint);
    through *= 1.0 - a;
  }
  return mix(air, lit + col * through, low);
}

// uStaff, THE PIPE (2026-12-24): the end of a pipe, open and black, and the sound that comes out of it made light: five ribbons of five strings each wound out from its lip and over
// the whole sky, the strings swinging in their standing waves, veils of paler light between them, and notes that ride them outward, each flaring in its turn and shaking the strings it
// passes; behind them the gas itself stands in ripples. (r: the plane that a sphere is drawn on with every angle true, so a ribbon keeps its shape from the lip to the far side.)
vec3 staff(vec3 d, float t, vec3 col) {
  vec3 c = normalize(vec3(0.0, 0.52, 1.0));
  vec3 t1 = normalize(cross(vec3(0.0, 1.0, 0.0), c));
  vec3 t2 = cross(c, t1);
  float away = 1.0 + dot(d, c);
  vec2 q = 2.0 * vec2(dot(d, t1), dot(d, t2)) / max(away, 0.02);
  float r = length(q);
  float phi = atan(q.y, q.x);
  float u = log(max(r, 1e-3) / 0.11); // 0 at the lip
  float band = smoothstep(0.02, 0.2, d.y);
  float px = skyPx * (1.0 + r * r * 0.25) / max(r, 0.01); // a pixel, as a share of the way out
  // the gas, standing in ripples about the mouth
  float gas = fbm(q * (1.9 / (1.0 + 0.3 * r)) + vec2(u * 0.6, t * 0.02) + 7.0);
  float wave = sin(u * 15.0 + 4.0 * (gas - 0.5) - t * 0.8);
  float figure = 0.7 + 0.3 * cos(phi * 5.0 - u * 2.2 + 3.0 * gas);
  col += vec3(0.42, 0.44, 0.24) * (0.45 + 0.55 * smoothstep(-0.7, 1.0, wave)) * figure * smoothstep(0.28, 0.75, gas) * exp(-r * 0.3) * 0.62 * step(0.0, u) * band;
  vec3 near = vec3(1.0, 0.93, 0.66);
  vec3 far = vec3(0.72, 0.84, 0.6);
  vec3 tone = mix(near, far, smoothstep(0.5, 3.4, u));
  vec3 light = vec3(0.0);
  float out1 = smoothstep(0.0, 0.5, u);
  for (int i = 0; i < 8; i++) { // five from the lip, and three that part from them further out
    float fi = float(i);
    float begun = i < 5 ? out1 : smoothstep(1.5, 2.5, u);
    if (begun <= 0.0) continue;
    float bend = 0.5 * sin(u * 0.9 + fi * 2.0 + t * 0.05) + 0.14 * sin(u * 2.3 - t * 0.11 + fi); // the ribbon wanders in the air
    float dphi = phi - ((i < 5 ? fi * 1.2566 : fi * 2.0944 + 0.75) + 0.3 * sin(fi * 2.4) + 0.55 * u + bend + 0.4);
    dphi = atan(sin(dphi), cos(dphi));
    float w = dphi * 0.86; // across it
    if (abs(w) > 0.55) continue;
    float twist = 0.62 + 0.38 * sin(u * 1.35 + fi * 1.9 + t * 0.07); // it turns as it goes: now flat to the eye, now nearly on edge
    float stave = w / twist;
    // the notes that ride it
    float U = u * 2.6 - t * 0.16 + fi * 7.3;
    float shake = 0.0;
    for (int k = 0; k < 2; k++) {
      float V = U + 0.5 * float(k);
      float id = floor(V);
      float f = fract(V) - 0.5;
      float h = hash(vec3(id, fi, float(k) + 2.0));
      if (h < 0.35) continue;
      float line = (floor(hash(vec3(id, fi + 4.0, float(k))) * 9.0) - 4.0) * 0.0375;
      float beat = pow(0.5 + 0.5 * sin(t * 1.3 - id * 1.7 + fi * 2.0), 3.0);
      float run = f / 2.6; // along the ribbon, in the same measure as across it
      vec2 q2 = vec2(run, stave - line);
      float dist = length(q2 * vec2(1.0, 1.25));
      float core = 1.0 - smoothstep(0.009, 0.009 + max(2.0 * px / twist, 0.007), dist);
      float ends = 1.0 - smoothstep(0.36, 0.5, abs(f)); // gone before its own stretch of the ribbon is
      float tail = exp(-abs(stave - line) / 0.0065) * exp(run * 15.0) * step(run, 0.0) * 0.55;
      light += (near * (core * (0.75 + 1.5 * beat) + exp(-dist * 34.0) * (0.2 + 0.75 * beat)) + tone * tail * (0.4 + 0.8 * beat)) * ends * begun;
      shake += exp(-run * run * 90.0) * (0.25 + beat) * ends;
    }
    // the strings
    float fade = 1.0 - smoothstep(0.42, 0.55, abs(w));
    for (int k = 0; k < 5; k++) {
      float fk = float(k) - 2.0;
      float swing = (0.0045 + 0.014 * shake) * sin(u * (17.0 + 2.0 * fk) + fk) * cos(t * (3.1 + 0.4 * fk) + fi * 2.0) + 0.012 * sin(u * 3.1 + fk * 0.9 + t * 0.23 + fi);
      float dw = abs(stave - fk * 0.075 - swing);
      float hair = 0.0032;
      float wide = hair + px / twist;
      float core = (1.0 - smoothstep(0.0, wide, dw)) * min(1.0, 1.6 * hair / (px / twist) + 0.25);
      float strength = 0.35 + 0.65 * smoothstep(0.25, 0.75, vnoise(vec2(u * 2.2 - t * 0.12, fk * 3.1 + fi * 11.0))); // it is light, not wire: it comes and goes along itself
      light += tone * (core * 1.15 + exp(-dw / 0.014) * 0.34) * strength * fade * begun;
    }
    // the veil between them, in folds
    float fold = fbm(vec2(u * 3.2 - t * 0.05 + fi * 5.0, stave * 2.2 + 0.35 * sin(u * 4.0 + t * 0.1)));
    float veil = (1.0 - smoothstep(0.12, 0.34, abs(stave))) * smoothstep(0.22, 0.75, fold) / (0.45 + twist);
    light += mix(tone, vec3(0.5, 0.46, 0.3), 0.35) * veil * 0.95 * fade * begun;
  }
  light *= 0.95 + 0.25 * smoothstep(2.0, 4.0, r); // (its far side is as full of it)
  col += light / (1.0 + 0.3 * light) * band; // where two cross they do not burn out
  // the mouth itself: a lip that catches the light, the bore going away behind it ring within ring, and the glow of what is played there
  col += vec3(0.62, 0.6, 0.34) * exp(-max(r - 0.11, 0.0) * 8.0) * 0.42 * step(0.0, u);
  if (r < 0.17) {
    vec2 deep = q / 0.11;
    float inside = 1.0 - smoothstep(1.0 - 1.5 * px, 1.0 + 1.5 * px, r / 0.11);
    vec3 bore = vec3(0.012, 0.014, 0.01);
    for (int k = 1; k < 6; k++) {
      float R = pow(0.76, float(k));
      vec2 off = deep - vec2(0.1, 0.16) * (1.0 - R); // the bore runs a little aslant
      float ring = exp(-pow((length(off) - R) / 0.035, 2.0));
      bore += vec3(0.75, 0.7, 0.4) * ring * pow(0.72, float(k)) * (0.6 + 0.4 * sin(t * 1.3 - float(k) * 1.2)) * (0.6 + 0.4 * dot(normalize(off + 1e-4), vec2(0.4, 0.9)));
    }
    col = mix(col, bore, inside);
    float lip = exp(-pow((r / 0.11 - 1.03) / max(0.07, 1.4 * px), 2.0));
    col += near * lip * (0.55 + 0.4 * dot(normalize(deep), vec2(-0.5, 0.86)));
  }
  return col;
}

// Globes: a congeries of them, one great one with its lesser about it and others strewn round the sky, each a clear sphere with a film on it that runs through the colours of oil, and in each, small and upside
// down, the sky behind it and the lights of the rest.
vec3 orbs(vec3 d, float t, vec3 col) {
  for (int i = 0; i < GLOBES; i++) {
    float fi = float(i);
    float h1 = hash(vec3(fi, 1.3, 7.1));
    vec4 O = globeAt(i, t);
    vec3 c = O.xyz;
    float r = O.w;
    float a = acos(clamp(dot(d, c), -1.0, 1.0));
    col += vec3(0.42, 0.58, 0.66) * exp(-a / (r * 1.3)) * 0.06;
    if (a < r) {
      vec3 t1 = normalize(cross(c, vec3(0.0, 1.0, 0.0)));
      vec3 t2 = cross(t1, c);
      vec2 q = vec2(dot(d, t1), dot(d, t2)) / r;
      float z = sqrt(max(1.0 - dot(q, q), 0.0));
      vec3 n = vec3(q, z);
      float drain = sf(q * vec2(1.3, 2.2) * (1.4 - 0.4 * z) + vec2(h1 * 9.0, t * 0.03), 3.0); // the film runs down it and is thinner at the crown
      float film = 1.7 * drain + 0.9 * (1.0 - z) - 0.55 * q.y + t * 0.02;
      vec3 irid = 0.56 + 0.3 * cos(6.2832 * (film * vec3(1.0, 1.12, 1.27) + h1));
      irid = mix(vec3(dot(irid, vec3(0.33))), irid, 0.62); // pearl, not paint
      float rim = pow(1.0 - z, 1.9);
      vec3 back = normalize(c - (t1 * q.x + t2 * q.y) * (1.2 - 0.4 * z)); // what lies behind it, upside down
      vec3 seen = col * 0.45 + nebula(back, t) * 0.75 + vec3(0.02, 0.035, 0.05);
      float sparks = step(0.9945, hash(floor(back * 60.0))) * z;
      vec3 body = mix(seen + vec3(0.7) * sparks, irid * 0.74, 0.12 + 0.74 * rim);
      body += vec3(0.95, 0.98, 1.0) * (pow(max(dot(n, normalize(vec3(-0.42, 0.6, 0.68))), 0.0), 60.0) * 0.8 + pow(max(dot(n, normalize(vec3(0.5, -0.62, 0.6))), 0.0), 14.0) * 0.16); // two lights on it: a window's, and its image from within
      body += irid * exp(-pow((z - 0.2) / 0.1, 2.0)) * 0.2;
      col = mix(col, body, 1.0 - smoothstep(r * 0.96, r, a));
    }
  }
  return col;
}

// The black centre: a shadow with a ring of white fire at its rim, a disc of it drawn out to a slant and red at its far edge, a halo, and two jets. It sits low over the north.
vec3 hole(vec3 d, float t, vec3 col) {
  vec3 c = normalize(vec3(-0.18, 0.3, 1.0));
  float a = acos(clamp(dot(d, c), -1.0, 1.0));
  if (a > 0.8) return col;
  vec3 t1 = normalize(cross(c, vec3(0.0, 1.0, 0.0)));
  vec3 t2 = cross(t1, c);
  vec2 q = vec2(dot(d, t1), dot(d, t2));
  float rs = 0.085;
  float slant = length(vec2(q.x, q.y * 4.2));
  float turb = 0.7 + 0.6 * fbm(vec2(atan(q.y * 4.2, q.x) * 4.0 + t * 0.5, slant * 70.0));
  float disc = smoothstep(rs * 1.2, rs * 1.6, slant) * (1.0 - smoothstep(rs * 3.0, rs * 4.8, slant)) * (0.55 + 0.9 * smoothstep(-1.0, 1.0, -q.x / max(slant, 0.001))) * turb;
  vec3 heat = mix(vec3(1.0, 0.95, 0.9), vec3(1.0, 0.3, 0.16), smoothstep(rs * 1.5, rs * 4.2, slant));
  float photon = exp(-pow((a - rs * 1.1) / 0.0055, 2.0));
  float arc = exp(-pow((a - rs * 1.45) / 0.02, 2.0)) * smoothstep(-0.2, 0.7, q.y / max(a, 0.001)); // the far side of the disc, bent over the top
  float halo = exp(-a * 4.5);
  float jet = exp(-pow(q.x / 0.014, 2.0)) * exp(-abs(q.y) * 2.4) * step(rs, abs(q.y));
  col += vec3(1.0, 0.36, 0.26) * halo * 0.42 + heat * disc * 1.6 + vec3(1.0, 0.97, 0.95) * (photon * 2.4 + arc * 0.9) + vec3(0.86, 0.88, 1.0) * jet * 0.7;
  return col * smoothstep(rs * 0.96, rs, a);
}
`;
