import { describe, expect, it } from 'vitest';
import { FURNISHING, ITEM_STIRS, MATTER_STIRS, ROOF_STIRS } from '../src/data/placeFurnishing';
import { PLACE_SETS } from '../src/data/placeSets';
import { mayStir, roofStir, whatStirs } from '../src/render/audio/furnishing';
import { dungeonSites } from '../src/render/audio/placeSites';
import { dressing } from '../src/render/dungeonDressing';
import { standingIn, type Standing } from '../src/render/standing';
import { createRng } from '../src/core/rng';
import { kitOfRoom } from '../src/world/dungeonKit';
import { worldLayout } from '../src/world/placements';

const layoutOf = (id: string) => worldLayout().dungeons.find((d) => d.layout.def.id === id)!;

describe('what stands along the walls is heard to settle (docs/PLACE_SOUND.md)', () => {
  it('each sounds of a recording there is, none of them held', () => {
    for (const s of [...Object.values(ITEM_STIRS), ...Object.values(ROOF_STIRS), ...Object.values(MATTER_STIRS)]) {
      const set = (PLACE_SETS.shared as Record<string, { loop?: unknown }>)[s.id.split('/')[1]!];
      expect(set, s.id).toBeTruthy();
      expect(set!.loop, s.id).toBeUndefined();
    }
  });

  it('every roofed room of every dungeon has something that can stir, if it has weight', () => {
    for (const d of worldLayout().dungeons) {
      const sites = dungeonSites(d.layout)!;
      for (const r of d.layout.rooms) {
        const zone = sites.zoneOf(r);
        if (!zone || r.def.boss || kitOfRoom(d.layout, r).roof === 'open' || zone.sound.matter === 'void') continue;
        const now = whatStirs(d.layout, r, zone.sound.matter, [], { x: r.x, y: r.level, z: r.z }, null, createRng(7));
        expect(now, `${d.layout.def.id}/${r.def.id}`).toBeTruthy();
        expect(now!.at.x > r.rect.x0 && now!.at.x < r.rect.x1 && now!.at.z > r.rect.z0 && now!.at.z < r.rect.z1, `${d.layout.def.id}/${r.def.id}: over another room`).toBe(true);
      }
    }
  });

  it('the thing heard is the thing drawn: the dressing tells what it stood along the walls, once however often it is built', () => {
    const d = layoutOf('hound_churchyard');
    dressing(d.layout, () => [0.5, 0.5, 0.5], { x: 0, z: 0 }, [], d.decor);
    const n = standingIn(d.layout).length;
    expect(n).toBeGreaterThan(0);
    dressing(d.layout, () => [0.5, 0.5, 0.5], { x: 0, z: 0 }, [], d.decor);
    expect(standingIn(d.layout).length).toBe(n);
    for (const s of standingIn(d.layout)) {
      expect(s.at.x > s.room.rect.x0 && s.at.x < s.room.rect.x1 && s.at.z > s.room.rect.z0 && s.at.z < s.room.rect.z1).toBe(true);
      expect(ITEM_STIRS[s.item], s.item).toBeTruthy();
    }
  });

  it('never the one at the elbow, nor on another floor, nor the same twice running', () => {
    const room = layoutOf('library').layout.rooms.find((r) => r.def.kind === 'hall' && !r.def.boss)!;
    const at = (x: number, y = 0): Standing => ({ item: 'barrel', room, at: { x, y, z: 0 } });
    const [close, near, below, far] = [at(1), at(6), at(6, -8), at(FURNISHING.range)];
    const me = { x: 0, y: 0, z: 0 };
    expect(mayStir([close, near, below, far], me, null)).toEqual([near]);
    expect(mayStir([near], me, near.at)).toEqual([]);
  });

  it('the roof is what it is drawn as: rafters creak, pipes knock, a hall open to the sky has none', () => {
    const roof = (id: string) => {
      const d = layoutOf(id).layout;
      const r = d.rooms.find((x) => !x.def.boss && !x.def.kit)!;
      return roofStir(d, r, dungeonSites(d)!.zoneOf(r)!.sound.matter)?.id;
    };
    expect(roof('munoz_rooms')).toBe('shared/pipe_knock');
    expect(roof('rue_dauseil')).toBe('shared/wood_creak');
    expect(roof('hound_churchyard')).toBe('shared/branch_creak');
    for (const d of worldLayout().dungeons) for (const r of d.layout.rooms) if (kitOfRoom(d.layout, r).roof === 'open') expect(roofStir(d.layout, r, 'stone')).toBeNull();
  });
});
