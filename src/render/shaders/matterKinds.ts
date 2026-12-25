/**
 * The fourteen matters as they are drawn (docs/FX_FIDELITY.md, "The matters"; data/matterKinds.ts): each a pattern of its own in three
 * places: as a wall that stands up (`matterWall`), as what runs out flat over the ground (`matterFlat`), and as the strip a limb or a shot
 * leaves in the air (`matterStrip`). Each gives how much of it is there (0..1, for the picture's own dither), how bright it is between its two
 * colours, and how much it burns of itself. They are told by their shapes, not their colours: strands, billows, jets, tongues, spikes,
 * strings, lobes, grains, streaks, signs, rays, lids, smoke, ribs.
 */

import { MATTERS } from '../../data/matterKinds';

const DEFS = MATTERS.map((m, i) => `#define M_${m.toUpperCase()} ${i}`).join('\n');

export const MATTER_KINDS_GLSL = /* glsl */ `
${DEFS}
float ridgeOf(float n) { return 1.0 - abs(2.0 * n - 1.0); }
/** Soft cloud: three sizes of billow. */
float cloudOf(vec2 p) { return 0.52 * vnoise(p) + 0.3 * vnoise(p * 2.3 + 4.1) + 0.18 * vnoise(p * 5.3 + 9.7); }
/** Grains in a field of cells, each its own size and place: how much of one is here, those past \`few\` left out. */
float grainOf(vec2 p, float few, float wide) {
  vec2 i = floor(p);
  vec2 f = fract(p) - 0.5;
  float h = hash12(i);
  vec2 off = (vec2(hash12(i + 3.7), hash12(i + 9.1)) - 0.5) * 0.55;
  return step(few, h) * (1.0 - smoothstep(wide * 0.6, wide, length(f - off)));
}
/** One sign of a writing nobody reads, in a cell (0..1 each way): strokes on a lattice of four by five, the same each time for the same \`id\`. */
float signOf(vec2 q, vec2 id) {
  if (q.x < 0.1 || q.x > 0.9 || q.y < 0.08 || q.y > 0.92) return 0.0;
  vec2 g = vec2((q.x - 0.1) / 0.8 * 3.0, (q.y - 0.08) / 0.84 * 4.0);
  vec2 c = floor(g);
  vec2 f = fract(g);
  float a = step(0.5, hash12(id * 7.3 + c + 0.5)) * step(abs(f.y - 0.5), 0.2); // a stroke across
  float b = step(0.46, hash12(id * 3.1 + c * 1.7 + 11.0)) * step(abs(f.x - 0.5), 0.22); // a stroke up
  float d = step(0.8, hash12(id + c * 2.9 + 23.0)) * step(abs(f.x - f.y), 0.24); // and a slant
  return max(max(a, b), d);
}
/** A lid open in a cell (-1..1 each way): x its rim and lashes, y the ball in it, z the slit in that. */
vec3 lidOf(vec2 q, float open) {
  float arch = (1.0 - q.x * q.x) * 0.62 * open;
  float d = abs(q.y) - arch;
  float inside = 1.0 - smoothstep(-0.06, 0.0, d);
  float rim = (1.0 - smoothstep(0.05, 0.16, abs(d))) * step(abs(q.x), 1.0);
  float ball = 1.0 - smoothstep(0.4, 0.48, length(vec2(q.x, q.y * 0.9)));
  float slit = 1.0 - smoothstep(0.06, 0.13, abs(q.x));
  return vec3(rim, inside * (0.55 + 0.45 * ball), inside * ball * slit);
}

/** A wall of it: \`x\` metres round it, \`y\` metres up it, \`v\` how far up (0..1), \`t\` its age, \`fing\` how far its top runs up in fingers. */
vec3 matterWall(int kind, float x, float y, float v, float t, float fing, float seed) {
  float there = 0.0;
  float bright = 0.0;
  float hot = 0.0;
  float texel = fwidth(x); // how much of it one texel of the picture takes in (here, outside any branch)
  if (kind == M_WATER) { // strands drawn upward, a top that runs up in fingers and lets go of drops, holes where it wears through
    float finger = 0.55 * vnoise(vec2(x * 1.7, t * 1.5)) + 0.45 * vnoise(vec2(x * 4.6 + 9.0, t * 2.2));
    float top = 1.0 - fing * (0.95 * (1.0 - finger) + 0.1) * (0.55 + 0.65 * t);
    float strand = 0.55 * vnoise(vec2(x * 3.4, y * 0.55 - t * 2.4)) + 0.45 * vnoise(vec2(x * 8.0 + 3.0, y * 1.1 - t * 3.6));
    float worn = 0.1 + 0.3 * v * v + 0.85 * pow(t, 1.7);
    float body = smoothstep(worn - 0.04, worn + 0.06, strand) * (1.0 - smoothstep(top - 0.03, top + 0.03, v));
    float drops = smoothstep(0.7, 0.8, vnoise(vec2(x * 6.0, y * 4.6 - t * 7.0))) * step(top, v) * (1.0 - t);
    there = max(body, drops);
    bright = smoothstep(top - 0.26, top - 0.06, v);
    bright = max(bright, smoothstep(0.56, 0.72, strand) * (0.45 + 0.55 * v));
    bright = max(bright, 1.0 - smoothstep(worn + 0.02, worn + 0.11, strand));
    bright = max(bright, 0.85 * (1.0 - smoothstep(0.02, 0.12, v)));
    bright = max(bright, drops);
  } else if (kind == M_DUST) { // billows: round heads over round heads, lit on their crowns, coming apart into puffs (half of a cloud is a screen before the eye)
    float n = cloudOf(vec2(x * 1.15, y * 1.3 - t * 0.9));
    float puff = 0.6 * vnoise(vec2(x * 3.6 + 2.0, y * 3.9 - t * 2.4)) + 0.4 * vnoise(vec2(x * 8.2, y * 8.6 - t * 4.4));
    float head = 1.0 - fing * 1.35 * (1.0 - 0.6 * vnoise(vec2(x * 1.3 + 2.0, t * 0.8)) - 0.4 * vnoise(vec2(x * 3.6 + 7.0, t * 1.4)));
    float dens = min(head - v + 0.5 * (n - 0.5), 1.5 * (n - 0.16 - 0.55 * t)) - 0.5 * puff * (0.35 + 0.65 * max(v, t));
    there = smoothstep(0.0, 0.05, dens);
    bright = clamp(0.4 * smoothstep(0.38, 0.66, n) + 0.36 * smoothstep(0.35, 0.7, puff) + 0.2 * v - 0.12, 0.0, 1.0);
    float grit = grainOf(vec2(x * 7.0, y * 7.0 - t * 5.0), 0.86, 0.34) * (1.0 - t) * step(v, head);
    there = max(there, grit);
    bright = mix(bright, 0.1, grit);
  } else if (kind == M_EARTH) { // jets: thick at the foot, coming apart into clods as they go up
    float jet = 0.6 * vnoise(vec2(x * 2.6, 0.5)) + 0.4 * vnoise(vec2(x * 6.3 + 5.0, 1.5));
    float top = mix(1.0, smoothstep(0.25, 0.75, jet), fing);
    float clod = 0.6 * vnoise(vec2(x * 5.5 + jet * 2.0, y * 4.2 - t * 6.0)) + 0.4 * vnoise(vec2(x * 11.0, y * 9.0 - t * 9.0));
    float worn = 0.08 + 0.42 * v + 0.6 * t * t;
    there = smoothstep(worn - 0.03, worn + 0.04, clod) * step(v, top);
    bright = smoothstep(worn + 0.2, worn + 0.4, clod) * 0.7 + 0.25 * step(0.8, hash12(floor(vec2(x * 9.0, y * 9.0 - t * 14.0))));
  } else if (kind == M_FLAME) { // tongues that climb: white where they are rooted, torn off at their tips
    float n = 0.62 * vnoise(vec2(x * 2.7 + 0.6 * vnoise(vec2(y * 2.0, t * 4.0)), y * 1.5 - t * 5.5)) + 0.38 * vnoise(vec2(x * 6.2 + 7.0, y * 3.2 - t * 9.0));
    float edge = n - (0.12 + v * (0.62 + 0.35 * fing * vnoise(vec2(x * 1.6, 3.0))) + t * 0.62 - 0.22);
    there = smoothstep(0.0, 0.07, edge);
    float heat = clamp(edge * 2.4 + 0.25 * (1.0 - v) - 0.4 * t, 0.0, 1.0);
    bright = heat;
    hot = smoothstep(0.55, 1.0, heat);
  } else if (kind == M_FROST) { // spikes, two rows of them, a lit face and a dark one to each; they craze and drop
    vec2 best = vec2(0.0);
    for (int k = 0; k < 2; k++) {
      float w = k == 0 ? 2.3 : 4.1;
      float c = x * w + float(k) * 0.37;
      float id = floor(c);
      float f = fract(c) - 0.5 + (hash12(vec2(id, 3.0)) - 0.5) * 0.35 * v; // (each leans its own way)
      float h = (k == 0 ? 1.0 : 0.62) * mix(1.0, 0.35 + 0.65 * hash12(vec2(id, 7.0 + float(k))), fing);
      float half_ = 0.5 * (1.0 - v / max(h, 0.01));
      if (abs(f) < half_) {
        float face = f < half_ * 0.25 ? 0.25 : 0.72;
        float edge = 1.0 - smoothstep(0.0, 0.09, half_ - abs(f));
        best = vec2(1.0, max(face, max(edge, 1.0 - smoothstep(0.0, 0.05, abs(f - half_ * 0.25)))));
      }
    }
    float craze = vnoise(vec2(x * 6.0 + seed, y * 7.0));
    there = best.x * step(smoothstep(0.55, 1.0, t) * 1.05, craze + 0.02);
    bright = best.y * (0.8 + 0.2 * craze);
  } else if (kind == M_VENOM) { // a net of strings, drawn thin and parting, beads where they cross
    vec2 q = vec2(x * 2.6, y * 1.25 - t * 1.1);
    float a = ridgeOf(vnoise(q + 0.7 * vnoise(q * 1.7)));
    float b = ridgeOf(vnoise(vec2(x * 4.4 + 8.0, y * 0.9 - t * 1.6)));
    float thin = 0.72 + 0.2 * v + 0.25 * t;
    float web = max(smoothstep(thin, thin + 0.08, a), smoothstep(thin + 0.05, thin + 0.12, b));
    float top = 1.0 - fing * 0.8 * (1.0 - vnoise(vec2(x * 2.1, t)));
    float bead = grainOf(vec2(x * 4.2, y * 3.6 - t * 4.0), 0.72, 0.3);
    float skin = (1.0 - smoothstep(0.1, 0.34, v)) * (1.0 - t) * smoothstep(0.35, 0.5, vnoise(vec2(x * 3.0, y * 2.0)));
    there = max(max(web * step(v, top), bead * (1.0 - 0.8 * t)), skin) * (1.0 - smoothstep(0.75, 1.0, t));
    bright = max(web * 0.6 * smoothstep(0.88, 1.0, max(a, b)), bead * 0.95);
  } else if (kind == M_ICHOR) { // lobes: few, thick, round-headed, a wet light along the side of each
    float lobe = 0.7 * vnoise(vec2(x * 1.25, t * 0.5)) + 0.3 * vnoise(vec2(x * 2.9 + 4.0, t * 0.7));
    float top = 1.0 - min(1.0, fing * 1.35) * (1.05 * (1.0 - smoothstep(0.2, 0.8, lobe)) + 0.05); // (down to the ground between them: a whole foot is a hoop)
    float hole = vnoise(vec2(x * 1.9 + 7.0, y * 1.5 - t * 1.2));
    float worn = 0.06 + 0.16 * v + 0.75 * t * t;
    there = smoothstep(worn - 0.02, worn + 0.03, hole) * (1.0 - smoothstep(top - 0.015, top + 0.015, v));
    float slope = vnoise(vec2(x * 1.25 + 0.16, t * 0.5)) - vnoise(vec2(x * 1.25 - 0.16, t * 0.5));
    bright = smoothstep(0.1, 0.2, slope) * smoothstep(0.35, 0.6, vnoise(vec2(x * 5.0, y * 1.2 - t * 2.0)));
    bright = max(bright, 0.75 * smoothstep(top - 0.12, top - 0.03, v)); // its lip
    bright = max(bright, 0.6 * (1.0 - smoothstep(worn + 0.02, worn + 0.07, hole)));
    hot = 0.0;
  } else if (kind == M_SPORE) { // a soft cloud, and grains of light in it that outlast it
    float n = cloudOf(vec2(x * 0.95, y * 1.05 - t * 0.7));
    float wisp = 0.65 * n + 0.35 * vnoise(vec2(x * 5.2 + 1.0, y * 4.6 - t * 2.0));
    float soft = smoothstep(0.47 + 0.16 * v + 0.3 * t, 0.52 + 0.16 * v + 0.3 * t, wisp);
    float grain = max(grainOf(vec2(x * 4.6, y * 4.6 - t * 2.2), 0.5, 0.26), grainOf(vec2(x * 8.0 + 3.0, y * 8.0 - t * 3.4), 0.7, 0.36));
    there = max(soft * 0.9, grain * step(v, 0.96) * (1.0 - 0.5 * t));
    bright = mix(0.25 * n, 1.0, grain);
    hot = grain * 0.35;
  } else if (kind == M_ASH) { // streaks drawn out round it by the wind, frayed, and flakes going with them
    float s = 0.55 * vnoise(vec2(x * 0.8 - t * 5.0, y * 5.0 + 0.6 * vnoise(vec2(x * 0.9, t)))) + 0.45 * vnoise(vec2(x * 2.6 - t * 9.0, y * 11.0));
    float worn = 0.42 + 0.22 * v + 0.34 * t;
    float left = s - 0.4 * smoothstep(0.7, 1.0, v); // (it is thinned to nothing at its top, not sieved)
    there = smoothstep(worn, worn + 0.035, left);
    bright = smoothstep(worn + 0.1, worn + 0.3, s);
    float flake = grainOf(vec2(x * 3.6 - t * 9.0, y * 6.0 + t * 1.5), 0.8, 0.32);
    there = max(there, flake * (1.0 - t));
    bright = mix(bright, 0.05, flake);
  } else if (kind == M_GLYPH) { // signs in rows, one going out after another
    vec2 p = vec2(x * 1.9, y * 1.9 + 0.12);
    vec2 id = floor(p) + floor(seed);
    float lives = hash12(id + 1.3);
    float on = signOf(fract(p), id) * step(t * 1.1 - 0.1, lives) * step(v * 0.75, hash12(id + 5.9) + 0.2 * (1.0 - fing)) * step(0.0, t * 6.0 - v);
    there = on * (0.75 + 0.25 * step(0.3, fract(t * 9.0 + lives)));
    bright = 0.55 + 0.45 * (1.0 - v);
    hot = 0.25 * (1.0 - t);
    float line = 1.0 - smoothstep(0.0, 0.02, abs(v - 0.02)); // the line they stand on
    there = max(there, line * (1.0 - t));
  } else if (kind == M_STAR) { // thin rays, each its own height, brightest where they leave the ground
    float a = ridgeOf(vnoise(vec2(x * 3.8, seed)));
    float b = ridgeOf(vnoise(vec2(x * 8.6 + 5.0, seed + 2.0)));
    float tall = mix(1.0, vnoise(vec2(x * 1.9 + 3.0, seed)), fing * 0.85);
    float up = clamp(v / max(tall, 0.05), 0.0, 1.0);
    float slim = clamp(up * up + t * t, 0.0, 1.0); // (it goes to a point as it rises and as it goes out, and is never a line of dots: no thinner than a texel of the picture at its foot)
    float wide = min(0.34, 1.7 * texel);
    float ray = max(step(mix(0.92 - wide, 1.01, slim), a), step(mix(0.95 - wide, 1.01, slim), b));
    float fades = 1.0 - up;
    float glint = grainOf(vec2(x * 3.2, y * 3.2 - t * 1.5), 0.87, 0.2) * (1.0 - t);
    there = max(ray * step(v, tall), glint);
    bright = max(ray * (0.35 + 0.65 * fades), glint);
    hot = bright * 0.5;
  } else if (kind == M_GAZE) { // lids that open along it, in a skin of dark
    vec2 p = vec2(x * 0.95, y * 1.25 - 0.1);
    p.x += 0.5 * mod(floor(p.y), 2.0);
    vec2 id = floor(p) + floor(seed);
    float h = hash12(id + 2.1);
    float open = smoothstep(0.05 + h * 0.3, 0.2 + h * 0.3, t) * (1.0 - smoothstep(0.62 + h * 0.25, 0.75 + h * 0.25, t));
    vec3 lid = lidOf((fract(p) - 0.5) * 2.3, open) * step(0.3, h);
    float skin = smoothstep(0.5 + 0.4 * v + 0.35 * t, 0.55 + 0.4 * v + 0.35 * t, cloudOf(vec2(x * 1.4, y * 1.4 - t * 0.6)));
    there = max(max(lid.x, lid.y), skin * 0.95);
    bright = max(lid.x * 0.55, lid.y) * (1.0 - lid.z);
    hot = lid.y * (1.0 - lid.z) * 0.3;
  } else if (kind == M_SHADOW) { // smoke in reaching arms, black through, a thin lit rim
    float curl = vnoise(vec2(x * 2.6 + 4.0, y * 2.4 - t * 3.0));
    float bend = 0.9 * vnoise(vec2(y * 0.9 - t * 1.6, x * 0.5)) + 0.7 * curl;
    float fray = 0.6 * vnoise(vec2(x * 8.0 + bend, y * 5.0 - t * 6.0)) + 0.4 * vnoise(vec2(x * 17.0, y * 11.0 - t * 9.0)); // (torn along its edges, as smoke is)
    float arm = 0.62 * vnoise(vec2(x * 2.7 + bend, y * 0.6 - t * 1.9)) + 0.38 * vnoise(vec2(x * 6.3 + bend * 2.0, y * 1.6 - t * 2.9)) + 0.3 * (fray - 0.5) * (0.35 + 0.65 * v);
    float worn = 0.24 + 0.4 * v * (0.4 + 0.6 * fing) + 0.45 * t * t;
    there = smoothstep(worn, worn + 0.07, arm); // (it wears away, and never thins: what is black through is not seen through)
    float fold = smoothstep(0.52, 0.76, 0.55 * fray + 0.45 * curl); // (smoke has folds in it: flat black is a thing cut out of paper)
    bright = max((1.0 - smoothstep(worn + 0.03, worn + 0.1, arm)) * (0.5 + 0.5 * v), fold * 0.3);
    hot = 0.0;
  } else { // ribs of air, one over another, that waver and pass through one another
    float w = y * 5.0 - t * 5.0 + 0.7 * vnoise(vec2(x * 0.8, t * 2.0));
    float thin = 1.0 - 0.7 * max(v, t); // (it goes as it thins to a thread, not as a mesh)
    float rib = 1.0 - smoothstep(0.13 * thin, 0.13 * thin + 0.05, abs(fract(w) - 0.5));
    float gap = smoothstep(0.3 + 0.34 * t, 0.36 + 0.34 * t, vnoise(vec2(x * 0.7 + floor(w) * 3.7, seed)));
    there = rib * gap * (1.0 - smoothstep(0.7, 1.0, max(v, t)));
    bright = 0.35 + 0.65 * (1.0 - v);
  }
  return vec3(there, clamp(bright, 0.0, 1.0), hot);
}

/** What runs out over the ground: \`x\` metres round it, \`y\` metres out along its band, \`v\` how far across that (1: its front), \`t\` its age. */
vec3 matterFlat(int kind, float x, float y, float v, float t, float seed) {
  float there = 0.0;
  float bright = 1.0;
  float hot = 0.0;
  vec2 q = vec2(x, y) + seed;
  float n = 0.65 * vnoise(q * 1.3) + 0.35 * vnoise(q * 3.3 + 5.0);
  float gone = 1.0 - smoothstep(0.25, 0.95, t);
  if (kind == M_WATER) { // foam: patches of it along a front that is nowhere whole, and lace behind that comes apart
    float patches = vnoise(vec2(x * 0.55 + seed, t * 1.4));
    float lace = 1.0 - smoothstep(0.0, 0.14, abs(n - 0.5));
    float front = smoothstep(0.45, 0.85, v) * (1.0 - smoothstep(0.9, 1.0, v + 0.25 * (n - 0.5)));
    there = max(lace * smoothstep(0.05, 0.6, v), front * smoothstep(0.34, 0.6, 0.5 * n + 0.5 * patches));
    there *= smoothstep(0.2, 0.5, patches + 0.25) * gone;
  } else if (kind == M_DUST || kind == M_SPORE || kind == M_SHADOW) { // a low roll of it
    float c = cloudOf(q * vec2(0.9, 1.4) - vec2(0.0, t * 1.2));
    float band = smoothstep(0.0, 0.55, v) * (1.0 - smoothstep(0.7, 1.0, v + 0.5 * (c - 0.5)));
    there = smoothstep(0.0, 0.08, band * smoothstep(0.24 + 0.45 * t, 0.62 + 0.4 * t, c) - 0.22 - 0.3 * vnoise(q * 5.0));
    bright = smoothstep(0.4, 0.7, c);
    if (kind == M_SPORE) {
      float grain = grainOf(q * 4.4, 0.55, 0.3) * band * gone;
      there = max(there * 0.6, grain);
      bright = mix(bright * 0.3, 1.0, grain);
      hot = grain * 0.35;
    }
    if (kind == M_SHADOW) bright = 1.0 - smoothstep(0.3 + 0.45 * t, 0.44 + 0.45 * t, c);
  } else if (kind == M_EARTH) { // strewn soil, thick within and thin without
    float lump = 0.55 * vnoise(q * 4.5) + 0.45 * vnoise(q * 10.0 + 3.0);
    there = smoothstep(0.42 + 0.3 * v, 0.5 + 0.3 * v, lump) * (1.0 - smoothstep(0.6, 1.0, t));
    bright = smoothstep(0.6, 0.8, lump) * 0.7;
  } else if (kind == M_FLAME) { // a line of fire that runs outward and dies behind
    float edge = n - (0.95 - 0.75 * smoothstep(0.25, 0.8, v) + 0.35 * t);
    there = smoothstep(0.0, 0.08, edge) * (1.0 - smoothstep(0.92, 1.0, v));
    bright = clamp(edge * 2.8, 0.0, 1.0);
    hot = smoothstep(0.5, 1.0, bright);
    float ember = grainOf(q * 5.0, 0.72, 0.24) * (1.0 - t);
    there = max(there, ember);
    bright = max(bright, ember * 0.7);
  } else if (kind == M_FROST) { // ferns of rime
    float fern = ridgeOf(vnoise(vec2(x * 3.4 + seed + 0.8 * vnoise(q * 2.0), y * 0.9)));
    float barb = ridgeOf(vnoise(vec2(x * 7.0 + y * 6.0, y * 5.0 - x * 2.0)));
    there = max(smoothstep(0.78, 0.92, fern), 0.8 * smoothstep(0.84, 0.95, barb) * smoothstep(0.5, 0.8, fern));
    there = max(there, 0.35 * smoothstep(0.45, 0.7, n)) * (1.0 - smoothstep(0.72, 1.0, v + 0.3 * (n - 0.5))) * (1.0 - smoothstep(0.6, 1.0, t));
    bright = 0.55 + 0.45 * smoothstep(0.85, 1.0, fern);
  } else if (kind == M_VENOM || kind == M_ICHOR) { // it lies where it fell: spots and runs of it, with a wet edge
    bool thick = kind == M_ICHOR;
    float blot = 0.6 * vnoise(vec2(x * (thick ? 1.1 : 2.4) + seed, y * 0.8)) + 0.4 * vnoise(q * (thick ? 2.2 : 4.6));
    float cut = (thick ? 0.4 : 0.52) + 0.24 * v + 0.35 * smoothstep(0.5, 1.0, t);
    there = smoothstep(cut - 0.02, cut + 0.03, blot);
    bright = (1.0 - smoothstep(cut + 0.03, cut + 0.09, blot)) * 0.8 + 0.6 * smoothstep(0.76, 0.84, vnoise(q * 3.1 + 7.0));
  } else if (kind == M_ASH) { // swept lines
    float s = vnoise(vec2(x * 0.6 - t * 4.0, y * 4.6 + seed)) * 0.65 + 0.35 * vnoise(vec2(x * 1.7 - t * 6.0, y * 10.0));
    float left = s - 0.4 * (1.0 - smoothstep(0.0, 0.45, v)) - 0.4 * smoothstep(0.75, 1.0, v); // (drawn out to nothing at either edge, not sieved)
    there = smoothstep(0.5 + 0.25 * t, 0.535 + 0.25 * t, left);
    bright = smoothstep(0.6, 0.8, s);
  } else if (kind == M_GLYPH) { // two lines and what is written between them
    vec2 p = vec2(x * 1.7, 0.0);
    float id = floor(p.x) + floor(seed);
    float row = (v - 0.42) / 0.4;
    float on = row > 0.0 && row < 1.0 ? signOf(vec2(fract(p.x), row), vec2(id, 4.0)) * step(t * 1.15 - 0.15, hash12(vec2(id, 8.0))) : 0.0;
    float rule = max(1.0 - smoothstep(0.012, 0.03, abs(v - 0.9)), 1.0 - smoothstep(0.012, 0.03, abs(v - 0.34)));
    there = max(on, rule * step(0.18 + 0.6 * t, vnoise(vec2(x * 1.3, seed)))) * (1.0 - smoothstep(0.85, 1.0, t));
    bright = 0.8;
    hot = 0.2 * (1.0 - t);
  } else if (kind == M_STAR) { // one thin hoop of light, and rays within it
    float hoop = (1.0 - smoothstep(0.03, 0.09, abs(v - 0.88 + 0.1 * vnoise(vec2(x * 1.4, seed))))) * smoothstep(0.34, 0.5, vnoise(vec2(x * 0.7 + 4.0, seed))); // (in arcs, nowhere whole)
    float ray = smoothstep(0.88, 0.98, ridgeOf(vnoise(vec2(x * 3.0, seed)))) * v;
    there = max(hoop, ray * 0.8) * (1.0 - t);
    bright = max(hoop, 0.6);
    hot = 0.5 * hoop;
  } else if (kind == M_GAZE) { // the threads of an iris
    float thread = ridgeOf(vnoise(vec2(x * 5.0 + 0.5 * vnoise(q * 2.0), y * 0.7)));
    float hoop = (1.0 - smoothstep(0.04, 0.12, abs(v - 0.85))) * smoothstep(0.3, 0.46, vnoise(vec2(x * 0.8 + 2.0, seed)));
    there = max(smoothstep(0.62, 0.85, thread) * smoothstep(0.05, 0.4, v) * step(v, 0.9), hoop) * gone;
    bright = max(hoop * 0.4, smoothstep(0.8, 0.97, thread));
  } else { // sound: hoops, one behind another
    float w = v * 3.4 - t * 0.8;
    float rib = 1.0 - smoothstep(0.09, 0.22, abs(fract(w) - 0.5));
    there = rib * smoothstep(0.28, 0.42, vnoise(vec2(x * 0.5 + floor(w) * 2.3, seed))) * smoothstep(0.0, 0.3, v) * (1.0 - t);
    bright = 0.4 + 0.6 * v;
  }
  return vec3(there, clamp(bright, 0.0, 1.0), hot);
}

/** The strip a limb or a shot leaves in the air: \`z\` metres along it, \`u\` across it (0 its root, 1 its edge), \`age\`, how \`whole\` it was laid. */
vec3 matterStrip(int kind, float z, float u, float age, float whole) {
  float there = 0.0;
  float bright = 0.0;
  float hot = 0.0;
  float worn = mix(0.04, 0.95, pow(age, 0.7)) + (1.0 - whole) * 0.3 + 0.4 * (1.0 - smoothstep(0.0, 0.35, u)); // thinnest at its root
  float ragged = 1.0 - (0.75 * vnoise(vec2(z * 0.9 + 5.0, age * 2.0)) + 0.35 * vnoise(vec2(z * 3.1, age * 4.0))) * (0.22 + 0.85 * age); // and its edge comes away in tatters
  float within = 1.0 - smoothstep(ragged - 0.02, ragged + 0.03, u);
  if (kind == M_WATER) { // strands, drawn out along the way it was thrown: white where it tears, along the edge that struck, and, while it is young, down its strands
    float n = 0.55 * vnoise(vec2(z * 0.38, u * 5.0 + 3.7)) + 0.45 * vnoise(vec2(z * 1.1 + 11.0, u * 13.0));
    there = smoothstep(worn - 0.04, worn + 0.06, n) * within;
    bright = 1.0 - smoothstep(worn + 0.02, worn + 0.13, n);
    bright = max(bright, smoothstep(ragged - 0.2, ragged - 0.06, u));
    bright = max(bright, smoothstep(0.6, 0.72, n) * 0.8 * (1.0 - age));
  } else if (kind == M_DUST || kind == M_EARTH) { // what falls off it: a soft trail, and grit (or clods) let go along it
    bool soil = kind == M_EARTH;
    float n = cloudOf(vec2(z * 0.9, u * 2.4 + age));
    float soft = smoothstep(worn * 0.8, worn * 0.8 + 0.3, n + 0.1) * within * (soil ? 0.45 : 0.7);
    float g = max(grainOf(vec2(z * 3.4, u * 5.0 + age * 3.0), soil ? 0.45 : 0.66, 0.4), grainOf(vec2(z * 7.0, u * 9.0 + age * 5.0), 0.6, 0.42));
    float grit = g * step(age * 0.95, hash12(floor(vec2(z * 3.4, 1.0)))) * step(0.12, u);
    there = max(soft * (1.0 - 0.5 * age), grit);
    bright = mix(smoothstep(0.4, 0.7, n), 0.12, grit);
  } else if (kind == M_FLAME) { // a curtain of tongues, its edge white
    float n = 0.6 * vnoise(vec2(z * 0.9, u * 2.2 - age * 3.0)) + 0.4 * vnoise(vec2(z * 2.4 + 6.0, u * 5.0 - age * 6.0));
    float edge = n + 0.35 * u - (0.3 + age * 0.85 + (1.0 - whole) * 0.2);
    there = smoothstep(0.0, 0.07, edge) * within;
    bright = clamp(edge * 2.4, 0.0, 1.0);
    hot = smoothstep(0.5, 1.0, bright) * (1.0 - age);
  } else if (kind == M_FROST) { // splinters let go along it, each its own size and lean, a lit face and a dark one, and the air smoking between
    vec2 cut = vec2(0.0);
    for (int k = 0; k < 2; k++) {
      vec2 p = k == 0 ? vec2(z * 2.4, u * 3.0) : vec2(z * 5.2 + 7.0, u * 5.4 + 3.0);
      vec2 id = floor(p);
      float h = hash12(id + 4.0);
      vec2 f = fract(p) - 0.5 - (vec2(h, hash12(id + 8.0)) - 0.5) * 0.4;
      f.x += f.y * (hash12(id + 2.0) - 0.5) * 1.6;
      float d = abs(f.x) * 2.0 / (0.55 + 0.45 * h) + abs(f.y) * 2.0 / (0.16 + 0.24 * hash12(id + 5.0)); // a long thin lozenge
      if (d < 1.0 && h > (k == 0 ? 0.34 : 0.42) && h > age * 1.05) cut = vec2(1.0, max(cut.y, f.y > 0.0 ? 1.0 : 0.45));
    }
    float smoke = smoothstep(worn, worn + 0.34, cloudOf(vec2(z * 1.1, u * 2.0))) * within * 0.42;
    there = max(cut.x * step(0.05, u), smoke);
    bright = mix(0.35, cut.y, cut.x);
  } else if (kind == M_VENOM || kind == M_ICHOR) { // strings of it, sagging, with beads on them
    bool thick = kind == M_ICHOR;
    float n = vnoise(vec2(z * (thick ? 0.5 : 0.7), u * (thick ? 3.2 : 6.0) + 2.0));
    float string = smoothstep((thick ? 0.5 : 0.7) + 0.4 * age, (thick ? 0.62 : 0.8) + 0.4 * age, ridgeOf(n) * (0.75 + 0.25 * whole));
    float bead = grainOf(vec2(z * 1.8, u * 3.4), 0.55, 0.36) * (1.0 - age * 0.8);
    float skin = thick ? smoothstep(worn, worn + 0.05, vnoise(vec2(z * 0.6 + 3.0, u * 4.0))) * within : 0.0;
    there = max(max(string * within, bead), skin);
    bright = max(bead * 0.7, (thick ? 0.7 : 0.8) * smoothstep(0.92, 1.0, ridgeOf(n)));
    if (thick) bright = max(bright, 0.5 * smoothstep(ragged - 0.12, ragged - 0.04, u));
  } else if (kind == M_SPORE) { // grains left hanging where it went
    float soft = smoothstep(0.35 + 0.5 * age, 0.8 + 0.4 * age, cloudOf(vec2(z * 0.8, u * 2.0))) * within * 0.5;
    float grain = max(grainOf(vec2(z * 3.6, u * 8.0 + age), 0.62, 0.3), grainOf(vec2(z * 7.0, u * 15.0 + age * 1.5), 0.7, 0.36)) * step(age, hash12(floor(vec2(z * 3.6, 5.0))) * 0.6 + 0.3);
    there = max(soft, grain);
    bright = mix(0.3, 1.0, grain);
    hot = grain * 0.3;
  } else if (kind == M_ASH) { // the wind of it: long fine lines
    float s = 0.55 * vnoise(vec2(z * 0.22, u * 9.0 + 0.6 * vnoise(vec2(z * 0.4, age)))) + 0.45 * vnoise(vec2(z * 0.5 + 4.0, u * 19.0));
    there = smoothstep(0.46 + 0.36 * age, 0.58 + 0.36 * age, s) * (1.0 - 0.4 * age) * smoothstep(0.0, 0.2, u);
    bright = smoothstep(0.6, 0.78, s);
  } else if (kind == M_GLYPH) { // signs written along it
    vec2 p = vec2(z * 1.3, u * 1.02);
    vec2 id = floor(p);
    there = signOf(fract(p), id + 17.0) * step(age, hash12(id + 3.0) * 0.75 + 0.2) * step(0.2, hash12(id + 9.0));
    there = max(there, (1.0 - smoothstep(0.02, 0.07, abs(u - 0.96))) * (1.0 - age));
    bright = 0.7 + 0.3 * u;
    hot = 0.3 * (1.0 - age);
  } else if (kind == M_STAR) { // a few hairs of light, and glints
    float n = ridgeOf(vnoise(vec2(z * 0.34 + 2.0, u * 5.0 + 0.5 * vnoise(vec2(z * 0.5, 3.0)))));
    float hair = smoothstep(0.84 + 0.12 * age, 0.97, n) * (1.0 - age) * smoothstep(0.25, 0.5, vnoise(vec2(z * 0.8 + 6.0, u * 2.0)) + 0.2 - 0.3 * age);
    float edge = (1.0 - smoothstep(0.03, 0.1 * (1.0 - 0.6 * age), abs(u - 0.93))) * (1.0 - age);
    float glint = max(grainOf(vec2(z * 1.7, u * 3.0), 0.7, 0.22), grainOf(vec2(z * 3.9 + 5.0, u * 5.0), 0.74, 0.2)) * (1.0 - age);
    there = max(max(hair, edge), glint);
    bright = max(edge, max(glint, 0.6));
    hot = 0.5 * edge;
  } else if (kind == M_GAZE) { // it opens behind the thing that passed
    vec2 p = vec2(z * 0.8, u);
    vec2 id = vec2(floor(p.x), 1.0);
    float h = hash12(id);
    float open = smoothstep(0.05, 0.25 + 0.2 * h, age) * (1.0 - smoothstep(0.65, 0.95, age));
    vec3 lid = lidOf(vec2(fract(p.x) - 0.5, u - 0.55) * 2.2, open);
    float skin = smoothstep(worn, worn + 0.12, cloudOf(vec2(z * 0.9, u * 3.0))) * within * 0.85;
    there = max(max(lid.x, lid.y), skin);
    bright = max(lid.x * 0.55, lid.y) * (1.0 - lid.z);
    hot = lid.y * (1.0 - lid.z) * 0.3;
  } else if (kind == M_SHADOW) { // a rag of the dark, its rim lit
    float n = 0.6 * vnoise(vec2(z * 0.5, u * 2.6 + age * 1.4)) + 0.4 * vnoise(vec2(z * 1.5 + 8.0, u * 6.0 + age * 2.0));
    float w = worn * 0.85;
    there = smoothstep(w, w + 0.06, n) * within;
    bright = (1.0 - smoothstep(w + 0.02, w + 0.1, n)) + 0.5 * smoothstep(ragged - 0.1, ragged - 0.02, u);
  } else { // ribs of air across its way, bowed back at their ends
    float bow = z * 0.85 - age * 1.2 + 0.9 * (0.8 - u) * (0.8 - u) + 0.12 * vnoise(vec2(z * 0.6, u * 3.0));
    float rib = 1.0 - smoothstep(0.05, 0.17, abs(fract(bow) - 0.5));
    there = rib * smoothstep(0.0, 0.3, u) * (1.0 - smoothstep(0.75, 1.0, u + 0.3 * age)) * (1.0 - age);
    bright = 0.5 + 0.5 * u;
  }
  return vec3(there, clamp(bright, 0.0, 1.0), hot);
}
`;
