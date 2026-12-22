import { describe, expect, it } from 'vitest';
import { LOOKS, type Look } from '../src/data/looks';
import { FX, LIGHTS } from '../src/data/tuning';
import { FLAME_HUES, flameColour } from '../src/render/flameRamp';
import { luma, rgbToHsv, type Rgb } from '../src/render/palette';
import { ANOMALY_FROM, ANOMALY_TO, buildRealmPalette, FIRE_FROM, gradeTint, gradeTints, matched } from '../src/render/realmPalette';
import { keptWhole } from '../src/render/shaders/lightKeep';
import { toneScale } from '../src/render/shaders/tone';

// 2026-12-22: a brazier's flame came out a flat salmon, a parquet or a carpet in its light a scarlet patch with mauve edges, and the patch jumped about as
// the flame wavered: the palette held no colour of fire and one lone step of lit accent, so what a fire lit snapped to whatever lay least far. The lit world
// is taken here through the grade and the palette as the post pass takes it, for what the rooms are made of, in every realm.

const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** OKLab: distances in it are what the eye makes of them. */
function lab(c: Rgb): Rgb {
  const [r, g, b] = c.map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const apart = (a: Rgb, b: Rgb): number => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));

const MATTER: Record<string, Rgb> = { wood: [0.36, 0.24, 0.15], parquet: [0.52, 0.32, 0.18], carpet: [0.5, 0.12, 0.1], gilt: [0.62, 0.46, 0.2], stone: [0.5, 0.5, 0.5], brick: [0.5, 0.28, 0.2], plaster: [0.68, 0.64, 0.55], mud: [0.34, 0.27, 0.19] };
const FLAMES = [LIGHTS.kinds.fire.color, LIGHTS.kinds.torch.color, LIGHTS.lantern.color] as readonly Rgb[];
const LEVELS = [0.08, 0.15, 0.25, 0.4, 0.6, 0.85, 1.2, 1.7];

/** A matter under the night's light and a flame's, as the world shader writes it and the post pass grades it. */
function lit(look: Look, matter: Rgb, light: Rgb, level: number, night = 0.4): Rgb {
  const tints = gradeTints(look), share = 1 - look.native, tint = (l: number): Rgb => gradeTint(tints, l);
  const cold = matter.map((v, i) => v * look.ambient[i] * night) as unknown as Rgb;
  const whole = keptWhole(cold, matter.map((v, i) => v * light[i] * level) as unknown as Rgb, share, tint);
  const k = toneScale(Math.max(...whole));
  return graded(look, whole.map((v) => v * k) as unknown as Rgb);
}
function graded(look: Look, c: Rgb): Rgb {
  const l = luma(c), t = gradeTint(gradeTints(look), l);
  return c.map((v, i) => Math.min(1, v + (l * t[i] - v) * (1 - look.native))) as unknown as Rgb;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
/** What the eye makes of a patch of one colour: the mean of what its sixteen thresholds of grain snap to. */
function shown(palette: readonly Rgb[], c: Rgb): Rgb {
  const sum = [0, 0, 0];
  for (const b of BAYER) {
    const q = palette[matched(palette, c.map((v) => v + b * FX.ditherSpread[0]) as unknown as Rgb)];
    for (let i = 0; i < 3; i++) sum[i] += q[i] / BAYER.length;
  }
  return sum as unknown as Rgb;
}

describe('what a flame lights keeps its colour through the realm\'s palette', () => {
  for (const [id, look] of Object.entries(LOOKS)) {
    const palette = buildRealmPalette(look);

    it(`${id}: wood, brick, carpet, stone and plaster in a fire's light come out near their own colours`, () => {
      const off: number[] = [];
      for (const matter of Object.values(MATTER)) for (const light of FLAMES) for (const level of LEVELS) {
        const c = lit(look, matter, light, level), i = matched(palette, c);
        off.push(apart(c, palette[i]));
        expect(i >= ANOMALY_FROM && i < ANOMALY_TO, 'an anomaly\'s colour').toBe(false); // (a red carpet by a torch was Eldritch Magenta in five realms)
      }
      off.sort((a, b) => a - b);
      expect(off.reduce((a, b) => a + b, 0) / off.length, 'on the whole').toBeLessThan(0.033); // (0.035 to 0.05 before)
      expect(off[Math.floor(off.length * 0.95)], 'nearly all').toBeLessThan(0.065); // (up to 0.11 before)
    });

    it(`${id}: does not leap from one colour to another as the flame wavers`, () => {
      const leaps: number[] = [];
      for (const matter of Object.values(MATTER)) for (const light of FLAMES) {
        let last = shown(palette, lit(look, matter, light, 0.1));
        for (let level = 0.1; level < 1.8; level *= 1.04) {
          const now = shown(palette, lit(look, matter, light, level));
          leaps.push(apart(last, now));
          last = now;
        }
      }
      leaps.sort((a, b) => a - b);
      expect(leaps.at(-1), 'the worst').toBeLessThan(0.09); // (0.17 before)
      expect(leaps[Math.floor(leaps.length * 0.99)], 'nearly all').toBeLessThan(0.045); // (0.058 before)
    });

    it(`${id}: a flame itself is red, orange and gold from its rim to its heart, never salmon or khaki`, () => {
      for (let heat = 0.16; heat <= 1; heat += 0.04) {
        const c = flameColour('warm', heat), q = shown(palette, c);
        const [h, s] = rgbToHsv(q), [own, sat] = rgbToHsv(c);
        expect(Math.min(Math.abs(h - own), 1 - Math.abs(h - own)) * 360, `the hue at ${heat.toFixed(2)}`).toBeLessThan(12);
        expect(s, `the strength of it at ${heat.toFixed(2)}`).toBeGreaterThan(sat - 0.2);
      }
    });

    it(`${id}: the moonlit night still takes its realm's own colours`, () => {
      let [taken, all] = [0, 0];
      for (const matter of Object.values(MATTER)) for (const ambient of [0.5, 0.8, 1]) for (const moon of [0, 0.15, 0.35, 0.6, 1]) {
        const c = graded(look, matter.map((v, i) => v * (look.ambient[i] * ambient + look.moon[i] * moon)) as unknown as Rgb);
        all++;
        if (matched(palette, c) >= FIRE_FROM) taken++;
      }
      expect(taken / all).toBeLessThan(0.3); // (only where one is nearer the truth: Pnakotus's sand is warm of itself)
    });
  }

  it('has the colours of fire last, warm every one, and dearer than the realm\'s own', () => {
    const palette = buildRealmPalette(LOOKS.hub);
    expect(palette.length - FIRE_FROM).toBeGreaterThan(16);
    for (const c of palette.slice(FIRE_FROM)) expect(c[0]).toBeGreaterThan(c[2]);
  });
});

describe('a flame\'s ramp', () => {
  it('brightens from its rim to its heart in every hue, black where it has gone out, and only the warm one is red', () => {
    for (const hue of Object.keys(FLAME_HUES) as (keyof typeof FLAME_HUES)[]) {
      expect(luma(flameColour(hue, 0))).toBe(0);
      let last = -1;
      for (let heat = 0; heat <= 1; heat += 0.05) {
        const l = luma(flameColour(hue, heat));
        expect(l, `${hue} at ${heat.toFixed(2)}`).toBeGreaterThanOrEqual(last);
        last = l;
      }
      const body = flameColour(hue, 0.5);
      expect(body[0] > Math.max(body[1], body[2]), hue).toBe(hue === 'warm');
    }
  });
});
