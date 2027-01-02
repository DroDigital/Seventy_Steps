/**
 * The films' print (2026-12-25, asked for: nothing flat, plastic, washed out, too bright or crude, and every scene of one piece; 2026-12-26, asked for: better post-processing: from the
 * scene's own light and not from the world's finished picture, which is made for coarse pixels). `GATHER_FRAG` puts the scene together in light: as it was drawn, lit by
 * what is about it (shaders/filmShade.ts), a waxed floor with the room in it, the air before it all (shaders/filmAir.ts). The lens (filmLens.ts) and its glare (filmGlare.ts) come
 * after it, and `PRINT_FRAG` is the paper: light and shade evened over the whole of the picture and brought out in each part of it, a film's curve (a toe that holds its blacks, a shoulder
 * nothing bright climbs over), the scene's inks, colours that grow denser and not lighter as they deepen. `SHOW_FRAG` throws it on the screen: its edges, the lens's falloff, and grain.
 */

import { HASH_GLSL, LIGHT_GLSL, VIEW_GLSL } from './filmView';
import { SPREAD_GLSL } from './filmLens';

export const GATHER_FRAG = /* glsl */ `
${VIEW_GLSL}
${LIGHT_GLSL}
uniform sampler2D tScene; // as it was drawn, and what each pixel is (its alpha: over 1 a flame, 0.92 to 1 how waxed it is, 0.75 somebody)
uniform sampler2D tRoom; // the light thrown on it by what stands about it, and the air before it: at half the size
uniform sampler2D tMirror;
uniform sampler2D tAir;
uniform vec2 uAirRes;
uniform vec2 uKeep; // how much of the light thrown on it it gives back, and how pale the darkest thing is taken to be
// The air before what stands z metres off at this pixel, and the light thrown on it: from the four places about it that stand about as far.
void about(vec2 uv, float z, out vec4 air, out vec3 thrown) {
  vec2 at = uv * uAirRes - 0.5, f = fract(at), px = 1.0 / uAirRes, lo = (floor(at) + 0.5) * px;
  air = vec4(0.0);
  thrown = vec3(0.0);
  float count = 1e-4;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(float(i & 1), float(i >> 1));
    vec2 q = lo + o * px;
    float w = mix(1.0 - f.x, f.x, o.x) * mix(1.0 - f.y, f.y, o.y) * (0.002 + smoothstep(0.2, 0.02, abs(metres(q) - z) / z));
    air += texture(tAir, q) * w;
    thrown += texture(tRoom, q).rgb * w;
    count += w;
  }
  air /= count;
  thrown /= count;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 s = texture(tScene, uv);
  vec3 c = lightOf(max(s.rgb, 0.0));
  float z = metres(uv);
  // A pixel along an edge shows some of what is near and some of what is beyond it, and has the depth of the one or the other. The air before it is both of theirs, in the shares it shows
  // them (2027-01-02: whatever stood before a bright window had a dark line about it, where the light of the air beyond was missing).
  float near = 1e6, far = 0.0;
  vec2 toNear = vec2(0.0), toFar = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    vec2 o = vec2(ivec2(i < 3 ? i - 1 : i < 6 ? i - 4 : (i - 6) * 2 - 1, i < 3 ? -1 : i < 6 ? 1 : 0)) / uRes;
    float m = metres(uv + o);
    if (m < near) near = m, toNear = o;
    if (m > far) far = m, toFar = o;
  }
  vec4 air;
  vec3 thrown;
  if (far > 1.15 * min(near, z) + 0.1) {
    float beyond = 0.5; // (of a hair, which is thinner than a pixel, no more can be told)
    if (near < 0.87 * far) {
      if (abs(metres(uv + 2.0 * toNear) - near) < 0.1 * near) toNear *= 2.0; // (the next pixel may be a mean itself)
      if (abs(metres(uv + 2.0 * toFar) - far) < 0.1 * far) toFar *= 2.0;
      vec3 here = texture(tScene, uv + toNear).rgb, there = texture(tScene, uv + toFar).rgb - here;
      beyond = clamp((dot(s.rgb - here, there) + 0.0005) / (dot(there, there) + 0.001), 0.0, 1.0);
    } else near = z;
    vec4 farAir;
    vec3 farThrown;
    about(uv, near, air, thrown);
    about(uv, far, farAir, farThrown);
    air = mix(air, farAir, beyond);
    thrown = mix(thrown, farThrown, beyond);
  } else about(uv, z, air, thrown);
  float flame = smoothstep(1.02, 1.3, s.a), body = smoothstep(0.93, 0.88, s.a) * (1.0 - flame);
  vec3 pale = c / (max(max(c.r, c.g), c.b) + uKeep.y); // (what a thing is made of, from how it looks: near enough for light that has been thrown once already)
  c += pale * thrown * uKeep.x * (1.0 - flame) * mix(1.0, 0.6, body);
  vec4 mirror = texture(tMirror, uv);
  c = mix(c, mirror.rgb / max(mirror.a, 1e-4), min(mirror.a, 1.0));
  gl_FragColor = vec4(c * air.a + air.rgb, 1.0);
}
`;

/** The room as a waxed floor has it: what the picture shows of it, found along the way the light goes on from the floor, less keen the further it stands from it. */
export const MIRROR_FRAG = /* glsl */ `
${VIEW_GLSL}
uniform sampler2D tScene;
uniform sampler2D tFacing;
uniform sampler2D tLight;
uniform mat4 uProj;
uniform mat4 uView;
uniform vec3 uMirror; // how much, metres it looks, how thick a thing is taken to be
float past(vec3 q, out vec2 s) {
  vec4 c = uProj * vec4(q, 1.0);
  s = c.xy / max(c.w, 1e-4) * 0.5 + 0.5;
  return viewAt(s).z - q.z;
}
void main() {
  gl_FragColor = vec4(0.0);
  vec2 uv = gl_FragCoord.xy / uRes;
  float is = texture(tScene, uv).a; // (an edge's mean of a floor and of somebody is neither)
  float wax = is > 0.915 && is < 0.9985 && dot(texture(tFacing, uv).xyz, mat3(uView) * vec3(0.0, 1.0, 0.0)) > 0.9 ? (1.0 - is) / 0.08 : 0.0;
  if (wax <= 0.01) return;
  vec3 p = viewAt(uv);
  vec3 up = mat3(uView) * vec3(0.0, 1.0, 0.0);
  vec3 v = normalize(p), r = reflect(v, up);
  float fresnel = 0.1 + 0.9 * pow(1.0 - clamp(dot(-v, up), 0.0, 1.0), 4.0);
  p += up * (0.006 - 0.0016 * p.z);
  float lo = 0.0, jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 1; i <= 20; i++) {
    float k = (float(i) - jitter) / 20.0, hi = uMirror.y * k * k;
    vec3 q = p + r * hi;
    if (q.z >= -0.05) return;
    vec2 s;
    float gap = past(q, s);
    if (any(lessThanEqual(s, vec2(0.0))) || any(greaterThanEqual(s, vec2(1.0)))) return;
    if (gap < 0.0) {
      lo = hi;
      continue;
    }
    for (int j = 0; j < 5; j++) {
      float mid = 0.5 * (hi + lo);
      vec2 m;
      float g = past(p + r * mid, m);
      if (g < 0.0) lo = mid;
      else { hi = mid; s = m; gap = g; }
    }
    vec2 edge = smoothstep(vec2(0.0), vec2(0.1), min(s, 1.0 - s));
    float share = uMirror.x * wax * fresnel * edge.x * edge.y * (1.0 - smoothstep(0.4, 1.0, hi / uMirror.y)) * (1.0 - smoothstep(0.3 * uMirror.z, uMirror.z, gap));
    gl_FragColor = vec4(min(texture(tLight, s).rgb, vec3(4.0)) * share, share);
    return;
  }
}
`;

/** The picture's light by its powers of two, and its square: what the evening of it is found from. */
export const LEVEL_FRAG = /* glsl */ `
uniform sampler2D tFrom;
uniform vec2 uRes; // its own
uniform vec2 uTexel;
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
float level(vec2 uv) { return log2(dot(max(texture(tFrom, uv).rgb, 0.0), LUMA) + 0.0006); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float l = 0.25 * (level(uv + uTexel) + level(uv - uTexel) + level(uv + vec2(uTexel.x, -uTexel.y)) + level(uv + vec2(-uTexel.x, uTexel.y)));
  gl_FragColor = vec4(l, l * l, 0.0, 1.0);
}
`;
export const LEVEL_CALM_FRAG = /* glsl */ `
uniform sampler2D tFrom;
uniform vec2 uRes; // its own
uniform vec2 uWay;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 sum = vec4(0.0);
  float count = 0.0;
  for (int i = -6; i <= 6; i++) {
    float w = exp(-0.055 * float(i * i));
    sum += w * texture(tFrom, uv + uWay * (float(i) * 1.5) / uRes);
    count += w;
  }
  gl_FragColor = sum / count;
}
`;
/** Where the light changes much it is an edge, and the evening keeps it; where little, it is the shape of a thing. (After He, Sun and Tang's guided filter.) */
export const LEVEL_EDGE_FRAG = /* glsl */ `
uniform sampler2D tFrom;
uniform vec2 uRes; // its own
uniform float uEdge;
void main() {
  vec2 m = texture(tFrom, gl_FragCoord.xy / uRes).rg;
  float a = max(m.y - m.x * m.x, 0.0);
  a = a / (a + uEdge);
  gl_FragColor = vec4(a, m.x * (1.0 - a), 0.0, 1.0);
}
`;

export const PRINT_FRAG = /* glsl */ `
${VIEW_GLSL}
${LIGHT_GLSL}
${SPREAD_GLSL}
uniform sampler2D tPicture; // sharp, in light
uniform sampler2D tSpread; // what the lens has spread, and how much of it lies before what is sharp
uniform sampler2D tGlare;
uniform sampler2D tNear; // the glare's narrower part, of what is brightest
uniform sampler2D tLevel;
uniform vec4 uPrint; // exposure, contrast about uPivot, the most a white reaches, how much colour is kept
uniform float uPivot;
uniform float uGamma; // the brightness the player asked for
uniform vec3 uInks[4]; // the scene's, from its darks to its lights...
uniform float uGraded; // ...and the share of the picture's colour they take
uniform vec3 uCool; // over the shadows...
uniform vec3 uWarm; // ...and over the lights
uniform vec3 uStock; // halation, glare, colour density
uniform vec3 uEven; // the light over the whole of the picture that is kept, how much each part's own is brought out, and the level it is evened to
uniform vec3 uSwell; // where in the picture a light swells, and how far it has (0..1)
const vec3 WHITE = vec3(0.957, 0.937, 0.878); // what it ends in: the player's own fade goes on from there (ui/cinemaUi.ts)

float shoulder(float c) {
  const float FROM = 0.5;
  float room = uPrint.z - FROM;
  return c <= FROM ? c : FROM + room * (1.0 - exp(-(c - FROM) / room));
}

vec3 ink(float l) {
  vec3 t = mix(uInks[0], uInks[1], smoothstep(0.0, 0.08, l));
  t = mix(t, uInks[2], smoothstep(0.08, 0.35, l));
  t = mix(t, uInks[3], smoothstep(0.35, 0.8, l));
  return t / max(dot(t, LUMA), 1e-3);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;

  // 1. What is sharp, with the lens's own spread laid over it; what the glass scatters; and what goes through the stock, comes back off the film's base, and is red.
  vec4 wide = texture(tSpread, uv);
  float s = spreadAt(metres(uv)) * uRes.y;
  vec3 c = mix(texture(tPicture, uv).rgb, wide.rgb, max(smoothstep(0.6, 2.2, abs(s)), wide.a));
  c = mix(c, texture(tGlare, uv).rgb, uStock.y);
  c += max(texture(tNear, uv).rgb - 0.25, 0.0) * vec3(1.0, 0.24, 0.05) * uStock.x / (1.0 + 2.0 * dot(c, LUMA));

  // 2. Light and shade: evened over the whole of the picture, so that a lamp and what is beyond it are both seen, and brought out in each part of it.
  float l = log2(dot(c, LUMA) + 0.0006);
  vec2 g = texture(tLevel, uv).rg;
  float about = g.x * l + g.y;
  c *= exp2((about - uEven.z) * (uEven.x - 1.0) + (l - about) * (uEven.y - 1.0));

  // A light that swells until it is all there is: what shines creeps over the edges of what stands before it, and then everything about the place where it stands is white, farther and farther out.
  float swollen = 0.0;
  if (uSwell.z > 0.0) {
    float k = uSwell.z, off = length((uv - uSwell.xy) * vec2(uRes.x / uRes.y, 1.0));
    float over = smoothstep(0.5, 1.03, k);
    c += texture(tGlare, uv).rgb * 0.5 * k;
    c += vec3(1.0, 1.0, 0.95) * smoothstep(0.0, 0.3, k) * min(exp((1.7 * over * over - 0.3 - off) / (0.09 + 0.12 * over)), 8.0);
    swollen = smoothstep(0.9, 1.0, k);
  }

  // 3. The print: the scene's inks by a share, the brightness the player asked for, exposure, a curve about its middle, and a shoulder, mostly by the brightest colour, so that skin in the
  // sun stays skin.
  vec3 p = shownOf(c);
  float lum = dot(p, LUMA);
  p = pow(max(mix(p, lum * ink(lum), uGraded), 0.0), vec3(uGamma)) * uPrint.x;
  vec3 to = p / uPivot;
  p = uPivot * pow(max(to, 0.0), mix(vec3(uPrint.y), vec3(1.0), smoothstep(1.0, 2.6, to)));
  float most = max(max(p.r, p.g), max(p.b, 1e-4));
  vec3 each = vec3(shoulder(p.r), shoulder(p.g), shoulder(p.b));
  p = mix(each, p * (shoulder(most) / most), 0.72);

  // 4. Colour: kept by a share, denser where it is strong, cool below and warm above.
  lum = dot(p, LUMA);
  p = max(mix(vec3(lum), p, uPrint.w), 0.0);
  float strong = max(max(p.r, p.g), p.b) - min(min(p.r, p.g), p.b);
  p *= 1.0 - uStock.z * strong * strong;
  p *= mix(uCool, uWarm, smoothstep(0.03, 0.5, lum));
  p = mix(p, WHITE, swollen);
  gl_FragColor = vec4(p, dot(p, LUMA));
}
`;

/**
 * The print as it is thrown on the screen. What is left of an edge's steps (where a bright pane meets a dark bar, the mean of a pixel's points is still a step) is laid along it (after
 * Lottes's FXAA); what is sharp is brought up to its neighbours' measure and no further (after AMD's CAS); the colours part a little toward the corners, which lose some light; and then the grain:
 * most in the middle tones, none in a clear black, in clumps of about a pixel and a half, and a little of its own in each colour.
 */
export const SHOW_FRAG = /* glsl */ `
${LIGHT_GLSL}
${HASH_GLSL}
uniform sampler2D tPrint;
uniform vec2 uRes;
uniform float uBeat; // the frame of film it is, twenty-four a second
uniform float uKeen; // how much finer than drawn what is sharp is shown
uniform vec2 uFall; // how much light the corners lose, and how far the colours part there (a share of the height)
uniform vec2 uGrain; // how strong it is, and what a texel of its sheet is worth
uniform sampler2D tGrain;

// The silver in the stock: fine and in clumps, as large in the picture however finely that is drawn, and another in each frame.
vec3 grain(float lum) {
  vec2 at = gl_FragCoord.xy * (720.0 / uRes.y) / 256.0;
  vec2 one = vec2(hash(vec3(uBeat, 1.7, 3.1)), hash(vec3(uBeat, 5.3, 9.7))), two = vec2(hash(vec3(uBeat, 8.9, 2.3)), hash(vec3(uBeat, 4.1, 7.7)));
  vec4 fine = (texture(tGrain, at + one) - 0.5) * uGrain.y, broad = (texture(tGrain, at.yx * 0.63 + two) - 0.5) * uGrain.y;
  float silver = 0.86 * fine.a + 0.36 * broad.a;
  return (silver + 0.3 * fine.rgb) * uGrain.x * (0.2 + 2.0 * sqrt(lum) * (1.0 - lum)); // (most of it where a stock is thinly exposed; hardly any in its whites)
}

// An edge's steps laid along it. Four points to a pixel have most edges right already, and there this only softens: it is for those of something brighter than the print can show, where a
// quarter of a pixel is as white as the whole. It reaches no farther than a small lamp is wide (2027-01-01: at eight pixels every lamp of the town was a cross).
vec3 edged(vec2 uv, vec2 px) {
  vec4 m = texture(tPrint, uv);
  float nw = texture(tPrint, uv + vec2(-1.0, 1.0) * px).a, ne = texture(tPrint, uv + px).a, sw = texture(tPrint, uv - px).a, se = texture(tPrint, uv + vec2(1.0, -1.0) * px).a;
  float low = min(m.a, min(min(nw, ne), min(sw, se))), high = max(m.a, max(max(nw, ne), max(sw, se)));
  if (high - low < max(0.045, high * 0.14)) return m.rgb;
  vec2 way = vec2((sw + se) - (nw + ne), (ne + se) - (nw + sw)); // (along the edge: across the way it grows lighter)
  way = clamp(way / (min(abs(way.x), abs(way.y)) + max((nw + ne + sw + se) * 0.03125, 0.0078)), -3.0, 3.0) * px;
  vec3 a = 0.5 * (texture(tPrint, uv - way / 6.0).rgb + texture(tPrint, uv + way / 6.0).rgb);
  vec3 b = 0.5 * a + 0.25 * (texture(tPrint, uv - 0.5 * way).rgb + texture(tPrint, uv + 0.5 * way).rgb);
  float l = dot(b, LUMA);
  return mix(m.rgb, l < low || l > high ? a : b, mix(0.2, 0.65, smoothstep(0.45, 0.85, high)));
}

void main() {
  vec2 px = 1.0 / uRes;
  vec2 uv = gl_FragCoord.xy * px;
  vec3 c = edged(uv, px);
  vec3 e = texture(tPrint, uv + vec2(px.x, 0.0)).rgb, w = texture(tPrint, uv - vec2(px.x, 0.0)).rgb, n = texture(tPrint, uv + vec2(0.0, px.y)).rgb, s = texture(tPrint, uv - vec2(0.0, px.y)).rgb;
  vec3 low = min(c, min(min(e, w), min(n, s))), high = max(c, max(max(e, w), max(n, s)));
  vec3 room = sqrt(clamp(min(low, 1.0 - high) / max(high, 1e-3), 0.0, 1.0));
  c = clamp(c + dot(room, vec3(0.3333)) * uKeen * (c - 0.25 * (e + w + n + s)), low * 0.95, high * 1.05);
  vec2 off = (uv - 0.5) * dot(uv - 0.5, uv - 0.5) * uFall.y;
  c.r += texture(tPrint, uv + off).r - texture(tPrint, uv).r;
  c.b += texture(tPrint, uv - off).b - texture(tPrint, uv).b;
  vec2 far = (uv - 0.5) * vec2(1.0, 0.86);
  c = max(c, 0.0) * (1.0 - uFall.x * smoothstep(0.05, 0.62, dot(far, far) * 1.9));
  c += grain(clamp(dot(c, LUMA), 0.0, 1.0));
  gl_FragColor = vec4(max(c, 0.0) + (hash(vec3(gl_FragCoord.xy, uBeat + 71.3)) - 0.5) / 255.0, 1.0);
}
`;
