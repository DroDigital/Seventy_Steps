/**
 * What a man could break, in the demo's own build of the sources (2026-12-28, docs/IMPACT.md §5): the written list of what is stacked at its
 * dungeons' walls (src/data/breakableStock.ts) is cut to the demo's dungeons and still true to them as the demo dresses them, and of the
 * models that come apart it knows those it stands, and no other.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { KEEP } from '../../src/data/demoContent.ts';
import { FORM_OF, RUBY_REALMS } from '../../src/data/breakables.ts';
import { BREAK_STOCK } from '../../src/data/breakableStock.ts';
import { stockLines } from '../../src/render/breaks/stockLines.ts';
import { loadModels } from '../../src/render/modelKit.ts';
import { worldLayout } from '../../src/world/placements.ts';

beforeAll(() => loadModels());

describe('what breaks in the demo', () => {
  it('is of its own dungeons and its own models alone', () => {
    expect(Object.keys(BREAK_STOCK).filter((id) => !(KEEP.dungeons as readonly string[]).includes(id))).toEqual([]);
    expect(Object.keys(FORM_OF).filter((id) => !(KEEP.models as readonly string[]).includes(id))).toEqual([]);
    expect(Object.keys(FORM_OF).length).toBeGreaterThan(8);
    expect(RUBY_REALMS.size).toBe(0);
  });

  it('stands at its dungeons\' walls as it is written down', () => {
    for (const d of worldLayout().dungeons) {
      const id = d.layout.def.id;
      expect(stockLines(d), id).toEqual((BREAK_STOCK[id] ?? []).map(([form, ...n]) => `['${form}', ${n.join(', ')}]`));
    }
  }, 120_000);
});
