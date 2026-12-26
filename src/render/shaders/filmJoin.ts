/**
 * How one scene of a film goes over into the next (2026-12-26, asked for: "make the scene transitions way better"; data/film.ts `FilmJoin`). Both run on, and are laid over each other as light: not
 * all of the one gives way at once, but its darks before its lights or the other way about, while the next comes up out of its own brightest things. Both may go out of focus on the way, the lens into
 * the one that ends, and a light may swallow the one and give up the other. Pure GLSL.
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
uniform vec4 uAt; // where that light is, at first and at last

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

float smooth_(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * (3.0 - 2.0 * x);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float k = smooth_(uK);
  float turn = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 into = uAt.xy + (uv - uAt.xy) / (1.0 + uHow.y * uK * uK);
  vec3 a = soft(tFrom, into, uHow.x * k, turn);
  vec3 b = soft(tTo, uv, uHow.x * (1.0 - k), turn);
  float la = clamp(sqrt(dot(a, LUMA)) * 1.4, 0.0, 1.0), lb = clamp(sqrt(dot(b, LUMA)) * 1.4, 0.0, 1.0);
  float stay = uHow.z > 0.0 ? la : 1.0 - la, lean = uHow.w * abs(uHow.z);
  vec2 ratio = vec2(uRes.x / uRes.y, 1.0);
  float off = length((uv - mix(uAt.xy, uAt.zw, k)) * ratio);
  float lit = step(0.001, max(uGlow.r, max(uGlow.g, uGlow.b)));
  float from = lit * 0.55 * (off - 0.45); // (under a light it is where that light is that the next is seen first)
  float going = smooth_(uK * (1.0 + lean) - lean * stay - from), coming = smooth_(uK * (1.0 + lean) - lean * (1.0 - lb) - from);
  vec3 c = a * (1.0 - going) + b * coming;
  float swell = sin(3.14159 * clamp(uK, 0.0, 1.0));
  swell *= swell;
  c += uGlow * swell * (1.9 * exp(-off * off / (0.012 + 0.4 * swell * swell)) + 0.34 * swell);
  vec3 shown = shownOf(c);
  shown = shown / (1.0 + max(max(shown.r, max(shown.g, shown.b)) - 0.93, 0.0)); // (no whiter than the print)
  gl_FragColor = vec4(shown, dot(shown, LUMA));
}
`;
