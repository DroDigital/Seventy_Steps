import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createFurState, furGeometry } from '../src/render/models/colossusFur';
import { parseModel } from '../src/render/models/modelFormat';
import { morphOffsets } from '../src/render/models/modelMorphs';

describe('the coat of the Colossus', () => {
  it('lets a moving joint trail and rebound without moving its planted neighbour', () => {
    const step = createFurState(2);
    const at = new Float32Array(6);
    const rows = new Float32Array(16);
    const tick = () => step(at, 1 / 60, 1, rows, 8);
    tick();
    at[4] = -1;
    tick();
    expect(rows[13]).toBeGreaterThan(.5);
    expect(rows.slice(0, 12).every((v) => v === 0)).toBe(true);
    const before = rows[13];
    step(at, 0, 1, rows, 8);
    expect(rows[13]).toBe(before);
    for (let i = 0; i < 15; i++) tick();
    expect(rows[13]).toBeLessThan(0);
    for (let i = 0; i < 60; i++) tick();
    expect(Math.abs(rows[13])).toBeLessThan(.001);
    at[0] = 50;
    tick();
    expect(rows.every((v) => v === 0)).toBe(true);
  });

  it('grows a full coat, with fewer locks at each distance, and leaves the hooks and lip feelers bare', () => {
    const file = readFileSync('public/creatures/models/colossus_pyramids.s7m');
    const model = parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
    let last = Infinity;
    model.lods.forEach((lod, level) => {
      const geo = furGeometry(model, lod, level, morphOffsets(model, level));
      const lock = geo.getAttribute('aLock');
      const part = geo.getAttribute('aPart');
      const weights = geo.getAttribute('aSkinWeight');
      const size = level === 2 ? 2 : 3;
      expect(lock.count / size).toBeLessThan(last);
      last = lock.count / size;
      expect(last).toBeGreaterThan([20000, 10500, 4500][level]); // (25,410, 13,552 and 5,847 on the model as build.py writes it; 25,330, 13,519 and 5,827 once wear.py has dressed it: 2026-12-28)
      let bad = 0;
      const covered = new Set<string>();
      for (let i = 0; i < lock.count; i += size) {
        covered.add(model.parts[part.getX(i)].name);
        const sum = weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i);
        if (Math.abs(sum - 1) > 1e-5 || lock.getY(i) !== 0 || lock.getY(i + size - 1) !== 1) bad++;
      }
      expect(bad).toBe(0);
      expect(covered.has('feelers')).toBe(false);
      for (const name of ['armL', 'armR', 'pawL', 'pawR', 'mass']) expect(covered.has(name), name).toBe(true);
      geo.dispose();
    });
  });
});
