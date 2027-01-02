/**
 * The five afflictions on a body's own surface (2026-12-29, redrawn 2027-01-02: docs/AFFLICTION_LOOKS.md §4; render/ailShown.ts says how far each has it), and an oil on a blade (docs/AFFLICTIONS.md §4; render/bladeCoat.ts). One look for him and for them:
 *   it bleeds from gashes with lips and depth, single or in threes as claws leave them, that run down it in wet threads of its own blood, and pales where there is none; poison climbs it in a dark tree of veins toward the heart, over skin gone sallow;
 *   fire leaves a dark shape of char that cracks, and glows in the cracks; frost lays a crust of needles from the side the cold came from, with clear dark ice in it and the skin blue-grey where it is bare; in delirium its colours are printed out of their
 *   places and bands of light swim over it.
 * `ailed` lays them on a lit colour, by where a point is on the body at rest, so that none of it runs about as the body moves. What lies on the skin has a height and bends its light. Needs, before it: vnoise, hash12, uTime, vWorld, the moon and the
 * lantern (shaders/common.ts).
 */

export const AILED_GLSL = /* glsl */ `
float ailNoise(vec3 p) { // value noise in the body's own space, so that nothing is drawn out along a flank
  float z = floor(p.z), f = fract(p.z);
  f = f * f * (3.0 - 2.0 * f);
  return mix(vnoise(p.xy + z * vec2(37.0, 17.0)), vnoise(p.xy + (z + 1.0) * vec2(37.0, 17.0)), f);
}
float ailCell(vec3 c) { return hash12(c.xy + c.z * vec2(19.7, 7.3)); }
// What the body does by what it has, set before \`ailed\`: its heart's beat (1 as it strikes), which way the cold came from, how far it is charred through and frozen through (one that died of it).
float ailBeat = 0.0;
vec2 ailCold = vec2(0.0);
vec2 ailDead = vec2(0.0);
float ailBare = 1.0; // 0: what one sees here is not skin but what is worn over it
float ailClad = 0.0; // 1: this is one in clothes
vec3 ailSky = vec3(0.0); // (the light that comes from everywhere, about)
// The way the surface faces once what lies on it stands \`h\` metres high.
vec3 ailBent(vec3 n, float h) {
  vec3 sx = dFdx(vWorld), sy = dFdy(vWorld);
  vec3 a = cross(sy, n), b = cross(n, sx);
  float det = dot(sx, a);
  return normalize(max(abs(det), 1e-9) * n - sign(det) * (dFdx(h) * a + dFdy(h) * b));
}
// The light on it once it is bent from \`n\` to \`b\`.
vec3 ailRelit(vec3 lit, vec3 n, vec3 b) {
  vec3 to = uLanternPos - vWorld;
  float d = length(to);
  to /= max(d, 0.001);
  float open = min(1.0, dot(lit, vec3(0.333)) * 6.0); // (none of it in a shadow)
  return max(lit + uLightColor * (max(dot(b, uLightDir), 0.0) - max(dot(n, uLightDir), 0.0)) * open + uLanternColor * lanternFalloff(d) * 0.5 * (max(dot(b, to), 0.0) - max(dot(n, to), 0.0)) * open + ailSky * 0.35 * (b.y - n.y), lit * 0.3);
}
// What wet or ice on it gives back of the moon and the lantern.
vec3 ailGlint(vec3 b, vec3 toEye, float power) {
  vec3 to = uLanternPos - vWorld;
  float d = length(to);
  return uLightColor * pow(max(dot(b, normalize(uLightDir + toEye)), 0.0), power) + uLanternColor * lanternFalloff(d) * 0.7 * pow(max(dot(b, normalize(to / max(d, 0.001) + toEye)), 0.0), power)
    + ailSky * 0.6 * pow(max(dot(b, normalize(vec3(0.0, 1.0, 0.0) + toEye)), 0.0), power);
}
// Where it bleeds at \`q\`, whose surface faces \`face\` on the body at rest, with its gauge at \`a\`: how far it is soaked, how far it stands in blood, how deep in a gash, and a bead that runs down. One wound to a place of half a metre's breadth at most, each
// with its own hour; from it two threads follow the surface down, whichever way that bulges.
vec4 ailWounds(vec3 q, vec3 face, float a) {
  vec3 p = q * 1.9;
  float wander = ailNoise(vec3(p.x * 2.6, p.y * 1.7, p.z * 2.6)) - 0.5, ragged = ailNoise(p * 9.0) - 0.5;
  float sheer = smoothstep(0.15, 0.45, length(face.xz)); // (nothing runs on what lies flat)
  vec2 along = face.xz / max(length(face.xz), 0.001), across = vec2(-along.y, along.x);
  vec3 cell = floor(p);
  vec2 by = step(0.5, fract(p.xz)) * 2.0 - 1.0;
  vec4 torn = vec4(0.0);
  for (int i = 0; i < 12; i++) { // (the four columns about it; its own storey, and two above, whose blood may have come so far)
    vec3 c = cell + vec3(float(i & 1) * by.x, float(i >> 2), float((i >> 1) & 1) * by.y);
    float own = ailCell(c) * 1.45; // (a third of the places never bleed)
    float open = clamp((a * 1.25 - own * 0.9) / 0.35, 0.0, 1.0);
    if (open <= 0.0) continue;
    vec3 r = vec3(ailCell(c + 31.0), ailCell(c + 57.0), ailCell(c + 83.0));
    vec3 d = p - c - 0.3 - 0.4 * r;
    float side = dot(d.xz, across), near = 1.0 - smoothstep(0.34, 0.52, abs(dot(d.xz, along)));
    if (near < 0.05) continue;
    float turn = 0.5 + 2.1 * r.x; // it lies aslant
    vec2 cut = vec2(side * cos(turn) + d.y * sin(turn), d.y * cos(turn) - side * sin(turn));
    float wide = (0.16 + 0.08 * r.z) * open * near;
    float between = 0.115;
    float third = r.z > 0.42 ? clamp(floor(cut.y / between + 0.5), -1.0, 1.0) : 0.0; // claws leave three, a blade one
    float gash = length(vec2(cut.x * 0.55 + 0.02 * third, (cut.y - third * between) * 2.9)) * (1.0 + 0.2 * abs(third)) + 0.05 * ragged;
    torn.x = max(torn.x, 1.0 - smoothstep(wide * 0.9, wide * 2.0 + 0.005, length(cut * vec2(0.6, 1.0)) + 0.14 * ragged));
    torn.y = max(torn.y, 1.0 - smoothstep(wide * 0.62, wide * 0.90 + 0.002, gash));
    torn.z = max(torn.z, (1.0 - smoothstep(wide * 0.28, wide * 0.52 + 0.002, gash)) * open);
    float far = (0.55 + 1.15 * r.x) * open * open * sheer; // how far down it has come by now
    float down = -d.y / max(far, 0.01);
    if (down < 0.0 || down > 1.0) continue;
    for (int k = 0; k < 2; k++) {
      float first = float(1 - k), goes = down * (k == 0 ? 1.0 : 1.55 + r.y);
      if (goes > 1.0) continue;
      float off = side + (first - 0.55) * wide * 1.3 + wander * 0.34 * min(1.0, -d.y * 2.0);
      float thick = (0.042 + 0.022 * r.y) * near * (1.0 - 0.55 * goes) + 0.020 * near * smoothstep(0.86, 0.96, goes); // (a drop hangs at its end)
      float here = 1.0 - smoothstep(thick * 0.55, thick, abs(off));
      torn.x = max(torn.x, (1.0 - smoothstep(thick, thick * 2.2, abs(off))) * 0.6 * (1.0 - goes));
      torn.y = max(torn.y, here);
      float bead = fract(-d.y * 1.3 - uTime * (0.16 + 0.1 * r.z) + r.x);
      torn.w = max(torn.w, here * smoothstep(0.86, 0.95, bead) * (1.0 - smoothstep(0.97, 1.0, bead)));
    }
  }
  return torn;
}
// \`a\`: how far it bleeds, is poisoned, burns, is frozen (0..1); \`mad\` how far out of its mind; \`rest\` its place on the body at rest, \`tall\` that body's height; \`gore\` what it bleeds.
vec3 ailed(vec3 col, vec3 lit, vec3 n, vec3 toEye, vec3 rest, float tall, vec4 a, float mad, vec3 gore) {
  float big = sqrt(max(tall, 0.25));
  vec3 q = rest * 2.4 / big; // (a giant's rime is coarser than a rat's, but by less than it is bigger)
  float deep1 = big * 0.75; // and stands so much higher
  vec3 flat3 = cross(dFdx(rest), dFdy(rest));
  flat3 /= max(length(flat3), 1e-9); // (which way its surface faces at rest: what runs down it follows that)
  float light = clamp(dot(lit, vec3(0.333)), 0.06, 1.25);
  ailSky = min(lit, vec3(0.16));
  float edge = 1.0 - max(dot(n, toEye), 0.0);
  float lump = ailNoise(q * 1.7) * 0.62 + ailNoise(q * 4.3 + 7.0) * 0.38;
  float heart = clamp(length(rest / max(tall, 0.1) - vec3(0.0, 0.70, 0.0)) * 1.55, 0.0, 1.0); // how far from its heart
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  if (a.y > 0.004) { // poison: sallow and mottled, and a dark tree of veins that climbs from the ends of the limbs to the heart, each with its bruise
    float patchy = smoothstep(0.32, 0.66, lump);
    vec3 sick = luma * mix(vec3(1.06, 0.98, 0.40), vec3(1.72, 1.58, 0.74), patchy) + mix(vec3(0.030, 0.027, 0.002), vec3(0.135, 0.122, 0.040), patchy) * light; // (its blood has left it: the veins stand out of a pale skin)
    col = mix(col, sick, a.y * mix(0.42, 0.86, ailBare));
    if (ailBare < 0.99) { // he sweats it through what he wears: from the collar down in runs, farther down his breast and his spine than his sides
      float runs = 0.62 * ailNoise(vec3(rest.x * 21.0, rest.y * 4.2, rest.z * 21.0)) + 0.38 * ailNoise(vec3(rest.x * 47.0, rest.y * 8.0, rest.z * 47.0) + 5.0);
      float down = (1.50 - rest.y) * mix(1.25, 2.1, smoothstep(0.06, 0.20, abs(rest.x)));
      float soaked = smoothstep(0.0, 0.30, 0.95 * runs - down + 0.95 * a.y - 0.42) * (1.0 - ailBare) * step(0.0, 1.62 - rest.y);
      col = mix(col, col * vec3(0.50, 0.50, 0.34) + vec3(0.030, 0.030, 0.004) * light, soaked * 0.9);
    }
    vec3 w = q + 0.30 * vec3(ailNoise(q * 2.3 + 11.0), 0.0, ailNoise(q * 2.3 + 23.0));
    float trunk = 1.0 - abs(ailNoise(vec3(w.x * 2.5, w.y * 1.25, w.z * 2.5)) * 2.0 - 1.0), twig = 1.0 - abs(ailNoise(vec3(w.x * 6.4, w.y * 3.6, w.z * 6.4) + 3.0) * 2.0 - 1.0);
    float come = smoothstep(0.0, 0.30, a.y * 1.35 - (1.0 - heart) * 0.95) * ailBare; // (the far ends first)
    float vein = max(smoothstep(0.86, 0.95, trunk), smoothstep(0.88, 0.96, twig) * smoothstep(0.42, 0.72, trunk)) * come;
    float bruise = smoothstep(0.55, 0.92, trunk) * come;
    col = mix(col, vec3(0.27, 0.27, 0.13) * (0.12 + light), bruise * 0.62);
    vec3 b = ailBent(n, vein * 0.010 * deep1);
    col = mix(col, vec3(0.036, 0.046, 0.022) * (0.25 + light) + ailGlint(b, toEye, 18.0) * 0.22, vein * 0.92);
    vec3 sweat = ailBent(n, ailNoise(q * 15.0 + vec3(0.0, uTime * 0.5, 0.0)) * 0.012 * deep1);
    col += ailGlint(sweat, toEye, 26.0) * vec3(1.0, 0.97, 0.78) * 0.55 * a.y * mix(0.35, 1.0, ailBare); // (it is wet with it)
  }
  if (a.x > 0.004) { // blood: gashes open one after another, soak what is about them and run down it, wet; the rest of it pales
    vec4 torn = ailWounds(q, flat3, a.x);
    col = mix(col, dot(col, vec3(0.3, 0.5, 0.2)) * vec3(1.16, 1.03, 0.90) + vec3(0.022, 0.019, 0.016) * light, a.x * 0.5 * (1.0 - torn.x));
    vec3 cloth = col * mix(vec3(0.20), vec3(0.50), gore / max(max(gore.r, gore.g), max(gore.b, 0.02))) + gore * 0.42 * light; // (of its own blood's hue: not all of them bleed red)
    vec3 b = ailBent(n, (torn.y * 0.016 - torn.z * 0.020) * deep1);
    vec3 on = ailRelit(lit, n, b);
    float l = clamp(dot(on, vec3(0.333)), 0.06, 1.3);
    float fresh = clamp(torn.z * 0.5 + torn.w + ailBeat * 0.45, 0.0, 1.0);
    vec3 blood = gore * (0.48 + 1.45 * l) * (1.0 + 0.9 * fresh) * (0.72 + 0.5 * lump);
    col = mix(col, cloth, torn.x * 0.94);
    col = mix(col, blood, torn.y * 0.96);
    col = mix(col, gore * (0.16 + 0.36 * l), smoothstep(0.55, 1.0, torn.z)); // (down in it, dark)
    col += (ailGlint(b, toEye, 34.0) * (0.95 + 0.6 * ailBeat) + gore * 0.5 * l * torn.w) * max(torn.y, torn.w) * (1.0 - 0.6 * torn.z);
  }
  float burnt = max(a.z, ailDead.x);
  if (burnt > 0.004) { // it chars in patches, as paper does, until all of it is a dark shape that has cracked; in the cracks it glows as coals do, never all of them, and along the edge of what is charring
    float patchy = ailNoise(q * 2.2 - vec3(0.0, uTime * 0.05 * a.z, 0.0)) * 0.55 + ailNoise(q * 6.5 + 5.0) * 0.28 + ailNoise(q * 19.0) * 0.17;
    float front = 0.90 - 0.72 * burnt;
    float scorched = smoothstep(front - 0.20, front - 0.02, patchy), ash = smoothstep(front - 0.03, front + 0.05, patchy);
    vec3 cw = q * 5.2 + 0.5 * vec3(ailNoise(q * 3.0), ailNoise(q * 3.0 + 9.0), ailNoise(q * 3.0 + 17.0));
    float crack = 1.0 - abs(ailNoise(cw) * 2.0 - 1.0);
    float split = smoothstep(0.87, 0.97, crack) * ash;
    float draught = ailNoise(vec3(q.x * 1.6, q.y * 1.3 - uTime * 0.85, q.z * 1.6 + uTime * 0.3)); // (the air that goes up it wakes them)
    float coals = mix(a.z, sqrt(a.z), ailDead.x); // (in one who lies burnt they outlast the fire)
    float hot = split * smoothstep(0.50, 0.80, draught) * coals;
    float line = smoothstep(front - 0.05, front, patchy) * (1.0 - smoothstep(front, front + 0.05, patchy)) * smoothstep(0.35, 0.65, draught) * min(1.0, a.z * 2.0) * (1.0 - 0.6 * a.z);
    col = mix(col, col * vec3(0.62, 0.42, 0.28) + vec3(0.030, 0.014, 0.004) * light, scorched * 0.9);
    vec3 b = ailBent(n, (ailNoise(q * 11.0) * 0.5 - split) * 0.016 * deep1);
    float l = clamp(dot(ailRelit(lit, n, b), vec3(0.333)), 0.05, 1.2);
    col = mix(col, vec3(0.088, 0.072, 0.062) * (0.10 + l) + ailGlint(b, toEye, 14.0) * 0.10, ash * 0.95);
    col = mix(col, vec3(0.34, 0.32, 0.30) * (0.1 + l), ash * smoothstep(0.62, 0.86, ailNoise(q * 8.0 + 31.0)) * smoothstep(0.1, 0.8, n.y) * 0.55); // (ash lies on what faces up)
    col += mix(vec3(0.50, 0.060, 0.006), vec3(1.0, 0.50, 0.13), smoothstep(0.25, 0.9, hot)) * hot * 1.15;
    col += vec3(0.85, 0.24, 0.03) * line * 0.8;
    col += vec3(0.60, 0.20, 0.045) * pow(edge, 2.2) * a.z * (0.35 + 0.65 * draught); // (the light of what burns about it)
  }
  float iced = max(a.w, ailDead.y);
  if (iced > 0.004) { // rime: a crust of needles from the side the cold came from and from what faces the sky, clear dark ice in it, and where it is bare the skin gone blue-grey, darkest at the ends
    luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(col, mix(vec3(luma) * vec3(0.86, 0.96, 1.10) + vec3(0.006, 0.012, 0.022) * light, vec3(luma) * vec3(0.44, 0.52, 0.66), smoothstep(0.55, 1.0, heart) * 0.7), iced * 0.82);
    float fine = length(fwidth(q)); // (what is finer than a pixel is not drawn: it would be noise)
    float needle = mix(0.5, ailNoise(vec3(q.x * 21.0 + q.y * 8.0, q.y * 5.0 - q.x * 3.0, q.z * 21.0)), 1.0 - smoothstep(0.30, 0.95, fine * 21.0));
    float fern = mix(0.5, 1.0 - abs(ailNoise(vec3(q.x * 9.0 - q.y * 5.0, q.y * 7.0 + q.z * 4.0, q.z * 9.0)) * 2.0 - 1.0), 1.0 - smoothstep(0.45, 1.3, fine * 9.0));
    float grows = 0.44 * lump + 0.20 * n.y + 0.22 * dot(n.xz, ailCold) + 0.16 * edge * edge + 0.14 * needle + 0.16 * fern + 0.10 * heart;
    float creeps = 0.56 * iced * (1.45 - 0.45 * iced); // (evenly to the eye, as the blood above)
    if (ailClad > 0.5) { // on one in clothes it is driven into the cloth from one side and lies on what faces up, and the wool between stays dark: hat, shoulders and arms are still to be told from one another
      grows = mix(0.33 * lump + 0.34 * n.y + 0.30 * dot(n.xz, ailCold) + 0.08 * edge * edge + 0.10 * needle + 0.14 * fern, grows, ailBare * 0.7);
      creeps *= 0.96;
    }
    float rime = smoothstep(0.90 + 0.05 * ailClad - creeps, 1.00 - creeps, grows);
    float clear1 = smoothstep(0.58, 0.68, ailNoise(q * 2.9 + 41.0)) * smoothstep(0.35, 0.75, iced) * (1.0 - ailClad * (1.0 - ailBare)); // where it has run and set clear
    float seam = 0.4 * smoothstep(0.95, 0.99, 1.0 - abs(ailNoise(q * 4.6 + 13.0) * 2.0 - 1.0)) * clear1;
    vec3 b = ailBent(n, (rime * (0.4 + 0.6 * needle + 0.5 * fern) * (1.0 - clear1) + clear1 * 0.5 * lump) * 0.022 * deep1);
    vec3 on = ailRelit(lit, n, b);
    vec3 crust = mix(vec3(0.44, 0.56, 0.66), vec3(0.87, 0.92, 0.95), clamp(0.18 + 0.38 * ailClad + 0.62 * needle + 0.45 * fern * fern - 0.25 * (1.0 - lump), 0.0, 1.0)) * (on * 0.95 + 0.055 + 0.03 * ailClad);
    vec3 glass = mix(col * 0.55, vec3(0.26, 0.36, 0.48) * (0.18 + light), 0.6) + vec3(0.62, 0.74, 0.82) * seam * (0.1 + light) * 0.6;
    crust *= mix(1.0, mix(0.58, 1.06, smoothstep(0.0, 0.34, grows + creeps - 0.95)), ailClad); // (thin where it ends, and a thick white crust where the wind drove it)
    col = mix(col, mix(crust, glass, clear1), max(rime, clear1 * 0.9) * 0.94);
    col += ailGlint(b, toEye, mix(20.0, 70.0, clear1)) * vec3(0.90, 0.97, 1.0) * (0.10 * rime + 1.5 * clear1);
    col += vec3(0.75, 0.88, 0.95) * rime * (0.15 + light) * (1.0 - smoothstep(0.5, 1.4, fine * 26.0)) * step(0.988, ailCell(floor(q * 26.0) + floor(uTime * 1.3 + needle * 3.0)));
    col = min(col, mix(vec3(9.0), vec3(0.93, 0.95, 0.96), iced)); // (never the white of paper)
  }
  if (mad > 0.004) { // its colours are printed out of their places, and bands of light swim over it, as on marbled paper
    float k = 1.3 * mad, r1 = clamp(dFdx(col.r) * k, -0.10, 0.10), b1 = clamp(dFdx(col.b) * k, -0.07, 0.07);
    col = max(vec3(col.r + r1, col.g, col.b - b1), 0.0);
    vec3 m = q * 1.25 + vec3(0.0, -uTime * 0.16, 0.0);
    float swim = ailNoise(m + 1.4 * vec3(ailNoise(m * 1.3 + uTime * 0.23), ailNoise(m * 1.1 + 5.0), ailNoise(m * 1.2 + 9.0 - uTime * 0.19)));
    float ring = fract(swim * 5.0 - uTime * 0.10);
    float warm = smoothstep(0.0, 0.16, ring) * (1.0 - smoothstep(0.22, 0.46, ring)), cold = smoothstep(0.50, 0.66, ring) * (1.0 - smoothstep(0.72, 0.96, ring));
    float l = dot(col, vec3(0.3, 0.59, 0.11)) * 1.2 + 0.05 * light;
    col = mix(col, l * vec3(1.9, 0.98, 0.50) + vec3(0.050, 0.022, 0.006) * light, warm * mad * 0.72);
    col = mix(col, l * vec3(0.40, 0.92, 1.34) + vec3(0.004, 0.022, 0.034) * light, cold * mad * 0.72);
    col *= 1.0 - 0.45 * mad * smoothstep(0.76, 0.94, rest.y / max(tall, 0.1)); // (something keeps the light from its head)
  }
  return col;
}
`;

/** On a figure's own material (render/bladeCoat.ts, render/figureAils.ts): the uniforms. */
export const AILED_FIGURE_HEAD = /* glsl */ `
#if defined(FIGURE_STONE) && !defined(BLADE_OIL)
uniform vec4 uAiled; // how far they bleed, are poisoned, burn, are frozen
uniform vec4 uAiledMind; // how far out of their mind; the height of the ground they stand on; the beat of their heart; which way the cold came from (radians)
#endif
#ifdef BLADE_OIL
varying vec3 vBlade; // where on the weapon: how far along the steel (0 where it begins, 1 at the point), and in metres along it and across it
uniform vec4 uOil; // the oil's colour, and how much of it is left
uniform vec4 uOilOn; // how far along it the cloth has come, how much of its colour lies on it, how far it darkens the steel, how much light it has of its own (and 2 more where it stands as rime)
#endif
`;

/** After the lit colour is made. */
export const AILED_FIGURE_FRAG = /* glsl */ `
#if defined(FIGURE_STONE) && !defined(BLADE_OIL)
  if (uAiled.x + uAiled.y + uAiled.z + uAiled.w + uAiledMind.x > 0.004) {
#ifdef FITTED_FIGURE
    vec3 ailAt = vBind;
#else
    vec3 ailAt = vec3(vUv.x, vWorld.y - uAiledMind.y, vUv.y);
#endif
    vec4 has = uAiled;
#ifdef FITTED_FIGURE
    has.x *= 1.0 - smoothstep(1.60, 1.66, ailAt.y); // (he bleeds under his hat, not out of it)
    ailBare = max(smoothstep(1.43, 1.47, ailAt.y) * (1.0 - smoothstep(1.60, 1.64, ailAt.y)) * step(-0.03, ailAt.z), 1.0 - smoothstep(0.075, 0.095, length(vec3(abs(ailAt.x) - 0.18, ailAt.y - 0.83, ailAt.z))));
#else
    has.x = 0.0; // (nor do the things he carries)
    ailBare = 0.0;
#endif
    ailClad = 1.0;
    ailBeat = uAiledMind.z;
    ailCold = vec2(sin(uAiledMind.w), cos(uAiledMind.w));
    col = ailed(col, lit, fn, toEye, ailAt, 1.8, has, uAiledMind.x, vec3(0.40, 0.022, 0.022));
  }
#endif
#ifdef BLADE_OIL
  if (uOil.a > 0.004 && vSplat > 0.5) {
    float along = vBlade.x;
    float rime = step(1.5, uOilOn.w);
    float ran = step(0.0, along) * (1.0 - smoothstep(uOilOn.x - 0.03, uOilOn.x + 0.01, along)); // as far as the cloth has laid it
    // It lies as oil does on steel: a thin stain everywhere, through which the metal and what it mirrors are seen, and on it runs that creep to the point and beads that stand in them.
    float near = 1.0 - smoothstep(0.5, 1.4, fwidth(vBlade.z) * 105.0 + fwidth(vBlade.y) * 30.0); // (from afar all of it is one colour: nothing finer than a texel, which would only flicker)
    float runs = mix(0.5, vnoise(vec2(vBlade.y * 8.0 - uTime * 0.11, vBlade.z * 105.0)), 0.25 + 0.75 * near);
    float beads = mix(0.5, vnoise(vec2(vBlade.y * 46.0 - uTime * 0.2, vBlade.z * 125.0 + 5.0)), near);
    float left = uOil.a * 1.05;
    float lies = ran * smoothstep(0.86 - left, 1.10 - left, 0.55 * runs + 0.45 * beads + 0.12); // it thins into streaks as it wears off
    float deep = lies * smoothstep(0.44, 0.68, 0.6 * runs + 0.4 * beads + 0.07 * uOil.a); // where it stands thick
    float light = clamp(dot(lit, vec3(0.333)), 0.10, 1.2);
    float steel = dot(col, vec3(0.333));
    vec3 stain = mix(vec3(steel), col, 0.3) * (0.70 + 0.68 * uOil.rgb) * (1.0 - uOilOn.z * 0.4); // the steel, seen through it
    vec3 pool = uOil.rgb * uOil.rgb * (0.16 + 0.78 * light) + uOil.rgb * steel * 0.35 * (1.0 - uOilOn.z); // and the oil's own depth
    vec3 wet = mix(stain, pool, deep * uOilOn.y);
    float lip = deep * (1.0 - deep) * 4.0; // the edge of a run catches the light
    wet += (vec3(0.55) + 0.45 * uOil.rgb) * lip * lip * light * 0.42;
    float own = (uOilOn.w - 2.0 * rime) * (0.74 + 0.26 * sin(uTime * 3.1 + along * 9.0)); // its own light, where it stands thick: palest in the thickest of it
    wet += (uOil.rgb + 0.35 * smoothstep(0.7, 1.0, deep) * uOilOn.w) * own * (0.06 + deep);
    float needle = abs(fract(vBlade.y * 42.0 + vBlade.z * 85.0) - 0.5) * 2.0;
    float grown = rime * smoothstep(0.50, 0.66, 0.5 * runs + 0.3 * beads + 0.32 * needle); // rime grows on it in needles, with the cold steel between
    wet = mix(wet, vec3(0.80, 0.92, 1.0) * (0.20 + 0.82 * light) * (0.70 + 0.42 * needle), grown);
    col = mix(col, wet, lies);
  }
#endif
`;
