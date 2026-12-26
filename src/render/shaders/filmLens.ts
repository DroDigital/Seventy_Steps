/**
 * The lens of a film (2026-12-25; 2026-12-26, asked for: better post-processing: in passes of its own, in light and not in the screen's colours, so that a lamp out of focus opens
 * into a bright disc and no dots are left along an edge). `HALVE_FRAG`: the picture at half its size, and how far each point of it is spread, before what is sharp (below 0) or behind it.
 * `WIDEST_FRAG`: the widest spread of what is before the sharp about each place, for it lies over its own edge. `SPREAD_FRAG`: the points gathered, what is behind and what is before apart.
 * `FILL_FRAG`: what is left between the points. The print lays them over the sharp picture (shaders/filmFinish.ts).
 */

import { VIEW_GLSL } from './filmView';

/** The spread of a point `z` metres off, as a share of the picture's height: below 0 before what is sharp. */
export const SPREAD_GLSL = /* glsl */ `
uniform vec3 uLens; // metres to what is sharp, how wide the lens is open (a share of the picture's height), and how far from it still counts as sharp
float spreadAt(float z) {
  float off = (z - uLens.x) / max(z, 0.05);
  return sign(off) * clamp((abs(off) - uLens.z) * 1.4, 0.0, 1.0) * uLens.y;
}
`;

export const HALVE_FRAG = /* glsl */ `
${VIEW_GLSL}
${SPREAD_GLSL}
uniform sampler2D tFrom; // whole, in light
void main() {
  vec2 px = 1.0 / uRes; // the whole picture's
  vec2 uv = gl_FragCoord.xy * 2.0 * px;
  vec4 sum = vec4(0.0);
  float count = 0.0, most = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 at = uv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px;
    vec3 c = max(texture(tFrom, at).rgb, 0.0);
    float s = spreadAt(metres(at));
    float w = 1.0 / (1.0 + 0.12 * max(max(c.r, c.g), c.b));
    sum += vec4(c, s) * w;
    count += w;
    if (abs(s) > abs(most)) most = s;
  }
  sum /= count;
  gl_FragColor = vec4(sum.rgb, most < 0.0 ? most : sum.a);
}
`;

export const WIDEST_FRAG = /* glsl */ `
uniform sampler2D tFrom;
uniform vec2 uRes; // its own
uniform vec2 uWay;
uniform float uFirst;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float most = 0.0;
  for (int i = -5; i <= 5; i++) {
    float s = uFirst > 0.5 ? max(-texture(tFrom, uv + uWay * float(i) / uRes).a, 0.0) : texture(tFrom, uv + uWay * float(i) / uRes).r;
    most = max(most, s);
  }
  gl_FragColor = vec4(most, 0.0, 0.0, 1.0);
}
`;

export const SPREAD_FRAG = /* glsl */ `
uniform sampler2D tFrom;
uniform sampler2D tWidest;
uniform vec2 uRes; // its own
const int POINTS = 56;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 round_ = vec2(uRes.y / uRes.x, 1.0);
  vec4 here = texture(tFrom, uv);
  float px = 1.0 / uRes.y;
  float before = texture(tWidest, uv).r;
  float reach = max(abs(here.a), before);
  if (reach < 0.4 * px) {
    gl_FragColor = vec4(here.rgb, 0.0);
    return;
  }
  vec4 far = vec4(here.rgb, 1.0), near = vec4(0.0);
  float soft = px * 1.2;
  for (int i = 0; i < POINTS; i++) {
    float k = sqrt((float(i) + 0.6) / float(POINTS));
    float a = float(i) * 2.399963;
    vec4 s = texture(tFrom, uv + vec2(cos(a), sin(a)) * round_ * k * reach);
    float off = k * reach;
    float back = min(max(s.a, 0.0), max(here.a, 0.0) * 1.15 + px * 0.5); // (what lies behind does not wash over the edge of what is sharp)
    float w = smoothstep(off - soft, off + soft, back);
    far += vec4(s.rgb, 1.0) * w;
    float n = smoothstep(off - soft, off + soft, -s.a);
    near += vec4(s.rgb, 1.0) * n;
  }
  float over = near.a / float(POINTS);
  if (here.a < 0.0) over = max(over, smoothstep(0.3 * px, 1.5 * px, -here.a) * 0.999);
  else over = smoothstep(0.02, 0.62, over);
  near.rgb /= max(near.a, 1e-4);
  far.rgb /= far.a;
  gl_FragColor = vec4(near.a > 0.5 ? mix(far.rgb, near.rgb, over) : far.rgb, over);
}
`;

export const FILL_FRAG = /* glsl */ `
uniform sampler2D tFrom;
uniform vec2 uRes; // its own
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, px = 1.0 / uRes;
  vec4 c = texture(tFrom, uv) * 4.0;
  c += 2.0 * (texture(tFrom, uv + vec2(px.x, 0.0)) + texture(tFrom, uv - vec2(px.x, 0.0)) + texture(tFrom, uv + vec2(0.0, px.y)) + texture(tFrom, uv - vec2(0.0, px.y)));
  c += texture(tFrom, uv + px) + texture(tFrom, uv - px) + texture(tFrom, uv + vec2(px.x, -px.y)) + texture(tFrom, uv + vec2(-px.x, px.y));
  gl_FragColor = c / 16.0;
}
`;
