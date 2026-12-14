/**
 * Akeley's study made the tale's (Phase 12, decided 3 and 5; docs/creature_models/whisperer.md): the Whisperer's chair "in the farther,
 * darker corner of the room", its back to the walls and turned to the room, the fight's ring moved to take it in; and the set's glass
 * jars made the tale's foot-high metal cylinders on high shelves.
 */

import { describe, expect, it } from 'vitest';
import { distXZ } from '../src/core/geom';
import { EARTH_HALLS } from '../src/data/hallSetsEarth';
import { SET_KITS } from '../src/data/setKits';
import { DUNGEON } from '../src/data/tuning';
import { solidGap } from '../src/world/candlePlan';
import { roomPoint } from '../src/world/dungeonKit';
import { hallProps } from '../src/world/hallSet';
import { worldLayout } from '../src/world/placements';
import { bossRing } from '../src/world/roomFurnish';

const w = worldLayout();
const farm = w.dungeons.find((d) => d.layout.def.id === 'akeley')!;
const study = farm.layout.rooms.find((r) => r.def.id === 'study')!;
const seat = w.spawns.find((s) => s.id === 'boss:whisperer')!;
const CAPSULE = { height: 1.35, radius: 0.5 }; // the review's, fitted to the seated body and its chair (decided 1)
const CHAIR = 0.62; // half the diagonal of the chair's footprint (0.85 x 0.9 m: the sheet)
const TABLE = 0.75 + 0.3; // the side table's middle off the chair's, and half its breadth (the sheet)

describe("the Whisperer's seat in Akeley's study", () => {
  it('is the far corner on the shutters\' side, its back to the walls, turned to the room', () => {
    const [dx, dz] = [seat.at.x - study.x, seat.at.z - study.z];
    const ahead = roomPoint(study, 0, 1);
    const across = (dx * (ahead.z - study.z) - dz * (ahead.x - study.x)) * -1; // (u: across the room)
    const along = dx * (ahead.x - study.x) + dz * (ahead.z - study.z); // (v: away from the way in)
    expect(along, 'by the far wall').toBeGreaterThan(study.half - 3);
    expect(Math.abs(across), 'in a corner').toBeGreaterThan(study.half - 3);
    const shutters = hallProps('whisperer', study, farm.parts, []).filter((p) => p.set?.id === 'rh_shutter');
    expect(shutters.length).toBeGreaterThan(0);
    for (const s of shutters) expect(Math.sign(s.x - study.x), 'the darker side: the blinds shut').toBe(Math.sign(dx));
    const toMiddle = Math.atan2(study.x - seat.at.x, study.z - seat.at.z);
    expect(Math.abs(Math.atan2(Math.sin(seat.at.yaw - toMiddle), Math.cos(seat.at.yaw - toMiddle))), 'facing out into the room').toBeLessThan(1e-6);
  });

  it('clears the walls and pillars for the review\'s capsule, the chair and its side table', () => {
    const gap = solidGap(farm.parts, seat.at.x, seat.at.z, study.level);
    expect(gap).toBeGreaterThan(CAPSULE.radius);
    expect(gap).toBeGreaterThan(CHAIR);
    expect(gap, 'the table at its side, toward a wall, clear of it').toBeGreaterThan(TABLE + 0.2);
  });

  it('is inside the fight\'s ring, which is moved to take it in with room before it, and still the room\'s size', () => {
    const ring = seat.arena!;
    expect(ring.radius).toBe(study.half - DUNGEON.wall);
    expect(distXZ(seat.at, ring)).toBeLessThanOrEqual(ring.radius - DUNGEON.seatRoom + 1e-6);
    const before = { x: seat.at.x + Math.sin(seat.at.yaw) * 1.5, z: seat.at.z + Math.cos(seat.at.yaw) * 1.5 }; // where a blade is swung at it from
    expect(distXZ(before, ring)).toBeLessThan(ring.radius - 0.4);
    expect(solidGap(farm.parts, before.x, before.z, study.level)).toBeGreaterThan(0.4);
    expect(ring).toEqual(bossRing(study, seat.at));
    expect(Math.abs(ring.x - study.x) + Math.abs(ring.z - study.z), 'moved').toBeGreaterThan(1);
    expect(Math.max(Math.abs(ring.x - study.x), Math.abs(ring.z - study.z)), 'its centre in the room').toBeLessThan(study.half - DUNGEON.wall);
  });

  it("leaves every other boss's ring the circle of its room's middle", () => {
    for (const d of w.dungeons) {
      for (const r of d.layout.rooms) {
        if (!r.def.boss || r.def.bossAt) continue;
        for (const id of r.def.boss) {
          const s = w.spawns.find((x) => x.id === `boss:${id}`)!;
          expect(s.arena, id).toEqual({ x: r.x, z: r.z, radius: r.half - DUNGEON.wall });
        }
      }
    }
  });
});

describe("the study's brain cylinders", () => {
  it('are no glass jars but the tale\'s foot-high metal cylinders, three to a high shelf, nine in all', () => {
    const set = EARTH_HALLS.whisperer.puts;
    expect(set.some((p) => p.piece.of === 'mg_jar')).toBe(false);
    expect(SET_KITS.cylinder_shelf).toBeDefined();
    const shelves = hallProps('whisperer', study, farm.parts, []).filter((p) => p.set?.id === 'cylinder_shelf');
    expect(shelves.length * 3).toBe(9);
    for (const s of shelves) {
      expect(s.y - study.level, 'high on the wall').toBeGreaterThan(1.5);
      expect(distXZ(s, seat.at), 'none in its corner').toBeGreaterThan(3);
    }
  });
});
