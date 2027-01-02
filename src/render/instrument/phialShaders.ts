/**
 * The gauges of the afflictions on the graphics card (docs/AFFLICTION_LOOKS.md §4, "The gauges"; 2027-01-02): a round well of glass in brass and a glass let into it, of one make with the vessels of blood and breath
 * (glassShaders.ts), each filled by what its affliction is (phialMatter.ts). One program for each matter, so that the card works out no more than what is in the glass.
 */

import { PHIAL, type PhialMatter } from '../../data/gaugeTuning';
import { HEAD, TUBE } from './glassShaders';
import { MATTER } from './phialMatter';

const f = (v: number): string => (Number.isInteger(v) ? `${v}.0` : String(v));

const SHARED = /* glsl */ `
${HEAD}
${TUBE}
uniform vec4 uAt; // the middle of the well, how long the glass is, how much of all of it is to be seen
uniform vec4 uHas; // what has gathered, what is left of what has hold of him, what it was a moment ago (0..1 each), how far it has hold
uniform vec4 uGoes; // whether it rises (1) or runs off (-1), seconds since it took hold, how far it is ended by a dose, the heart's strokes so far
const float WELL = ${f(PHIAL.well)}, RIM = ${f(PHIAL.rim)}, FROM = ${f(PHIAL.from)}, GLASS = ${f(PHIAL.glass)}, BORE = ${f(PHIAL.bore)};

float LONG, FILL, REST, FULL, WAS, LIT, FLOW, TOOK, ENDS; // (the lengths in pixels of the glass)

float sq(float a) { // (a power of what is under nothing is no number on some cards)
  return a * a;
}
float h1(float n) {
  return fract(sin(n * 91.3458 + 4.7) * 47453.5453);
}
vec2 turned(vec2 p, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
/** Cells of one size, no two alike: how near the nearest border is (x), the cell's own number (y), where its middle lies from the point (zw). */
vec4 cells(vec2 p) {
  vec2 i = floor(p), r = p - i;
  float near = 9.0, next = 9.0, own = 0.0;
  vec2 mid = vec2(0.0);
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
    vec2 g = vec2(float(a), float(b));
    vec2 o = g + vec2(hash(vec3(i + g, 1.0)), hash(vec3(i + g, 7.0))) * 0.9 - r;
    float d = length(o);
    if (d < near) {
      next = near;
      near = d;
      own = hash(vec3(i + g, 13.0));
      mid = o;
    } else next = min(next, d);
  }
  return vec4(next - near, own, mid);
}
/** How far out of brass or glass the point is: under 0 in it. */
float body(vec2 q) {
  float tube = max(abs(q.y) - GLASS, max(FROM - q.x, q.x - FROM - LONG - 4.0));
  return min(length(q) - RIM, tube);
}
/** The heart: a stroke and a lesser one after it. */
float stroke(float at) {
  float s = fract(at);
  return exp(-s * 8.0) + 0.55 * exp(-sq((s - 0.25) / 0.06));
}
`;

const MAIN = /* glsl */ `
void main() {
  LONG = uAt.z;
  FILL = uHas.x * LONG;
  REST = uHas.y * LONG;
  FULL = max(FILL, REST);
  WAS = max(uHas.z * LONG, FULL);
  LIT = uHas.w;
  FLOW = uGoes.x;
  TOOK = uGoes.y;
  ENDS = uGoes.z;
  vec2 q = vAt - uAt.xy;
  vec4 it = vec4(0.0);
  float x = q.x - FROM, y = q.y;
  float far = max(body(q - vec2(0.0, 1.5)) + 1.5, 0.0);
  lay(it, vec3(0.0), 0.6 * exp(-far / 2.7));
  behind(it, q);

  // the glass
  float tube = inside(GLASS - abs(y)) * inside(LONG + 0.6 - x) * inside(x + 1.0);
  if (tube > 0.0) {
    float v = y / GLASS, w = clamp(y / BORE, -1.0, 1.0), bore = inside(BORE - abs(y));
    vec4 g = vec4(mix(vec3(0.05, 0.044, 0.056), vec3(0.022, 0.018, 0.028), smoothstep(-0.8, 0.6, v)), 0.88);
    lay(g, vec3(0.2, 0.2, 0.24), (1.0 - bore) * 0.4);
    vec4 m = vec4(0.0);
    within(m, vec2(x, y), w);
    m *= bore;
    g = vec4(m.rgb + g.rgb * (1.0 - m.a), m.a + g.a * (1.0 - m.a));
    rod(g, v, x + 20.0, 1.0);
    it = g * tube + it * (1.0 - g.a * tube);
  }
  if (x > -8.0) fittings(it, x, y, GLASS, LONG);

  // the well: it swells for a moment as the affliction takes hold
  float pop = 1.0 + 0.2 * exp(-TOOK * 6.0) * cos(TOOK * 17.0) * step(TOOK, 2.0);
  vec2 c = q / pop;
  float r = length(c);
  float round_ = inside(RIM - r);
  if (round_ > 0.0) {
    vec2 way = c / max(r, 0.001);
    float s = (r - (WELL + RIM) * 0.5) / ((RIM - WELL) * 0.5);
    vec3 metal = brass(normalize(vec3(way * s * 0.95, sqrt(max(1.0 - s * s * 0.9, 0.03)))));
    metal *= 1.0 - 0.5 * smoothstep(0.55, 1.0, abs(s));
    vec4 g = vec4(mix(vec3(0.075, 0.066, 0.086), vec3(0.024, 0.02, 0.03), smoothstep(-0.9, 0.5, c.y / WELL)), 1.0);
    vec4 m = vec4(0.0);
    pool(m, c, r);
    g.rgb = m.rgb + g.rgb * (1.0 - m.a);
    g.rgb *= 1.0 - 0.62 * smoothstep(WELL - 4.0, WELL, r) * (0.65 - 0.35 * dot(way, vec2(-0.6, -0.75))); // it lies deep in its ring
    float sky = smoothstep(WELL - 0.6, WELL - 2.2, r) * smoothstep(WELL - 4.6, WELL - 2.4, r) * smoothstep(0.45, 1.0, dot(way, normalize(vec2(-0.6, -0.75))));
    g.rgb += vec3(0.8, 0.86, 1.0) * sky * 0.34;
    vec3 all = mix(g.rgb, metal, inside(r - WELL));
    all *= 1.0 - 0.7 * exp(-sq((r - WELL) / 0.5));
    it = vec4(all * round_ + it.rgb * (1.0 - round_), round_ + it.a * (1.0 - round_));
  }
  over(it, q);
  colour = clamp(it, 0.0, 1.0) * uAt.w;
}`;

/** The gauge that holds \`matter\`. */
export const phialFrag = (matter: PhialMatter): string => `${SHARED}${MATTER[matter]}${MAIN}`;
