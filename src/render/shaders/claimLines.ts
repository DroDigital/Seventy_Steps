/**
 * How the lines of the thing in the night sky are drawn (docs/OUTSIDENESS.md 4; its body: render/claimBody.ts). Each piece between two nodes is a strip that
 * faces whoever looks, as wide as the line is there and true to a part of a pixel: a far line is a hair of light and a near one a dark, wet body with the light of
 * the point along its edge, something running in it, and gold dust in its skin. About the great ones lies a veil, which is light alone. And every line's tip is
 * a star: the same small point as the sky's own, and the brighter the straighter the line looks at him.
 *
 * All of it goes into one picture of light (rgb) and of what it hides (a), which the night's shader lays between its stars and its clouds (shaders/sky.ts).
 * A strip's corner: `corner.x` 0 at this node and 1 at the next, `corner.y` -1 to 1 across.
 */

/** Two pictures at once: of light and what it hides, and of what kind it is there: how much of it one looks into, and how much of it has come in front of the clouds (both × what it hides). */
const LAID = /* glsl */ `
layout(location = 0) out highp vec4 outLight;
layout(location = 1) out highp vec4 outKind;
`;

/** What all of them are told. */
const TOLD = /* glsl */ `
uniform mat4 uBody; // from the body's axes to the lens
uniform vec2 uLens; // pixels to a unit at a unit's distance, and how near the lens anything is still drawn
uniform vec2 uHalf; // half the picture, in pixels
uniform float uPixel; // how many of its pixels are as long as one of a picture 360 high: what is measured in those looks the same in a finer one
uniform vec3 uFarHue; // the light of a far line...
uniform vec3 uOutHue; // ...and of its farther reaches...
uniform vec2 uZone; // ...how far along it that begins, and how soft the change is
uniform vec3 uRimHue; // ...of a near one's edge...
uniform vec3 uVeinHue; // ...of what runs in it...
uniform vec3 uVeilHue; // ...and of the veil
uniform vec4 uHow; // how bright the lines are, how much of what is behind them they hide, how strong the veil is, how bright the tips
uniform vec3 uRoot; // where the point is
uniform float uHides; // how much a hair of it hides
uniform vec2 uNear; // how far off a limb begins to come in front of the clouds, and how far off it is before them all
uniform float uSolid; // how much of a body a thick one is: 0, and it is all light
uniform vec3 uFront; // how far from the point, along its own body, it begins to be there: a front of light that runs in from the stars; how bright that is; and how fine the finest of its lines are that are there (0: its great limbs alone, 3: every hair)
uniform vec3 uSparkHue; // ...and of what colour that front is
uniform vec3 uBeat; // how far the smoke about the large ones has drifted, where the heart is in its beat (0..1), and how hard that beats
uniform vec4 uSung[5]; // the last notes that were sung: how far in the light of each has come (from the point), which of the lines sing it (0..5), how bright it is, and how bright their stars are
`;

/** Whether a line of this number sings that note: the finer ones sing one each, and the cords they come together in carry them all. */
const SINGS = /* glsl */ `
float sings(float number, float voice) { return step(abs(fract(number * 13.7) * 6.0 - voice - 0.5), 0.5); }
`;

const NOISE = /* glsl */ `
float lineHash(vec2 p) {
  p = fract(p * vec2(0.3183099, 0.3678794) + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * (p.x + p.y));
}
float lineNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lineHash(i), lineHash(i + vec2(1.0, 0.0)), f.x), mix(lineHash(i + vec2(0.0, 1.0)), lineHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

/** `corner.x` runs 0 to 1 from this node to the next in as many steps as the strip has; `uWide`: how many times its own breadth a strip is drawn (the veil), or 0 for the line itself. */
export const CLAIM_LINES_VERT = /* glsl */ `
attribute vec2 corner;
attribute vec4 aPlace;
attribute vec4 aWay;
attribute vec4 aKind;
attribute vec4 bPlace;
attribute vec4 bWay;
attribute vec4 bKind;
${TOLD}
uniform float uWide;
varying vec4 vAt; // across (pixels), half its breadth (pixels), how far along its line, how far from the point along all that carry it
varying vec4 vWhat; // its level, its line's own number, how far off, when it stirs
varying vec2 vLit; // which way across it the point lies, and how much of it is seen end-on
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (bKind.x <= aKind.x || (uWide > 0.0 && aKind.y > 1.5)) return; // the next node is another line's
  float s = corner.x, s2 = s * s, s3 = s2 * s;
  vec3 m0 = aWay.xyz, m1 = bWay.xyz * length(aWay.xyz) / max(length(bWay.xyz), 1e-5);
  vec3 own = aPlace.xyz * (2.0 * s3 - 3.0 * s2 + 1.0) + m0 * (s3 - 2.0 * s2 + s) + bPlace.xyz * (3.0 * s2 - 2.0 * s3) + m1 * (s3 - s2);
  vec3 along = (bPlace.xyz - aPlace.xyz) * (6.0 * s - 6.0 * s2) + m0 * (3.0 * s2 - 4.0 * s + 1.0) + m1 * (3.0 * s2 - 2.0 * s);
  vec3 v = (uBody * vec4(own, 1.0)).xyz;
  float unit = length(uBody[0].xyz);
  if (v.z > -uLens.y * unit) v.z = -uLens.y * unit; // (behind whoever looks: it is drawn off the picture)
  vec3 way = mat3(uBody) * along;
  way /= max(length(way), 1e-5);
  vec3 to = normalize(v);
  vec3 across = cross(way, to);
  float end = length(across); // 0: it looks at him
  across = end > 1e-3 ? across / end : vec3(1.0, 0.0, 0.0);
  float off = length(v) / unit;
  float px = uLens.x * mix(aPlace.w, bPlace.w, s) * unit / -v.z * (aKind.y > 0.5 ? smoothstep(11.0, 30.0, off) : 1.0); // (only its great limbs come close: of a finer one he would see a straight bar)
  float wide = uWide > 0.0 ? px * uWide + 2.0 * uPixel : max(px, 0.35 * uPixel) + 0.8;
  gl_Position = projectionMatrix * vec4(v + across * corner.y * wide / uLens.x * -v.z, 1.0);
  vAt = vec4(corner.y * wide, px, mix(aKind.x, bKind.x, s), mix(aKind.w, bKind.w, s));
  vWhat = vec4(aKind.y, aKind.z, off, aWay.w);
  vec3 point = (uBody * vec4(uRoot, 1.0)).xyz;
  vLit = vec2(dot(across, normalize(point - v)), 1.0 - end);
}
`;

export const CLAIM_LINES_FRAG = /* glsl */ `${LAID}${TOLD}
varying vec4 vAt;
varying vec4 vWhat;
varying vec2 vLit;
${NOISE}${SINGS}
void main() {
  float past = vAt.w - uFront.x + 26.0 * (vWhat.y - 0.5); // how far behind the front this is: no two lines are equally quick
  float fine = smoothstep(vWhat.x - 1.0, vWhat.x, uFront.z + 0.35 * (vWhat.y - 0.5)); // the finest come last, and go first
  if (past < 0.0 || fine <= 0.0) discard;
  float comes = smoothstep(0.0, 34.0, past); // it runs out into nothing there, as a stroke of the pen does
  float spark = (0.55 * exp(-past * 0.07) + 0.4 * exp(-past * 0.02)) * comes * uFront.y; // the light that runs in along it, and what that leaves behind it for a while
  float x = vAt.x, px = max(vAt.y * mix(0.16, 1.0, smoothstep(0.0, 70.0, past)), (0.06 + 0.3 * min(spark, 1.0)) * uPixel), broad = px / uPixel;
  float there = clamp(min(x + 0.5, px) - max(x - 0.5, -px), 0.0, 1.0) * comes * fine; // the share of this pixel it covers
  if (there <= 0.002) discard;
  float body = smoothstep(1.0, 3.0, broad) * uSolid; // 0: a hair; 1: one sees that it is a body
  float q = clamp(x / max(px, 0.5 * uPixel), -1.0, 1.0);
  float far = exp(-max(vWhat.z - 40.0, 0.0) / 120.0);
  float lamp = 0.13 + 1.25 * exp(-vAt.w / 44.0); // the nearer the point, the brighter
  float run = 0.0; // the song: with every note a light runs in from the stars that sing it
  for (int i = 0; i < 5; i++) {
    float since = vAt.w - uSung[i].x; // more than 0: it has been here
    run += uSung[i].z * (since > 0.0 ? exp(-since * 0.032) : exp(since * 0.16)) * (vWhat.x > 1.5 ? sings(vWhat.y, uSung[i].y) : 1.0);
  }
  float beat = exp(-5.0 * fract(uBeat.y - vAt.w * 0.0035)) * uBeat.z; // its heart, and it takes a while to reach the ends
  float press = 0.5 + 0.7 * lineNoise(vec2(vAt.w * 0.3, vWhat.y * 97.0)); // it is not drawn with one pressure
  float tip = smoothstep(0.72, 1.0, vAt.z);
  vec3 own = mix(uFarHue, uOutHue, smoothstep(uZone.x - uZone.y, uZone.x + uZone.y, vAt.w + 22.0 * (press - 0.85)));
  // a hair of light; and a thick one is a skein of them
  float skein = mix(1.0, (0.25 + 1.1 * lineNoise(vec2(q * 3.6 + vWhat.y * 61.0, vAt.w * 0.085)) * lineNoise(vec2(q * 1.5 - vWhat.y * 23.0, vAt.w * 0.05)) * 1.9) * (0.45 + 0.55 * sqrt(max(1.0 - q * q, 0.0))), smoothstep(0.8, 2.2, broad));
  vec3 hair = own * (lamp + 0.6 * run + 0.16 * tip + 0.5 * beat) * press * skein * mix(0.4, 1.0, far) + uSparkHue * spark * press;
  // a body: one looks into it, and there is the night (shaders/claimAir.ts); the light behind it wraps its edge, most on the side that the point is on; something runs in it
  float round_ = sqrt(max(1.0 - q * q, 0.0));
  float edge = exp(-(1.0 - abs(q)) * max(broad, 1.0) / (0.7 + 0.1 * broad));
  float toward = 0.25 + 0.75 * smoothstep(-0.3, 0.9, q * sign(vLit.x) * min(1.0, abs(vLit.x) * 1.6));
  float skin = lineNoise(vec2(vAt.w * 0.9, q * 2.2 + vWhat.y * 40.0));
  float vein = exp(-pow((q - 0.7 * (lineNoise(vec2(vAt.w * 0.12, vWhat.y * 55.0)) - 0.5)) * 5.0, 2.0));
  vec3 thick = uRimHue * edge * toward * (0.35 + 1.0 * skin) * (0.45 + lamp) + uVeinHue * vein * (0.012 + 0.4 * run + 1.1 * beat) * (0.4 + 0.6 * skin);
  vec3 light = mix(hair, thick * mix(0.55, 1.0, far) + uSparkHue * spark * (0.25 * skin + edge), body) * uHow.x;
  float hides = mix(uHides, 1.0, body) * uHow.y * mix(0.6, 1.0, max(far, body));
  float before = body * smoothstep(uNear.x, uNear.y, vWhat.z);
  outLight = vec4(light * there, hides * there);
  outKind = vec4(body, before, 0.0, 1.0) * hides * there;
}
`;

export const CLAIM_VEIL_FRAG = /* glsl */ `${LAID}${TOLD}
varying vec4 vAt;
varying vec4 vWhat;
varying vec2 vLit;
uniform float uWide;
${NOISE}
void main() {
  float q = vAt.x / (vAt.y * uWide + 2.0 * uPixel);
  float soft = exp(-q * q * 4.5) - 0.0111;
  float smoke = lineNoise(vec2(vAt.w * 0.07 - uBeat.x * 0.6, q * 1.7 + vWhat.y * 23.0)) * 0.6 + lineNoise(vec2(vAt.w * 0.19 - uBeat.x, q * 4.1 - vWhat.y * 23.0)) * 0.4;
  float ends = smoothstep(0.0, 0.18, vAt.z) * (1.0 - smoothstep(0.55, 1.0, vAt.z));
  float light = max(soft, 0.0) * smoothstep(0.25, 0.85, smoke) * ends * exp(-max(vWhat.z - 30.0, 0.0) / 120.0);
  light *= smoothstep(0.0, 60.0, vAt.w - uFront.x) * smoothstep(vWhat.x - 1.0, vWhat.x, uFront.z);
  if (light <= 0.001) discard;
  outLight = vec4(uVeilHue * light * uHow.z, 0.0);
  outKind = vec4(0.0);
}
`;

/** A line's tip: `corner` -1 to 1 both ways. */
export const CLAIM_TIPS_VERT = /* glsl */ `
attribute vec2 corner;
attribute vec4 aTip; // where, and how far that is from the point along its body
attribute vec4 aOwn; // its number, its level, how thick its line is, when it stirs
${TOLD}
uniform float uSpan; // half its square, in pixels of a picture 360 high
varying vec2 vOff; // how many of those from its middle
varying vec4 vStar;
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vec3 v = (uBody * vec4(aTip.xyz, 1.0)).xyz;
  if (v.z > -uLens.y) return;
  vec4 c = projectionMatrix * vec4(v, 1.0);
  vec2 at = (floor(c.xy / c.w * uHalf / uPixel) + 0.5) * uPixel; // on a pixel, as the sky's own are
  vOff = corner * uSpan;
  gl_Position = vec4((at + vOff * uPixel) / uHalf, 0.0, 1.0);
  vStar = vec4(smoothstep(-10.0, 10.0, uFront.x - aTip.w), aOwn.x, exp(-max(length(v) / length(uBody[0].xyz) - 40.0, 0.0) / 140.0), acos(clamp(dot(normalize(v), normalize((uBody * vec4(uRoot, 1.0)).xyz)), -1.0, 1.0)) / 3.1416);
}
`;

export const CLAIM_TIPS_FRAG = /* glsl */ `${LAID}${TOLD}
uniform vec3 uStarHue; // a star's own colour
uniform vec4 uFew; // how many of them are left (0..1), the clock they twinkle by, and how much they do; and how far over the sky, from the point on, they have turned to him
varying vec2 vOff;
varying vec4 vStar;
${SINGS}
void main() {
  float here = smoothstep(0.0, 0.06, uFew.x * 1.06 - fract(vStar.y * 57.31)) * smoothstep(0.0, 0.16, uFew.w * 1.16 - vStar.w);
  if (here <= 0.0) discard;
  float r = dot(vOff, vOff);
  float own = pow(fract(vStar.y * 7.31), 4.0); // most are faint
  float core = r < 0.6 ? 1.0 : r < 1.3 ? max(0.0, own * 1.7 - 1.1) : 0.0; // one pixel, and the large ones five
  float glow = exp(-r * 0.5) * 0.16 * own;
  float looks = vStar.x * vStar.x;
  vec3 hue = mix(uFarHue * (0.3 + 0.35 * vStar.z), uStarHue, looks);
  float gathers = 4.0 * vStar.x * (1.0 - vStar.x) * uFront.y; // as the front runs into it, all its light does
  float sung = 0.0; // whoever sings grows bright with it
  for (int i = 0; i < 5; i++) sung += uSung[i].w * sings(vStar.y, uSung[i].y);
  float light = (core * (mix(0.14, 0.24, looks) + 0.86 * own + 0.5 * gathers + 0.45 * sung) + glow * (1.0 + 2.0 * gathers + 2.5 * sung)) * mix(0.75, 1.1, looks) * uHow.w * here;
  if (light <= 0.002) discard;
  float low = 0.5 + 0.5 * sin(uFew.y * (2.1 + 5.0 * fract(vStar.y * 13.7)) + vStar.y * 91.0);
  light *= 1.0 - uFew.z * (0.35 + 0.5 * fract(vStar.y * 3.3)) * low * low;
  outLight = vec4(hue * light, core * 0.4 * here);
  outKind = vec4(0.0, 0.0, 0.0, core * 0.4 * here);
}
`;

/** The point they all leave. */
export const CLAIM_POINT_FRAG = /* glsl */ `${LAID}${TOLD}
uniform vec4 uPoint; // its light, and how wide its glow is (pixels)
uniform float uAbout; // how much of the glow lies close about it
varying vec2 vOff;
void main() {
  float r = length(vOff);
  float light = (r < 1.3 ? 1.6 : 0.0) + 0.55 * uAbout * exp(-r / max(uPoint.w * 0.16, 0.5)) + 0.16 * exp(-r / max(uPoint.w, 0.5));
  outLight = vec4(uPoint.rgb * light, r < 1.3 ? 1.0 : 0.0);
  outKind = vec4(0.0, 0.0, 0.0, r < 1.3 ? 1.0 : 0.0);
}
`;
