/** The colours the films' people had before their pages were brought down to so few (2027-01-02; tools/film/tones.py, src/render/film/tones.ts): the same pages, and no borders in a cheek. */

import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { bodyModel } from '../src/render/figureModels';
import { readTones, TONED } from '../src/render/film/tones';
import { bringAll, pageless } from './filmSets';

const FAR = 44; // of 255: no texel is another colour than it was given by more; that is half of what lies between two of the palette's that are far apart
const PLAIN = 3; // texels of one colour on either side of a border: what is drawn finer than that may stay as it is
/** Who had strokes painted on them that the films make anew (`HEALED` in tools/film/tones.py: about the investigator's eyes, and a smudge on his cheek), and how much of their page that is at the most. */
const HEALED: Record<string, number> = { investigator: 0.001 };
const SLIGHT = 36; // of 765: a border between two colours that differ by more was painted, as a collar's edge on a neck is

const tonesOf = (who: string) => readTones(Uint8Array.from(readFileSync(`public/film/people/${who}.tones.bin`)).buffer);

beforeAll(async () => {
  pageless();
  await bringAll();
});

describe('the tones of the films’ people', () => {
  it.each(TONED)('are the page of %s as it was given, but for what was lost of it', async (who) => {
    const { rgba, size } = bodyModel(who)!.pages[0];
    const its = await tonesOf(who);
    expect(its.size).toBe(size);
    let [another, sum] = [0, 0];
    const borders = [0, 0]; // how much there is from one side of them to the other, then and now
    const given = (i: number): number => (rgba[i * 4] << 16) | (rgba[i * 4 + 1] << 8) | rgba[i * 4 + 2];
    const isBorder = (i: number): boolean => given(i) !== given(i - 1) && Array.from({ length: PLAIN - 1 }, (_, k) => k + 1).every((k) => given(i + k) === given(i) && given(i - 1 - k) === given(i - 1));
    for (let i = 0; i < size * size; i++) {
      const off = Math.max(...[0, 1, 2].map((k) => Math.abs(its.rgb[i * 3 + k] - rgba[i * 4 + k])));
      if (off > FAR) another++;
      sum += off;
      if (i % size < PLAIN || i % size > size - PLAIN || !isBorder(i)) continue;
      const step = [0, 1, 2].map((k) => Math.abs(rgba[i * 4 + k] - rgba[i * 4 - 4 + k])).reduce((a, b) => a + b);
      if (step > SLIGHT) continue;
      borders[0] += step;
      for (let k = 0; k < 3; k++) borders[1] += Math.abs(its.rgb[i * 3 + k] - its.rgb[i * 3 - 3 + k]);
    }
    expect(another / (size * size)).toBeLessThanOrEqual(HEALED[who] ?? 0);
    expect(sum / (size * size)).toBeGreaterThan(0.1);
    expect(sum / (size * size)).toBeLessThan(4);
    expect(borders[1]).toBeLessThan(borders[0] * 0.8);
  });
});
