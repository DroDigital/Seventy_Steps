/**
 * What the films' people wear (2027-01-02): the picture each was made with, laid on the page of their body of the films (tools/film/originals.py); the investigator his own page's colours as they were before
 * there were so few of them, and finer skin and hair (tools/film/tones.py). On every part that somebody wears it is still the same colour as the world has it, and there are no borders in a cheek.
 */

import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { bodyModel } from '../src/render/figureModels';
import { asFilmed } from '../src/render/film/ownBodies';
import { readTones, TONED } from '../src/render/film/tones';
import { bringAll, pageless } from './filmSets';

const FAR = 44; // of 255: half of what lies between two of the palette's that are far apart
/** How much of a page there is at the most that is another colour than the world's by more than that: what was drawn finer than a page's texel, or between two things; the investigator's painted eyes. */
const ANOTHER = { own: 0.003, theirs: 0.008 };
const MEAN = { own: 3, theirs: 7 }; // of 255: how far it is off in the mean
const PLAIN = 3; // texels of one colour on either side of a border: what is drawn finer than that may stay as it is
const SLIGHT = 36; // of 765: a border between two colours that differ by more was painted, as a collar's edge on a neck is

const tonesOf = (who: string) => readTones(Uint8Array.from(readFileSync(`public/film/people/${who}.tones.bin`)).buffer);

/** Which texels of a page a body wears: the middles of those that lie in one of its faces. */
function worn({ uv, index }: { uv: Uint16Array; index: Uint16Array }, size: number): Uint8Array {
  const on = new Uint8Array(size * size);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1].map((n) => (uv[index[t + k] * 2 + n] / 65535) * size - 0.5));
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (!area) continue;
    const [from, to] = [0, 1].map((n) => [Math.max(0, Math.ceil(Math.min(a[n], b[n], c[n]))), Math.min(size - 1, Math.floor(Math.max(a[n], b[n], c[n])))]);
    for (let y = to[0]; y <= to[1]; y++) for (let x = from[0]; x <= from[1]; x++) {
      const k = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / area;
      const l = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / area;
      if (k >= 0 && l >= 0 && k + l <= 1) on[y * size + x] = 1;
    }
  }
  return on;
}

beforeAll(async () => {
  pageless();
  await bringAll();
});

describe('what the films’ people wear', () => {
  it.each(TONED)('has the colours %s has in the world, and no borders that were not painted', async (who) => {
    const model = asFilmed(() => bodyModel(who)!);
    const { rgba, size } = model.pages[0];
    const its = await tonesOf(who);
    expect(its.size).toBe(size);
    const on = worn(model.lods[0], size);
    let [all, another, sum] = [0, 0, 0];
    const borders = [0, 0]; // how much there is from one side of them to the other, then and now
    const given = (i: number): number => (rgba[i * 4] << 16) | (rgba[i * 4 + 1] << 8) | rgba[i * 4 + 2];
    const near = Array.from({ length: PLAIN - 1 }, (_, k) => k + 1);
    const isBorder = (i: number): boolean => given(i) !== given(i - 1) && near.every((k) => given(i + k) === given(i) && given(i - 1 - k) === given(i - 1));
    for (let i = 0; i < size * size; i++) {
      if (!on[i]) continue;
      all++;
      const off = Math.max(...[0, 1, 2].map((k) => Math.abs(its.rgb[i * 3 + k] - rgba[i * 4 + k])));
      if (off > FAR) another++;
      sum += off;
      if (i % size < PLAIN || i % size > size - PLAIN || !on[i - 1] || !isBorder(i)) continue;
      const step = [0, 1, 2].map((k) => Math.abs(rgba[i * 4 + k] - rgba[i * 4 - 4 + k])).reduce((a, b) => a + b);
      if (step > SLIGHT) continue;
      borders[0] += step;
      for (let k = 0; k < 3; k++) borders[1] += Math.abs(its.rgb[i * 3 + k] - its.rgb[i * 3 - 3 + k]);
    }
    const whose = who === 'investigator' ? 'own' : 'theirs';
    expect(another / all).toBeLessThan(ANOTHER[whose]);
    expect(sum / all).toBeGreaterThan(0.1);
    expect(sum / all).toBeLessThan(MEAN[whose]);
    expect(borders[1]).toBeLessThan(borders[0] * 0.7);
  });
});
