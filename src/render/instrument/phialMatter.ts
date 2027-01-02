/**
 * What fills the gauges of the afflictions (phialShaders.ts; docs/AFFLICTION_LOOKS.md §4, "The gauges"; 2027-01-02). Each matter has four parts: `within`, what is in the glass (`p` from where its scale begins, `w` across
 * the bore, -1 above to 1 below); `pool`, what is in the well (`c` from its middle, `r` how far from it); `behind`, what is seen round the glass from behind it; `over`, what comes out over glass and brass (`q` from the well's middle). Each
 * has its own front, its own way to rise, to take hold, to run off and to be ended, and its own outline, so that it is known without its colour: blood hangs in drops below, bile swells in blisters and its vapour lies low, fire stands over it, frost bristles and hangs in icicles,
 * and the glass of a delirium is seen twice.
 */

import type { PhialMatter } from '../../data/gaugeTuning';

const BLEED = /* glsl */ `
/** Blood that clots: dark lumps in it, wet where the light meets them. */
vec3 clot(vec2 p, float w, float t) {
  vec3 at = vec3(p * 0.15 - vec2(t * 0.25, 0.0), t * 0.16);
  float a = cloud(at), b = cloud(at + vec3(0.1, 0.0, 0.0)), c = cloud(at + vec3(0.0, 0.1, 0.0));
  float lump = smoothstep(0.4, 0.62, a);
  vec3 n = normalize(vec3(-(b - a) * 9.0, -(c - a) * 9.0 + w * 0.5, 1.0));
  vec3 col = mix(vec3(0.55, 0.088, 0.05), vec3(0.2, 0.03, 0.02), lump);
  col *= 1.05 - 0.45 * w;
  col += vec3(0.95, 0.5, 0.4) * pow(max(dot(n, HALF), 0.0), 26.0) * 0.55;
  return col;
}
void within(inout vec4 g, vec2 p, float w) {
  float beat = stroke(uGoes.w) * mix(0.35, 1.0, LIT);
  float dry = ENDS;
  float lip = FULL + (1.0 - w * w) * (1.7 + beat * 1.5) * min(1.0, FULL * 0.2) - 1.9 - 1.6 * max(-FLOW, 0.0) * (1.0 - 2.0 * w * w); // it bulges as a clot does; running off, it hangs back on the glass
  lip += max(FLOW, 0.0) * 1.2 * sin(uTime * 15.0 + w * 2.0) * (1.0 - LIT);
  float e = p.x - lip;
  float streak = noise(vec3(p.x * 0.34, w * 1.3, 3.0));
  float film = smoothstep(-0.5, 5.0, WAS - p.x) * inside(e) * smoothstep(0.25, 0.65, streak + 0.3 * w);
  lay(g, mix(vec3(0.3, 0.07, 0.04), vec3(0.2, 0.09, 0.055), 0.5 + 0.5 * dry), film * 0.75);
  float full = inside(-e) * step(0.3, FULL);
  if (full > 0.0) {
    vec3 col = clot(p, w, uTime);
    float runs = fract(uGoes.w) * 1.15 * max(FULL, 30.0);
    col += vec3(0.62, 0.13, 0.08) * exp(-sq((p.x - runs) / 13.0)) * (0.35 + 0.65 * LIT) * (1.0 - 0.4 * w * w) * (1.0 - dry); // the stroke runs through it
    col *= 1.0 + 0.28 * beat * LIT;
    float old = LIT * smoothstep(0.5, 2.0, FILL) * inside(p.x - FILL - 0.8); // the wound that bleeds lies darker behind what gathers for the next
    col = mix(col, vec3(0.17, 0.045, 0.03) * (0.8 + 0.6 * streak), old * 0.78);
    float seam = LIT * smoothstep(0.5, 2.0, FILL) * exp(-sq((p.x - FILL - 0.3 + w * w) / 0.8));
    col = mix(col, vec3(0.94, 0.4, 0.29), max(exp(-sq((e + 0.7) / 0.7)) * 0.75, seam * 0.9));
    float crack = smoothstep(0.12, 0.02, cells(p * 0.2 + 3.0).x) * smoothstep(0.1, 0.6, dry);
    col = mix(col, vec3(0.25, 0.115, 0.07) * (0.8 + 0.5 * streak), smoothstep(0.0, 0.6, dry) * 0.9) * (1.0 - 0.6 * crack);
    col += vec3(1.0, 0.66, 0.5) * exp(-TOOK * 5.5) * 1.1;
    lay(g, col, full * (1.0 - 0.45 * dry));
  }
}
void pool(inout vec4 g, vec2 c, float r) {
  float share = max(max(uHas.x, uHas.y), LIT);
  float beat = stroke(uGoes.w + 0.06) * mix(0.3, 1.0, LIT);
  float top = WELL - 2.0 * WELL * share * 1.02 - beat * 0.9 * smoothstep(0.02, 0.2, share) + 0.7 * sin(c.x * 0.3 + uTime * 2.1) * max(FLOW, 0.0) + c.x * c.x * 0.008;
  float e = top - c.y;
  float full = inside(-e) * smoothstep(0.0, 0.03, share);
  vec3 col = clot(c * 0.9 + 20.0, c.y / WELL * 0.7, uTime * 0.8) * (0.82 + 0.3 * beat);
  col = mix(col, vec3(0.9, 0.36, 0.26), exp(-sq((e + 0.6) / 0.6)) * 0.7);
  col = mix(col, vec3(0.24, 0.11, 0.07), smoothstep(0.0, 0.7, ENDS) * 0.9);
  col += vec3(1.0, 0.62, 0.46) * exp(-TOOK * 5.5) * 0.9;
  lay(g, col, full * (1.0 - smoothstep(0.5, 1.0, ENDS)));
}
void behind(inout vec4 it, vec2 q) {}
/** A drop with its thread: \`p\` from where it hangs, \`size\` its radius, \`hang\` how long the thread is. */
float drop_(vec2 p, float size, float hang) {
  float ball = length(vec2(p.x, p.y - hang)) - size;
  float neck = max(abs(p.x) - size * 0.9 * clamp(p.y / max(hang, 0.1), 0.0, 1.0) * clamp(p.y / max(hang, 0.1), 0.0, 1.0) - 0.28, max(-p.y, p.y - hang));
  return -min(ball, neck);
}
void over(inout vec4 it, vec2 q) {
  float on = LIT * (1.0 - smoothstep(0.0, 0.35, ENDS));
  if (on > 0.0) for (int i = 0; i < 5; i++) { // it comes out under the glass and hangs, and falls with the heart
    float n = float(i), at = i == 0 ? -4.0 : FROM + 11.0 + (n - 1.0) * 31.0 + 9.0 * h1(n + 2.0);
    if (i > 0 && at > FROM + REST - 3.0) continue;
    float s = fract(uGoes.w * (0.31 + 0.1 * h1(n)) + h1(n + 7.0));
    float foot = i == 0 ? sqrt(RIM * RIM - 16.0) - 0.6 : GLASS - 0.5;
    float grown = smoothstep(0.0, 0.62, s), falls = max(s - 0.66, 0.0) / 0.34;
    vec2 p = q - vec2(at, foot);
    float size = 0.5 + 1.35 * grown, hang = 0.6 + 4.2 * grown * grown;
    float d = drop_(p, size * (1.0 - falls), hang * (1.0 - falls));
    if (falls > 0.0) d = max(d, size - length((p - vec2(0.0, hang + 11.0 * falls * falls)) * vec2(1.0, 0.72)));
    float a = inside(d) * (1.0 - smoothstep(0.55, 1.0, falls)) * on;
    vec3 col = mix(vec3(0.62, 0.1, 0.06), vec3(0.28, 0.045, 0.025), smoothstep(-0.8, 1.0, (p.x + p.y - hang) / size));
    col += vec3(0.9, 0.6, 0.5) * smoothstep(0.55, 0.1, length(p - vec2(-0.35, hang - 0.45) * vec2(1.0, 1.0))) * grown * (1.0 - falls);
    lay(it, col, a);
  }
  if (TOOK < 0.85) for (int i = 0; i < 17; i++) { // the wound opens: it spurts from the gash in its sign, and all along
    float n = float(i), t = TOOK - 0.13 * h1(n + 12.0), s = t / (0.45 + 0.3 * h1(n + 5.0));
    if (t < 0.0 || s > 1.0) continue;
    vec2 p = q - vec2(i < 5 ? 3.0 * (n - 2.0) : FROM + (n - 4.5 + 1.5 * (h1(n + 11.0) - 0.5)) / 12.0 * REST, i < 5 ? -6.0 : -GLASS + 1.0);
    vec2 v = vec2(i < 5 ? 26.0 * (n - 2.0) : -20.0 + 64.0 * h1(n + 1.0), -62.0 - 44.0 * h1(n + 3.0));
    vec2 at = v * t + vec2(0.0, 170.0 * t * t);
    vec2 go = normalize(v + vec2(0.0, 340.0 * t));
    vec2 o = p - at;
    float along = dot(o, go), across = dot(o, vec2(-go.y, go.x));
    float d = (1.1 + 1.6 * h1(n + 8.0) - 1.1 * s) - length(vec2(along * (along < 0.0 ? 0.3 : 1.0), across));
    lay(it, mix(vec3(0.88, 0.2, 0.12), vec3(0.42, 0.065, 0.035), smoothstep(-1.2, 1.2, across)), inside(d) * (1.0 - smoothstep(0.7, 1.0, s)));
  }
}`;

const POISON = /* glsl */ `
/** A bubble in the bile: its skin bright, a light on its shoulder. Gives how much of it is there and how bright. */
vec2 bubble(vec2 p, float size) {
  float d = length(p) / max(size, 0.01);
  float in_ = inside(size - length(p));
  float skin = smoothstep(0.5, 0.95, d);
  float light = smoothstep(0.42, 0.0, length(p / max(size, 0.01) - vec2(-0.36, -0.4)));
  return vec2(in_ * smoothstep(0.3, 0.7, size), 0.12 + 0.6 * skin + 0.9 * light);
}
vec3 bile(vec2 p, float w) {
  float slow = cloud(vec3(p * 0.085 + vec2(-uTime * 0.05, uTime * 0.02), uTime * 0.05));
  float curd = smoothstep(0.56, 0.7, noise(vec3(p * 0.42 - vec2(uTime * 0.1, 0.0), 5.0)));
  vec3 col = mix(vec3(0.64, 0.62, 0.2), vec3(0.25, 0.25, 0.06), smoothstep(-0.9, 0.9, w + (slow - 0.5) * 1.5));
  col = mix(col, vec3(0.36, 0.3, 0.085), curd * 0.5);
  return col;
}
const vec3 SKIN = vec3(0.9, 0.9, 0.5);
void within(inout vec4 g, vec2 p, float w) {
  float heave = sin(uTime * 1.9) * 0.5 + 0.5;
  float lip = FULL - 1.4 + (0.9 + 0.5 * heave * LIT) * (w + 0.3) * 1.6 * (1.0 - max(-FLOW, 0.0)) - 1.6 * max(-FLOW, 0.0) * (1.0 - w); // thick: it leans, and comes after
  float e = p.x - lip;
  float stick = smoothstep(0.35, 0.7, noise(vec3(p.x * 0.3, w * 0.8, 9.0)) + 0.35 * w);
  lay(g, vec3(0.34, 0.31, 0.1), smoothstep(-0.5, 7.0, WAS - p.x) * inside(e) * stick * 0.7);
  float full = inside(-e) * step(0.3, FULL);
  float stir = mix(0.55, 1.35, LIT) + exp(-TOOK * 2.5) * 2.0 + max(FLOW, 0.0) * 0.5;
  if (full > 0.0) {
    vec3 col = bile(p, w);
    for (int k = 0; k < 2; k++) { // bubbles come up slowly, stand under the glass and burst
      float wide = k == 0 ? 8.5 : 5.2, kf = float(k);
      float i = floor(p.x / wide + kf * 0.4), own = h1(i + kf * 37.0);
      float s = fract(uTime * (0.17 + 0.16 * own) * (0.7 + 0.5 * LIT) + own * 7.0);
      float size = (k == 0 ? 2.5 : 1.35) * (0.5 + 0.6 * own) * smoothstep(0.0, 0.5, s) * (1.0 + 0.5 * smoothstep(0.9, 1.0, s)) * min(stir, 1.5);
      vec2 at = vec2((i - kf * 0.4 + 0.5 + 0.3 * (h1(i * 3.0 + kf) - 0.5)) * wide + sin(s * 9.0 + own * 6.0) * 0.4, mix(BORE + 1.0, -BORE + size * 0.75, smoothstep(0.0, 0.72, s)));
      if (at.x + size > lip) continue;
      vec2 b = bubble(p - at, size);
      float there = b.x * (1.0 - smoothstep(0.95, 1.0, s)) * (1.0 - ENDS);
      col = mix(col, mix(vec3(0.3, 0.29, 0.08), SKIN, clamp(b.y, 0.0, 1.0)), there * 0.86);
    }
    col = mix(col, vec3(0.86, 0.86, 0.42), exp(-sq((e + 0.6) / 0.65)) * 0.6);
    col = mix(col, vec3(0.5, 0.56, 0.44), ENDS * 0.75); // a dose clears it, from the top
    col += vec3(0.55, 0.55, 0.22) * exp(-TOOK * 5.0);
    lay(g, col, full * (1.0 - ENDS * (0.35 + 0.35 * smoothstep(0.6, -0.8, w))));
  }
  if (FULL > 2.0) for (int i = 0; i < 4; i++) { // froth stands at its lip
    float n = float(i), s = fract(uTime * (0.34 + 0.2 * h1(n + 3.0)) * stir + h1(n));
    float size = (1.0 + 0.9 * h1(n + 9.0 + floor(uTime * 0.3))) * sin(3.1416 * min(s * 1.15, 1.0)) * (0.55 + 0.45 * LIT + 0.4 * max(FLOW, 0.0));
    vec2 b = bubble(p - vec2(lip - 0.3 + 1.3 * h1(n + 5.0), mix(-BORE + 1.0, BORE - 1.0, (n + 0.5) / 4.0)), size);
    lay(g, mix(vec3(0.4, 0.38, 0.12), SKIN, clamp(b.y, 0.0, 1.0)), b.x * 0.9 * (1.0 - ENDS) * (1.0 - max(-FLOW, 0.0)));
  }
}
void pool(inout vec4 g, vec2 c, float r) {
  float share = max(max(uHas.x, uHas.y), LIT);
  float top = WELL - 2.0 * WELL * share * 1.02 + 0.5 * sin(c.x * 0.35 + uTime * 1.3) + 0.4 * sin(c.x * 0.8 - uTime * 0.9);
  float e = top - c.y, full = inside(-e) * smoothstep(0.0, 0.03, share);
  if (full > 0.0) {
    vec3 col = bile(c + 60.0, c.y / WELL);
    for (int i = 0; i < 5; i++) {
      float n = float(i), s = fract(uTime * (0.13 + 0.1 * h1(n + 11.0)) * (0.7 + 0.6 * LIT) + h1(n + 1.0));
      float size = (1.2 + 2.1 * h1(n + 4.0)) * smoothstep(0.0, 0.6, s);
      vec2 at = vec2((h1(n + floor(uTime * 0.05) + 2.0) - 0.5) * 17.0 + sin(s * 8.0 + n) * 0.6, mix(WELL, max(top, -WELL) + size * 0.6, smoothstep(0.0, 0.85, s)));
      vec2 b = bubble(c - at, size);
      col = mix(col, mix(vec3(0.3, 0.29, 0.08), SKIN * 0.9, clamp(b.y, 0.0, 1.0)), b.x * 0.7 * (1.0 - smoothstep(0.94, 1.0, s)) * (1.0 - ENDS));
    }
    col = mix(col, vec3(0.86, 0.86, 0.42), exp(-sq((e + 0.6) / 0.6)) * 0.6);
    col = mix(col, vec3(0.5, 0.56, 0.44), ENDS * 0.75) + vec3(0.5, 0.5, 0.2) * exp(-TOOK * 5.0);
    lay(g, col, full * (1.0 - smoothstep(0.25, 1.0, ENDS)));
  }
}
void behind(inout vec4 it, vec2 q) { // the yellow breath of it, heavier than air: it lies under the glass
  float on = max(LIT, 0.25 * max(FLOW, 0.0) * smoothstep(0.4, 0.9, uHas.x)) * (1.0 - smoothstep(0.0, 0.6, ENDS));
  if (on <= 0.0) return;
  float reach = FROM + max(REST, FILL);
  float drift = cloud(vec3(q.x * 0.055 + uTime * 0.12, q.y * 0.11 - uTime * 0.16, uTime * 0.1));
  float low = smoothstep(-2.0, 7.0, q.y) * smoothstep(19.0, 7.0, q.y + 5.0 * drift);
  float a = smoothstep(0.34, 0.72, drift) * low * smoothstep(reach + 9.0, reach - 12.0, q.x) * smoothstep(-19.0, -9.0, q.x);
  lay(it, vec3(0.6, 0.57, 0.3), a * 0.52 * on);
}
void over(inout vec4 it, vec2 q) { // blisters rise on the glass and the brass, each with a dent in it
  float on = LIT * (1.0 - smoothstep(0.0, 0.5, ENDS)) + 0.0;
  if (on <= 0.0) return;
  for (int i = 0; i < 9; i++) {
    float n = float(i), s = fract(uTime * (0.2 + 0.12 * h1(n + 21.0)) + h1(n + 31.0) + TOOK * 0.0);
    bool ring = i > 5;
    float a = -2.6 + (n - 6.0) * 1.05 + 0.3 * h1(n);
    vec2 at = ring ? vec2(cos(a), sin(a)) * (RIM - 0.3) : vec2(FROM + 8.0 + n * 27.0 + 12.0 * h1(n + 17.0), -GLASS + 0.3);
    if (!ring && at.x > FROM + REST - 3.0) continue;
    float size = (1.9 + 1.5 * h1(n + 3.0)) * (smoothstep(0.0, 0.75, s) * (1.0 - smoothstep(0.93, 1.0, s)) + exp(-TOOK * 4.0) * 0.9) * on;
    vec2 p = q - at;
    float d = size - length(p * (ring ? vec2(1.0) : vec2(0.86, 1.0)));
    if (!ring && p.y > 0.6) d = -1.0;
    vec3 nrm = normalize(vec3(p / max(size, 0.1), 0.75));
    vec3 col = mix(vec3(0.27, 0.25, 0.07), vec3(0.78, 0.76, 0.36), smoothstep(-0.2, 0.95, dot(nrm, KEY)));
    col = mix(col, vec3(0.33, 0.24, 0.1), smoothstep(0.5, 0.15, length(p / max(size, 0.1))) * 0.55); // the dent
    col += vec3(1.0, 1.0, 0.8) * pow(max(dot(nrm, HALF), 0.0), 40.0) * 0.6;
    lay(it, col, inside(d) * smoothstep(0.3, 0.8, size));
  }
}`;

const BURN = /* glsl */ `
/** What glows, from the first dull red to white. */
vec3 heat(float h) {
  vec3 col = mix(vec3(0.05, 0.034, 0.028), vec3(0.3, 0.05, 0.012), smoothstep(0.0, 0.25, h));
  col = mix(col, vec3(0.66, 0.16, 0.03), smoothstep(0.2, 0.45, h));
  col = mix(col, vec3(0.94, 0.42, 0.1), smoothstep(0.42, 0.68, h));
  return mix(col, vec3(1.0, 0.82, 0.48), smoothstep(0.66, 1.0, h));
}
/** Char with the fire under it: dark scales, and where they gape or are thin it glows. \`hot\`: how much of it does. */
vec3 ember(vec2 p, float hot) {
  float breath = cloud(vec3(p.x * 0.05 - uTime * 0.5, p.y * 0.1, uTime * 0.4));
  float coal = noise(vec3(p * vec2(0.3, 0.42), 3.0 + uTime * 0.05)), grain = noise(vec3(p * vec2(0.85, 1.05), 8.0));
  float gape = 1.0 - abs(2.0 * noise(vec3(p * vec2(0.21, 0.5) + coal * 1.4, 15.0)) - 1.0);
  float h = hot * (0.1 + 0.62 * coal + 0.22 * smoothstep(0.5, 1.0, gape) + 0.55 * (breath - 0.35) + 0.3 * (grain - 0.5));
  return heat(h) + vec3(0.13, 0.12, 0.115) * smoothstep(0.6, 0.85, grain) * smoothstep(0.42, 0.2, h);
}
/** Flames that stand \`up\` over where they root, \`tall\` at most: how much of one is there, and how hot. */
vec2 flame(float x, float up, float tall, float seed) {
  if (tall < 0.3 || up < -3.0 || up > tall * 1.5) return vec2(0.0);
  float s = max(up, 0.0) / tall;
  float sway = (noise(vec3(x * 0.06 + seed, up * 0.06 - uTime * 1.5, seed)) - 0.5) * 7.0 * s;
  float a = noise(vec3((x + sway) * 0.23 + seed, up * 0.1 - uTime * 2.3, uTime * 0.9 + seed));
  float b = noise(vec3((x + sway) * 0.55 - seed, up * 0.2 - uTime * 4.1, seed * 3.0));
  float there = a * 0.66 + b * 0.34 - s * 0.62 + 0.17;
  float body_ = smoothstep(0.2, 0.33, there) * smoothstep(-3.0, 0.5, up);
  return vec2(body_, clamp((there - 0.2) * 1.9 + 0.2 - s * 0.2, 0.0, 1.0));
}
vec3 blaze(float h) {
  vec3 col = mix(vec3(0.6, 0.13, 0.03), vec3(0.93, 0.4, 0.09), smoothstep(0.1, 0.4, h));
  col = mix(col, vec3(1.0, 0.68, 0.24), smoothstep(0.35, 0.65, h));
  return mix(col, vec3(1.0, 0.92, 0.66), smoothstep(0.62, 0.95, h));
}
void within(inout vec4 g, vec2 p, float w) { // a spill of paper, which chars along its length
  float creeps = (noise(vec3(w * 1.9 + 3.0, FULL * 0.13, 1.0)) - 0.5) * 5.0 + (noise(vec3(w * 5.0, FULL * 0.3, 4.0)) - 0.5) * 1.8;
  float lip = FULL - 1.0 + creeps * smoothstep(0.0, 6.0, FULL);
  float e = p.x - lip;
  float twist = 0.5 + 0.5 * sin(p.x * 0.75 + w * 1.9);
  float half_ = BORE * 0.64;
  vec3 paper = vec3(0.235, 0.19, 0.13) * (0.62 + 0.38 * twist) * (1.0 - 0.45 * w * w);
  paper = mix(paper, vec3(0.1, 0.055, 0.03), smoothstep(9.0, 0.5, e) * smoothstep(0.0, 4.0, FULL)); // brown before the edge comes
  lay(g, paper, inside(half_ - abs(p.y)) * inside(e) * 0.9 * (1.0 - ENDS * 0.3));
  float ash = smoothstep(-0.5, 4.0, WAS - p.x) * inside(e);
  lay(g, vec3(0.3, 0.285, 0.27) * (0.55 + 0.6 * noise(vec3(p * 0.8, 2.0))), ash * 0.85 * inside(half_ + 0.6 - abs(p.y)));
  float full = inside(-e) * step(0.3, FULL);
  float dies = max(ENDS * 1.5, 0.0);
  if (full > 0.0) {
    float near = exp(min(e, 0.0) / 24.0);
    float hot = mix(0.68 + 0.45 * near - 0.3 * max(-FLOW, 0.0), 0.98 + 0.2 * near, LIT) * (1.0 - smoothstep(0.0, 1.0, dies + 0.5 * (noise(vec3(p * 0.3, 6.0)) - 0.5) * dies));
    vec3 col = ember(p, hot);
    col += vec3(1.0, 0.6, 0.25) * exp(-TOOK * 5.0) * 0.9;
    col = mix(col, vec3(0.34, 0.325, 0.31) * (0.6 + 0.6 * noise(vec3(p * 0.7, 9.0))), smoothstep(0.45, 1.0, ENDS) * 0.85);
    float rim = exp(-sq((e + 0.55) / (0.62 + 0.3 * max(FLOW, 0.0))));
    col = mix(col, vec3(1.0, 0.74, 0.34), rim * (1.0 - 0.55 * max(-FLOW, 0.0)) * (1.0 - smoothstep(0.1, 0.8, ENDS)));
    lay(g, col, full * (1.0 - 0.3 * ENDS));
  }
  shed(g, vec3(0.8, 0.3, 0.08) * exp(-max(e, 0.0) / 5.0) * inside(e) * 0.5 * step(1.0, FULL) * (1.0 - ENDS));
}
void pool(inout vec4 g, vec2 c, float r) {
  float share = max(max(uHas.x, uHas.y), LIT);
  float top = WELL - 2.0 * WELL * share * 1.04 + (noise(vec3(c.x * 0.28 + 9.0, share * 5.0, 1.0)) - 0.5) * 5.5;
  float e = top - c.y, full = inside(-e) * smoothstep(0.0, 0.04, share);
  float out_ = smoothstep(0.0, 0.8, ENDS);
  lay(g, vec3(0.1, 0.055, 0.03), smoothstep(7.0, 0.0, e) * inside(e) * smoothstep(0.0, 0.05, share) * 0.8);
  vec3 col = ember(c * 0.85 + 30.0, mix(0.72, 0.95, LIT) * (1.0 - out_));
  col = mix(col, vec3(1.0, 0.72, 0.32), exp(-sq((e + 0.6) / 0.7)) * (1.0 - out_) * (1.0 - LIT));
  col = mix(col, vec3(0.3, 0.285, 0.27) * (0.6 + 0.6 * noise(vec3(c * 0.5, 9.0))), smoothstep(0.4, 1.0, ENDS) * 0.8);
  col += vec3(1.0, 0.6, 0.25) * exp(-TOOK * 5.0) * 0.8;
  lay(g, col, full * (1.0 - smoothstep(0.6, 1.0, ENDS)));
  vec2 b = flame(c.x, WELL - 1.0 - c.y, 21.0 * LIT * (1.0 - smoothstep(0.0, 0.4, ENDS)), 41.0);
  lay(g, blaze(b.y * 0.85), b.x * 0.72);
}
/** The fire over the glass. */
vec2 fire(vec2 q) {
  float x = q.x - FROM, gust = exp(-TOOK * 2.6);
  float along = smoothstep(-6.0, 2.0, x) * smoothstep(REST + 2.0, REST - 5.0, x);
  float tongue = exp(-sq((x - FILL + 2.5) / 5.5)) * (1.0 - LIT) * smoothstep(0.02, 0.3, uHas.x) * (0.5 + 0.5 * max(FLOW, 0.0)) * (1.0 - 0.9 * max(-FLOW, 0.0));
  float tall = (along * LIT * (12.5 + 9.0 * gust) + tongue * 11.0) * (1.0 - smoothstep(0.0, 0.3, ENDS));
  return flame(x, -q.y - GLASS + 2.0, tall, 3.0);
}
void behind(inout vec4 it, vec2 q) { // it stands behind the glass
  float on = (1.0 - smoothstep(0.0, 0.3, ENDS)), gust = exp(-TOOK * 2.6);
  vec2 a = fire(q);
  lay(it, blaze(a.y), a.x * 0.94);
  float arc = abs(q.x) < RIM ? sqrt(RIM * RIM - q.x * q.x) : 0.0;
  float lean = q.x + 3.0 * sin(uTime * 1.9); // three tongues round its head, the middle one the tallest
  float three = max(1.0 - abs(lean) / 5.5, 0.72 - abs(abs(lean) - 8.0) / 5.5);
  vec2 b = flame(q.x * 1.4, -q.y - arc + 3.0, (17.0 + 7.0 * gust) * LIT * smoothstep(-0.1, 0.75, three) * on, 17.0);
  lay(it, blaze(b.y * 0.86), b.x * 0.94);
}
void over(inout vec4 it, vec2 q) {
  if (q.y < -GLASS * 0.3 && q.x > RIM - 1.0) { // and licks round its upper edge
    vec2 a = fire(q);
    lay(it, blaze(a.y), a.x * 0.94 * smoothstep(-GLASS * 0.45, -GLASS, q.y));
  }
  if (ENDS > 0.0) { // out: threads of smoke
    for (int i = 0; i < 3; i++) {
      float n = float(i), up = -q.y - (i == 0 ? RIM - 3.0 : GLASS - 1.0);
      float at = i == 0 ? 0.0 : FROM + 22.0 + 52.0 * (n - 1.0) + 14.0 * h1(n);
      float bend = (noise(vec3(up * 0.1 - uTime * 1.1, n * 9.0, 1.0)) - 0.5) * up * 0.62;
      float d = abs(q.x - at - bend), wide = 0.5 + up * 0.09;
      float a_ = smoothstep(wide + 0.8, wide * 0.2, d) * smoothstep(-1.0, 1.0, up) * smoothstep(17.0, 5.0, up);
      lay(it, vec3(0.5, 0.5, 0.53), a_ * 0.55 * smoothstep(0.0, 0.25, ENDS));
    }
  }
}`;

const FROST = /* glsl */ `
/** Ice in long slanting crystals: each takes the light by its own face. */
vec3 ice(vec2 p, float w, out float edge) {
  vec4 k = cells(turned(p, 0.5) * vec2(0.14, 0.42));
  edge = k.x;
  vec3 col = mix(vec3(0.36, 0.5, 0.6), vec3(0.84, 0.91, 0.95), k.y * 0.75 + 0.25 * smoothstep(0.5, -0.5, k.w));
  col *= 1.02 - 0.3 * smoothstep(-0.2, 1.0, w);
  col = mix(col, vec3(0.95, 0.985, 1.0), smoothstep(0.09, 0.01, k.x) * 0.7);
  float glint = smoothstep(0.93, 1.0, h1(floor(k.y * 97.0) + floor(uTime * 1.6 + k.y * 9.0)));
  return col + vec3(0.5, 0.55, 0.6) * glint * smoothstep(0.1, 0.5, k.x);
}
/** A needle from \`root\`, \`len\` long, leaning \`lean\` from the glass's own line. Over 0 in it. */
float needle(vec2 p, vec2 root, float len, float lean, float thick) {
  vec2 o = turned(p - root, -lean);
  return len < 0.2 ? -1.0 : min(thick * (1.0 - o.x / len) - abs(o.y), o.x + 0.6);
}
void within(inout vec4 g, vec2 p, float w) {
  float melts = max(-FLOW, 0.0) * (1.0 - LIT);
  float lip = FULL - 3.0 * min(1.0, FULL / 6.0) + (noise(vec3(w * 3.3, FULL * 0.07, 2.0)) - 0.5) * 4.5 * (1.0 - melts) + 1.5 * (1.0 - w * w) * melts;
  float d = lip - p.x;
  if (FULL > 0.4 && ENDS < 0.5) for (int i = 0; i < 9; i++) { // needles go before it, from the walls inward
    float n = float(i), up = mod(n, 2.0) < 0.5 ? -1.0 : 1.0;
    float stage = floor(FULL / 5.0) + n * 13.0;
    float at = FULL - 7.0 + 11.0 * h1(n + 3.0 + floor(FULL / 9.0)), len = (3.5 + 6.0 * h1(stage)) * min(1.0, FULL / 9.0) * (1.0 - 0.75 * melts);
    float root = i > 6 ? (h1(n) - 0.5) * 5.0 : up * (BORE + 0.2);
    d = max(d, needle(p, vec2(at - 3.0, root), len, i > 6 ? (h1(n + 8.0) - 0.5) * 0.5 : -up * (0.35 + 0.4 * h1(n + 5.0)), 1.25));
  }
  float wet = smoothstep(-0.5, 4.0, WAS - p.x) * inside(-d);
  if (wet > 0.0) { // where it was the glass is wet
    vec4 k = cells(vec2(p.x * 0.3, p.y * 0.34) + 7.0);
    float bead = smoothstep(0.42, 0.3, length(k.zw)) * step(0.35, k.y);
    lay(g, vec3(0.22, 0.29, 0.33), wet * 0.35);
    lay(g, mix(vec3(0.2, 0.28, 0.33), vec3(0.72, 0.84, 0.9), smoothstep(0.1, 0.35, k.w + 0.4 * k.z)), bead * wet * 0.75);
  }
  float full = inside(d) * step(0.3, FULL);
  if (full > 0.0) {
    float edge;
    vec3 col = ice(p, w, edge);
    vec4 plate = cells(p * vec2(0.13, 0.2) + 2.0);
    float gone = smoothstep(0.0, 0.14, ENDS * 1.25 - 0.12 - plate.y * 0.75);
    float crack = smoothstep(0.1, 0.015, plate.x) * smoothstep(0.0, 0.08, ENDS + LIT * smoothstep(0.55, 0.05, uHas.y) * 0.1 * step(0.5, plate.y));
    col = mix(col, vec3(0.1, 0.17, 0.22), crack * 0.8);
    col = mix(col, vec3(0.97, 1.0, 1.0), exp(-sq((d - 0.5) / 0.55)) * 0.55 * (1.0 - melts));
    col = mix(col, vec3(0.42, 0.56, 0.64), melts * smoothstep(9.0, 0.0, d) * 0.55);
    col += vec3(0.8, 0.9, 1.0) * exp(-TOOK * 6.0);
    lay(g, col, full * (1.0 - gone) * mix(0.9, 1.0, LIT));
    lay(g, vec3(0.3, 0.4, 0.46), full * gone * 0.35 * (1.0 - smoothstep(0.7, 1.0, ENDS)));
  }
}
void pool(inout vec4 g, vec2 c, float r) { // it closes the well from its rim inward, in ferns
  float share = max(max(uHas.x, uHas.y), LIT);
  float a = atan(c.y, c.x);
  float fern = abs(fract(a * 1.75 + 0.1) - 0.5) * 2.0, barb = abs(fract(r * 0.42 + fern * 1.3 - a * 0.2) - 0.5) * 2.0;
  float grown = (WELL + 2.0) * share * 1.05 + (fern - 0.5) * 6.5 * smoothstep(0.0, 0.3, share) * (1.0 - 0.6 * LIT) + (h1(floor(a * 1.75 + 0.1)) - 0.5) * 4.0 * share * (1.0 - LIT);
  float d = grown - (WELL - r);
  float there = smoothstep(0.0, 1.4, d) * smoothstep(0.0, 0.06, share);
  float edge;
  vec3 col = ice(c * 0.9 + 15.0, c.y / WELL * 0.6, edge);
  col = mix(col, vec3(0.94, 0.98, 1.0), smoothstep(0.62, 1.0, barb) * 0.35);
  float clear = mix(0.36, 0.5, smoothstep(2.0, 11.0, r)); // (the sign is read through it)
  vec4 plate = cells(c * 0.16 + 5.0);
  float gone = smoothstep(0.0, 0.2, ENDS * 1.2 - 0.1 - plate.y * 0.8);
  col = mix(col, vec3(0.06, 0.1, 0.14), smoothstep(0.09, 0.015, plate.x) * smoothstep(0.0, 0.08, ENDS) * 0.85);
  col += vec3(0.8, 0.9, 1.0) * exp(-TOOK * 6.0);
  lay(g, col, there * (clear + 0.3 * smoothstep(1.6, 0.2, d)) * (1.0 - gone));
}
void behind(inout vec4 it, vec2 q) {}
void over(inout vec4 it, vec2 q) {
  float x = q.x - FROM, y = q.y;
  float on = (1.0 - smoothstep(0.1, 0.55, ENDS)) * (1.0 - 0.5 * max(-FLOW, 0.0) * (1.0 - LIT));
  float bursts = 1.0 + 2.2 * exp(-TOOK * 5.0);
  float have = smoothstep(0.1, 0.9, uHas.x) * 0.6;
  // hoar on the glass, all of it leaning one way
  float reach = smoothstep(FULL + 2.0, FULL - 16.0, x) * smoothstep(-2.0, 2.0, x);
  float side = y < 0.0 ? 1.0 : 0.62, off = abs(y) - GLASS;
  if (reach > 0.0 && off > -2.5 && off < 15.0) {
    float d = -9.0;
    for (int k = 0; k < 2; k++) {
      float wide = k == 0 ? 3.1 : 5.3, lean = x - off * 0.42, i = floor(lean / wide + float(k) * 0.37);
      float own = h1(i + float(k) * 51.0 + (y < 0.0 ? 0.0 : 23.0)), mid = (i + 0.5 - float(k) * 0.37) * wide;
      float tall = (1.2 + 5.0 * own * own) * (have + LIT) * side * bursts * reach * on;
      d = max(d, (tall - off) * (1.25 + 0.35 * float(k)) / max(tall, 0.5) - abs(lean - mid));
    }
    vec3 col = mix(vec3(0.58, 0.7, 0.78), vec3(0.95, 0.985, 1.0), smoothstep(0.0, 3.0, off)) * (y < 0.0 ? 1.0 : 0.78);
    lay(it, col, inside(d) * smoothstep(-2.5, 0.0, off) * smoothstep(0.02, 0.2, (have + LIT) * on));
  }
  // icicles under it
  if (LIT > 0.0) for (int i = 0; i < 7; i++) {
    float n = float(i), at = 9.0 + n * 24.0 + 13.0 * h1(n + 2.0);
    if (at > REST) continue;
    float tall = (4.5 + 6.5 * h1(n + 6.0)) * LIT * on * smoothstep(0.0, 9.0, REST - at);
    vec2 p = vec2(x - at, y - GLASS + 0.6);
    float s = p.y / max(tall, 0.1);
    float half_ = 1.55 * (1.0 - s) * (1.0 + 0.12 * sin(p.y * 2.4));
    vec3 col = mix(vec3(0.9, 0.96, 1.0), vec3(0.4, 0.55, 0.65), smoothstep(-0.7, 0.8, p.x / max(half_, 0.1)));
    lay(it, col, inside(half_ - abs(p.x)) * inside(p.y) * step(s, 1.0) * 0.92);
  }
  // rime on the brass of the well
  float r = length(q), a = atan(q.y, q.x);
  float cover = smoothstep(0.0, 0.3, (have * 1.35 + LIT) * on - noise(vec3(q * 0.3, 4.0)) * 0.9 - 0.12);
  float band = inside(r - WELL + 0.4) * inside(RIM + 0.2 - r);
  float grain = noise(vec3(q * 1.3, 8.0));
  lay(it, mix(vec3(0.6, 0.72, 0.79), vec3(0.96, 0.99, 1.0), grain), band * cover * 0.88);
  if (r > RIM - 1.0 && r < RIM + 14.0) {
    float lean = a + (r - RIM) * 0.035, i = floor(lean * 6.2), own = h1(i + 70.0);
    float tall = (0.8 + 4.2 * own * own) * (have * 0.9 + LIT) * bursts * on * smoothstep(0.35, 0.75, cover + 0.2);
    float d = (tall - (r - RIM)) * 1.2 / max(tall, 0.5) - abs(lean * 6.2 - i - 0.5) * 2.5;
    lay(it, vec3(0.86, 0.93, 0.97), inside(d) * step(q.x, FROM + 1.0) * smoothstep(0.15, 1.1, tall)); // (none stands where there is hardly any)
  }
  if (ENDS > 0.0) for (int i = 0; i < 9; i++) { // it comes off in plates, and runs off as water
    float n = float(i), at = -8.0 + n * 21.0 + 9.0 * h1(n), s = clamp((ENDS - 0.1 - 0.35 * h1(n + 4.0)) * 1.9, 0.0, 1.0);
    if (at > FROM + WAS + 3.0 || s <= 0.0) continue;
    vec2 p = turned(q - vec2(at + 3.0 * s, (i == 0 ? RIM - 3.0 : GLASS - 2.0) + 15.0 * s * s), s * (h1(n + 8.0) - 0.5) * 5.0);
    float d = min(2.1 - 0.5 * h1(n) - abs(p.x + p.y * 0.3), 1.15 - abs(p.y));
    lay(it, mix(vec3(0.5, 0.64, 0.72), vec3(0.93, 0.98, 1.0), step(0.0, p.y)), inside(d) * (1.0 - smoothstep(0.6, 1.0, s)));
  }
}`;

const DELIRIUM = /* glsl */ `
const vec3 VIOLET = vec3(0.706, 0.537, 0.847);
/** Haze that winds in upon itself: how thick it is, and the threads in it. */
vec2 haze(vec2 p) {
  vec2 o = vec2(noise(vec3(p * 0.06, uTime * 0.17)), noise(vec3(p * 0.06 + 7.0, uTime * 0.14))) - 0.5;
  vec2 b = p + o * 22.0;
  float a = cloud(vec3(b * 0.085 - vec2(uTime * 0.2, 0.0), uTime * 0.12));
  float line = 1.0 - abs(2.0 * noise(vec3(b * 0.16 - vec2(uTime * 0.26, 0.0), uTime * 0.2 + 4.0)) - 1.0);
  return vec2(smoothstep(0.24, 0.74, a), smoothstep(0.8, 1.0, line));
}
/** The sign as it is cut in the glass, on the lids while they are shut: the eye's outline, and two turns in it. */
float graven(vec2 c, float s) {
  float d = length(c), turn = fract(d / 2.7 - atan(c.y, c.x) / 6.2832 + 0.25);
  float coil = smoothstep(0.34, 0.16, abs(turn - 0.5)) * smoothstep(5.6, 5.0, d);
  float rim = smoothstep(1.05 + uPx * 0.3, 0.45, abs(abs(c.y) - 7.2 * (1.0 - s * s))) * step(abs(c.x), 11.2);
  return max(coil, rim);
}
/** An eye in the haze: \`p\` from its middle, \`half_\` its half width and how tall it opens, \`look\` where it looks. Laid on \`g\`. */
void eye(inout vec4 g, vec2 p, vec2 half_, vec2 look, float iris, float pupil, float a) {
  float s = clamp(p.x / half_.x, -1.0, 1.0), lid = half_.y * (1.0 - s * s);
  float in_ = inside(lid - abs(p.y)) * inside(half_.x - abs(p.x));
  vec3 white = mix(vec3(0.86, 0.79, 0.7), vec3(0.4, 0.3, 0.36), clamp(abs(s) * 0.7 + 0.5 * smoothstep(0.0, -1.0, p.y / max(half_.y, 0.1)), 0.0, 1.0));
  vec2 o = p - look;
  float d = length(o), t = atan(o.y, o.x);
  float fibre = noise(vec3(t * 3.0, d * 0.5, 2.0)), spiral = 0.5 + 0.5 * sin(t * 2.0 + d * 2.1 - uTime * 2.2);
  vec3 ring = mix(vec3(0.34, 0.16, 0.5), vec3(0.82, 0.62, 0.95), fibre * 0.5 + spiral * 0.5) * (1.1 - 0.5 * smoothstep(0.55, 1.0, d / iris));
  vec3 col = mix(white, ring, inside(iris - d));
  col = mix(col, vec3(0.03, 0.01, 0.045), inside(pupil - d));
  col += vec3(1.0) * smoothstep(0.24, 0.1, length(o / iris - vec2(-0.34, -0.38)));
  lay(g, col, in_ * a);
  float line = smoothstep(0.75 + uPx * 0.4, 0.2, abs(abs(p.y) - lid)) * inside(half_.x + 0.6 - abs(p.x));
  lay(g, vec3(0.1, 0.045, 0.14), line * a * 0.9);
}
void within(inout vec4 g, vec2 p, float w) {
  float still = smoothstep(0.0, 1.0, ENDS);
  vec2 k = haze(p);
  float wisp = (k.x - 0.5) * 9.0 + 2.0 * sin(w * 2.6 + uTime * 1.7);
  float e = p.x - FULL + 1.0 - wisp * smoothstep(0.0, 9.0, FULL);
  float there = smoothstep(2.6, -2.2, e) * smoothstep(0.2, 2.5, FULL);
  float trail = smoothstep(-0.5, 10.0, WAS - p.x) * (1.0 - there) * k.y;
  lay(g, VIOLET * 0.6, trail * 0.5);
  vec3 col = mix(vec3(0.23, 0.13, 0.33), VIOLET, k.x);
  col += vec3(0.2, 0.16, 0.16) * k.y;
  col *= 1.0 - 0.3 * w * w;
  col = mix(col, vec3(0.97, 0.88, 1.0), exp(-sq((e + 1.4) / 1.6)) * 0.55);
  col = mix(col, vec3(0.72, 0.56, 0.36), still * 0.6); // laudanum: it goes to sleep in it
  col += vec3(0.6, 0.45, 0.7) * exp(-TOOK * 5.0);
  lay(g, col, there * mix(0.62 + 0.3 * k.x, 0.95, LIT * 0.7) * (1.0 - 0.6 * still));
  if (LIT > 0.0) for (int i = 0; i < 4; i++) { // others open in it, here and there, and shut
    float n = float(i), s = uTime * (0.21 + 0.05 * h1(n)) + h1(n + 5.0), turn = floor(s);
    float at = 20.0 + n * 42.0 + 17.0 * h1(n + turn * 3.0);
    float open = smoothstep(0.08, 0.2, fract(s)) * (1.0 - smoothstep(0.8, 0.9, fract(s))) * LIT * (1.0 - still) * smoothstep(3.0, 9.0, FULL - at);
    if (open < 0.03) continue;
    eye(g, p - vec2(at, 0.0), vec2(6.4, 3.7 * open), vec2(1.7 * sin(uTime * 0.7 + n * 2.0), 0.0), 2.5, 1.15, smoothstep(0.03, 0.4, open));
  }
}
void pool(inout vec4 g, vec2 c, float r) { // the sign itself: an eye that opens as it fills
  float share = max(max(uHas.x, uHas.y), LIT), still = smoothstep(0.0, 0.7, ENDS);
  vec2 k = haze(c + 30.0);
  lay(g, mix(vec3(0.2, 0.11, 0.29), VIOLET * 0.8, k.x), (0.2 + 0.55 * share) * (0.45 + 0.55 * k.x) * (1.0 - still));
  float s = clamp(c.x / 11.2, -1.0, 1.0);
  float blink = smoothstep(0.05, 0.0, abs(fract(uTime * 0.19) - 0.5)) * step(0.5, h1(floor(uTime * 0.19)));
  float open = (smoothstep(0.0, 1.0, share) * 0.86 + 0.18 * LIT + 0.25 * exp(-TOOK * 5.0)) * (1.0 - blink) * (1.0 - still);
  float at = floor(uTime * 1.3), from_ = smoothstep(0.0, 0.12, fract(uTime * 1.3)); // it starts from one thing to the next
  vec2 was = vec2(h1(at - 1.0), h1(at + 40.0)) - 0.5, now_ = vec2(h1(at), h1(at + 41.0)) - 0.5;
  vec2 look = mix(was, now_, from_) * vec2(7.0, 2.4) * (1.0 - 0.75 * LIT);
  vec3 skin = mix(vec3(0.36, 0.24, 0.44), vec3(0.6, 0.47, 0.68), smoothstep(5.0, -7.0, c.y));
  float socket = smoothstep(1.0, 0.72, length(c / vec2(12.0, 9.2))), wakes = smoothstep(0.08, 0.3, share);
  lay(g, skin * (0.72 + 0.28 * smoothstep(0.0, 1.0, abs(c.y) / 9.0)), socket * (0.12 + 0.4 * wakes + 0.33 * share) * (1.0 - 0.6 * still));
  lay(g, vec3(0.88, 0.81, 0.88), graven(c, s) * (1.0 - smoothstep(0.15, 0.62, share)) * 0.92); // it is there from the first, on the lids, and goes as they part
  eye(g, c, vec2(11.2, 7.4 * open), look, 5.0, mix(1.5, 2.9, LIT) + 0.5 * LIT * sin(uTime * 5.3), wakes);
  float lash = 0.0; // and its lashes, by which it is an eye while it blinks and when it has gone to sleep
  for (int i = 0; i < 5; i++) {
    float n = float(i) - 2.0, lx = n * 4.2, ly = 7.4 * open * (1.0 - lx * lx / 125.0);
    vec2 o = c - vec2(lx, ly + 0.2);
    lash = max(lash, smoothstep(0.7, 0.2, abs(o.x - o.y * n * 0.2)) * smoothstep(-0.2, 0.4, o.y) * smoothstep(3.4, 2.4, o.y));
  }
  lay(g, vec3(0.93, 0.84, 0.98), lash * 0.85 * smoothstep(0.3, 0.6, share) * (1.0 - 0.5 * open) * (1.0 - still * 0.5));
  lay(g, vec3(0.93, 0.84, 0.98), smoothstep(0.85, 0.25, abs(c.y - 1.2 * (1.0 - s * s))) * step(abs(c.x), 11.0) * (1.0 - smoothstep(0.02, 0.2, open)) * 0.9 * smoothstep(0.3, 0.6, share));
}
/** What is seen of it beside itself: its ring, and the glass as far as the haze has come in it. */
float beside(vec2 q) {
  float line = smoothstep(1.5 + uPx * 0.4, 0.2, abs(body(q) + 0.3));
  float in_ = 0.3 * inside(-body(q));
  return max(line, in_) * smoothstep(FULL + 3.0, FULL - 26.0, q.x - FROM);
}
void behind(inout vec4 it, vec2 q) { // it is seen twice, and a third time, and no two of them keep time
  float wide = (smoothstep(0.35, 1.0, uHas.x) * 1.5 + LIT * 3.6 + 9.0 * exp(-TOOK * 3.6)) * (1.0 - smoothstep(0.0, 0.8, ENDS));
  if (wide < 0.05) return;
  vec2 a = vec2(sin(uTime * 1.1), cos(uTime * 0.83)) * vec2(1.2, 0.75) * wide, b = vec2(sin(uTime * 0.71 + 2.4), cos(uTime * 1.27 + 1.0)) * vec2(1.1, 0.95) * wide;
  float on = smoothstep(0.0, 2.0, wide);
  float k = haze(q + 11.0).x;
  lay(it, VIOLET, beside(q - a) * 0.66 * on * (0.5 + 0.5 * k));
  lay(it, vec3(0.62, 0.56, 0.72), beside(q - b) * 0.48 * on * (1.1 - 0.6 * k));
}
void over(inout vec4 it, vec2 q) {}`;

const GAZE = /* glsl */ `
const vec3 TONE = vec3(0.79, 0.65, 0.93);
void within(inout vec4 g, vec2 p, float w) { // a light that looks: slit pupils open in it, one after another
  float mist = cloud(vec3(p.x * 0.05 - uTime * 0.3, w * 0.6, uTime * 0.16));
  float e = p.x - FULL + 0.8 - 2.2 * (1.0 - w * w);
  float there = smoothstep(0.9, -0.9, e) * step(0.3, FULL);
  lay(g, TONE * 0.5, smoothstep(0.0, 8.0, WAS - p.x) * inside(e) * 0.4);
  vec3 col = TONE * (0.5 + 0.6 * mist) * (1.05 - 0.45 * w * w);
  col = mix(col, vec3(1.0, 0.98, 0.95), exp(-sq(w / 0.5)) * (0.2 + 0.25 * mist) + exp(-sq((e + 0.9) / 0.8)) * 0.6);
  float i = floor(p.x / 23.0), big = 0.6 + 0.55 * h1(i + 11.0), at = (i + 0.5) * 23.0 + 10.0 * (h1(i + 29.0) - 0.5); // no two of them alike, and none as far from the next as the last
  float open = smoothstep(2.0, 12.0, FULL - at) * (1.0 - smoothstep(0.06, 0.0, abs(fract(uTime * 0.23 + h1(i)) - 0.5)));
  vec2 o = vec2(p.x - at - 1.2 * sin(uTime * (0.5 + 0.3 * h1(i + 5.0)) + i * 2.1), p.y);
  float far = length(o * vec2(0.86, 1.0)) / (4.9 * big);
  float slit = 1.6 * big * open * (1.0 - sq(abs(o.y) / (BORE * min(0.95, 0.5 + 0.45 * big)))) - abs(o.x);
  col = mix(col, TONE * 0.3, smoothstep(1.35, 0.95, far) * open * 0.85);
  col = mix(col, mix(vec3(0.95, 0.84, 0.5), vec3(0.6, 0.45, 0.2), far), smoothstep(1.02, 0.86, far) * open); // as a cat's in a lamp: the haze of a delirium has no such eyes
  col = mix(col, vec3(0.04, 0.025, 0.06), inside(slit) * open);
  lay(g, col, there * 0.94);
}
void pool(inout vec4 g, vec2 c, float r) {
  float share = uHas.x, mist = cloud(vec3(c * 0.1, uTime * 0.2));
  float e = WELL - 2.0 * WELL * share * 1.02 - c.y;
  lay(g, TONE * (0.34 + 0.34 * mist), smoothstep(1.2, -1.2, e) * smoothstep(0.0, 0.03, share) * 0.8);
}
void behind(inout vec4 it, vec2 q) {}
void over(inout vec4 it, vec2 q) {}`;

const STONE = /* glsl */ `
const vec3 TONE = vec3(0.79, 0.816, 0.776);
/** Grey stone, grained and split. */
vec3 rock(vec2 p, float w, out float own) {
  vec4 k = cells(p * vec2(0.15, 0.22));
  own = k.y;
  float grain = noise(vec3(p * 1.5, 3.0)) * 0.5 + noise(vec3(p * 0.45, 8.0)) * 0.5;
  vec3 col = TONE * (0.34 + 0.36 * grain + 0.16 * (k.y - 0.5)) * (1.12 - 0.42 * smoothstep(-0.7, 1.0, w));
  col += vec3(0.2) * smoothstep(0.16, 0.06, k.x) * step(0.0, k.w + k.z);
  return col * (1.0 - 0.72 * smoothstep(0.08, 0.02, k.x));
}
void within(inout vec4 g, vec2 p, float w) { // it sets, piece by piece
  float own;
  vec3 col = rock(p, w, own);
  float e = p.x - FULL + 2.0 - (own - 0.4) * 7.0 * smoothstep(0.0, 8.0, FULL) - (noise(vec3(p * 0.7, 1.0)) - 0.5) * 2.0;
  float dust = smoothstep(0.55, 0.7, noise(vec3(p * 1.1, 5.0)));
  lay(g, TONE * 0.45, smoothstep(0.0, 6.0, max(WAS, FULL + 6.0 * step(1.0, FULL)) - p.x) * inside(e) * dust * 0.7);
  col = mix(col, TONE * 1.05, exp(-sq((e + 0.5) / 0.6)) * 0.6);
  lay(g, col, inside(-e) * step(0.3, FULL));
}
void pool(inout vec4 g, vec2 c, float r) {
  float own, share = uHas.x;
  vec3 col = rock(c + 40.0, c.y / WELL * 0.7, own) * 0.82;
  float e = WELL - 2.0 * WELL * share * 1.05 - c.y - (own - 0.5) * 6.0 * (1.0 - share);
  lay(g, mix(col, TONE, exp(-sq((e + 0.5) / 0.6)) * 0.5), inside(-e) * smoothstep(0.0, 0.03, share));
}
void behind(inout vec4 it, vec2 q) {}
void over(inout vec4 it, vec2 q) { // and lies on the glass in a crust
  float x = q.x - FROM, off = abs(q.y) - GLASS;
  if (off < -2.5 || off > 4.0 || uHas.x < 0.1) return;
  float lump = noise(vec3(x * 0.33, q.y < 0.0 ? 1.0 : 9.0, 2.0)) * 0.7 + noise(vec3(x * 0.9, q.y < 0.0 ? 4.0 : 6.0, 2.0)) * 0.3;
  float tall = (lump - 0.42) * 8.0 * smoothstep(0.1, 0.8, uHas.x) * smoothstep(FULL - 2.0, FULL - 14.0, x) * smoothstep(-1.0, 3.0, x);
  float own;
  vec3 col = rock(q, q.y < 0.0 ? -0.5 : 0.8, own);
  lay(it, col, inside(tall - off) * smoothstep(-2.5, -1.2, off) * smoothstep(0.1, 0.6, tall));
}`;

export const MATTER: Readonly<Record<PhialMatter, string>> = { bleed: BLEED, poison: POISON, burn: BURN, frost: FROST, delirium: DELIRIUM, gaze: GAZE, stone: STONE };
