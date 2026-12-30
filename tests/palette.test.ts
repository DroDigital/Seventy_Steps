import { describe, expect, it } from 'vitest';
import { LOOKS, lookOf, type Look } from '../src/data/looks';
import { REGIONS } from '../src/data/regions';
import { ANOMALY, ANOMALY_HUES, luma, rgbToHsv } from '../src/render/palette';
import { brightnessGamma, FX } from '../src/data/tuning';
import { ANOMALY_FROM, ANOMALY_TO, buildRealmPalette, FIRE_FROM, gradeTint, gradeTints, matched, PLAIN_FROM, RAMP_STEPS } from '../src/render/realmPalette';
import { mistShown } from '../src/render/shaders/fog';
import { lab } from './oklab';

const anomalies = Object.values(ANOMALY);
const hueGap = (a: number, b: number): number => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));
/** Whether a colour would be taken for an anomaly by the post pass's colour isolation: an anomaly's hue, more than FX.minSaturation of it, and not so dark the pass ignores it (shaders/post.ts). */
const reads = (c: readonly [number, number, number]): boolean => {
  const [h, s, v] = rgbToHsv(c);
  return s > 0.3 && v > 0.08 && ANOMALY_HUES.some((a) => hueGap(h, a) < 0.1);
};

describe('the realms\' looks (round 32: every realm was the same dark grey-sepia)', () => {
  it('give every region its own look, and name no other', () => {
    for (const r of REGIONS) expect(LOOKS[r.id], r.id).toBeDefined();
    for (const id of Object.keys(LOOKS)) expect(REGIONS.some((r) => r.id === id), id).toBe(true);
    expect(lookOf(null)).toBe(LOOKS.hub);
  });

  it('are told apart: no two realms grade the picture alike', () => {
    const signature = (l: Look): number[] => {
      const t = gradeTints(l);
      return [0.12, 0.3, 0.6].flatMap((b) => gradeTint(t, b).map((c) => c * b));
    };
    const ids = Object.keys(LOOKS);
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const [a, b] = [signature(LOOKS[ids[i]]), signature(LOOKS[ids[j]])];
        const gap = Math.sqrt(a.reduce((s, x, k) => s + (x - b[k]) ** 2, 0));
        expect(gap, `${ids[i]} and ${ids[j]}`).toBeGreaterThan(0.1);
      }
    }
  });

  it('light and fill the scene only in colours the isolation does not take for an anomaly (their saturation is muted where their hue is an anomaly\'s)', () => {
    for (const [id, l] of Object.entries(LOOKS)) {
      for (const [what, c] of [['ambient', l.ambient], ['moon', l.moon], ['horizon', l.horizon], ['zenith', l.zenith], ['far', l.far]] as const) {
        expect(reads(c), `${id}: ${what}`).toBe(false);
      }
    }
  });

  it('keep some of a pixel\'s own colour through the grade, but not all of it', () => {
    for (const [id, l] of Object.entries(LOOKS)) {
      expect(l.native, id).toBeGreaterThan(0.3);
      expect(l.native, id).toBeLessThan(0.8);
    }
  });
});

describe('a realm\'s palette', () => {
  for (const [id, look] of Object.entries(LOOKS)) {
    const palette = buildRealmPalette(look);

    it(`${id}: has at most 64 colours of its own, the plain ones and the fires' after them (2026-12-22, 2026-12-23), all displayable, and the three anomaly colours exactly`, () => {
      expect(PLAIN_FROM).toBeLessThanOrEqual(64);
      expect(palette.length - FIRE_FROM, 'what fire is, and what it lights').toBeGreaterThanOrEqual(12);
      for (const c of palette) for (const x of c) expect(x >= 0 && x <= 1).toBe(true);
      for (const a of anomalies) expect(palette).toContainEqual(a);
    });

    it(`${id}: keeps its anomaly colours where the shader makes them dear to match, and warm steps for the lantern's pool`, () => {
      const slots = palette.slice(ANOMALY_FROM, ANOMALY_TO);
      for (const a of anomalies) expect(slots).toContainEqual(a);
      expect(ANOMALY_TO - ANOMALY_FROM).toBe(15);
      expect(palette.filter((c) => c[0] > c[2] + 0.1 && luma(c) > 0.3).length, 'warm steps').toBeGreaterThanOrEqual(3);
    });

    it(`${id}: runs its graded ramp from black up to its lights, brightest last`, () => {
      const ramp = palette.slice(0, RAMP_STEPS);
      expect(luma(ramp[0])).toBe(0);
      for (let i = 1; i < ramp.length; i++) expect(luma(ramp[i]), `${i}`).toBeGreaterThanOrEqual(luma(ramp[i - 1]) - 0.02);
      expect(luma(ramp[RAMP_STEPS - 1])).toBeGreaterThan(0.7);
    });
  }

  /**
   * 2026-12-23: the mist had four steps of its own with the ramp's, of another tint, lying closer together in between, so from its thin edge to the bright of it on
   * the moon's side it went by rings of olive, violet and blue; brighter than its last step the Dreamlands' was shown in an anomaly's own violet.
   */
  it('shows a realm\'s mist in the mist\'s own tint, from the thin of it to the bright, and never in an anomaly\'s colour', () => {
    const grain = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => ((v + 0.5) / 16 - 0.5) * FX.ditherSpread[0]); // (the post pass's, a cell of sixteen pixels)
    for (const [id, look] of Object.entries(LOOKS)) {
      const palette = buildRealmPalette(look);
      const ink = gradeTint(gradeTints(look), 0.03).map((v) => v * 0.03);
      let [sum, worst, n, strange] = [0, 0, 0, 0];
      for (let k = 0.15; k <= 1.251; k += 0.01) { // (its lobe on the moon's side is brighter than its own colour: shaders/fog.ts)
        const c = look.mist.map((v, i) => Math.min(1, v * k + ink[i]! * Math.max(0, 1 - k)));
        const mean = [0, 0, 0];
        for (const g of grain) {
          const i = matched(palette, [c[0]! + g, c[1]! + g, c[2]! + g]);
          if (i >= ANOMALY_FROM && i < ANOMALY_TO) strange++;
          for (let j = 0; j < 3; j++) mean[j]! += palette[i]![j]! / grain.length;
        }
        const [is, shown] = [lab([c[0]!, c[1]!, c[2]!]), lab([mean[0]!, mean[1]!, mean[2]!])];
        const off = Math.hypot(is[1] - shown[1], is[2] - shown[2]);
        [sum, worst, n] = [sum + off, Math.max(worst, off), n + 1];
      }
      expect(strange, `${id}: in an anomaly's colour`).toBe(0);
      expect(sum / n, `${id}: off its tint`).toBeLessThan(0.009);
      expect(worst, `${id}: at the most`).toBeLessThan(0.026);
    }
  });

  it("has a colour for a realm's mist as bright as it is ever let be (2026-12-29: a white-yellow blaze in rings under a low moon, FOG.bright)", () => {
    const grain = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => ((v + 0.5) / 16 - 0.5) * FX.ditherSpread[0]);
    for (const [id, look] of Object.entries(LOOKS)) {
      const palette = buildRealmPalette(look);
      const full = Math.max(...look.mist);
      for (let own = 1; own < 3; own += 0.05) {
        const k = mistShown(own * full, full) / full;
        const c = look.mist.map((v) => Math.min(1, v * k) ** brightnessGamma(1)) as [number, number, number]; // (as the screen shows it)
        const mean = [0, 0, 0];
        for (const g of grain) {
          const i = matched(palette, [c[0] + g, c[1] + g, c[2] + g]);
          expect(i >= ANOMALY_FROM && i < ANOMALY_TO, `${id}, ${own.toFixed(2)} times its colour: in an anomaly's`).toBe(false);
          for (let j = 0; j < 3; j++) mean[j]! += palette[i]![j]! / grain.length;
        }
        const [is, shown] = [lab(c), lab([mean[0]!, mean[1]!, mean[2]!])];
        expect(Math.hypot(is[1] - shown[1], is[2] - shown[2]), `${id}, ${own.toFixed(2)} times its colour: off its tint`).toBeLessThan(0.03);
      }
    }
  });

  it('turns the grade\'s four stops into tints of brightness 1', () => {
    for (const look of Object.values(LOOKS)) for (const t of gradeTints(look)) expect(luma(t)).toBeCloseTo(1, 5);
  });

  it('grades the darks toward the shade and the lights toward the high stop', () => {
    const l = LOOKS.hub;
    const t = gradeTints(l);
    const [dark, light] = [gradeTint(t, 0.04), gradeTint(t, 0.95)];
    expect(dark[2]).toBeGreaterThan(dark[0]); // the hub's shade is indigo: blue over red
    expect(light[0]).toBeGreaterThan(light[2]); // its high is lamplight: red over blue
  });

  it('knows the anomaly hues', () => {
    expect(ANOMALY_HUES[0] * 360).toBeCloseTo(328, 0);
    expect(ANOMALY_HUES[1] * 360).toBeCloseTo(275, 0);
    expect(ANOMALY_HUES[2] * 360).toBeCloseTo(153, 0);
  });
});
