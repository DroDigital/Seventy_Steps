import { describe, expect, it } from 'vitest';
import { DUNGEON } from '../src/data/tuning';
import { kitOfRoom } from '../src/world/dungeonKit';
import type { BoxPart, Part } from '../src/world/dungeonParts';
import { bankEnds, grounded, outerFace } from '../src/world/moundBanks';
import { hillOf, underHill } from '../src/world/moundHill';
import { worldLayout, type Dungeon } from '../src/world/placements';
import { DIRS, rectDistance } from '../src/world/worldMap';

/** Every mound-shelled dungeon, with its grounded outer walls under a mound. */
function mounds(): { d: Dungeon; walls: BoxPart[] }[] {
  return worldLayout()
    .dungeons.map((d) => ({ d, walls: d.parts.filter((p): p is BoxPart => grounded(d.layout, p) && kitOfRoom(d.layout, d.layout.rooms[p.room]).shell === 'mound') }))
    .filter((m) => m.walls.length > 0);
}

/** A wall end's point on the outer face. */
function endPoint(p: BoxPart, e: 0 | 1): [number, number] {
  const n = DIRS[p.outer!];
  const face = outerFace(p);
  return n.z !== 0 ? [e ? p.max.x : p.min.x, face] : [face, e ? p.max.z : p.min.z];
}

const inside = (parts: readonly Part[], x: number, z: number): boolean =>
  parts.some((q) => q.look === 'none' && q.solid && (q.shape === 'cyl' ? Math.hypot(q.x - x, q.z - z) <= q.radius : q.min.x <= x && x <= q.max.x && q.min.z <= z && z <= q.max.z));

describe('the earth heaped over mound dungeons (round 19: its banks crossed like a tent at every corner)', () => {
  it('there are mound dungeons to heap it on', () => {
    expect(mounds().length).toBeGreaterThan(5);
  });

  it('two walls meet at each corner the dungeon ends at, and what stops feet at the hill covers it', () => {
    let corners = 0;
    for (const { d, walls } of mounds()) {
      if (!hillOf(d.layout)) continue; // (2027-01-02: the Stairs of Slumber hang in the gulf of sleep, and no hill is heaped over them: there is nothing to stop feet at)
      const claims = new Map<string, { walls: number; at: [number, number]; out: [number, number] }>();
      for (const p of walls) {
        bankEnds(d.layout, d.parts, p).forEach((end, e) => {
          if (end !== 'corner') return;
          const at = endPoint(p, e as 0 | 1);
          const key = at.map((v) => v.toFixed(2)).join(',');
          const n = DIRS[p.outer!];
          const c = claims.get(key) ?? { walls: 0, at, out: [0, 0] as [number, number] };
          c.walls++;
          c.out = [c.out[0] + n.x, c.out[1] + n.z];
          claims.set(key, c);
        });
      }
      for (const [key, c] of claims) {
        if (!d.layout.rooms.some((r) => underHill(d.layout, r) && rectDistance(r.rect, c.at[0], c.at[1]) < 1)) continue;
        expect(c.walls, `${d.layout.def.id} ${key}`).toBe(2); // two walls meet there, turned apart
        expect(inside(d.parts, c.at[0] + c.out[0], c.at[1] + c.out[1]), `${d.layout.def.id} ${key}`).toBe(true);
        corners++;
      }
    }
    expect(corners).toBeGreaterThan(20);
  });

  it('a bank that runs on into the next meets it at the cells\' edge, and one beside the way in stops at it', () => {
    let [joined, open] = [0, 0];
    for (const { d, walls } of mounds()) {
      for (const p of walls) {
        const ends = bankEnds(d.layout, d.parts, p);
        ends.forEach((end, e) => {
          if (end === 'open') open++;
          if (end !== 'joined') return;
          joined++;
          const [x, z] = endPoint(p, e as 0 | 1);
          const along = DIRS[p.outer!].z !== 0;
          const edge = (along ? x : z) + (e ? -1 : 1) * (DUNGEON.wall / 2);
          const next = d.parts.filter((q): q is BoxPart => grounded(d.layout, q)).find((q) => q !== p && q.outer === p.outer && Math.abs(outerFace(q) - outerFace(p)) < 0.01 && Math.abs((along ? (e ? q.min.x : q.max.x) : e ? q.min.z : q.max.z) + (e ? 1 : -1) * (DUNGEON.wall / 2) - edge) < 0.01);
          expect(next, `${d.layout.def.id}`).toBeDefined();
          expect(bankEnds(d.layout, d.parts, next!)[e ? 0 : 1]).toBe('joined');
        });
      }
    }
    expect(joined).toBeGreaterThan(10);
    expect(open).toBeGreaterThan(5); // the ways in
  });

  it("a bank stops at a doorway out, or at another room's wall, its end buried in it, never on that wall's face (round 21)", () => {
    let neighbour = 0;
    for (const { d, walls } of mounds()) {
      for (const p of walls) {
        bankEnds(d.layout, d.parts, p).forEach((end, e) => {
          const at = endPoint(p, e as 0 | 1);
          if (end === 'neighbour') neighbour++;
          if (end !== 'open') return;
          const way = d.layout.doors.some((o) => o.b === null && Math.hypot(o.x - at[0], o.z - at[1]) < DUNGEON.door / 2 + DUNGEON.wall + 0.5);
          expect(way, `${d.layout.def.id}: an open end at ${at.map((v) => v.toFixed(1))} is not at a way out`).toBe(true);
        });
      }
    }
    expect(neighbour).toBeGreaterThan(5);
  });
});
