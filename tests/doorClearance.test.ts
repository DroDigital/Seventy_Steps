import { expect, it } from 'vitest';
import { DUNGEON } from '../src/data/tuning';
import { dungeonPieces } from '../src/render/siteMeshes';
import { worldLayout } from '../src/world/placements';
import { DIRS } from '../src/world/worldMap';

it('keeps rendered dressing clear of dungeon doorways, including the Library foyer', () => {
  const intrusions = new Set<string>();
  for (const dungeon of worldLayout().dungeons) {
    // Use the real torches and room sets, which determine where furniture can stand.
    const job = dungeonPieces(dungeon, []);
    let result = job.next();
    while (!result.done) result = job.next();
    for (const group of result.value.values()) for (const geo of group) {
      if (geo.userData.part !== undefined) continue; // structural parts include stair treads
      const points = geo.getAttribute('position');
      geo.computeBoundingBox();
      const bounds = geo.boundingBox!;
      for (const door of dungeon.layout.doors) {
        const alongX = DIRS[door.side].z !== 0;
        const halfWidth = DUNGEON.door / 2 - 0.01;
        const depth = DUNGEON.wall / 2 + 1.15;
        const dx = alongX ? halfWidth : depth;
        const dz = alongX ? depth : halfWidth;
        if (bounds.min.x > door.x + dx || bounds.max.x < door.x - dx || bounds.min.z > door.z + dz || bounds.max.z < door.z - dz) continue;
        for (let i = 0; i < points.count; i++) {
          const height = points.getY(i) - door.level;
          if (height < 0.75 || height > DUNGEON.lintel - 0.3) continue; // above the plinth and below the frame
          if (Math.abs(points.getX(i) - door.x) < dx && Math.abs(points.getZ(i) - door.z) < dz) {
            intrusions.add(`${dungeon.layout.def.id}: ${door.a.def.id} to ${door.b?.def.id ?? 'outside'}`);
            break;
          }
        }
      }
    }
  }
  expect([...intrusions]).toEqual([]);
}, 60_000);
