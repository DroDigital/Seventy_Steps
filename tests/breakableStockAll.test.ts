/** Every dungeon's crates, casks and wooden coffins, as they are drawn and as they are written down (tests/breakableStock.test.ts says why). */
import { beforeAll, describe, expect, it } from 'vitest';
import { BREAK_STOCK } from '../src/data/breakableStock';
import { stockLines } from '../src/render/breaks/stockLines';
import { loadModels } from '../src/render/modelKit';
import { worldLayout } from '../src/world/placements';

beforeAll(() => loadModels());

describe('what lines the walls of every dungeon', () => {
  for (const d of worldLayout().dungeons) it(`${d.layout.def.id}: what can be broken is written down as it is drawn`, () => {
    expect(stockLines(d), 'run `node tools/break_stock.mjs --write`').toEqual((BREAK_STOCK[d.layout.def.id] ?? []).map(([form, ...n]) => `['${form}', ${n.join(', ')}]`));
  }, 300_000);
});
