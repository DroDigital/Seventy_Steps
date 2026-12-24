/**
 * The lore pass's shared kit (2026-12-12): what moves of itself (render/motion.ts), the set pieces built in code and their sizes
 * (render/lore, data/lore), a place's built pieces (world/placeKit.ts `built`), the rooms' own builders (render/roomOwn.ts) and the air of
 * the dungeons' rooms (data/roomAir.ts, world/roomAir.ts).
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LORE_KITS, ROOM_AIR } from '../src/data/lore/index';
import { SET_KITS } from '../src/data/setKits';
import { LORE_SHAPES, ROOM_OWN } from '../src/render/lore/index';
import { carryMove, isMoving, movedPoint, moving } from '../src/render/motion';
import { makeCourt } from '../src/world/placeKit';
import { worldLayout } from '../src/world/placements';
import { propColliders } from '../src/world/props';
import { roomEmits } from '../src/world/roomAir';

const w = worldLayout();
const rooms = new Map<string, unknown>(w.dungeons.flatMap((d) => d.layout.rooms.map((r) => [`${d.layout.def.id}/${r.def.id}`, r] as const)));
const dungeons = new Set(w.dungeons.map((d) => d.layout.def.id));

describe('what moves of itself', () => {
  it('carries its pivot and axis on every point, and follows its geometry when that is placed', () => {
    const geo = moving(new THREE.BoxGeometry(1, 1, 1).translate(2, 3, 0), { pivot: [2, 4, 0], axis: [1, 0, 0], swing: 0.3 });
    expect(isMoving(geo)).toBe(true);
    expect(isMoving(new THREE.BoxGeometry(1, 1, 1))).toBe(false);
    geo.rotateY(Math.PI / 2).translate(10, 0, 5);
    carryMove(geo, Math.PI / 2, 10, 0, 5);
    const [pv, ax] = [geo.getAttribute('aPivot'), geo.getAttribute('aAxis')];
    expect([pv.getX(0), pv.getY(0), pv.getZ(0)].map((v) => +v.toFixed(4))).toEqual([10, 4, 3]); // (2, 4, 0) turned a quarter and moved
    expect([ax.getX(0), ax.getY(0), ax.getZ(0)].map((v) => +v.toFixed(4))).toEqual([0, 0, -1]);
  });

  it('keeps every point its distance from the pivot as it turns and swings (a rigid body), and bobs it by no more than it says', () => {
    const m = { pivot: [1, 2, 3] as const, axis: [0, 1, 1] as const, spin: 0.7, swing: 0.4, phase: 1, bob: 0.5 };
    const p = [4, 2.5, -1] as const;
    const d0 = Math.hypot(p[0] - 1, p[1] - 2, p[2] - 3);
    for (const t of [0, 0.5, 3, 20, 400]) {
      const q = movedPoint(p, m, t);
      const still = movedPoint(p, { ...m, bob: 0 }, t);
      expect(Math.hypot(still[0] - 1, still[1] - 2, still[2] - 3)).toBeCloseTo(d0, 6);
      expect(Math.abs(q[1] - still[1])).toBeLessThanOrEqual(0.5 + 1e-9);
    }
    expect(movedPoint(p, { pivot: [1, 2, 3] }, 99)).toEqual([4, 2.5, -1]); // no motion asked: it stands
  });
});

describe('the pieces built in code', () => {
  it('have each a size, and every size a builder', () => {
    for (const id of Object.keys(LORE_SHAPES)) expect(LORE_KITS[id], `${id}: no size in data/lore/kits*.ts`).toBeDefined();
    for (const id of Object.keys(LORE_KITS)) expect(LORE_SHAPES[id], `${id}: no builder in render/lore/shapes*.ts`).toBeDefined();
    for (const [id, k] of Object.entries(LORE_KITS)) {
      expect(SET_KITS[id], id).toBe(k);
      expect(k.w > 0 && k.d > 0 && k.h > 0, `${id}: its size`).toBe(true);
    }
  });

  it('draw every builder: pieces with geometry or a light, none not a number, what moves kept apart from what stands', () => {
    for (const [id, fn] of Object.entries(LORE_SHAPES)) {
      const k = LORE_KITS[id]!;
      const pieces = fn({ kind: 'set', x: 0, y: 0, z: 0, w: k.w, d: k.d, h: k.h, yaw: 0, seed: 7, set: { id, round: k.round } }, [0.8, 0.8, 0.78]);
      expect(pieces.length, id).toBeGreaterThan(0);
      for (const p of pieces) {
        if (!p.geo) { expect(p.light, `${id}: a piece with neither geometry nor light`).toBeDefined(); continue; }
        const at = p.geo.getAttribute('position');
        expect(at.count, id).toBeGreaterThan(0);
        for (const [name, a] of Object.entries(p.geo.attributes)) expect(Array.from(a.array).every(Number.isFinite), `${id}: a ${name} not a number`).toBe(true); // (2026-12-23: colours too: a furnace's crown had none, and one such pixel spoils the whole bloom)
        expect(p.geo.getAttribute('normal'), `${id}: no normals`).toBeDefined();
        expect(p.geo.getAttribute('color'), `${id}: no colours (tint it)`).toBeDefined();
        expect(p.geo.getAttribute('uv'), `${id}: no uv (tileUv it)`).toBeDefined();
      }
    }
  });

  it('stand in a court by their kit\'s size or one given, solid unless walked', () => {
    const c = makeCourt({ x: 0, z: 0, y: 0, radius: 20, front: { x: 0, z: 1 } });
    const p = c.built('pylon', 30, 4, { face: 'front' });
    expect([p.w, p.d, p.h]).toEqual([SET_KITS.pylon!.w, SET_KITS.pylon!.d, SET_KITS.pylon!.h]);
    expect(propColliders(p).length).toBe(1);
    const q = c.built('no_such_piece_but_sized', 10, 0, { size: [2, 1, 3], walk: true });
    expect([q.w, q.d, q.h]).toEqual([2, 1, 3]);
    expect(propColliders(q).length, 'a piece three metres high stands in a body\'s way, walked or not (2026-12-14)').toBe(1);
    expect(propColliders(c.built('no_such_piece_but_sized', 10, 0, { size: [2, 1, 1], y: 2.4, walk: true })).length, 'hung over a body').toBe(0);
    expect(propColliders(c.built('no_such_piece_but_sized', 10, 0, { size: [2, 2, 0.3], walk: true })).length, 'laid underfoot').toBe(0);
    expect(() => c.built('no_such_piece', 0, 0)).toThrow();
  });
});

describe('the rooms\' own', () => {
  it('name only rooms that are', () => {
    for (const key of Object.keys(ROOM_OWN)) expect(rooms.has(key), `${key}: no such room`).toBe(true);
    for (const key of Object.keys(ROOM_AIR)) expect(key.includes('/') ? rooms.has(key) : dungeons.has(key), `${key}: no such dungeon or room`).toBe(true);
  });

  it('place every source of a room\'s air within its room, over its floor, at a rate that is a number', () => {
    for (const d of w.dungeons) {
      for (const e of roomEmits(d.layout)) {
        const r = d.layout.rect;
        expect(e.x >= r.x0 - 1 && e.x <= r.x1 + 1 && e.z >= r.z0 - 1 && e.z <= r.z1 + 1, `${d.layout.def.id}: a source outside it`).toBe(true);
        expect(Number.isFinite(e.rate) && e.rate > 0 && e.rate < 400, `${d.layout.def.id}: rate ${e.rate}`).toBe(true);
        expect(e.base, d.layout.def.id).toBeDefined();
        expect(e.y[1], d.layout.def.id).toBeLessThan(40);
      }
    }
  });
});
