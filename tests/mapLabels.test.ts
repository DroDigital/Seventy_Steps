import { describe, expect, it } from 'vitest';
import { drawLabels, type MapLabel } from '../src/ui/mapLabels';

/** A canvas context that only measures (6 px a letter) and records what it writes. */
function fakeContext() {
  const drawn: { text: string; x: number; y: number }[] = [];
  const ctx = { font: '', textAlign: '', textBaseline: '', fillStyle: '', measureText: (t: string) => ({ width: t.length * 6 }), fillText: (text: string, x: number, y: number) => void drawn.push({ text, x, y }), strokeText: () => undefined };
  return { drawn, ctx: ctx as unknown as CanvasRenderingContext2D };
}

const label = (text: string, x: number, y: number): MapLabel => ({ text, x, y, size: 10, color: '#fff', gap: 8 });
const overlap = (a: { text: string; x: number; y: number }, b: { text: string; x: number; y: number }): boolean =>
  !(a.x + a.text.length * 6 <= b.x || b.x + b.text.length * 6 <= a.x || a.y + 10 <= b.y || b.y + 10 <= a.y);

describe('map names (playtest round 12)', () => {
  it('names at one spot move aside rather than overlap, and one with no room left is left out', () => {
    const { drawn, ctx } = fakeContext();
    const names = [label('Elder Sign', 100, 100), label('Randolph Carter', 100, 100), label('Kuranes', 100, 100), label('Atal', 100, 100), label('Nobody', 100, 100)];
    drawLabels(ctx, names, [{ x: 100, y: 100, r: 6 }]);
    expect(drawn[0]).toMatchObject({ text: 'Elder Sign', x: 108 }); // the first keeps the right of its mark
    for (const [i, a] of drawn.entries()) for (const b of drawn.slice(i + 1)) expect(overlap(a, b), `${a.text} / ${b.text}`).toBe(false);
    expect(drawn.length).toBe(4); // right, left, above, below: the fifth finds no room
  });

  it('names clear the marks', () => {
    const { drawn, ctx } = fakeContext();
    drawLabels(ctx, [label('Sign', 100, 100)], [{ x: 100, y: 100, r: 6 }, { x: 116, y: 100, r: 6 }]);
    expect(drawn[0].x).toBeLessThan(100); // the right is taken by the next mark: it goes left
  });

  it('a name with all four sides of its mark taken stands over it, off to one side', () => { // (2026-12-25: the Witch House's sign had no name on the map)
    const { drawn, ctx } = fakeContext();
    const about = [[120, 100], [80, 100], [72, 87], [72, 113]].map(([x, y]) => ({ x, y, r: 6 })); // right, left, and in the way of its middle above and below
    drawLabels(ctx, [label('Witch House', 100, 100)], [{ x: 100, y: 100, r: 6 }, ...about]);
    expect(drawn).toHaveLength(1);
    expect(drawn[0].y).toBe(82);
    expect(drawn[0].x).toBeGreaterThan(78); // clear of what is in the way
    expect(drawn[0].x).toBeLessThanOrEqual(100); // and still over its mark
  });

  it("a region's name moves about in its land, to the free spot nearest to where it is asked for", () => {
    const land = { x0: 0, y0: 0, x1: 300, y1: 120 };
    const region: MapLabel = { ...label('ARKHAM', 150, 8), land };
    const at = (marks: { x: number; y: number; r: number }[], wide = land): { x: number; y: number } | undefined => {
      const { drawn, ctx } = fakeContext();
      drawLabels(ctx, [{ ...region, land: wide }], marks);
      return drawn[0];
    };
    const asked = at([])!;
    expect(asked.y).toBe(8);
    const moved = at([{ x: 150, y: 12, r: 8 }])!; // a mark stands there
    expect(moved.y > 8 || moved.x !== asked.x).toBe(true);
    expect(moved.x >= land.x0 && moved.x + 'ARKHAM'.length * 6 <= land.x1 && moved.y + 10 <= land.y1).toBe(true);
    expect(at([{ x: 150, y: 60, r: 200 }])).toBeUndefined(); // no room in all its land
    expect(at([], { x0: 140, y0: 0, x1: 160, y1: 40 })).toEqual(asked); // a land narrower than its name: where it is asked for
  });
});
