/**
 * The five afflictions on a body's own surface (2026-12-29, docs/AFFLICTIONS.md §2 "Where it shows"; render/ailShown.ts says how far each has it), and an
 * oil on a blade (§4; render/bladeCoat.ts). One look for him and for them:
 *   it bleeds from wounds that open one after another, soak what is about them and run down it in threads of its own blood; poison breaks out in a sallow sweat, with the veins standing dark; fire chars it in patches whose
 *   rims creep and glow; rime grows over it from what faces the sky and from its edges, in needles, and takes its colour; and in delirium its outline swims.
 * `ailed` lays them on a lit colour, by where a point is on the body at rest, so that none of it runs about as the body moves. Needs, before it:
 * vnoise, hash12, uTime.
 */

import { AIL_COLOUR } from '../../data/afflictions';

const rgb = (hex: string): string => `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(', ')})`;

export const AILED_GLSL = /* glsl */ `
float ailNoise(vec3 p) { // value noise in the body's own space, so that nothing is drawn out along a flank
  float z = floor(p.z), f = fract(p.z);
  f = f * f * (3.0 - 2.0 * f);
  return mix(vnoise(p.xy + z * vec2(37.0, 17.0)), vnoise(p.xy + (z + 1.0) * vec2(37.0, 17.0)), f);
}
float ailCell(vec3 c) { return hash12(c.xy + c.z * vec2(19.7, 7.3)); }
// Where it bleeds at \`q\`, whose surface faces \`face\` on the body at rest, with its gauge at \`a\`: how far it is soaked, how far it stands in blood, and a bead that runs down. One wound to a place of half a metre's breadth at most, each
// with its own hour; from it two threads follow the surface down, whichever way that bulges.
vec3 ailWounds(vec3 q, vec3 face, float a) {
  vec3 p = q * 1.9;
  float wander = ailNoise(vec3(p.x * 2.6, p.y * 1.7, p.z * 2.6)) - 0.5, ragged = ailNoise(p * 7.0) - 0.5;
  float sheer = smoothstep(0.15, 0.45, length(face.xz)); // (nothing runs on what lies flat)
  vec2 along = face.xz / max(length(face.xz), 0.001), across = vec2(-along.y, along.x);
  vec3 cell = floor(p);
  vec2 by = step(0.5, fract(p.xz)) * 2.0 - 1.0;
  vec3 torn = vec3(0.0);
  for (int i = 0; i < 12; i++) { // (the four columns about it; its own storey, and two above, whose blood may have come so far)
    vec3 c = cell + vec3(float(i & 1) * by.x, float(i >> 2), float((i >> 1) & 1) * by.y);
    float own = ailCell(c) * 1.45; // (a third of the places never bleed)
    float open = clamp((a * 1.25 - own * 0.9) / 0.35, 0.0, 1.0);
    if (open <= 0.0) continue;
    vec3 r = vec3(ailCell(c + 31.0), ailCell(c + 57.0), ailCell(c + 83.0));
    vec3 d = p - c - 0.3 - 0.4 * r;
    float side = dot(d.xz, across), near = 1.0 - smoothstep(0.34, 0.52, abs(dot(d.xz, along)));
    if (near < 0.05) continue;
    float cut = length(vec2(side * 0.8 + d.y * (r.x - 0.5), d.y * (1.1 + r.y))) + 0.10 * ragged; // (longer one way than the other, as a claw leaves it)
    float wide = (0.13 + 0.10 * r.z) * open * near;
    torn.x = max(torn.x, 1.0 - smoothstep(wide * 0.8, wide * 1.5 + 0.005, cut));
    torn.y = max(torn.y, 1.0 - smoothstep(wide * 0.42, wide * 0.75 + 0.002, cut));
    float far = (0.55 + 1.15 * r.x) * open * open * sheer; // how far down it has come by now
    float down = -d.y / max(far, 0.01);
    if (down < 0.0 || down > 1.0) continue;
    for (int k = 0; k < 2; k++) {
      float first = float(1 - k), goes = down * (k == 0 ? 1.0 : 1.55 + r.y);
      if (goes > 1.0) continue;
      float off = side + (first - 0.55) * wide * 0.9 + wander * 0.34 * min(1.0, -d.y * 2.0);
      float thick = (0.040 + 0.020 * r.y) * near * (1.0 - 0.55 * goes) + 0.018 * near * smoothstep(0.86, 0.96, goes); // (a drop hangs at its end)
      float here = 1.0 - smoothstep(thick * 0.55, thick, abs(off));
      torn.x = max(torn.x, (1.0 - smoothstep(thick, thick * 2.2, abs(off))) * 0.6 * (1.0 - goes));
      torn.y = max(torn.y, here);
      float bead = fract(-d.y * 1.3 - uTime * (0.16 + 0.1 * r.z) + r.x);
      torn.z = max(torn.z, here * smoothstep(0.90, 0.95, bead) * (1.0 - smoothstep(0.97, 1.0, bead)));
    }
  }
  return torn;
}
// \`a\`: how far it bleeds, is poisoned, burns, is frozen (0..1); \`mad\` how far out of its mind; \`rest\` its place on the body at rest, \`tall\` that body's height; \`gore\` what it bleeds.
vec3 ailed(vec3 col, vec3 lit, vec3 n, vec3 toEye, vec3 rest, float tall, vec4 a, float mad, vec3 gore) {
  vec3 q = rest * 2.4 / sqrt(max(tall, 0.25)); // (a giant's rime is coarser than a rat's, but by less than it is bigger)
  vec3 flat3 = cross(dFdx(rest), dFdy(rest));
  flat3 /= max(length(flat3), 1e-9); // (which way its surface faces at rest: what runs down it follows that)
  float light = clamp(dot(lit, vec3(0.333)), 0.07, 1.25);
  float edge = 1.0 - max(dot(n, toEye), 0.0);
  float lump = ailNoise(q * 1.7) * 0.62 + ailNoise(q * 4.3 + 7.0) * 0.38;
  float veins = 1.0 - abs(ailNoise(q * 3.6 + lump * 1.3 + 3.0) * 2.0 - 1.0);
  if (a.y > 0.004) { // a sallow cast in patches, the veins standing dark in it, and beads of sweat that crawl down
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(col, vec3(luma) * vec3(1.04, 1.06, 0.50) + vec3(0.030, 0.030, 0.0) * light, a.y * (0.22 + 0.58 * smoothstep(0.35, 0.65, lump)));
    col *= 1.0 - 0.7 * a.y * smoothstep(0.88, 0.97, veins);
    vec3 b = q * 13.0 + vec3(0.0, uTime * 0.6, 0.0);
    float own = ailCell(floor(b));
    float drop = step(0.86, own) * (1.0 - smoothstep(0.18, 0.34, length(fract(b) - 0.5)));
    col = mix(col, ${rgb(AIL_COLOUR.poison)} * (0.20 + 1.05 * light) + 0.25 * light * step(0.95, own), drop * a.y * 0.8);
  }
  if (a.x > 0.004) { // blood: wounds open one after another, soak what is about them, and run down in threads of its own blood, wet
    vec3 torn = ailWounds(q, flat3, a.x);
    vec3 cloth = col * mix(vec3(0.22), vec3(0.60), gore / max(max(gore.r, gore.g), max(gore.b, 0.02))) + gore * 0.26 * light; // (of its own blood's hue: not all of them bleed red)
    float wet = pow(edge, 3.0) + 0.55 * torn.z;
    vec3 blood = gore * (0.24 + 0.80 * light) * (0.72 + 0.5 * lump) + vec3(0.44, 0.34, 0.34) * light * wet; // (it shines at its edges, and where a bead of it goes down)
    col = mix(col, cloth, torn.x * 0.92);
    col = mix(col, blood, max(torn.y, torn.z) * 0.94);
  }
  if (a.z > 0.004) { // it chars in patches, as paper does, and in the char it glows as coals do: most along its edge, in grains, never in a line (an outline lit all the way round was lava)
    float fine = ailNoise(q * 19.0 - vec3(0.0, uTime * 0.35, 0.0));
    float patchy = ailNoise(q * 2.6 - vec3(0.0, uTime * 0.07, 0.0)) * 0.52 + ailNoise(q * 7.0 + vec3(5.0, -uTime * 0.11, 5.0)) * 0.30 + ailNoise(q * 19.0) * 0.18;
    float front = 0.82 - 0.38 * a.z;
    float ash = smoothstep(front - 0.10, front + 0.08, patchy);
    float beat = ailNoise(vec3(q.x * 2.2, q.y * 2.2 - uTime * 1.9, q.z * 2.2 + uTime * 0.6));
    float coal = smoothstep(front - 0.02, front + 0.05, patchy) * (1.0 - smoothstep(front + 0.06, front + 0.24, patchy));
    float hot = coal * smoothstep(0.68, 0.98, fine * 0.70 + beat * 0.46);
    col = mix(col, col * vec3(0.70, 0.50, 0.38), a.z * 0.85);
    col *= 1.0 - 0.82 * ash * a.z;
    col += vec3(0.16, 0.024, 0.004) * coal * (0.25 + 0.9 * beat) * a.z;
    col += mix(vec3(0.62, 0.13, 0.015), vec3(1.0, 0.52, 0.15), hot * hot) * hot * a.z * 0.85;
    col += vec3(0.85, 0.26, 0.05) * ash * step(0.93, ailCell(floor(q * 17.0) + floor(uTime * 2.0 + beat * 4.0))) * beat * a.z * 0.9; // (sparks in the char)
    col += vec3(0.62, 0.20, 0.04) * pow(edge, 2.5) * a.z * (0.55 + 0.45 * beat); // (the light of what burns about it)
  }
  if (a.w > 0.004) { // rime: from what faces the sky and from its edges, in grains and needles over a body gone blue with cold
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(col, vec3(luma) * vec3(0.78, 0.98, 1.16) + vec3(0.0, 0.010, 0.022) * light, a.w * 0.72);
    float grain = ailCell(floor(q * 34.0));
    float needle = ailNoise(vec3(q.x * 19.0 + q.y * 7.0, q.y * 5.0 - q.x * 3.0, q.z * 19.0));
    float grows = 0.46 * lump + 0.22 * n.y + 0.30 * edge * edge + 0.20 * needle + 0.08 * grain;
    float creeps = 0.46 * a.w * (1.55 - 0.55 * a.w); // (evenly to the eye, as the blood above)
    float rime = smoothstep(0.88 - creeps, 1.02 - creeps, grows);
    vec3 ice = mix(vec3(0.46, 0.64, 0.78), vec3(0.86, 0.95, 1.0), clamp(needle * 0.9 + grain * 0.35, 0.0, 1.0)) * (0.14 + 0.92 * light);
    col = mix(col, ice, rime * 0.9);
    col += vec3(0.8, 0.93, 1.0) * rime * (0.25 + light) * step(0.985, ailCell(floor(q * 26.0) + floor(uTime * 1.5 + grain * 3.0)));
  }
  if (mad > 0.004) { // the edge of it swims, and its colours lose their places
    float drift = ailNoise(vec3(q.x * 2.1 + uTime * 1.3, q.y * 2.1 - uTime * 1.0, q.z * 2.1));
    vec3 lost = mix(col.gbr, dot(col, vec3(0.3, 0.59, 0.11)) * vec3(1.05, 0.82, 1.5), 0.62); // (only half of the way, or a red scarf would be a lamp)
    col = mix(col, lost, mad * (0.22 + 0.5 * smoothstep(0.34, 0.66, drift)));
    col += ${rgb(AIL_COLOUR.delirium)} * smoothstep(0.25, 0.95, edge) * (0.2 + 0.95 * drift) * mad * 0.9;
  }
  return col;
}
`;

/** On a figure's own material (render/bladeCoat.ts, render/figureAils.ts): the uniforms. */
export const AILED_FIGURE_HEAD = /* glsl */ `
#if defined(FIGURE_STONE) && !defined(BLADE_OIL)
uniform vec4 uAiled; // how far they bleed, are poisoned, burn, are frozen
uniform vec2 uAiledMind; // how far out of their mind; the height of the ground they stand on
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
#else
    has.x = 0.0; // (nor do the things he carries)
#endif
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
