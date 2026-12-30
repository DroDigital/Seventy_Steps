/**
 * Where a roof ends (2026-12-30, "Upon entering a dungeon, the fog immediately dissipates": world/openings.ts, render/roofMap.ts): the mist of the land and
 * the mist of a room are each where they are, and nothing of either is asked of the camera.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { THRESHOLD } from '../src/data/fogs';
import { DUNGEON } from '../src/data/tuning';
import { createIndoors } from '../src/render/indoors';
import { createRoofMap, ROOF_MAP } from '../src/render/roofMap';
import { FOG_GLSL } from '../src/render/shaders/fog';
import { floorAt } from '../src/world/dungeonKit';
import { coveredAt, isRoofed, openingsOf, roofTop, seesOut, shareWithin } from '../src/world/openings';
import { worldLayout } from '../src/world/placements';
import { dungeonRoomAt, roofedAt } from '../src/world/terrain';

const dungeons = worldLayout().dungeons;

describe('where a roof ends', () => {
  it('has every way into a roofed room from the open air, each from its own side', () => {
    let entrances = 0;
    for (const { layout: d } of dungeons) {
      const all = openingsOf(d);
      for (const door of d.doors) {
        if (door.b || door.hidden || !isRoofed(d, door.a)) continue;
        entrances++;
        expect(all.some((o) => o.x === door.x && o.z === door.z && o.room === door.a), d.def.id).toBe(true);
      }
      for (const o of all) {
        expect(isRoofed(d, o.room), d.def.id).toBe(true);
        const [inside, outside] = [dungeonRoomAt(o.x + o.ix * 1.5, o.z + o.iz * 1.5), dungeonRoomAt(o.x - o.ix * 1.5, o.z - o.iz * 1.5)];
        expect(inside?.room.def.id, `${d.def.id}: the way in`).toBe(o.room.def.id);
        expect(!outside || !isRoofed(outside.layout, outside.room), `${d.def.id}: the way out`).toBe(true);
      }
    }
    expect(entrances).toBeGreaterThan(15);
  });

  it('lets the land in at the door and no farther than it spills, without a step anywhere', () => {
    for (const { layout: d } of dungeons) {
      for (const o of openingsOf(d)) {
        const at = (m: number): number => shareWithin(d, o.room, o.x + o.ix * m, o.z + o.iz * m);
        expect(at(0)).toBe(0);
        let was = 0;
        for (let m = 0; m <= THRESHOLD.spill + 2; m += 0.1) {
          const now = at(m);
          expect(Math.abs(now - was)).toBeLessThan(0.03); // a sprint is a decimetre a frame: the mist about whoever runs in goes by no more than this
          was = now;
        }
      }
      for (const r of d.rooms) {
        const near = Math.min(Infinity, ...openingsOf(d).map((o) => Math.hypot(o.x - r.x, o.z - r.z)));
        if (near > THRESHOLD.spill + DUNGEON.door) expect(shareWithin(d, r, r.x, r.z)).toBe(1);
      }
    }
  });

  it('goes on through the doors within as it lies before them, but not through a wall nobody has found the way through', () => {
    let [crossed, thick] = [0, 0];
    for (const { layout: d } of dungeons) {
      for (const door of d.doors) {
        if (!door.b || !isRoofed(d, door.a) || !isRoofed(d, door.b)) continue;
        const sides = [shareWithin(d, door.a, door.x, door.z), shareWithin(d, door.b, door.x, door.z)] as const;
        if (door.hidden) continue;
        crossed++;
        if (sides[0] < 0.7) thick++;
        expect(Math.abs(sides[0] - sides[1]), `${d.def.id}: ${door.a.def.id} to ${door.b.def.id}`).toBeLessThan(0.08);
      }
    }
    expect(crossed).toBeGreaterThan(60);
    expect(thick).toBeGreaterThan(5);
  });

  it('sees out near a door and not from the deep, and lets no rain in', () => {
    let deep = 0;
    for (const { layout: d } of dungeons) {
      for (const o of openingsOf(d)) {
        expect(seesOut(o.x + o.ix * 3, o.z + o.iz * 3)).toBe(true);
        const [x, z] = [o.x + o.ix * 3, o.z + o.iz * 3];
        const floor = floorAt(o.room, x, z);
        expect(coveredAt(x, floor + 1, z)).toBe(true);
        expect(coveredAt(x, roofTop(o.room) + 0.1, z), 'on its roof').toBe(false);
      }
      for (const r of d.rooms) {
        if (!isRoofed(d, r)) {
          expect(seesOut(r.x, r.z)).toBe(true);
          expect(coveredAt(r.x, r.level + 1, r.z)).toBe(false);
        } else if (!seesOut(r.x, r.z)) deep++;
        expect(roofedAt(r.x, r.z)).toBe(isRoofed(d, r)); // (the camera's own question, and the place's, have one answer)
      }
    }
    expect(deep).toBeGreaterThan(40);
    expect(seesOut(0, 0)).toBe(true);
  });
});

describe('the map of the roofs the mist is told by', () => {
  const half = THREE.DataUtils.fromHalfFloat;
  /** What the shader reads at (x, z), from the nearest cell. */
  const read = (x: number, z: number): { under: number; top: number; floor: number } => {
    const [w, d] = [ROOF_MAP.window.value, ROOF_MAP.texture.image.data as Uint16Array];
    const [i, j] = [Math.floor((x - w.x) / THRESHOLD.cell), Math.floor((z - w.y) / THRESHOLD.cell)];
    const k = 4 * (j * THRESHOLD.cells + i);
    return { under: half(d[k]!), top: half(d[k + 1]!) + w.w, floor: half(d[k + 2]!) + w.w };
  };
  const library = dungeons.find((d) => d.layout.def.id === 'library')!.layout;
  const door = openingsOf(library)[0]!;

  it('has the room its own roof and floor, the open air none, and the walls no mist of the land along them', () => {
    const map = createRoofMap();
    map.update(door.x, door.z, dungeons);
    expect(ROOF_MAP.window.value.z).toBeCloseTo(1 / (THRESHOLD.cells * THRESHOLD.cell), 9);
    const r = door.room;
    for (const [u, v] of [[-0.8, -0.8], [0.8, 0.8], [0, 0], [-0.8, 0.8]] as const) {
      const [x, z] = [r.x + u * ((r.rect.x1 - r.rect.x0) / 2), r.z + v * ((r.rect.z1 - r.rect.z0) / 2)];
      const here = read(x, z);
      expect(here.under).toBeCloseTo(shareWithin(library, r, x, z), 0);
      expect(here.top).toBeCloseTo(roofTop(r), 1);
      expect(here.floor).toBeCloseTo(floorAt(r, x, z), 1);
    }
    expect(read(door.x - door.ix * 4, door.z - door.iz * 4).under, 'before the door').toBe(0);
    expect(read(door.x - door.ix * 0.3, door.z - door.iz * 0.3).under, 'in it').toBe(0);
    const beside = DUNGEON.door / 2 + 1;
    expect(read(door.x + door.iz * beside - door.ix * 0.4, door.z - door.ix * beside - door.iz * 0.4).under, 'within the wall beside it').toBe(1);
  });

  it('is laid on the same cells wherever it is laid from, and only once they have gone some way', () => {
    const map = createRoofMap();
    map.update(door.x, door.z, dungeons);
    const first = ROOF_MAP.window.value.clone();
    const at = [door.x + door.ix * 5, door.z + door.iz * 5] as const;
    const was = read(...at);
    map.update(door.x + THRESHOLD.step * 0.6, door.z, dungeons);
    expect(ROOF_MAP.window.value.toArray()).toEqual(first.toArray());
    map.update(door.x + THRESHOLD.step * 1.23, door.z + 3.3, dungeons);
    expect(ROOF_MAP.window.value.x).not.toBe(first.x);
    expect((ROOF_MAP.window.value.x - first.x) % THRESHOLD.cell).toBeCloseTo(0, 9);
    expect(read(...at)).toEqual(was);
  });

  it('is none where no roof is near', () => {
    createRoofMap().update(1e6, 1e6, dungeons);
    expect(ROOF_MAP.window.value.z).toBe(0);
  });

  it('is what the mist asks, at every step of its march', () => {
    expect(FOG_GLSL).toContain('vec2 roofOver(vec3 p)');
    expect(FOG_GLSL.match(/roofOver\(/g)!.length).toBeGreaterThanOrEqual(4); // its own body, the low mist, the lights' glow, the far banks
  });
});

describe('what is one thing for the whole picture', () => {
  it('goes over by little and little as the lens comes in, and is at once what it is where a journey ends', () => {
    const indoors = createIndoors();
    expect(indoors(1, true)).toBe(1);
    const other = createIndoors();
    expect(other(1, false)).toBe(0);
    let [t, was] = [1, 0];
    for (let i = 0; i < 600; i++) {
      const now = other((t += 1 / 60), true);
      expect(now - was).toBeLessThan(0.08);
      expect(now).toBeGreaterThanOrEqual(was);
      was = now;
    }
    expect(was).toBeGreaterThan(0.99);
  });
});
