/**
 * The sculpts among the realms' wonders (render/wonders/sculpts.ts, tools/wonders/bake.py): each file is one the drawing can read, its points are of parts it has told of, and its source is written down. And the
 * lotos on the Dreamlands' sea (lotos.ts): it comes up in the shallows, goes out without a jump, and is never on dry land where it opens.
 */

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WORLD } from '../src/data/tuning';
import { GROWTHS, LOTOS } from '../src/data/wonders';
import { parseModel } from '../src/render/models/modelFormat';
import { PETALS_MOST } from '../src/render/shaders/lampFlower';
import { FEET } from '../src/render/shaders/sculptGrowth';
import { lotosAt, risesOf } from '../src/render/wonders/lotos';
import { SCULPT_IDS, sculptTold, type SculptId } from '../src/render/wonders/sculpts';
import { surface } from '../src/world/terrain';

const read = (id: SculptId) => {
  const file = readFileSync(`public/wonders/${id}.s7m`);
  return { file, model: parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer) };
};

describe('the sculpts of the wonders', () => {
  it.each(SCULPT_IDS)('%s is whole', (id) => {
    const { file, model } = read(id);
    const told = sculptTold(id, model);
    expect(new TextDecoder().decode(new Uint8Array(model.slice(told.picture.at, 4)))).toBe('RIFF');
    expect(new TextDecoder('latin1').decode(file)).not.toMatch(/hf_[A-Za-z0-9]{34}/);
    expect(model.lods.length).toBeGreaterThan(1);
    for (const [k, l] of model.lods.entries()) {
      expect(Math.max(...l.index)).toBeLessThan(l.verts);
      if (k) expect(l.tris).toBeLessThan(model.lods[k - 1]!.tris);
    }
    if (told.feet) expect(told.feet.length).toBeLessThanOrEqual(FEET);
    if (told.petals) expect(told.petals.length).toBeLessThanOrEqual(PETALS_MOST);
  });

  it('has its source told, and its maker', () => {
    const { sculpts } = JSON.parse(readFileSync('tools/wonders/sources.json', 'utf8')) as { sculpts: Record<string, { model_id: string; prompt: string }> };
    for (const id of SCULPT_IDS) expect(sculpts[id === 'foxfire' ? 'dream_fungi' : id]?.prompt.length, id).toBeGreaterThan(200); // (the foxfire is cut out of the other: bake.py)
    expect(existsSync('public/wonders/CREDITS.md')).toBe(true);
  });

  it('is worn by a growth whose form can do without it', () => {
    for (const def of Object.values(GROWTHS)) if (def.sculpt) expect(SCULPT_IDS).toContain(def.sculpt);
  });
});

describe('the lotos on the sea', () => {
  const rises = Array.from({ length: 66 }, (_, i) => Array.from({ length: 5 }, (_, j) => risesOf(i - 33, 221 + j))).flat(2);

  it('comes up in the shallows of the southern shore', () => {
    expect(rises.length).toBeGreaterThan(12);
    for (const r of rises) {
      const deep = WORLD.seaLevel - surface(r.x, r.z);
      expect(deep).toBeGreaterThanOrEqual(LOTOS.shallow[0]);
      expect(deep).toBeLessThanOrEqual(LOTOS.shallow[1]);
    }
  });

  it('goes without a jump, and is small where it begins and ends', () => {
    for (const r of rises.slice(0, 12)) {
      let was = lotosAt(r, 0);
      for (let t = 0.1; t < 420; t += 0.1) {
        const now = lotosAt(r, t);
        if (now.way < was.way) expect(Math.max(was.grown, now.grown)).toBeLessThan(0.01);
        else {
          expect(Math.hypot(now.x - was.x, now.z - was.z)).toBeLessThan(0.1);
          expect(Math.abs(now.open - was.open)).toBeLessThan(0.05);
        }
        was = now;
      }
    }
  });
});
