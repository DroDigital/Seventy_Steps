/** A model's page is laid out a whole colour at a time (2026-12-28): byte for byte what its palette and its texels say, its rows turned to run from v = 0 up. */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pageOf, parseModel } from '../src/render/models/modelFormat';

const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');

/** What a page is, a texel at a time. */
function plainly(palette: Uint8Array, texels: Uint8Array, size: number): Uint8Array {
  const rgba = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [from, to] = [texels[y * size + x] * 4, ((size - 1 - y) * size + x) * 4];
      for (let c = 0; c < 4; c++) rgba[to + c] = palette[from + c] ?? 0;
    }
  }
  return rgba;
}

describe('a model\'s page', () => {
  it('holds the palette\'s colours, its rows the other way up, wherever in the file the palette lies', () => {
    const file = new Uint8Array(64 + 3).map((_, i) => (i * 37 + 11) & 255);
    const palette = file.subarray(3, 3 + 16); // (four colours, and not on a whole word)
    const texels = Uint8Array.from([0, 1, 2, 3, 3, 2, 1, 0, 1, 1, 1, 1, 2, 0, 9, 3]); // (9: past the palette's end)
    expect(pageOf(palette, texels, 4)).toEqual(plainly(palette, texels, 4));
  });

  it('is the same on a whole body as read a texel at a time', () => {
    const bytes = readFileSync(join(DIR, 'deep_one.s7m'));
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const model = parseModel(buffer);
    const base = 12 + new DataView(buffer).getUint32(8, true);
    const pages = model.meta.pages as { size: number; colours: number; palette: number; texels: number }[];
    expect(model.pages.length).toBe(pages.length);
    pages.forEach((p, i) => {
      const want = plainly(new Uint8Array(buffer, base + p.palette, p.colours * 4), new Uint8Array(buffer, base + p.texels, p.size * p.size), p.size);
      expect(Buffer.compare(model.pages[i].rgba, want), `page ${i}`).toBe(0);
    });
  });
});
