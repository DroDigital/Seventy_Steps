/**
 * What is stacked along the dungeons' walls is known to the rules by a written list (src/data/breakableStock.ts, by tools/break_stock.mjs) and
 * drawn by the dressing (render/dungeonDressing.ts): the two are the same, or a crate would break that nobody sees, and one stand there that
 * nothing breaks. Two houses here every day; every dungeon in tests/breakableStockAll.test.ts, among the slow audits.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { BREAK_FORMS } from '../src/data/breakables';
import { BREAK_STOCK } from '../src/data/breakableStock';
import { stockLines } from '../src/render/breaks/stockLines';
import { loadModels } from '../src/render/modelKit';
import { stockOf } from '../src/world/breakables';
import { worldLayout } from '../src/world/placements';

beforeAll(() => loadModels());

describe('the dungeons\' crates, casks and coffins', () => {
  for (const id of ['munoz_rooms', 'outsider_crypt']) it(`are written down as they are drawn: ${id}`, () => {
    const d = worldLayout().dungeons.find((x) => x.layout.def.id === id)!;
    const lines = (BREAK_STOCK[id] ?? []).map(([form, ...n]) => `['${form}', ${n.join(', ')}]`);
    expect(stockLines(d), 'run `node tools/break_stock.mjs --write`').toEqual(lines);
    expect(lines.length).toBeGreaterThan(0);
  });

  it('every line is of a dungeon there is, of a form there is, inside it, and under a key of its own', () => {
    const dungeons = new Map(worldLayout().dungeons.map((d) => [d.layout.def.id, d]));
    for (const [id, list] of Object.entries(BREAK_STOCK)) {
      const d = dungeons.get(id);
      expect(d, id).toBeDefined();
      const things = stockOf(id, d!.layout.region);
      expect(new Set(things.map((b) => b.key)).size, id).toBe(list.length);
      for (const b of things) {
        expect(BREAK_FORMS[b.form], b.key).toBeDefined();
        expect(Math.min(b.hx, b.hz, b.h), b.key).toBeGreaterThan(0.1);
        expect(Math.max(b.hx, b.hz, b.h), b.key).toBeLessThan(2.6);
      }
      expect(things.some((b) => b.on?.length) || things.every((b) => b.y === things[0].y) || things.length < 30, `${id}: what is stacked knows what it stands on`).toBe(true);
    }
  });
});
