/**
 * A baked hurt shape's numbers as its file holds them (data/hurt/pack.ts): they read back exactly, and the text can spell no word,
 * so no run of it is ever taken by the demo's leak check for a name the demo must not hold (it once spelt `yeb` in base64).
 */

import { describe, expect, it } from 'vitest';
import { HURT_DATA } from '../src/data/hurt';
import { packValues, unpackValues } from '../src/data/hurt/pack';

describe('a hurt shape\'s numbers, packed', () => {
  it('read back as they were written, whatever their size or sign', () => {
    const values = [2, 0, 7, -32768, 32767, 0, 1, -1, 5, 300, -300, 12, 0, 0, 0, 1, 3, 4, 5, 6, 7, 8, 9];
    const swells = [-2, 0, 9, 10, -20, 30, 40, 50, -60, 70, 11, -21, 31, 41, 51, -61, 200]; // (its radius a seventh number of each key)
    const blocks = [...values, ...swells, 1, 40, 1, 2, 3, 4, 5, 6];
    expect(Array.from(unpackValues(packValues(blocks), blocks.length))).toEqual(blocks);
  });

  it('every baked shape is text of digits and marks alone, and as many numbers as it says', () => {
    for (const [id, d] of Object.entries(HURT_DATA)) {
      expect(/^[0-9!#%()*+,\-./:;=?[\]^{|}~]*$/.test(d.data), id).toBe(true);
      expect(unpackValues(d.data, d.size).length, id).toBe(d.size);
    }
  });

  it('a text cut short, or one that is not its own, is refused', () => {
    const text = packValues([1, 0, 10, 20, 30, 40, 50, 60]);
    expect(() => unpackValues(text.slice(0, -1), 8)).toThrow();
    expect(() => unpackValues(text + '0', 8)).toThrow();
    expect(() => unpackValues('abc', 1)).toThrow();
  });
});
