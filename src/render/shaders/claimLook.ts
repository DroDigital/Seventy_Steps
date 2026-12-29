/**
 * What the thing in the night sky looks like (docs/OUTSIDENESS.md 4). This one file is the painting; everything else about it stands: when and
 * how far each thing happens (data/claimScene.ts), the square of the sky it is drawn into (shaders/claimMarch.ts, claimSky.ts) and how the
 * sky shows that square (shaders/claimDome.ts). Another painting is another file with these same four exports, and can be tried without
 * touching this one: `node tools/claim_studio.mjs <out> --look <file>`, `node tools/claim_shots.mjs <out> --look <file>`.
 *
 * THE CONTRACT
 *
 * 1. `CLAIM_LOOK_GLSL` must define
 *
 *        vec4 claimLook(vec3 ray)
 *
 *    ray    the direction looked in, of length 1, in the thing's own frame: x to the right, y up, z toward its middle (0, 0, 1 is its middle).
 *           `ray.xy / ray.z` is the flat patch it is drawn on: there the tips of its petals lie `tan(uClaimSize)` from the middle. ray.z is never
 *           under 0.51.
 *    back   rgb: the colour as the screen shows it at the default brightness, display sRGB, 0 to 0.94, not multiplied by a.
 *           a: its presence, 0 to 1: 0 is the game's own sky, 1 is wholly this. Between the two the sky dithers from one to the other by the 4 by 4
 *           pattern, so a presence of a half is every second pixel; let what is thin fade into darkness first and into absence after.
 *           It must be 0 well inside the square's edge: past nine tenths of the way out it is faded for you.
 *    It must be a function of what is given below and of nothing else (no gl_FragCoord, no derivatives), and the same for the same numbers, so that
 *    any second can be photographed twice.
 *
 *    Given (shares are 0 to 1; data/claimScene.ts says second by second what each does):
 *      float uClaimTime        its own seconds. All movement of its own by this; with reduced motion it runs at a third
 *      float uClaimSize        radians from its middle to the tips of the petals: 0.09 at first, 0.8 at the most
 *      float uClaimDark        the dark place between the stars it comes out of
 *      float uClaimDust        the gold dust in that dark
 *      float uClaimOpen        0 a closed bud, 1 unfolded whole
 *      float uClaimTurn        its colour, 0 to 2: gold 0, carmine 1, indigo 2. To creep in from the rim: the look's own business
 *      float uClaimBlend       all three colours at once, for one breath
 *      float uClaimNear        0 a thing of the far sky, 1 nearer than the chimney it was behind: parallax, haze, size of the grain
 *      float uClaimRoll        radians it has turned about its middle, anticlockwise (0 with reduced motion)
 *      vec2  uClaimGaze        where the eye rests from its middle, radians, right and up, a beat late already: 0, 0 is looked straight at
 *      float uClaimPetal[20]   how far each petal has closed over the middle; 0 is the first to close and lies outermost
 *      float uClaimMinutes     how plainly his own last minutes are seen in the folds
 *      float uClaimFigure      the small figure with a lamp, seen from behind, in the middle
 *      float uClaimHead        how far it has lifted its head
 *      float uClaimShaft       the light that falls on it
 *      vec3  claimPast(float ago, vec2 at)   his last minutes as eight pictures: ago 0 the latest to 7 the oldest (20 s between two), at 0 to 1 across
 *                              and up (outside is held at the edge). Raw and dark, as the lens drew them: brighten and tint them. Black if there are none.
 *
 * 2. `CLAIM_BUD_GLSL` must define what stays of it, closed, in every later night, and is drawn by the sky itself at the picture's own sharpness:
 *
 *        vec4 claimBud(vec2 q, float size, float turn, float time)
 *
 *    q in radii of it (its edge is at length 1; you are asked out to 2.5, for a glow); size its radius in radians (0.017 to 0.105: 5 to 33 pixels at
 *    640 by 360, so draw less in a small one); turn its colour as above; time seconds. Returned as above. It shares names with nothing else if every
 *    name in it begins with `bud`; it may not call what stands in CLAIM_LOOK_GLSL.
 *
 * 3. `CLAIM_COLOURS`: every colour the thing may ever show, 8 to 32 of them, display sRGB, 0 to 1. Each of its pixels is snapped to the nearest of
 *    these after it has been read from its square, so its edges are as sharp as the picture. No red redder than (0.69, 0.141, 0.204), no channel over
 *    0.94, no green, no purple.
 * 4. `CLAIM_GRAIN`: how far a colour is pushed to and fro by the 4 by 4 pattern before it is snapped (0 flat areas with hard borders; about the distance
 *    between two neighbours of the list gives smooth gradients; more looks like dirt).
 *
 * WHAT IT MAY COST. It is drawn 192 x 192 to 384 x 384 times every second frame. 24 to 48 steps of a march with one or two folds each, or twenty petals as
 * here; every loop bounded by a constant; no texture but his last minutes. Comments inside the GLSL are shipped with it, so none stand there.
 * No additive blending, no packUnorm2x16. Names of your own must not begin with `uClaim` or `claimPast`.
 *
 * This one is the plain first painting: a soft gold flower of twenty overlapping folds, lit from behind, which opens, turns and closes.
 */

export const CLAIM_COLOURS: readonly (readonly [number, number, number])[] = [
  [0.022, 0.016, 0.022], // the dark it comes out of
  [0.075, 0.045, 0.03],
  [0.155, 0.09, 0.04], // gold, from its shadow to its light
  [0.27, 0.165, 0.062],
  [0.41, 0.262, 0.092],
  [0.57, 0.39, 0.145],
  [0.73, 0.54, 0.225],
  [0.86, 0.7, 0.36],
  [0.93, 0.84, 0.58],
  [0.94, 0.915, 0.79],
  [0.13, 0.026, 0.045], // carmine
  [0.29, 0.05, 0.082],
  [0.48, 0.09, 0.135],
  [0.69, 0.141, 0.204],
  [0.76, 0.38, 0.29], // where it is thin and the light comes through
  [0.045, 0.045, 0.12], // indigo
  [0.1, 0.105, 0.26],
  [0.18, 0.195, 0.43],
  [0.33, 0.37, 0.62],
  [0.6, 0.66, 0.83],
];

export const CLAIM_GRAIN = 0.11;

const RAMPS = `
vec3 NAMEGold(float l) {
  vec3 c = mix(vec3(0.03, 0.018, 0.02), vec3(0.27, 0.165, 0.062), smoothstep(0.0, 0.3, l));
  c = mix(c, vec3(0.73, 0.54, 0.225), smoothstep(0.25, 0.68, l));
  return mix(c, vec3(0.94, 0.915, 0.79), smoothstep(0.66, 1.0, l));
}
vec3 NAMECarmine(float l) {
  vec3 c = mix(vec3(0.025, 0.012, 0.022), vec3(0.29, 0.05, 0.082), smoothstep(0.0, 0.34, l));
  c = mix(c, vec3(0.69, 0.141, 0.204), smoothstep(0.3, 0.78, l));
  return mix(c, vec3(0.76, 0.38, 0.29), smoothstep(0.82, 1.0, l));
}
vec3 NAMEIndigo(float l) {
  vec3 c = mix(vec3(0.02, 0.018, 0.04), vec3(0.1, 0.105, 0.26), smoothstep(0.0, 0.32, l));
  c = mix(c, vec3(0.33, 0.37, 0.62), smoothstep(0.28, 0.74, l));
  return mix(c, vec3(0.6, 0.66, 0.83), smoothstep(0.76, 1.0, l));
}
vec3 NAMEHue(float l, float turn) {
  return turn < 1.0 ? mix(NAMEGold(l), NAMECarmine(l), clamp(turn, 0.0, 1.0)) : mix(NAMECarmine(l), NAMEIndigo(l), clamp(turn - 1.0, 0.0, 1.0));
}`;

export const CLAIM_LOOK_GLSL = /* glsl */ `
${RAMPS.replaceAll('NAME', 'fold')}

float foldHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float foldNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(foldHash(i), foldHash(i + vec2(1.0, 0.0)), f.x), mix(foldHash(i + vec2(0.0, 1.0)), foldHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec2 foldTurned(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x + s * p.y, c * p.y - s * p.x);
}

float foldDust(vec2 p, float reach) {
  float light = 0.0;
  for (int k = 0; k < 2; k++) {
    float cellSize = k == 0 ? 0.034 : 0.061;
    vec2 q = foldTurned(p, uClaimTime * (k == 0 ? 0.006 : -0.004)) / cellSize + float(k) * 19.0;
    vec2 cell = floor(q);
    float h = foldHash(cell + 3.7);
    vec2 at = 0.25 + 0.5 * vec2(foldHash(cell + 1.3), foldHash(cell + 8.1));
    float grain = 1.0 - smoothstep(0.05, 0.17, length(fract(q) - at));
    float there = step(0.62, h) * (0.55 + 0.45 * sin(uClaimTime * 0.35 + h * 40.0));
    light = max(light, grain * there);
  }
  float cloud = foldNoise(p * 7.0 + vec2(uClaimTime * 0.02, 4.0)) * foldNoise(p * 15.0 - vec2(3.0, uClaimTime * 0.015));
  return (light * 0.8 + cloud * 0.62) * (1.0 - smoothstep(0.35 * reach, reach, length(p)));
}

vec3 foldFigure(vec2 p, float tall) {
  vec2 q = p / tall;
  q.y += 0.5;
  float lift = uClaimHead;
  vec2 crown = q - vec2(0.0, mix(0.86, 0.885, lift));
  float head = length(crown * vec2(1.0, 0.86)) - 0.062;
  vec2 brimAt = q - vec2(0.0, mix(0.915, 0.9, lift));
  float brim = max(abs(brimAt.x) - 0.115, abs(brimAt.y) - mix(0.016, 0.03, lift));
  float hat = max(abs(q.x) - 0.062, abs(q.y - mix(0.95, 0.93, lift)) - 0.045);
  float coat = max(abs(q.x) - mix(0.17, 0.105, smoothstep(0.1, 0.78, q.y)), abs(q.y - 0.42) - 0.38);
  float legs = max(abs(abs(q.x) - 0.055) - 0.035, abs(q.y - 0.05) - 0.06);
  float body = min(min(min(head, brim), min(hat, coat)), legs);
  float arm = max(abs(q.x - mix(0.19, 0.15, smoothstep(0.35, 0.72, q.y))) - 0.032, abs(q.y - 0.54) - 0.2);
  body = min(body, arm);
  float lamp = length(q - vec2(0.225, 0.3));
  return vec3(1.0 - smoothstep(-0.006, 0.012, body), exp(-lamp * lamp * 260.0), exp(-lamp * 6.5));
}

vec4 claimLook(vec3 ray) {
  vec2 p = ray.xy / ray.z;
  float size = tan(uClaimSize);
  float r = length(p);
  float rim = r / size;
  vec3 col = vec3(0.026, 0.018, 0.022);
  float presence = uClaimDark * (1.0 - smoothstep(0.75 * size + 0.03, 1.45 * size + 0.12, r));

  float grain = foldDust(p, 1.5 * size + 0.12) * uClaimDust;
  col = mix(col, foldGold(0.25 + 0.62 * grain), clamp(grain * 1.5, 0.0, 1.0));
  presence = max(presence, uClaimDark * smoothstep(0.1, 0.45, grain));

  float three = uClaimBlend * (foldNoise(p / size * 2.6 + uClaimTime * 0.11) - 0.42) * 3.4;
  float creep = uClaimTurn < 1.0 ? clamp(uClaimTurn * 1.9 - 0.9 * (1.0 - clamp(rim, 0.0, 1.0)), 0.0, 1.0) : uClaimTurn;
  float hue = clamp(creep + three, 0.0, 2.0);

  for (int i = 0; i < 20; i++) {
    float k = float(i) / 19.0;
    float shut = uClaimPetal[i];
    float opened = smoothstep(0.42 * k, 0.42 * k + 0.58, uClaimOpen);
    float own = foldHash(vec2(float(i), 2.0));
    vec2 q = p - uClaimGaze * (0.015 + 0.2 * k * uClaimNear) * size;
    q = foldTurned(q, -(float(i) * 2.39996 + uClaimRoll + 0.05 * sin(uClaimTime * 0.23 + float(i))));
    float len = size * mix(1.0, 0.36, k) * (0.88 + 0.2 * own) * mix(0.16, 1.0, opened);
    float root = mix(-0.14, 0.86, shut) * len;
    float tip = mix(1.0, -0.2, shut) * len;
    float span = tip - root;
    span = abs(span) < 0.12 * len ? 0.12 * len * (span < 0.0 ? -1.0 : 1.0) : span;
    float s = (q.y - root) / span;
    float sway = 0.05 * len * sin(s * 4.2 + uClaimTime * 0.31 + own * 6.3) * s;
    float full = pow(clamp(s, 0.0, 1.0), 0.6);
    float wide = len * mix(0.4, 0.13, shut) * mix(0.5, 1.0, opened) * sqrt(max(4.0 * full * (1.0 - full), 0.0));
    float across = (q.x - sway) / max(wide, 0.0005);
    float inside = s > 0.0 && s < 1.0 ? 1.0 - smoothstep(0.9, 1.0, abs(across)) : 0.0;
    float under = s > -0.1 && s < 1.1 ? 1.0 - smoothstep(0.8, 1.9, abs(q.x - sway) / (wide + 0.05 * len)) : 0.0;
    col *= 1.0 - 0.55 * under * opened;
    if (inside <= 0.0) continue;
    float edge = pow(abs(across), 3.5);
    float ruffle = 0.5 + 0.5 * sin(across * 5.0 + s * 3.0 + own * 9.0 + uClaimTime * 0.19);
    float lit = 0.16 + 0.44 * edge + 0.22 * smoothstep(0.55, 1.0, s) + 0.14 * ruffle * (1.0 - edge);
    lit += 0.42 * exp(-r / (0.3 * size)) * (1.0 - shut);
    lit *= mix(0.85, 1.12, k);
    float joint = exp(-pow((s - 0.42) * 13.0, 2.0)) + exp(-pow((s - 0.72) * 15.0, 2.0));
    lit = mix(lit, 0.2 + 0.5 * (1.0 - across * across) - 0.2 * joint, shut);
    vec3 paint = foldHue(clamp(lit, 0.0, 1.0), hue);
    if (uClaimMinutes > 0.01) {
      vec3 was = claimPast(mod(float(i), 8.0), vec2(0.5 + 0.42 * across, s));
      float seen = dot(was, vec3(0.3, 0.6, 0.1));
      paint = mix(paint, foldHue(clamp(0.1 + 2.6 * seen, 0.0, 0.95), hue), 0.75 * uClaimMinutes * (1.0 - edge));
    }
    col = mix(col, paint, inside * mix(0.9, 1.0, shut));
    presence = max(presence, inside * smoothstep(0.0, 0.08, uClaimOpen));
  }

  vec2 core = p - uClaimGaze * (0.015 + 0.2 * uClaimNear) * size;
  float seed = exp(-dot(core, core) / (0.006 * size * size)) * smoothstep(0.1, 0.5, uClaimOpen) * (1.0 - uClaimPetal[19]);
  col = mix(col, foldHue(0.9, hue), 0.85 * seed);

  if (uClaimFigure > 0.001) {
    float behind = exp(-dot(p, p) / (0.085 * size * size)) * uClaimFigure;
    col = mix(col, foldHue(0.35 + 0.6 * behind, max(hue - 0.55, 0.0)), 0.92 * behind);
    float beam = exp(-pow(p.x / ((0.09 + 0.05 * p.y / size) * size), 2.0)) * smoothstep(-0.26 * size, -0.1 * size, p.y) * (1.0 - smoothstep(0.5 * size, 1.1 * size, p.y)) * uClaimShaft;
    col = mix(col, vec3(0.9, 0.62, 0.36), 0.62 * beam);
    vec3 man = foldFigure(p, 0.42 * size);
    vec3 cloth = mix(vec3(0.05, 0.03, 0.035), vec3(0.93, 0.84, 0.58), uClaimShaft * max(smoothstep(0.7, 0.98, p.y / (0.42 * size) + 0.5), 0.9 * man.z));
    col = mix(col, cloth, man.x * uClaimFigure);
    col = mix(col, vec3(0.93, 0.84, 0.58), clamp(man.y + 0.3 * man.z, 0.0, 1.0) * uClaimFigure);
  }

  for (int i = 0; i < 9; i++) {
    float n = float(i);
    vec2 at = vec2(foldHash(vec2(n, 5.0)) - 0.5, foldHash(vec2(n, 9.0)) - 0.5) * 1.5 * size + uClaimGaze * 0.12 * uClaimNear * size;
    float star = 1.0 - smoothstep(0.0022, 0.0062, length(p - at));
    col = mix(col, vec3(0.94, 0.915, 0.79), star * uClaimOpen);
  }
  return vec4(col, clamp(presence, 0.0, 1.0));
}
`;

export const CLAIM_BUD_GLSL = /* glsl */ `
${RAMPS.replaceAll('NAME', 'bud')}
vec4 claimBud(vec2 q, float size, float turn, float time) {
  float r = length(q);
  float fine = smoothstep(0.02, 0.05, size);
  vec3 col = budHue(0.12, turn);
  float presence = 0.0;
  float glow = exp(-r * r * 1.4) * (0.4 + 0.05 * sin(time * 0.5));
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 2.39996 + 0.06 * sin(time * 0.21 + float(i));
    vec2 p = vec2(cos(a) * q.x + sin(a) * q.y, cos(a) * q.y - sin(a) * q.x);
    float s = p.y + 0.42 - 0.03 * float(i);
    float len = 1.36 - 0.1 * float(i);
    float full = clamp(s / len, 0.0, 1.0);
    float wide = 0.5 * sqrt(max(4.0 * full * (1.0 - full), 0.0)) * (1.0 - 0.3 * full);
    float across = abs(p.x) / max(wide, 0.001);
    float inside = 1.0 - smoothstep(0.86, 1.0, across);
    float lit = 0.4 + 0.5 * pow(min(across, 1.0), 3.0) + 0.3 * full * (1.0 - fine) - 0.24 * fine * (1.0 - full);
    col = mix(col, budHue(clamp(lit, 0.0, 1.0), turn), inside);
    presence = max(presence, inside);
  }
  col = mix(budHue(0.3 + glow, turn), col, presence);
  return vec4(col, max(presence, glow * 0.8 * (1.0 - smoothstep(1.4, 2.4, r))));
}
`;
