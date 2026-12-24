/**
 * 2026-12-23 (docs/WATER.md): the moon's glitter on the water is the brightest thing the night's own light makes, and the post pass keeps three
 * hues for what is wrong with the world. In no realm may a glint of the moon, over dark water or bright, come out in one of them.
 */
import { expect, it } from 'vitest';
import { LOOKS, type Look } from '../src/data/looks';
import { FX } from '../src/data/tuning';
import { WATER_LIGHT } from '../src/data/waterTuning';
import { ANOMALY_FROM, ANOMALY_TO, buildRealmPalette, gradeTint, gradeTints, PLAIN_FROM } from '../src/render/realmPalette';
import { toneScale } from '../src/render/shaders/tone';
import { WATER_GLSL } from '../src/render/shaders/water';

const lum = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

/** By the realm's own colours alone (the plain ones every realm shares, since 2026-12-23, would catch such a glint too): how many glints of a realm's moon, `pale` of its colour taken out and laid over the water or added to it, the post pass (shaders/post.ts) shows as an anomaly's colour. */
function wrong(look: Look, pale: number, laid = true): number {
  const pal = buildRealmPalette(look).slice(0, PLAIN_FROM), tints = gradeTints(look), peak = Math.max(...look.moon);
  const moon = look.moon.map((v) => v / peak), grey = lum(moon);
  let n = 0;
  const waters = [...[0.3, 0.8, 1.3].map((k) => look.ambient.map((v) => v * k)), [0.33, 0.48, 0.6], [0.42, 0.6, 0.75]]; // (the last two as measured, a sea under a bright horizon)
  for (const water of waters) for (let b = 0.05; b <= 1.0001; b += 0.05) {
    const lit = moon.map((v, i) => (v + (grey - v) * pale) * b * WATER_LIGHT.most[0] + water[i]! * (laid ? 1 - Math.min(1, 1.7 * b) : 1));
    const c = lit.map((v) => v * toneScale(Math.max(...lit))), l = lum(c), tint = gradeTint(tints, l);
    for (const dither of [-0.4, 0, 0.4]) {
      const p = c.map((v, i) => v + (l * tint[i]! - v) * (1 - look.native) + dither * FX.ditherSpread[0]);
      let [best, least] = [0, Infinity];
      pal.forEach((q, i) => {
        const d = 0.3 * (p[0]! - q[0]) ** 2 + 0.5 * (p[1]! - q[1]) ** 2 + 0.2 * (p[2]! - q[2]) ** 2 + (i >= ANOMALY_FROM && i < ANOMALY_TO ? 0.006 : 0);
        if (d < least) [best, least] = [i, d];
      });
      if (best >= ANOMALY_FROM && best < ANOMALY_TO) n++;
    }
  }
  return n;
}

it('a glint of the moon on the water is never an anomaly\'s colour, in any realm', () => {
  expect(Object.entries(LOOKS).filter(([, look]) => wrong(look, WATER_LIGHT.pale) > 0).map(([id]) => id)).toEqual([]);
  expect(wrong(LOOKS.dreamlands!, 0, false)).toBeGreaterThan(0); // (as it was with the moonlight's own colour, added to the water's: the test sees the fault)
  expect(Number(/vec3 moonlight = mix\(uLightColor, vec3\(dot\(uLightColor, vec3\([^)]*\)\)\), ([\d.]+)\)/.exec(WATER_GLSL)?.[1])).toBeCloseTo(WATER_LIGHT.pale, 3); // and the shader does the same
  expect(WATER_GLSL).toMatch(/cold = mix\(body, mirror, fres\) \* \(1\.0 - min\(1\.0, 1\.7 \* [^;]+\)\) \+ moon;/);
});
