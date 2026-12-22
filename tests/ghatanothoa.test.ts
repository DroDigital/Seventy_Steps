/**
 * Ghatanothoa (2026-12-22, Phase 17b; docs/creature_models/ghatanothoa.md, docs/CREATURE_REVIEWS.md §67): its direct blows warn for as
 * long as a body of twenty metres takes and are chosen no further off than they reach; the lash of its skirt runs once round it; and what
 * it opens in the floor opens inside its own hall.
 */
import { describe, expect, it } from 'vitest';
import { bodyOf } from '../src/data/bodies';
import { DUNGEONS } from '../src/data/dungeons';
import { ENTITIES } from '../src/data/registry';
import { DUNGEON } from '../src/data/tuning';
import { hitCentre } from '../src/systems/combat';
import { toCombatant } from '../src/systems/creatures';
import { planSpots } from '../src/systems/strikePlans';
import { layoutDungeon } from '../src/world/dungeonKit';

const DEF = ENTITIES.find((d) => d.id === 'ghatanothoa')!;
const { moves: MOVES } = toCombatant(DEF);
const { height: H, radius: R } = bodyOf(DEF);
/** Metres from the middle of its hall (the wide room `mu` under R'lyeh) to the face of the nearest wall. */
const HALL = (() => {
  const under = DUNGEONS.find((d) => d.rooms.some((r) => r.boss?.includes(DEF.id)))!;
  const hall = layoutDungeon(under, { x: 0, z: 0 }, 0).rooms.find((r) => r.def.boss?.includes(DEF.id))!;
  return hall.half - DUNGEON.wall;
})();
const DIRECT = ['ghatan_tentacles', 'ghatan_crush'] as const;
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

describe('Ghatanothoa\'s blows', () => {
  it('stands twenty metres high in a hall of twenty-three', () => {
    expect([H, R, HALL]).toEqual([20, 6, 23]);
  });

  it('warns of every direct blow for as long as a body of its size takes (docs/BOSS_WEIGHT.md)', () => {
    const least = Math.floor(0.36 * Math.sqrt(H / 1.8) * 60);
    for (const id of DIRECT) expect(MOVES[id].hit!.window[0], id).toBeGreaterThanOrEqual(least);
    expect(Object.entries(MOVES).filter(([id, m]) => id.startsWith('ghatan_') && m.hit).map(([id]) => id)).toEqual([...DIRECT]);
  });

  it('strikes with them inside its hall, clear of the wall, and all the ground about its body', () => {
    for (const id of DIRECT) {
      const { reach, radius } = MOVES[id].hit!;
      expect(reach + radius, id).toBeLessThan(HALL - 8); // (the ring of stones and the way round it stay open)
      expect(reach - radius, id).toBeLessThan(R + 0.5); // (no safe place between its body and its blow)
    }
  });

  it('runs its lash once round it, from behind and past its right, so that each stands in it for a part of the way', () => {
    const { hit } = MOVES.ghatan_tentacles;
    const at = Array.from({ length: 25 }, (_, i) => hitCentre({ x: 0, y: 0, z: 0 }, 0, hit!, i / 24));
    expect(at[0].z).toBeLessThan(-10);
    expect(at[6].x, 'its right (a body that faces +z has its left at +x)').toBeLessThan(-10);
    expect(at[12].z).toBeGreaterThan(10);
    expect(at[18].x).toBeGreaterThan(10);
    for (let side = 0; side < 16; side++) {
      const a = (side / 16) * Math.PI * 2;
      const p = { x: Math.sin(a) * (R + 2), z: Math.cos(a) * (R + 2) };
      const struck = at.filter((c) => Math.hypot(c.x - p.x, c.z - p.z) < hit!.radius).length;
      expect(struck, `side ${side}`).toBeGreaterThan(0);
      expect(struck, `side ${side}`).toBeLessThan(6);
    }
  });

  it('opens all twelve fires of its lava inside the hall, in two rings', () => {
    const m = MOVES.ghatan_lava.marks!;
    const spots = planSpots(m, { x: 3, z: 14 }, { x: 0, z: 0 }, R, seeded(5), HALL - m.radius - 0.5);
    const far = spots.map(({ at }) => Math.hypot(at.x, at.z));
    expect(spots.length).toBe(12);
    expect(new Set(far.map((d) => d.toFixed(2))).size).toBe(2);
    for (const d of far) expect(d + m.radius).toBeLessThan(HALL - 0.5);
  });

  it('opens its vents about you and not past the wall while you stand within the ring of stones', () => {
    const m = MOVES.ghatan_vents.marks!;
    let over = 0;
    let all = 0;
    for (let s = 1; s <= 300; s++) {
      for (const { at } of planSpots(m, { x: 0, z: 8 }, { x: 0, z: 0 }, R, seeded(s))) {
        all += 1;
        over += Math.hypot(at.x, at.z) > HALL - 0.8 ? 1 : 0;
      }
    }
    expect(over / all).toBeLessThan(0.02);
  });
});
