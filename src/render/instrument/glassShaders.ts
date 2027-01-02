/**
 * The case of the HUD's instrument, the tube of the mind, the watch glass, and the vessels of blood and breath, on the graphics card (docs/HUD.md; frames.ts says what is in them, data/instrumentTuning.ts
 * where all of it lies; 2026-12-29). Each is one flat piece whose light is worked out at every pixel, so that it is as sharp on a large screen as on a small one. One light for all: from
 * the upper left, as on the ball (eyeShaders.ts). Colours are the screen's own, laid one over another with their alpha multiplied in.
 */

import { INSTRUMENT } from '../../data/instrumentTuning';
import { NOISE } from './eyeShaders';

const f = (v: number): string => (Number.isInteger(v) ? `${v}.0` : String(v));
const { dial, eye, blood, breath } = INSTRUMENT;

/** A piece of the canvas: `uBox` is where it lies (left, top, width, height), `uPage` how much the canvas shows (left, top, width, height), all in the HUD's pixels. */
export const PIECE_VERT = /* glsl */ `
precision highp float;
in vec2 position;
uniform vec4 uBox;
uniform vec4 uPage;
out vec2 vAt;
void main() {
  vAt = uBox.xy + position * uBox.zw;
  vec2 share = (vAt - uPage.xy) / uPage.zw;
  gl_Position = vec4(share.x * 2.0 - 1.0, 1.0 - share.y * 2.0, 0.0, 1.0);
}`;

/** What every piece of glass and brass is drawn with (the phials of the afflictions too: phialShaders.ts). */
export const HEAD = /* glsl */ `
precision highp float;
in vec2 vAt;
out vec4 colour;
uniform float uTime;
uniform float uPx; // one of the screen's pixels, in the HUD's
${NOISE}
const vec3 KEY = normalize(vec3(-0.56, -0.62, 0.62)); // (down is over nothing here)
const vec3 HALF = normalize(KEY + vec3(0.0, 0.0, 1.0));

/** What drifts in the vessels: one cloud bent by another. */
float cloud(vec3 p) {
  float a = noise(p);
  return 0.42 * a + 0.58 * noise(p * 1.9 + vec3(a * 1.8, a * 1.4, 4.0));
}

/** Lays \`c\` with \`a\` over what is there. */
void lay(inout vec4 under, vec3 c, float a) {
  a = clamp(a, 0.0, 1.0);
  under = vec4(c * a + under.rgb * (1.0 - a), a + under.a * (1.0 - a));
}
/** Light on what is there. */
void shed(inout vec4 under, vec3 c) {
  under.rgb += c * max(under.a, 0.0);
}
/** 1 inside of an edge, 0 outside, one pixel soft. \`d\`: how far inside. */
float inside(float d) {
  return smoothstep(-0.5, 0.5, d / uPx);
}
/** Old brass that faces \`n\`: what it mirrors is dark but for the window and a little of the sky. */
vec3 brass(vec3 n) {
  float l = dot(n, KEY);
  vec3 r = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);
  vec3 c = mix(vec3(0.1, 0.07, 0.045), vec3(0.47, 0.35, 0.19), smoothstep(-0.55, 0.4, l));
  c = mix(c, vec3(0.8, 0.66, 0.42), smoothstep(0.35, 0.95, l));
  c *= 0.62 + 0.38 * smoothstep(0.02, 0.2, abs(r.y + 0.22)); // (the line where the sky ends)
  c += vec3(1.0, 0.9, 0.7) * pow(max(dot(n, HALF), 0.0), 60.0) * 0.75;
  c += vec3(0.16, 0.13, 0.26) * pow(max(dot(n, normalize(vec3(0.7, 0.35, 0.1))), 0.0), 3.0);
  return c;
}`;

/** The dial with everything in it. */
export const DIAL_FRAG = /* glsl */ `
${HEAD}
uniform sampler2D uEye; // the ball, painted before
uniform float uEyed; // 1: there is an eye; 0: a plate
uniform vec4 uMind; // full, ghost, how the gas burns, by a lamp
uniform vec3 uGas;
uniform float uCracks;
uniform float uBeat;
uniform float uLoose; // how far the last eye is out: its feelers lie over the case
const float TAU = 6.2831853;
const vec2 STRUCK = vec2(-11.5, -14.5); // where the glass was struck

float h1(float n) {
  return fract(sin(n * 91.3458 + 4.7) * 47453.5453);
}
/** A break's way out from where it was struck: a line that is bent at every few pixels. */
float bent(float out_, float seed) {
  float s = out_ / 6.5 + seed * 7.0, i = floor(s);
  return (mix(h1(i + seed * 31.0), h1(i + 1.0 + seed * 31.0), s - i) - 0.5) * 0.34;
}

struct Shard {
  vec2 slip; // how far its piece has slipped
  float near; // how near a break is, 0 on it
  float side; // on which side of it
  float piece; // the piece's own number
};
/** The broken watch glass at \`p\`. */
Shard shard(vec2 p, float cracks) {
  Shard it = Shard(vec2(0.0), 9.0, 1.0, 0.0);
  vec2 v = p - STRUCK;
  float out_ = length(v), way = atan(v.y, v.x);
  float one = clamp(cracks, 0.0, 1.0), two = clamp(cracks - 1.0, 0.0, 1.0);
  for (int i = 0; i < 11; i++) {
    float seed = float(i);
    bool first = i == 0 || i == 3 || i == 4 || i == 7 || i == 9;
    float grown = (first ? one : two) * 76.0 * (0.8 + 0.4 * h1(seed + 3.0));
    if (grown < 1.0) continue;
    float a = -2.95 + (seed + 0.62 * (h1(seed) - 0.5)) * TAU / 11.0 + bent(out_, seed) * min(1.0, 7.0 / (out_ + 2.0) + 0.45);
    float off = way - a;
    off -= TAU * floor(off / TAU + 0.5);
    float d = abs(off) * out_;
    if (out_ < grown && d < it.near) {
      it.near = d;
      it.side = sign(off * cos(a - 0.8));
    }
    if (way > a) it.piece = seed + 1.0;
  }
  if (two > 0.0) { // and from one break to the next, across
    float mid = -2.95 + (it.piece - 0.5) * TAU / 11.0;
    float along = dot(v, vec2(cos(mid), sin(mid)));
    for (int i = 0; i < 2; i++) {
      float at = (i == 0 ? 13.0 : 31.0) + 10.0 * h1(it.piece * 3.1 + float(i) * 17.0) + 0.16 * (p.x * 0.6 - p.y) * (h1(it.piece + float(i)) - 0.5);
      if (h1(it.piece * 5.3 + float(i)) < two * 0.62) {
        float d = abs(along - at) + 0.12;
        if (d < it.near) {
          it.near = d;
          it.side = sign(along - at);
        }
        if (along > at) it.piece += 20.0;
      }
    }
  }
  it.slip = (vec2(h1(it.piece * 1.7 + 0.3), h1(it.piece * 2.9 + 0.8)) - 0.5) * (3.0 * one + 1.8 * two);
  return it;
}

/** When the glass has fallen out, a few splinters of it still stand in the rim: how far in the one at this angle reaches. */
float splinter(float angle) {
  float s = (angle / TAU + 0.5) * 13.0, i = mod(floor(s), 13.0), f_ = fract(s), h = h1(i + 40.0), tip = 0.3 + 0.4 * h1(i + 60.0);
  return h < 0.6 ? 0.0 : (2.5 + 17.0 * (h - 0.6)) * (f_ < tip ? f_ / tip : (1.0 - f_) / (1.0 - tip));
}

/** II, cut into the plate. */
float numeral(vec2 p) {
  vec2 q = vec2(abs(abs(p.x) - 6.0), abs(p.y));
  float stem = min(2.1 - q.x, 13.0 - q.y);
  float serif = min(15.0 - abs(p.x), 1.3 - abs(q.y - 13.2));
  return max(stem, serif);
}

void main() {
  vec2 c = vAt - vec2(${f(dial.x)}, ${f(dial.y)});
  float r = length(c);
  vec2 way = c / max(r, 1e-3);
  vec4 it = vec4(0.0);
  float shade = max(length(c - vec2(0.8, 2.0)) - ${f(dial.case[1] - 1)}, 0.0);
  lay(it, vec3(0.0), 0.62 * exp(-shade / 3.6)); // its shadow on the world

  float body = inside(${f(dial.case[1])} - r);
  if (body > 0.0) {
    vec4 in_ = vec4(0.030, 0.024, 0.042, 1.0);
    in_.rgb *= 1.0 - 0.55 * smoothstep(${f(dial.case[0] - 3.4)}, ${f(dial.case[0])}, r) * smoothstep(0.6, -0.9, dot(way, vec2(0.67, 0.74))); // the case's shade in the groove

    // the tube of the mind
    float turn = atan(c.x, -c.y) / TAU; // from the top round with the clock
    turn += turn < 0.0 ? 1.0 : 0.0;
    float q = (r - ${f(dial.tube)}) / ${f(dial.thick)}, run = turn * TAU * ${f(dial.tube)};
    float full = uMind.x, ghost = max(uMind.y, full), burns = uMind.z;
    vec3 tn = vec3(way * q, sqrt(max(1.0 - q * q, 0.0)));
    float glass = inside((1.0 - abs(q)) * ${f(dial.thick)});
    lay(in_, vec3(0.055, 0.05, 0.075) + vec3(0.05, 0.055, 0.075) * smoothstep(0.55, 1.0, abs(q)), glass * 0.9);
    float edge = ${f(dial.tube)} * TAU * uPx * 0.0 + uPx;
    float lit = full >= 0.999 ? 1.0 : smoothstep(0.5, -0.5, (run - full * TAU * ${f(dial.tube)}) / edge);
    float lost = smoothstep(0.5, -0.5, (run - ghost * TAU * ${f(dial.tube)}) / edge) * (1.0 - lit);
    float parted = mix(0.05, 0.14, clamp(burns, 0.0, 1.0));
    parted = mix(parted, 0.52, clamp(burns - 1.0, 0.0, 1.0));
    parted = mix(parted, 0.8, clamp(burns - 2.0, 0.0, 1.0));
    float crawl = run * 1.12 - uTime * (0.5 + 1.5 * burns);
    float bead = 0.5 + 0.5 * cos(crawl + 0.55 * sin(crawl));
    float waver = noise(vec3(run * 0.09, uTime * (0.6 + 1.7 * burns), 3.0));
    float power = ((1.0 - parted) + parted * bead * 1.5) * mix(0.62, 1.0, clamp(burns / 1.5, 0.0, 1.0)); // a whole mind's burns low
    power *= 1.0 - (0.06 + 0.16 * burns) * (waver - 0.2);
    power *= mix(1.0, smoothstep(0.24, 0.5, noise(vec3(run * 0.05, uTime * 2.6, 9.0)) + 0.12), clamp(burns - 2.0, 0.0, 1.0)); // it gutters
    float knot = full < 0.997 ? exp(-pow((run - full * TAU * ${f(dial.tube)} + 1.1) / 1.5, 2.0)) : 0.0; // where it ends it burns white
    float core = exp(-q * q * 3.6);
    float bore = smoothstep(0.92, 0.62, abs(q));
    vec3 gas = uGas * (0.3 + 0.74 * core) + vec3(0.9, 0.95, 1.0) * core * core * 0.15;
    in_.rgb += gas * bore * lit * power * 1.02;
    in_.rgb += (uGas * 0.5 + 0.5) * knot * smoothstep(1.0, 0.2, abs(q)) * 0.9 * step(0.004, full);
    in_.rgb += vec3(0.69, 0.2, 0.43) * (0.25 + 0.6 * core) * bore * lost * (0.8 + 0.3 * waver);
    float round_ = exp(-max(abs(q) - 0.8, 0.0) * 1.5);
    in_.rgb += uGas * 0.17 * round_ * (1.0 - bore) * lit * power; // its light on what is about it
    in_.rgb += vec3(0.86, 0.92, 1.0) * glass * (pow(max(dot(tn, HALF), 0.0), 26.0) * 0.5 + pow(1.0 - tn.z, 3.0) * 0.1);

    // what holds it: a clasp at each floor, and at the top the pole both its ends are let into
    for (int i = 0; i < 4; i++) {
      float at = i == 0 ? 0.0 : i == 1 ? 0.7 : i == 2 ? 0.4 : 0.15;
      float off = turn - at;
      off -= floor(off + 0.5);
      float across = off * TAU * r, half_ = i == 0 ? 2.5 : 1.05;
      float on = inside(half_ - abs(across)) * inside(3.55 - abs(r - ${f(dial.tube)}));
      if (on > 0.0) {
        float s = across / half_, b = (r - ${f(dial.tube)}) / 3.7;
        vec2 side = vec2(-way.y, way.x);
        vec3 m = brass(normalize(vec3(way * b * 0.85 + side * s * 0.7, 0.75)));
        lay(in_, m * (i == 0 || at < full ? 1.0 : 0.5), on);
      }
      in_.rgb *= 1.0 - 0.5 * exp(-max(abs(across) - half_, 0.0) * 1.4) * (1.0 - on) * step(abs(r - ${f(dial.tube)}), 3.3);
    }

    // the brass of the case, and the line about the well
    float t = (r - ${f((dial.case[0] + dial.case[1]) / 2)}) / ${f((dial.case[1] - dial.case[0]) / 2)};
    float ribs = 0.5 + 0.5 * cos(turn * TAU * 110.0); // milled, as a coin's edge is
    vec3 rim = brass(normalize(vec3(way * t * 0.95, sqrt(max(1.0 - t * t * 0.9, 0.02)))));
    rim *= 1.0 - 0.34 * ribs * smoothstep(0.15, 0.75, t) * smoothstep(1.05, 0.55, uPx); // (where the screen is fine enough to show it)
    lay(in_, rim, inside(r - ${f(dial.case[0])}));
    float l = (r - ${f(dial.line)}) / 0.75;
    lay(in_, brass(normalize(vec3(-way * l * 0.8, 0.7))) * 0.8, inside(0.75 - abs(r - ${f(dial.line)})));

    // the well
    float well = inside(${f(dial.well)} - r);
    if (well > 0.0) {
      vec4 deep = vec4(mix(vec3(0.035, 0.026, 0.05), vec3(0.012, 0.008, 0.016), smoothstep(8.0, 34.0, r)), 1.0);
      deep.rgb += uGas * 0.11 * smoothstep(22.0, 34.4, r); // the tube lights its wall
      Shard s = Shard(vec2(0.0), 9.0, 1.0, 0.0);
      float fallen = clamp(uCracks - 2.0, 0.0, 1.0), stands = 0.0, hole = 0.0;
      if (uCracks > 0.0) {
        s = shard(c, min(uCracks, 2.0));
        stands = splinter(atan(c.y, c.x));
        hole = ${f(dial.well)} - stands;
      }
      float gone = r < hole ? smoothstep(0.0, 0.45, fallen * 1.45 - h1(s.piece * 7.7)) : 0.0;
      float there = 1.0 - gone;
      if (uEyed > 0.5) {
        vec2 at = c + s.slip * there * smoothstep(${f(dial.well)}, 27.0, r);
        vec4 e = texture(uEye, vec2(at.x, -at.y) / ${f(eye.reach * 2)} + 0.5);
        deep.rgb *= 1.0 - 0.8 * smoothstep(${f(dial.well)}, 30.0, r) * (1.0 - e.a);
        deep = vec4(e.rgb + deep.rgb * (1.0 - e.a), 1.0);
      } else {
        float cut = numeral(c * 1.12);
        float grain = noise(vec3(c * vec2(0.14, 5.0), 1.0));
        vec3 plate = brass(normalize(vec3(c * 0.011, 1.0))) * (0.5 + 0.16 * grain) * (1.0 - 0.4 * smoothstep(20.0, 34.0, r));
        plate = mix(plate, vec3(0.05, 0.034, 0.026), inside(cut));
        plate += vec3(0.85, 0.7, 0.46) * exp(-pow((cut + 0.5) / 0.45, 2.0)) * 0.4 * step(cut, 0.0);
        deep.rgb = plate;
      }
      deep.rgb *= 1.0 - 0.55 * smoothstep(9.0, 0.0, ${f(dial.well)} - r) * smoothstep(0.7, -1.0, dot(way, vec2(0.67, 0.74))); // it lies deep: the case's shade falls on it

      // the glass over it: the window along its upper left, what comes back off the lower edge, and its breaks
      float dome = length(c - vec2(10.0, 13.0));
      float light = smoothstep(33.0, 51.0, dome) * 0.17 + smoothstep(${f(dial.well - 3.4)}, ${f(dial.well)}, r) * 0.1 * smoothstep(0.2, -1.0, dot(way, vec2(0.67, 0.74)));
      light += exp(-pow((r - ${f(dial.well - 1.7)}) / 0.7, 2.0)) * 0.24 * smoothstep(0.72, 0.98, dot(way, normalize(vec2(0.5, 0.85))));
      if (uCracks > 0.0) light += (h1(s.piece * 3.3) - 0.3) * 0.085 * min(uCracks, 1.0) * (1.0 - fallen);
      deep.rgb += vec3(0.84, 0.88, 1.0) * max(light, 0.0) * there;
      if (uCracks > 0.0) { // a break is a hair's breadth: one side of it takes the light, the other is dark
        float fine = 0.24 + uPx * 0.42;
        float line = smoothstep(fine, fine * 0.3, s.near) * there;
        deep.rgb *= 1.0 - 0.55 * smoothstep(1.5, 0.2, s.near) * there * (s.side > 0.0 ? 0.35 : 1.0);
        deep.rgb = mix(deep.rgb, vec3(0.76, 0.8, 0.9) * (0.35 + 0.65 * noise(vec3(c * 0.3, s.piece))), line * 0.62);
        float rag = exp(-pow((r - hole) / (0.3 + uPx * 0.4), 2.0)) * smoothstep(0.55, 1.0, fallen) * smoothstep(0.3, 1.2, stands);
        deep.rgb = mix(deep.rgb, vec3(0.74, 0.78, 0.9), rag * 0.42);
        deep.rgb += vec3(0.03, 0.032, 0.04) * fallen * step(hole, r) * smoothstep(0.0, 0.5, stands);
      }
      deep.rgb += vec3(0.5, 0.045, 0.03) * uBeat * smoothstep(17.0, 34.0, r) * 0.85; // at death's door it reddens with every stroke
      lay(in_, deep.rgb, well);
    }
    it = vec4(in_.rgb * body + it.rgb * (1.0 - body), body + it.a * (1.0 - body));
  }
  if (uEyed > 0.5 && uLoose > 0.0 && r > ${f(dial.well - 0.6)}) { // the last eye's feelers lie over the case, and past it
    float shown = uLoose * smoothstep(${f(eye.reach)}, ${f(eye.reach - 1.5)}, max(abs(c.x), abs(c.y)));
    vec4 e = texture(uEye, vec2(c.x, -c.y) / ${f(eye.reach * 2)} + 0.5) * shown;
    vec4 under = texture(uEye, vec2(c.x - 1.1, -c.y + 1.8) / ${f(eye.reach * 2)} + 0.5) * shown;
    lay(it, vec3(0.0), under.a * 0.6 * (1.0 - e.a));
    it = vec4(e.rgb + it.rgb * (1.0 - e.a), e.a + it.a * (1.0 - e.a));
  }
  colour = it;
}`;

/** The brass and the light of a glass tube. */
export const TUBE = /* glsl */ `
/** The brass it stands in at the case, and the collar at its far end. \`x\` from where the scale begins, \`long\` how long it is now. */
void fittings(inout vec4 it, float x, float y, float glass, float long_) {
  float foot = glass + 1.7;
  float on = inside(foot - abs(y)) * inside(0.6 - x);
  if (on > 0.0) {
    float s = y / foot, ring = 0.5 + 0.5 * cos(x * 2.7);
    lay(it, brass(normalize(vec3(-0.12 + 0.3 * sin(x * 2.7), s * 0.96, sqrt(max(1.0 - s * s * 0.92, 0.02))))) * (0.78 + 0.22 * ring), on);
  }
  float cap = glass + 1.1, wide = 4.6, c = x - long_;
  float end = min(cap - abs(y), 0.0) + 0.0;
  float knob = cap - 0.6 - length(vec2(max(c - wide + 0.8, 0.0) * 1.35, y));
  on = max(inside(cap - abs(y)) * inside(c) * inside(wide - c), inside(knob) * inside(c - wide + 0.8) * step(c, wide + 5.0) * 0.0);
  float bead = inside(2.1 - length(vec2(c - wide - 1.1, y)));
  if (bead > 0.0) {
    vec2 b = vec2(c - wide - 1.1, y) / 2.1;
    lay(it, brass(normalize(vec3(b, sqrt(max(1.0 - dot(b, b), 0.02))))), bead);
  }
  if (on > 0.0) {
    float s = y / cap, groove = smoothstep(0.7, 0.2, abs(c - 1.5));
    lay(it, brass(normalize(vec3(0.24 * (c - 2.0) / 2.0, s * 0.96, sqrt(max(1.0 - s * s * 0.92, 0.02))))) * (1.0 - 0.4 * groove), on);
  }
}
/** The light on a glass rod: a thin hard line along its shoulder, a fainter one below, its edges. */
void rod(inout vec4 it, float v, float x, float on) {
  float broken = 0.82 + 0.18 * noise(vec3(x * 0.05, 1.0, 2.0));
  shed(it, vec3(0.94, 0.97, 1.0) * on * broken * (exp(-pow((v + 0.55) / 0.1, 2.0)) * 0.5 + exp(-pow((v - 0.82) / 0.08, 2.0)) * 0.13 + smoothstep(0.86, 1.0, abs(v)) * (v < 0.0 ? 0.26 : 0.1)));
}`;

const VESSEL = /* glsl */ `
${HEAD}
uniform vec4 uTube; // where its axis lies, where its scale begins, how long it is, how far it is out of the case
uniform vec4 uFull; // full, what it was, how much of that is to be seen, -
${TUBE}`;

/** The vessel of the blood. */
export const BLOOD_FRAG = /* glsl */ `
${VESSEL}
uniform vec4 uMoves; // how far its end is thrown, how that leans, how far the heart's swell has come, how strong it is
uniform vec4 uBody; // from mark to mark, where a dose would bring it, how far one works in it, how near death
uniform float uBleeds;
uniform float uBalm; // wounds close in the lantern's light
const float GLASS = ${f(blood.glass)}, BORE = ${f(blood.bore)};

/** How near the point is to where the glass has crazed (0 on a break). */
float craze(vec2 p) {
  p += 0.7 * vec2(noise(vec3(p * 1.7, 2.0)), noise(vec3(p * 1.7, 6.0))); // (no line of it is straight)
  vec2 i = floor(p), f_ = fract(p);
  float near = 9.0, next = 9.0;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
    vec2 g = vec2(float(a), float(b));
    vec2 o = g + vec2(hash(vec3(i + g, 1.0)), hash(vec3(i + g, 7.0))) - f_;
    float d = length(o);
    if (d < near) { next = near; near = d; } else next = min(next, d);
  }
  return next - near;
}

void main() {
  float x = vAt.x - uTube.y, y = vAt.y - uTube.x, long_ = uTube.z * uTube.w;
  vec4 it = vec4(0.0);
  float past = max(max(-x - 6.0, x - long_ - 4.0), 0.0), up = max(abs(y - 1.6) - GLASS + 1.5, 0.0);
  lay(it, vec3(0.0), 0.6 * exp(-length(vec2(past, up)) / 2.8) * smoothstep(0.0, 0.1, uTube.w));
  float tube = inside(GLASS - abs(y)) * inside(long_ + 0.6 - x) * inside(x + 1.0);
  if (tube > 0.0) {
    float v = y / GLASS, w = clamp(y / BORE, -1.0, 1.0);
    float bore = inside(BORE - abs(y));
    vec4 g = vec4(mix(vec3(0.05, 0.042, 0.06), vec3(0.024, 0.018, 0.03), smoothstep(-0.8, 0.6, v)), 0.86);
    lay(g, vec3(0.2, 0.2, 0.25), (1.0 - bore) * 0.42);

    float end = uFull.x * uTube.z;
    float lip = end + 1.5 * w * w - 0.9 + uMoves.x * (0.75 + 0.25 * cos(w * 1.7)) + uMoves.y * w; // it climbs the glass, and a blow throws it
    float e = x - lip;
    float full = inside(-e) * bore * step(0.0015, uFull.x);

    // what the blow took hangs on the glass a moment, runs down it, gathers at the foot and is gone
    float was = uFull.y * uTube.z;
    if (was > end + 0.3 && x < was && e > 0.0) {
      float runs = noise(vec3(x * 0.5, 3.0, 1.0)) * 0.6 + noise(vec3(x * 1.5, w * 0.5, 8.0)) * 0.4;
      float down = 1.15 - 2.3 * uFull.z * (0.5 + 0.75 * runs); // down to here it is off the glass
      float hangs = smoothstep(down - 0.3, down + 0.3, w) * 0.42, pool = smoothstep(0.4, 0.85, w) * 0.62;
      float some = max(hangs, pool) * smoothstep(0.0, 0.3, uFull.z) * smoothstep(0.0, 7.0, was - x);
      lay(g, mix(vec3(0.6, 0.2, 0.16), vec3(0.4, 0.06, 0.055), smoothstep(-0.7, 0.9, w)), some * bore);
    }

    if (full > 0.0) {
      float slow = cloud(vec3(x * 0.034 - uTime * 0.07, w * 0.8 + 4.0, uTime * 0.09)); // it is never quite still
      float fine = noise(vec3(x * 0.12 - uTime * 0.21, w * 2.2 + slow * 3.0, uTime * 0.16 + 5.0));
      float dense = smoothstep(0.24, 0.76, slow);
      vec3 c = mix(vec3(0.37, 0.028, 0.045), vec3(0.62, 0.095, 0.085), smoothstep(0.42, -0.72, w));
      c *= 0.7 + 0.5 * dense + 0.2 * (fine - 0.5);
      c += vec3(0.42, 0.095, 0.06) * exp(-pow((w - 0.56) / 0.26, 2.0)) * (0.35 + 0.6 * dense); // a round glass gathers the light at its foot
      c *= 1.0 - 0.55 * pow(abs(w), 8.0);
      c = mix(c, c * vec3(0.74, 0.6, 0.9), uBody.w * 0.7); // it darkens as death comes near
      float heals = max(uBody.z, uBalm);
      if (heals > 0.0) { // a dose at work: green threads run in with it; and in the light of olibanum threads of its rose and gold
        float rose = uBalm / (uBalm + uBody.z);
        float a = noise(vec3(x * 0.05 - uTime * 1.2, w * 0.75 + 0.5 * sin(x * 0.07 - uTime * 2.1), 11.0));
        float b = noise(vec3(x * 0.071 - uTime * 1.6, w * 0.9 - 0.4 * sin(x * 0.05 - uTime * 1.4), 27.0));
        float thread = smoothstep(0.055, 0.0, abs(a - 0.5)) + 0.8 * smoothstep(0.045, 0.0, abs(b - 0.46));
        c = mix(c, mix(vec3(0.56, 0.9, 0.6), vec3(1.0, 0.8, 0.6), rose), min(thread, 1.0) * heals * 0.62);
        c += mix(vec3(0.02, 0.1, 0.045), vec3(0.1, 0.045, 0.02), rose) * heals * dense;
      }
      float swell = exp(-pow((x - uMoves.z) / 17.0, 2.0)) * uMoves.w;
      c += vec3(0.66, 0.17, 0.115) * swell * (1.0 - 0.5 * w * w);
      float edge = exp(-pow((e + 0.62) / 0.6, 2.0));
      c = mix(c, vec3(0.99, 0.7, 0.55), edge * 0.82);
      lay(g, c, full);
    }
    shed(g, vec3(0.9, 0.26, 0.17) * bore * step(0.0, e) * exp(-max(e, 0.0) / 2.6) * 0.3 * step(0.002, uFull.x));

    float mark = uBody.x, m = abs(x - mark * floor(x / mark + 0.5)); // an etched mark at every fifty
    if (x > mark * 0.5 && x < uTube.z - 3.0) {
      float cut = step(v, -0.12);
      lay(g, vec3(0.03, 0.02, 0.028), smoothstep(0.95 + uPx * 0.4, 0.35, m) * cut * 0.62);
      shed(g, vec3(0.75, 0.72, 0.68) * smoothstep(0.75 + uPx * 0.3, 0.15, abs(x - mark * floor(x / mark + 0.5) - 1.0)) * cut * 0.3);
    }
    if (uBody.y > 0.0) { // how far one dose would bring it
      float n = abs(x - uBody.y * uTube.z);
      shed(g, vec3(0.3, 0.62, 0.38) * exp(-n / 2.4) * 0.42);
      lay(g, vec3(0.67, 0.95, 0.73), smoothstep(0.85 + uPx * 0.3, 0.35, n) * 0.95);
    }
    if (uBody.w > 0.0) { // the glass has crazed
      vec2 p = vec2(x, y) * vec2(0.062, 0.12) + vec2(0.0, 5.0);
      float k = craze(p), some = smoothstep(0.42, 0.62, noise(vec3(p * 1.3, 21.0))) * smoothstep(0.0, 0.3, uBody.w);
      lay(g, vec3(0.03, 0.01, 0.018), smoothstep(0.07, 0.01, k) * some * 0.55);
      shed(g, vec3(0.8, 0.74, 0.76) * smoothstep(0.035 + 0.02 * uPx, 0.0, abs(k - 0.02)) * some * 0.34);
    }
    rod(g, v, x, 1.0);
    it = vec4(g.rgb * tube + it.rgb * (1.0 - g.a * tube), g.a * tube + it.a * (1.0 - g.a * tube));
    if (uBleeds > 0.0) { // the Unmoored mind wears the body away: it leaves by the end, as smoke does
      float b = x - lip;
      float curl = noise(vec3(b * 0.13 - uTime * 1.3, y * 0.42 + sin(b * 0.2 - uTime * 2.0) * 0.8, uTime * 0.5));
      float smoke = smoothstep(0.42, 0.78, curl) * exp(-max(b, 0.0) / 13.0) * smoothstep(-5.0, 1.0, b);
      vec3 m_ = vec3(0.87, 0.37, 0.64);
      it.rgb += m_ * smoke * uBleeds * tube * 0.95;
      it.rgb += m_ * exp(-pow((b + 0.8) / 1.4, 2.0)) * bore * tube * uBleeds * 0.7;
    }
  }
  fittings(it, x, y, GLASS, long_);
  colour = it;
}`;

/** The vessel of the breath. */
export const BREATH_FRAG = /* glsl */ `
${VESSEL}
uniform vec4 uBreath; // winded, where a run may be taken up again, what is owed, asked for in vain
uniform vec2 uFlow; // how far the mist has gone with its end; whether the chest is full just now (1) or empty (-1)
const float GLASS = ${f(breath.glass)}, BORE = ${f(breath.bore)}, BALL = ${f(breath.ball)};

void main() {
  float x = vAt.x - uTube.y, y = vAt.y - uTube.x, long_ = uTube.z * uTube.w;
  vec4 it = vec4(0.0);
  float past = max(max(-x - 6.0, x - long_ - 4.0), 0.0), up = max(abs(y - 1.4) - GLASS + 1.5, 0.0);
  lay(it, vec3(0.0), 0.56 * exp(-length(vec2(past, up)) / 2.4) * smoothstep(0.0, 0.1, uTube.w));
  float tube = inside(GLASS - abs(y)) * inside(long_ + 0.6 - x) * inside(x + 1.0);
  if (tube > 0.0) {
    float v = y / GLASS, w = clamp(y / BORE, -1.0, 1.0), bore = inside(BORE - abs(y));
    vec4 g = vec4(mix(vec3(0.05, 0.045, 0.058), vec3(0.022, 0.018, 0.028), smoothstep(-0.8, 0.6, v)), 0.86);
    lay(g, vec3(0.2, 0.2, 0.24), (1.0 - bore) * 0.4);
    float end = max(uFull.x, 0.0) * uTube.z, owed = uBreath.z * uTube.z;
    float at = clamp(end, BALL * 0.55, uTube.z - BALL + 0.4);
    float mist = cloud(vec3(x * 0.1 - uTime * 0.2 - uFlow.x - uFlow.y * 0.3, w * 0.7 + 2.0, uTime * 0.17)); // it goes in and out, as the chest does
    float wisp = smoothstep(0.2 - 0.07 * uFlow.y, 0.8 - 0.07 * uFlow.y, mist);
    vec3 pale = mix(mix(vec3(0.62, 0.55, 0.39), vec3(0.97, 0.93, 0.78), smoothstep(0.85, -0.75, w)), vec3(0.6, 0.6, 0.64), uBreath.x);
    lay(g, pale, mix(0.46, 0.9, wisp) * (1.0 - 0.3 * w * w) * mix(1.0, 0.5, uBreath.x) * inside(end - x) * bore);
    float was = uFull.y * uTube.z;
    lay(g, vec3(0.98, 0.93, 0.76), smoothstep(0.0, 5.0, was - x) * step(end, x) * uFull.z * 0.5 * (1.0 - 0.5 * w * w) * bore); // where it was a moment ago
    float owing = inside(owed - x) * bore;
    lay(g, vec3(0.7, 0.15, 0.11) * (0.7 + 0.5 * mist) * (1.0 - 0.35 * w), owing * 0.9);
    if (uBreath.x > 0.0) {
      float n = abs(x - uBreath.y * uTube.z);
      shed(g, vec3(0.6, 0.54, 0.34) * exp(-n / 2.0) * 0.4 * uBreath.x);
      lay(g, vec3(0.96, 0.9, 0.68), smoothstep(0.85 + uPx * 0.3, 0.3, n) * uBreath.x);
    }
    vec2 b = vec2(x - at, y) / BALL; // a ball of pith, which rides on it
    float ball = inside((1.0 - length(b)) * BALL);
    if (ball > 0.0) {
      vec3 n = vec3(b, sqrt(max(1.0 - dot(b, b), 0.0)));
      float l = max((dot(n, KEY) + 0.35) / 1.35, 0.0);
      float roll = at / BALL;
      vec3 m = vec3(n.x * cos(roll) + n.z * sin(roll), n.y, n.z * cos(roll) - n.x * sin(roll));
      vec3 pith = mix(vec3(1.0, 0.95, 0.8), vec3(0.62, 0.6, 0.6), uBreath.x * 0.75) * (0.34 + 0.78 * l);
      pith *= 1.0 - 0.28 * smoothstep(0.24, 0.1, abs(m.x)); // a line about it shows that it rolls
      pith = mix(pith, vec3(0.72, 0.16, 0.11), step(0.001, uBreath.z) * 0.6);
      lay(g, pith, ball);
    }
    rod(g, v, x + 40.0, 1.0);
    g.rgb = mix(g.rgb, g.rgb * 0.5 + vec3(0.78, 0.16, 0.11), uBreath.w * 0.7);
    it = vec4(g.rgb * tube + it.rgb * (1.0 - g.a * tube), g.a * tube + it.a * (1.0 - g.a * tube));
  }
  fittings(it, x, y, GLASS, long_);
  colour = it;
}`;
