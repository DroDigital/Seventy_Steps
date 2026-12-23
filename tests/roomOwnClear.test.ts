import { describe, expect, it } from 'vitest';
import { dressing, type DressLog } from '../src/render/dungeonDressing';
import { roomOwn } from '../src/render/roomOwn';
import { solidPieces, through } from '../src/render/roomTaken';
import { siteOrigin } from '../src/render/siteMaterials';
import { kitOfRoom } from '../src/world/dungeonKit';
import { worldLayout } from '../src/world/placements';

/** 2026-12-23 (asked): in the Waite house a bookcase stood through a portrait. What a hall is furnished with and what its own builder hangs on its walls keep clear of one another. */
let stood = 0;
describe('a hall and what is its room alone', () => {
  it.each(worldLayout().dungeons.map((d) => [d.layout.def.id, d] as const))('%s: no furniture stands through what a room has of its own', (_id, d) => {
    const log: DressLog = { items: [], fires: [] };
    const at = siteOrigin(d.layout.origin);
    dressing(d.layout, () => [1, 1, 1], at, [], [], log);
    stood += log.items.length;
    for (const r of d.layout.rooms) {
      if (r.def.kind !== 'hall' || r.def.boss) continue;
      const own = solidPieces(roomOwn(d.layout, r, kitOfRoom(d.layout, r) as never, [1, 1, 1], at, []).flatMap((o) => o.geo ?? []), r.level);
      for (const i of log.items) {
        if (Math.abs(i.x - r.x) < r.half && Math.abs(i.z - r.z) < r.half) expect(through(i.geos, own), `${r.def.id}: at ${i.x.toFixed(1)}, ${i.z.toFixed(1)}`).toBe(false);
      }
    }
  });

  it('and the halls are furnished yet', () => expect(stood).toBeGreaterThan(500));
});
