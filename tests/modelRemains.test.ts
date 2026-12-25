/**
 * The rule raised for every creature on 2026-12-14 (docs/CREATURE_MODELS.md §8; asked for with the Whisperer in Akeley's Chair, whose
 * chair, empty gown, face and hands stay where they fell): a model's death may leave parts behind (`model.keeps`,
 * render/models/modelRemains.ts).
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ENTITIES, variantOf } from '../src/data/registry';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelRemains, keptParts, splitRemains } from '../src/render/models/modelRemains';
import { SKIN_PARTS } from '../src/render/shaders/skin';

const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const bytes = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
};
const ghoul = read('ghoul');
const PARTS = SKIN_PARTS.at * 4;

/** A row of `stride` floats: its flash, ghost, how far gone, its place, and its part table as given. */
function row(stride: number, parts: readonly number[]): Float32Array {
  const r = new Float32Array(stride).map((_, i) => 100 + i);
  r[0] = 0.6; r[1] = 0; r[2] = 0.4; r[12] = 9; r[13] = 8; r[14] = 7;
  r.set(parts, PARTS);
  return r;
}

describe("what a model's death leaves behind", () => {
  it('is the parts its recipe names, by name; nothing for none, or for names its model lacks', () => {
    const [a, b] = [ghoul.parts[0].name, ghoul.parts[ghoul.parts.length - 1].name];
    const mask = keptParts(ghoul, [a, b])!;
    expect([...mask]).toEqual(ghoul.parts.map((p) => (p.name === a || p.name === b ? 1 : 0)));
    expect(keptParts(ghoul, [b, a])).not.toBeNull();
    expect(keptParts(ghoul, undefined)).toBeNull();
    expect(keptParts(ghoul, [])).toBeNull();
    expect(keptParts(ghoul, ['no such part'])).toBeNull();
  });

  it('is drawn apart from what goes: hidden in the dying row, alone in the remains, never gone or moved, where the body fell', () => {
    const stride = PARTS + 64 + 40;
    const dying = new Float32Array(stride * 3);
    const parts = [0, 0, 2, -1.5, 0];
    dying.set(row(stride, parts), stride); // (the body's row, second of three)
    const before = dying.slice();
    const keep = Uint8Array.from([1, 0, 1, 0, 0]);
    const left = new Float32Array(stride);
    splitRemains(dying, stride, stride, keep, left, 1, 2, 3);
    expect([...dying.subarray(stride + PARTS, stride + PARTS + 5)]).toEqual([-1, 0, -1, -1.5, 0]); // the kept wholly away from what goes
    for (let i = 0; i < dying.length; i++) if (i < stride + PARTS || i >= stride + PARTS + 5) expect(dying[i], `float ${i}`).toBe(before[i]); // and nothing else of it touched
    expect([...left.subarray(PARTS, PARTS + 5)]).toEqual([0, -1, 2, -1, -1]); // the remains: the kept as they were (a cut part stays cut), the rest wholly away
    expect([left[0], left[1], left[2], left[12], left[13], left[14]]).toEqual([0, 0, -before[stride + 2], 1, 2, 3]); // no flash, never gone (how far the rest is, under nought: what sets into stone sets with it), where it fell
    for (let i = 0; i < stride; i++) if (![0, 2, 12, 13, 14].includes(i) && (i < PARTS || i >= PARTS + 5)) expect(left[i], `float ${i}`).toBe(before[stride + i]); // its bones, tone and wounds the dying row's
  });

  it('is held once its death is over, until its creature leaves the world, and dropped if it rises again', () => {
    const r = createModelRemains();
    const put: { id: number; rows: Float32Array }[] = [];
    const draw = (): number => r.draw(() => {
      const rows = new Float32Array(4);
      put.push({ id: put.length, rows });
      return { rows, o: 0 };
    });
    r.hold(7, ghoul, 'base', Float32Array.from([1, 2, 3, 4]), 0, 0, 0);
    expect(draw()).toBe(0); // (drawn with its dying row this frame)
    expect(draw()).toBe(1); // its death over: held
    expect([...put[0].rows]).toEqual([1, 2, 3, 4]);
    r.hold(7, ghoul, 'base', Float32Array.from([5, 6, 7, 8]), 0, 0, 0);
    draw();
    expect(draw()).toBe(1);
    expect([...put[1].rows], 'the last remains drawn').toEqual([5, 6, 7, 8]);
    r.forget(new Set([7]));
    expect(r.size).toBe(1);
    r.forget(new Set());
    expect(r.size, 'its room left').toBe(0);
    r.hold(8, ghoul, 'base', Float32Array.from([1, 2, 3, 4]), 0, 0, 0);
    r.drop(8);
    expect(draw(), 'drawn again as itself').toBe(0);
  });

  it('lies as its death ends, though a hitch took the last of the fall: posed so once, when no dying row comes any more', () => {
    const r = createModelRemains();
    const settled: number[] = [];
    const drawn: number[][] = [];
    const draw = (): number => r.draw(() => {
      const rows = new Float32Array(4);
      drawn.push(rows as unknown as number[]);
      return { rows, o: 0 };
    }, (id, model, row) => {
      settled.push(id);
      expect(model).toBe(ghoul);
      row[3] = 9; // (where the last of it falls)
    });
    r.hold(7, ghoul, 'base', Float32Array.from([1, 2, 3, 4]), 0, 0, 0);
    draw();
    expect(settled, 'its dying row was drawn this frame').toEqual([]);
    draw();
    draw();
    expect(settled).toEqual([7]);
    expect(drawn.map((rows) => [...rows])).toEqual([[1, 2, 3, 9], [1, 2, 3, 9]]);
    r.hold(7, ghoul, 'base', Float32Array.from([5, 6, 7, 8]), 0, 0, 0); // it dies again
    draw();
    draw();
    expect(settled).toEqual([7, 7]);
  });

  it('names only parts its model has; and a model whose recipe keeps nothing dies as it did', () => {
    for (const base of ENTITIES) {
      for (const d of [base, variantOf(base, 'eldritch'), variantOf(base, 'boss')]) {
        if (!d?.model?.keeps) continue;
        const model = read(d.model.asset);
        for (const name of d.model.keeps) expect(model.parts.map((p) => p.name), `${d.id} keeps ${name}`).toContain(name);
      }
      if (base.model && !base.model.keeps) expect(keptParts(read(base.model.asset), base.model.keeps), base.id).toBeNull();
    }
  });
});
