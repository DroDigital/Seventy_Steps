/**
 * A creature's farther levels of detail wear the same page as its first (docs/CREATURE_MODELS.md, "The farther levels' places on the page"):
 * each of their triangles lies on one island of it. A triangle whose corners were read from two islands is drawn with all that lies between
 * them, the islands' grown edges among it: striped plates on a body from 14 m off (Shub-Niggurath and seventeen more, 2026-12-25).
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseModel, type ModelLod } from '../src/render/models/modelFormat';

const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');
const files = readdirSync(DIR).filter((f) => f.endsWith('.s7m')).sort();

/** How much of the page a level's triangles take, one laid over another counted twice: 1 is the whole page. */
function taken({ uv, index }: Pick<ModelLod, 'uv' | 'index'>): number {
  let sum = 0;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 2, index[t + 1] * 2, index[t + 2] * 2];
    sum += Math.abs((uv[b] - uv[a]) * (uv[c + 1] - uv[a + 1]) - (uv[b + 1] - uv[a + 1]) * (uv[c] - uv[a])) / 2;
  }
  return sum / 65535 ** 2;
}

describe('a farther level of detail lies on the islands its page was painted for', () => {
  it.each(files)('%s', (file) => {
    const bytes = readFileSync(join(DIR, file));
    const { lods } = parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    if (!lods.length) return; // (a form is ribbons: it has no mesh)
    const near = taken(lods[0]);
    // the same surface with fewer triangles takes the same share of the page or a little less; one triangle across the page takes more than a tenth of what is painted
    lods.slice(1).forEach((lod, i) => expect(taken(lod) / near, `level ${i + 1} takes this many times what the first does`).toBeLessThan(1.1));
  });

  it('the measure sees one triangle laid across the page', () => {
    const uv = Uint16Array.from([0, 0, 6000, 0, 0, 6000, 65535, 0, 0, 65535]);
    expect(taken({ uv, index: Uint16Array.from([0, 1, 2]) })).toBeCloseTo(0.0042, 3);
    expect(taken({ uv, index: Uint16Array.from([0, 3, 4]) })).toBeCloseTo(0.5, 3);
  });
});
