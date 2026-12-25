/**
 * A body is of one piece where it is one (2026-12-25: the Children of Yig's heads stood three centimetres clear of their necks, the last
 * length of the neck never laid in their clay: tools/creatures/creatures/child_of_yig.py `clay`). Every triangle of a snake is reached
 * from every other over the points they share, at each level of detail; points the page's seams part are one where they lie together.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { parseModel, type ModelLod } from '../src/render/models/modelFormat';

const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');

/** The points of each piece of a mesh, the largest piece first. */
function pieces(lod: ModelLod): number[] {
  const at = new Map<string, number>();
  const point = Array.from({ length: lod.verts }, (_, v) => {
    const key = [0, 1, 2].map((c) => Math.round(lod.pos[v * 3 + c] * 1e5)).join();
    if (!at.has(key)) at.set(key, at.size);
    return at.get(key)!;
  });
  const to = Array.from({ length: at.size }, (_, i) => i);
  const end = (i: number): number => {
    let e = i;
    while (to[e] !== e) e = to[e];
    return (to[i] = e);
  };
  for (let t = 0; t < lod.index.length; t += 3) for (const k of [1, 2]) to[end(point[lod.index[t]])] = end(point[lod.index[t + k]]);
  const size = new Map<number, number>();
  for (const i of to) size.set(end(i), (size.get(end(i)) ?? 0) + 1);
  return [...size.values()].sort((a, b) => b - a);
}

it('each of the Children of Yig is one snake, its head on its neck, near and far', () => {
  const bytes = readFileSync(join(DIR, 'child_of_yig.s7m'));
  const m = parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  expect(m.lods).toHaveLength(3);
  expect(m.lods.map((lod) => pieces(lod).length)).toEqual([1, 1, 1]);
});
