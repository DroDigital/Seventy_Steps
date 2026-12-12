/**
 * A lamp's light keeps its own colour (2026-12-12; docs/DECISIONS.md). The post pass grades the whole picture toward its realm's four colours
 * by brightness (shaders/post.ts `isolate`), which is what makes a realm unmistakable and what, until now, turned the lantern's warm pool, a
 * street lamp's and a fire's into the same khaki, teal or lavender as the moonlit land about them: a picture of one hue, with no warm against
 * cold. The grade is `mix(c, l * T(l), s)`: linear in the colour but for the tint's slow change with brightness, so the part of a pixel that a
 * lamp lit can be written proof against it. Where `x` is that part and `l` its brightness, the shader writes `(x - s * l * T) / (1 - s)` in its
 * place (never below nothing), and the grade gives back `x` itself while everything the moon and the sky lit is graded as before. So in
 * lamplight the world shows the colours it is made of, and the realm's hue is the night's. `HDR.keep` is the share of its colour a light
 * keeps; past `HDR.keepMost` of grade (a failing mind drains the picture) no more is taken back, and the lamplight greys with the rest.
 * The post pass keeps three hues out of its grade, the anomalies' (its `isolate`), and a colour written proof must never be taken for one:
 * `keepWhole` is the whole pixel, and where proofing would carry it into an anomaly's hue it is held, its hue and brightness kept, to the
 * saturation below which the post pass takes nothing for an anomaly (or, for a thing drawn in such a hue, to the saturation it was drawn in).
 * Needs TONE_GLSL (shaders/tone.ts) before it. The world's surfaces (shaders/world.ts), the flames and the halos use it.
 */

import { FX, HDR } from '../../data/tuning';
import { ANOMALY_HUES } from '../palette';
import { toneScale } from './tone';

const f = (n: number): string => n.toFixed(4);

export const LIGHT_KEEP_GLSL = /* glsl */ `
uniform vec3 uSpriteTints[4]; // the realm's grade: ink, shade, mid, high, each at brightness 1 (render/realmLook.ts)
uniform float uGradeShare; // the share of the picture the post pass grades now (its uDesat; 0: no grade)

vec3 realmTint(float l) {
  vec3 t = mix(uSpriteTints[0], uSpriteTints[1], smoothstep(0.0, 0.08, l));
  t = mix(t, uSpriteTints[2], smoothstep(0.08, 0.35, l));
  return mix(t, uSpriteTints[3], smoothstep(0.35, 0.8, l));
}

// x: the part of a pixel a lamp lit; whole: the pixel as it will be written (for the brightness it is graded at); person: 1 for a character, graded less.
vec3 keepLight(vec3 x, vec3 whole, float person) {
  float s = min(uGradeShare * mix(1.0, ${f(FX.charShare)}, person), ${f(HDR.keepMost)});
  if (s <= 0.001) return x;
  const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
  float at = dot(whole, LUM) * toneScale(whole);
  vec3 proof = max(x - s * dot(x, LUM) * realmTint(at), 0.0) / (1.0 - s);
  return mix(x, proof, ${f(HDR.keep)});
}

// How far a colour's hue is one the post pass takes for an anomaly's (its hueNear, over the three): 0 none of it, 1 wholly.
float anomalyNear(vec3 c) {
  float mx = max(max(c.r, c.g), c.b), d = mx - min(min(c.r, c.g), c.b);
  if (d <= 1e-5) return 0.0;
  float h = mx == c.r ? (c.g - c.b) / d : (mx == c.g ? (c.b - c.r) / d + 2.0 : (c.r - c.g) / d + 4.0);
  vec3 off = abs(fract(h / 6.0) - vec3(${f(ANOMALY_HUES[0])}, ${f(ANOMALY_HUES[1])}, ${f(ANOMALY_HUES[2])}));
  off = min(off, 1.0 - off);
  return 1.0 - smoothstep(${f(FX.hueWidth * 0.5)}, ${f(FX.hueWidth)}, min(min(off.x, off.y), off.z));
}

float satOf(vec3 c) {
  float mx = max(max(c.r, c.g), c.b);
  return (mx - min(min(c.r, c.g), c.b)) / max(mx, 1e-5);
}

// The whole pixel: cold, what the moon and the sky lit, and x, what a lamp lit, written proof; never an anomaly's colour by it.
vec3 keepWhole(vec3 cold, vec3 x, float person) {
  vec3 was = cold + x;
  vec3 c = cold + keepLight(x, was, person);
  float near = smoothstep(0.0, 0.12, anomalyNear(c));
  if (near <= 0.0) return c;
  float mx = max(max(c.r, c.g), c.b), d = mx - min(min(c.r, c.g), c.b);
  float most = mix(${f(FX.minSaturation)}, max(${f(FX.minSaturation)}, satOf(was)), smoothstep(0.0, 0.25, anomalyNear(was))); // (a thing drawn in an anomaly's hue keeps the saturation it was drawn in)
  if (d <= most * mx) return c;
  float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 dull = g + (c - g) * clamp(most * g / max(d - most * (mx - g), 1e-5), 0.0, 1.0); // its hue and brightness kept
  return mix(c, dull, near);
}
`;

type Rgb = readonly [number, number, number];
const LUM = [0.2126, 0.7152, 0.0722] as const;
const lum = (c: Rgb): number => c[0] * LUM[0] + c[1] * LUM[1] + c[2] * LUM[2];
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixed = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * `keepLight`, in TypeScript (the tests prove the algebra with it): `x` the lamp-lit part of a pixel, `whole` the pixel as written, `share`
 * the grade's share of the picture, `tint` the realm's tint at a brightness (render/realmPalette.ts `gradeTint`).
 */
export function keptLight(x: Rgb, whole: Rgb, share: number, tint: (l: number) => Rgb, person = 0): Rgb {
  const s = Math.min(share * (1 + (FX.charShare - 1) * person), HDR.keepMost);
  if (s <= 0.001) return x;
  const t = tint(lum(whole) * toneScale(Math.max(whole[0], whole[1], whole[2])));
  const l = lum(x);
  const proof = (i: 0 | 1 | 2): number => x[i] + (Math.max(x[i] - s * l * t[i], 0) / (1 - s) - x[i]) * HDR.keep;
  return [proof(0), proof(1), proof(2)];
}

/** `anomalyNear`, in TypeScript. */
export function anomalyNear(c: Rgb): number {
  const mx = Math.max(c[0], c[1], c[2]), d = mx - Math.min(c[0], c[1], c[2]);
  if (d <= 1e-5) return 0;
  const h6 = mx === c[0] ? (c[1] - c[2]) / d : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
  const h = ((h6 / 6) % 1 + 1) % 1;
  const off = Math.min(...ANOMALY_HUES.map((a) => { const o = Math.abs(h - a); return Math.min(o, 1 - o); }));
  return 1 - smooth(FX.hueWidth * 0.5, FX.hueWidth, off);
}

const satOf = (c: Rgb): number => { const mx = Math.max(c[0], c[1], c[2]); return (mx - Math.min(c[0], c[1], c[2])) / Math.max(mx, 1e-5); };

/** `keepWhole`, in TypeScript. */
export function keptWhole(cold: Rgb, x: Rgb, share: number, tint: (l: number) => Rgb, person = 0): Rgb {
  const was: Rgb = [cold[0] + x[0], cold[1] + x[1], cold[2] + x[2]];
  const k = keptLight(x, was, share, tint, person);
  const c: Rgb = [cold[0] + k[0], cold[1] + k[1], cold[2] + k[2]];
  const near = smooth(0, 0.12, anomalyNear(c));
  if (near <= 0) return c;
  const mx = Math.max(c[0], c[1], c[2]), d = mx - Math.min(c[0], c[1], c[2]), m = FX.minSaturation;
  const most = m + (Math.max(m, satOf(was)) - m) * smooth(0, 0.25, anomalyNear(was));
  if (d <= most * mx) return c;
  const g = lum(c), by = Math.min(1, Math.max(0, (most * g) / Math.max(d - most * (mx - g), 1e-5)));
  return mixed(c, [g + (c[0] - g) * by, g + (c[1] - g) * by, g + (c[2] - g) * by], near);
}
