/** The lit world as the post pass takes it, in TypeScript: what the realms are made of under the night's light and a flame's, through the grade and the palette with its grain (firelight.test.ts, anomalyLight.test.ts). */
import type { Look } from '../src/data/looks';
import { FX, LIGHTS } from '../src/data/tuning';
import { luma, type Rgb } from '../src/render/palette';
import { gradeTint, gradeTints, matched } from '../src/render/realmPalette';
import { keptWhole } from '../src/render/shaders/lightKeep';
import { toneScale } from '../src/render/shaders/tone';
import { lab } from './oklab';

/** How far apart two colours are, in OKLab. */
export const apart = (a: Rgb, b: Rgb): number => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));

/** How far apart two colours are in their tint alone. */
export const tintOff = (a: Rgb, b: Rgb): number => Math.hypot(lab(a)[1] - lab(b)[1], lab(a)[2] - lab(b)[2]);

export const MATTER: Record<string, Rgb> = { wood: [0.36, 0.24, 0.15], parquet: [0.52, 0.32, 0.18], carpet: [0.5, 0.12, 0.1], gilt: [0.62, 0.46, 0.2], stone: [0.5, 0.5, 0.5], brick: [0.5, 0.28, 0.2], plaster: [0.68, 0.64, 0.55], mud: [0.34, 0.27, 0.19] };
/** ...and what has little colour of its own. */
export const PLAIN: Record<string, Rgb> = { snow: [0.86, 0.9, 0.98], marble: [0.82, 0.8, 0.76], slate: [0.42, 0.45, 0.52], bone: [0.72, 0.68, 0.56], ash: [0.4, 0.4, 0.39], sand: [0.78, 0.6, 0.36], grass: [0.3, 0.38, 0.18], moss: [0.4, 0.46, 0.3] };
export const FLAMES = [LIGHTS.kinds.fire.color, LIGHTS.kinds.torch.color, LIGHTS.lantern.color] as readonly Rgb[];
export const LEVELS = [0.08, 0.15, 0.25, 0.4, 0.6, 0.85, 1.2, 1.7];

/** A matter under the night's light and a flame's, as the world shader writes it and the post pass grades it. */
export function lit(look: Look, matter: Rgb, light: Rgb, level: number, night = 0.4): Rgb {
  const tints = gradeTints(look), share = 1 - look.native, tint = (l: number): Rgb => gradeTint(tints, l);
  const cold = matter.map((v, i) => v * look.ambient[i] * night) as unknown as Rgb;
  const whole = keptWhole(cold, matter.map((v, i) => v * light[i] * level) as unknown as Rgb, share, tint);
  const k = toneScale(Math.max(...whole));
  return graded(look, whole.map((v) => v * k) as unknown as Rgb);
}
/** A colour through its realm's grade. */
export function graded(look: Look, c: Rgb): Rgb {
  const l = luma(c), t = gradeTint(gradeTints(look), l);
  return c.map((v, i) => Math.min(1, v + (l * t[i] - v) * (1 - look.native))) as unknown as Rgb;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
/** What the eye makes of a patch of one colour (`flame`: of a flame's own body): the mean of what its sixteen thresholds of grain snap to. */
export function shown(palette: readonly Rgb[], c: Rgb, flame = false): Rgb {
  const sum = [0, 0, 0];
  for (const b of BAYER) {
    const q = palette[matched(palette, c.map((v) => v + b * FX.ditherSpread[0]) as unknown as Rgb, flame)];
    for (let i = 0; i < 3; i++) sum[i] += q[i] / BAYER.length;
  }
  return sum as unknown as Rgb;
}
