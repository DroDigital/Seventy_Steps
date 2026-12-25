import { describe, expect, it } from 'vitest';
import { worldLayout } from '../src/world/placements';
import { propDrop } from '../src/world/propDrop';
import { ground, surface } from '../src/world/terrain';
import { isPaving, isStair, standsInstead, walkOver, WALK_OVER } from '../src/world/walkOver';

/** Every piece walked over in a court or a dungeon, with what it stands on. */
function walked() {
  const w = worldLayout();
  const sets = [...w.arenas.map((a) => ({ id: a.bosses[0] ?? '?', props: a.decor })), ...w.dungeons.map((d) => ({ id: d.layout.def.id, props: d.decor }))];
  return sets.flatMap(({ id, props }) => props.filter((p) => p.kind === 'set' && p.set?.walk).map((p) => ({ place: id, p, top: p.y + p.h - ground(p.x, p.z) })));
}

describe('2026-11-27: nothing walked over stands up a body’s legs', () => {
  it('paving lies flush, and clutter is sunk to the ankle', () => {
    expect(walkOver('tp_floor', 1.2, 1.2, 0.48, 0.02)).toEqual({ drop: WALK_OVER.flush - 0.5, walk: true, laid: true });
    expect(walkOver('tp_rubble_2', 0.8, 0.7, 0.58, 0).walk).toBe(true);
    expect(walkOver('bn_pile_skull', 0.8, 0.8, 1.08, 0)).toEqual({ drop: WALK_OVER.ankle - 1.08, walk: true });
    expect(walkOver('nt_lily', 0.6, 0.7, 0.43, 0).drop).toBe(0); // a plant is walked through
    expect(walkOver('tp_flag_moon', 0.6, 0.1, 2.3, 3.4).drop).toBe(0); // a banner hung is not laid on the floor
  });

  it('no stone, deck, bone or book walked over rises above the ankle where it is laid (Bokrug’s way in stood half way up the shins)', () => {
    const all = walked();
    expect(all.length).toBeGreaterThan(100);

    const laid = all.filter(({ p }) => p.y - ground(p.x, p.z) <= WALK_OVER.laid && Math.min(p.w, p.d) >= 0.3 && p.h <= 1.2); // on the floor, broad enough to stand in and no taller than a thing stepped among (a rail, a post or a wreck's open frame is passed; a pyramid set sunk beyond a wall is not reached)
    expect(laid.length).toBeGreaterThan(50);
    const high = laid.filter(({ p, top }) => !/lily|reed|bush/.test(p.set!.id) && !isStair(p.set!.id) && top > WALK_OVER.ankle + 0.02);
    expect(high.map(({ place, p, top }) => `${place}: ${p.set!.id} ${top.toFixed(2)} m`)).toEqual([]);
  });

  // 2026-12-22: every flag, deck and dais of the courts was planned four centimetres proud and drawn eleven under the ground (a prop is drawn
  // fifteen under its plan, world/propDrop.ts): none was ever seen
  it('a heap of what has fallen is clutter, however wide it lies: it is sunk to the ankle, not till its top is flush', () => {
    for (const id of ['rn_bricks', 'pd_debris', 'tp_rubble_1', 'bs_heap', 'wk_crater']) expect(walkOver(id, 3, 3, 1.2, 0), id).toEqual({ drop: WALK_OVER.ankle - 1.2, walk: true });
  });

  it('what would be sunk out of sight stands instead, clear of the fight and of the way in', () => {
    expect(standsInstead(-0.2, -30, 0, 1, 18)).toBe(false); // a little of it is lost: it lies as it is
    expect(standsInstead(-2.4, -30, 0, 1, 18)).toBe(true); // behind the ring
    expect(standsInstead(-2.4, -18.5, 0, 1, 18)).toBe(false); // its edge in the ring
    expect(standsInstead(-2.4, 30, 3, 1, 18)).toBe(false); // in the way in from the gate
    expect(standsInstead(-2.4, 30, 9, 1, 18)).toBe(true); // beside it
  });

  it('a thin thing on the land goes into it by a share of its own height, never wholly', () => {
    const set = { id: 'ms_rail' };
    expect(propDrop({ h: 0.1, set })).toBeCloseTo(0.012);
    expect(propDrop({ h: 5, set })).toBe(0.15);
    expect(propDrop({ h: 0.1, set, laid: true })).toBe(0);
    expect(propDrop({ h: 0.1, set, built: true })).toBe(0);
    expect(propDrop({ h: 0.4 })).toBe(0.15); // the land's own trees and stones
  });

  it('what stands on a column’s head stands over it (nineteen bowls burned inside their capitals: the height a column gives back was a course short)', () => {
    let seen = 0;
    for (const a of worldLayout().arenas) for (const p of a.decor) {
      if (!/brazier/.test(p.set?.id ?? '') || p.y - ground(p.x, p.z) < 2) continue;
      const cap = a.decor.filter((q) => q.set?.id === 'tp_col_top' && Math.hypot(q.x - p.x, q.z - p.z) < 0.3).sort((q, r) => r.y + r.h - q.y - q.h)[0];
      if (!cap) continue;
      seen++;
      expect(p.y - (cap.y + cap.h), `${a.bosses[0]} (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`).toBeGreaterThan(-0.05);
    }
    expect(seen).toBeGreaterThan(8);
  });

  // (a square of a court's own floor is not asked: each of its stones lies on the ground under itself, tests/courtFloors.test.ts)
  it('what is laid to be walked on is drawn over the ground it is laid on', () => {
    const laid = worldLayout().arenas.flatMap((a) => a.decor.filter((p) => p.laid && !p.set?.paves).map((p) => ({ place: a.bosses[0] ?? '?', p, over: p.y - propDrop(p) + p.h - surface(p.x, p.z) })));
    expect(laid.length).toBeGreaterThan(80);
    expect(laid.filter(({ over }) => over < WALK_OVER.flush - 0.02).map(({ place, p, over }) => `${place}: ${p.set!.id} ${over.toFixed(2)} m`)).toEqual([]);
    for (const a of worldLayout().arenas) for (const p of a.decor) if (p.set?.walk && isPaving(p.set.id) && Math.abs(p.y + p.h - surface(p.x, p.z)) < 0.1) expect(p.laid, `${a.bosses[0]}: ${p.set.id}`).toBe(true);
  });

  it('a floor of flags walked over is no higher than a hand’s breadth', () => {
    for (const { place, p, top } of walked()) if (/floor|deck|tile|dais/.test(p.set!.id) && Math.abs(p.y - ground(p.x, p.z)) < 1) expect(top, `${place}: ${p.set!.id}`).toBeLessThan(WALK_OVER.flush + 0.1);
  });
});
