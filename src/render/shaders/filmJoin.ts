/**
 * How one scene of a film goes over into the next (2026-12-26, asked for: "make the scene transitions way better"; data/film.ts `FilmJoin`). Both run on, and are laid over each other as light: not
 * all of the one gives way at once, but its darks before its lights or the other way about, while the next comes up out of its own brightest things. Both may go out of focus on the way, the lens into
 * the one that ends and back out of what lies there in the next; a light there may burn out both, or the dark close round it and open again. Pure GLSL.
 */

import { LIGHT_GLSL } from './filmView';

export const JOIN_FRAG = /* glsl */ `
${LIGHT_GLSL}
uniform sampler2D tFrom; // the scene that ends...
uniform sampler2D tTo; // ...and the one that begins
uniform vec2 uRes;
uniform float uK; // how far it is
uniform vec4 uHow; // how far out of focus (a share of the height), how much nearer the lens goes, which of the first gives way first, how strongly
uniform vec3 uGlow;
uniform vec2 uRound; // how far the dark closes (0: it does not), and how much nearer the lens still is to the second as it begins
uniform vec4 uAt; // what of the first and what of the second lie on each other
const float MASS = 0.07; // a share of the height: how broad a patch is light or dark as one

// A disc of the picture laid together, its points in a sunflower's order.
vec3 soft(sampler2D t, vec2 uv, float far, float turn) {
  if (far * uRes.y < 0.6) return lightOf(textureLod(t, uv, 0.0).rgb);
  vec3 sum = vec3(0.0);
  float all = 0.0;
  for (int i = 0; i < 44; i++) {
    float r = sqrt((float(i) + 0.5) / 44.0), a = float(i) * 2.39996 + turn;
    vec3 c = lightOf(textureLod(t, uv + far * r * vec2(cos(a) * uRes.y / uRes.x, sin(a)), 0.0).rgb);
    float w = 1.0 + 5.0 * dot(c, LUMA); // (what is bright spreads into discs, as in a lens)
    sum += c * w;
    all += w;
  }
  return sum / all;
}

// 1 in the picture, and nothing a little past its edge.
float within(vec2 p) {
  vec2 past = max(max(-p, p - 1.0), 0.0);
  return 1.0 - smoothstep(0.0, 0.05, max(past.x, past.y));
}

float smooth_(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * (3.0 - 2.0 * x);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float k = smooth_(uK), left = 1.0 - uK;
  float turn = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 mid = mix(uAt.xy, uAt.zw, k); // (what the lens goes into and what it comes out of lie on each other, all the way)
  vec2 pa = uAt.xy + (uv - mid) / (1.0 + uHow.y * uK * uK), pb = uAt.zw + (uv - mid) / (1.0 + uRound.y * left * left);
  vec3 a = soft(tFrom, pa, uHow.x * k, turn) * within(pa);
  vec3 b = soft(tTo, pb, uHow.x * (1.0 - k), turn) * within(pb);
  float lean = uHow.w * abs(uHow.z) * (1.0 - smoothstep(0.55, 1.0, uK)); // (at the end all that is left goes alike)
  float la = 0.0, lb = 0.0;
  if (lean > 0.0) { // which goes first is asked of the masses of light and dark, and not of each pixel: every edge and every grain would be drawn round
    la = clamp(sqrt(dot(soft(tFrom, pa, MASS, turn), LUMA)) * 1.4, 0.0, 1.0);
    lb = clamp(sqrt(dot(soft(tTo, pb, MASS, turn), LUMA)) * 1.4, 0.0, 1.0);
  }
  float stay = uHow.z > 0.0 ? la : 1.0 - la;
  float off = length((uv - mid) * vec2(uRes.x / uRes.y, 1.0));
  float swell = sin(3.14159 * clamp(uK, 0.0, 1.0));
  swell *= swell;
  float burns = step(0.001, max(uGlow.r, max(uGlow.g, uGlow.b))), shut = step(0.001, uRound.x);
  float x = mix(uK, clamp((uK - 0.3) / 0.4, 0.0, 1.0), shut); // (where the dark closes, the one gives way to the other while it is shut)
  float from = burns * 0.35 * (off - 0.45); // (under a light it is where that light is that the next is seen first)
  float going = smooth_(x * (1.0 + lean) - lean * stay - from), coming = smooth_(x * (1.0 + lean) - lean * (1.0 - lb) - from);
  vec3 c = a * (1.0 - going) + b * coming;
  c *= 1.0 + 7.0 * uGlow * swell * exp(-off * off / (0.04 + 0.5 * swell)); // the light burns out what is there, and does not lie before it...
  c += uGlow * swell * swell * 0.5 * exp(-off * off / (0.004 + 0.05 * swell)); // ...but for itself
  float wide = 3.6 * pow(max(uRound.x, 0.01) / 3.6, smooth_(2.3 * min(uK, left)));
  c *= mix(1.0, exp(-off * off / (wide * wide)), shut); // (as a small light leaves what is round it, and not as a hole in a card)
  vec3 shown = shownOf(c);
  shown = shown / (1.0 + max(max(shown.r, max(shown.g, shown.b)) - 0.93, 0.0)); // (no whiter than the print)
  gl_FragColor = vec4(shown, dot(shown, LUMA));
}
`;
