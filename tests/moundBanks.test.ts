import { describe, expect, it } from 'vitest';
import { DUNGEON } from '../src/data/tuning';
import { kitOfRoom } from '../src/world/dungeonKit';
import { MOUND_BAND, type BoxPart, type Part } from '../src/world/dungeonParts';
import { dungeonShell } from '../src/render/dungeonShell';
import { bankEnds, grounded, heaped, outerFace, sweeps } from '../src/world/moundBanks';
import { worldLayout, type Dungeon } from '../src/world/placements';
import { DIRS } from '../src/world/worldMap';

/** Every mound-shelled dungeon, with its grounded outer walls under a mound (`deep`: those of the rooms whose roofs lie under the land, which have none). */
function mounds(deep = false): { d: Dungeon; walls: BoxPart[] }[] {
  return worldLayout()
    .dungeons.map((d) => ({ d, walls: d.parts.filter((p): p is BoxPart => grounded(d.layout, p) && kitOfRoom(d.layout, d.layout.rooms[p.room]).shell === 'mound' && heaped(d.layout, d.layout.rooms[p.room]) !== deep) }))
    .filter((m) => m.walls.length > 0);
}

/** A wall end's point on the outer face. */
function endPoint(p: BoxPart, e: 0 | 1): [number, number] {
  const n = DIRS[p.outer!];
  const face = outerFace(p);
  return n.z !== 0 ? [e ? p.max.x : p.min.x, face] : [face, e ? p.max.z : p.min.z];
}

const TURF: ReadonlySet<string> = new Set(['grass', 'mud', 'sand', 'snow', 'dirt', 'gravel', 'leaves', 'rot']);

const inside = (parts: readonly Part[], x: number, z: number): boolean =>
  parts.some((q) => q.shape === 'box' && q.look === 'none' && q.solid && q.min.x <= x && x <= q.max.x && q.min.z <= z && z <= q.max.z);

describe('the earth heaped over mound dungeons (round 19: its banks crossed like a tent at every corner)', () => {
  it('there are mound dungeons to heap it on', () => {
    expect(mounds().length).toBeGreaterThan(5);
  });

  it('each corner the dungeon ends at is swept round by exactly one of its two walls, and the unseen band covers it', () => {
    let corners = 0;
    for (const { d, walls } of mounds()) {
      const claims = new Map<string, { sweep: number; walls: number; at: [number, number]; out: [number, number] }>();
      for (const p of walls) {
        bankEnds(d.layout, d.parts, p).forEach((end, e) => {
          if (end !== 'corner') return;
          const at = endPoint(p, e as 0 | 1);
          const key = at.map((v) => v.toFixed(2)).join(',');
          const n = DIRS[p.outer!];
          const c = claims.get(key) ?? { sweep: 0, walls: 0, at, out: [0, 0] };
          c.walls++;
          c.out = [c.out[0] + n.x, c.out[1] + n.z];
          if (sweeps(p, e as 0 | 1)) c.sweep++;
          claims.set(key, c);
        });
      }
      for (const [key, c] of claims) {
        expect(c.walls, `${d.layout.def.id} ${key}`).toBe(2); // two walls meet there, turned apart
        expect(c.sweep, `${d.layout.def.id} ${key}`).toBe(1);
        expect(inside(d.parts, c.at[0] + c.out[0] * MOUND_BAND * 0.5, c.at[1] + c.out[1] * MOUND_BAND * 0.5), `${d.layout.def.id} ${key}`).toBe(true);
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

  // 2026-12-23: a room whose roof lies under the land had its bank all the same, buried but for its toe, whose crest drew a long dark line
  // across the open turf, and the unseen band before it stopped feet and threw a straight shadow from the lantern
  it('no earth is heaped, and no unseen band stands, before a room whose roof lies under the land', () => {
    let deep = 0;
    for (const { d, walls } of mounds(true)) {
      const banks = dungeonShell(d.layout, d.parts, () => [1, 1, 1]);
      const raised = d.parts.filter((q): q is BoxPart => grounded(d.layout, q) && heaped(d.layout, d.layout.rooms[q.room]));
      const theirs = (x: number, z: number): boolean => raised.some((q) => x > q.min.x - 4.8 && x < q.max.x + 4.8 && z > q.min.z - 4.8 && z < q.max.z + 4.8); // (a raised room's own bank, beside it)
      for (const p of walls) {
        deep++;
        const n = DIRS[p.outer!];
        const along = n.z !== 0;
        const [a, b] = along ? [p.min.x + 3, p.max.x - 3] : [p.min.z + 3, p.max.z - 3]; // (clear of the next wall's own bank at a corner)
        const face = outerFace(p);
        const before = (x: number, z: number): boolean => {
          const [t, o] = along ? [x, (z - face) * n.z] : [z, (x - face) * n.x];
          return t > a && t < b && o > 0.6 && o < 4.5;
        };
        for (const g of banks) {
          const at = g.geo.getAttribute('position');
          for (let i = 0; i < at.count; i++) if (before(at.getX(i), at.getZ(i)) && !theirs(at.getX(i), at.getZ(i))) expect.fail(`${d.layout.def.id} ${d.layout.rooms[p.room].def.id}: earth at ${at.getX(i).toFixed(1)}, ${at.getY(i).toFixed(1)}, ${at.getZ(i).toFixed(1)}`);
        }
        const [mx, mz] = along ? [(a + b) / 2, face + n.z * 2] : [face + n.x * 2, (a + b) / 2];
        if (a < b && !theirs(mx, mz)) expect(inside(d.parts, mx, mz), `${d.layout.def.id} ${d.layout.rooms[p.room].def.id}: a band`).toBe(false);
      }
    }
    expect(deep).toBeGreaterThan(20);
  });

  it("the turf of a bank is laid by the ground it covers, as fine as the land's own, and nowhere drawn out into stripes", () => {
    let grown = 0;
    for (const { d } of mounds()) {
      let [turf, drawn] = [0, 0];
      for (const { texture, geo: laidOut } of dungeonShell(d.layout, d.parts, () => [1, 1, 1])) {
        if (!TURF.has(texture)) continue;
        const geo = laidOut.index ? laidOut.toNonIndexed() : laidOut;
        const [at, uv] = [geo.getAttribute('position'), geo.getAttribute('uv')];
        for (let t = 0; t + 2 < at.count; t += 3) {
          const e = (k: number): number[] => [at.getX(t + k) - at.getX(t), at.getY(t + k) - at.getY(t), at.getZ(t + k) - at.getZ(t)];
          const [p, q] = [e(1), e(2)];
          const area = Math.hypot(p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]) / 2;
          const u = (k: number): number[] => [uv.getX(t + k) - uv.getX(t), uv.getY(t + k) - uv.getY(t)];
          const [m, n] = [u(1), u(2)];
          const laid = (Math.abs(m[0] * n[1] - m[1] * n[0]) / 2) * 4; // two metres to a unit, as the land (render/terrainMesh.ts TILE)
          turf += area;
          if (laid < area * 0.4) drawn += area;
        }
      }
      if (turf === 0) continue; // (bare rock: the Stairs of Slumber)
      grown++;
      expect(drawn / turf, `${d.layout.def.id}: ${drawn.toFixed(0)} of ${turf.toFixed(0)} m2`).toBeLessThan(0.05);
    }
    expect(grown).toBeGreaterThan(5);
  });
});
