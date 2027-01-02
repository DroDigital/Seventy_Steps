/**
 * The sculpts among the realms' wonders (render/wonders/sculpts.ts, tools/wonders/bake.py): each file is one the drawing can read, its points are of parts it has told of, and its source is written down. And the
 * lotos on the Dreamlands' sea (lotos.ts): it comes up in the shallows, goes out without a jump, and is never on dry land where it opens.
 */

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STAND_IDS, STANDS, standDef } from '../src/data/stands';
import { WORLD } from '../src/data/tuning';
import { GROWTHS, LOTOS } from '../src/data/wonders';
import { parseModel } from '../src/render/models/modelFormat';
import { PETALS_MOST } from '../src/render/shaders/lampFlower';
import { FEET } from '../src/render/shaders/sculptGrowth';
import { lotosAt, risesOf } from '../src/render/wonders/lotos';
import { SCULPT_IDS, sculptTold, type SculptId } from '../src/render/wonders/sculpts';
import { standsOf } from '../src/render/planting/stands';
import { propAt, propCollider } from '../src/world/props';
import { surface } from '../src/world/terrain';

const read = (id: SculptId) => {
  const file = readFileSync(`public/wonders/${id}.s7m`);
  return { file, model: parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer) };
};

describe('the sculpts of the wonders', () => {
  it.each([...SCULPT_IDS, ...STAND_IDS])('%s is whole', (id) => {
    const { file, model } = read(id);
    const told = sculptTold(id, model);
    expect(new TextDecoder().decode(new Uint8Array(model.slice(told.picture.at, 4)))).toBe('RIFF');
    expect(new TextDecoder('latin1').decode(file)).not.toMatch(/hf_[A-Za-z0-9]{34}/);
    expect(model.lods.length).toBeGreaterThan(1);
    for (const [k, l] of model.lods.entries()) {
      expect(Math.max(...l.index)).toBeLessThan(l.verts);
      if (k) expect(l.tris).toBeLessThan(model.lods[k - 1]!.tris * 1.01); // (a net of holes cannot be thinned for ever)
    }
    if (told.feet) expect(told.feet.length).toBeLessThanOrEqual(FEET);
    if (told.petals) expect(told.petals.length).toBeLessThanOrEqual(PETALS_MOST);
  });

  it('has its source told, and its maker', () => {
    const { sculpts } = JSON.parse(readFileSync('tools/wonders/sources.json', 'utf8')) as { sculpts: Record<string, { model_id: string; prompt: string }> };
    for (const id of [...SCULPT_IDS, ...STAND_IDS]) expect(sculpts[id === 'foxfire' ? 'dream_fungi' : id]?.prompt.length, id).toBeGreaterThan(200); // (the foxfire is cut out of the other: bake.py)
    expect(existsSync('public/wonders/CREDITS.md')).toBe(true);
  });

  it('is worn by a growth whose form can do without it', () => {
    for (const def of Object.values(GROWTHS)) if (def.sculpt) expect(SCULPT_IDS).toContain(def.sculpt);
  });
});

describe('what was sculpted for the plantings', () => {
  it.each(STAND_IDS)('%s stands on its foot, as high as it is said to be', (id) => {
    const { model } = read(id);
    const { high, sway, sunk } = standDef(id);
    expect(model.height).toBeCloseTo(high, 2);
    const near = model.lods[0]!;
    let [low, gives] = [Infinity, 0];
    for (let i = 0; i < near.verts; i++) {
      low = Math.min(low, near.pos[i * 3 + 1]!);
      gives = Math.max(gives, near.bones[i * 4]!);
    }
    expect(Math.abs(low + (sunk ?? 0))).toBeLessThan(0.015);
    expect(gives > 0).toBe(!!sway); // (what the wind leans has been told where)
  });

  it('is as solid as it is drawn: what fills a place stops a body, and what yields does not', () => {
    for (const id of STAND_IDS) {
      const { high, solid } = standDef(id);
      if (!solid) continue;
      const tall = high * 0.9;
      const p = { ...propAt(solid.kind, 10, 0, 10, () => 0.5, 0, [solid.w * tall, (solid.d ?? 0) * tall, solid.h * tall]), form: id };
      expect(propCollider(p), id).not.toBeNull();
      const [[stood], others] = standsOf([p, propAt('rock', 0, 0, 0, () => 0.5)]);
      expect(stood!.tall).toBeCloseTo(tall);
      expect(others).toHaveLength(1);
      // and its collider lies within what is drawn
      const box = read(id).model.lods[0]!.pos;
      let [across, along] = [0, 0];
      for (let i = 0; i < box.length; i += 3) {
        across = Math.max(across, Math.abs(box[i]!));
        along = Math.max(along, Math.abs(box[i + 2]!));
      }
      const c = propCollider(p)!;
      if (c.kind === 'cylinder') expect(c.radius / 0.9, id).toBeLessThan(Math.max(across, along));
      else if (c.kind === 'obox') expect([c.hx / 0.9 <= across * 1.05, c.hz / 0.9 <= along * 1.05], `${id} ${across} ${along}`).toEqual([true, true]);
    }
    expect(Object.keys(STANDS)).toHaveLength(19);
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
