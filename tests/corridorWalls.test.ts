import * as THREE from 'three';
import { expect, it } from 'vitest';
import { DUNGEON } from '../src/data/tuning';
import { roomOwn } from '../src/render/roomOwn';
import { dungeonPieces } from '../src/render/siteMeshes';
import { fitWallPatch, wallWash } from '../src/render/wallWash';
import { kitOfRoom } from '../src/world/dungeonKit';
import { worldLayout } from '../src/world/placements';
import { DIRS } from '../src/world/worldMap';

it('keeps wall decoration out of the open arms of corridor junctions', () => {
  const intrusions = new Set<string>();
  const half = DUNGEON.lane / 2;
  for (const { layout } of worldLayout().dungeons) {
    for (const room of layout.rooms) {
      if (room.def.kind !== 'corridor') continue;
      const sides = [...room.doors, ...room.windows].map((side) => DIRS[side]);
      const pieces = roomOwn(layout, room, kitOfRoom(layout, room), [1, 1, 1], layout.origin, []);
      for (const { kind, geo } of pieces) {
        if ((kind !== 'trim' && kind !== 'wash') || !geo) continue;
        const p = geo.getAttribute('position');
        const n = geo.getAttribute('normal');
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i) - room.x, z = p.getZ(i) - room.z;
          // A patch faces the middle of the junction, a few centimetres off the stone.
          // At an open arm the wall ends a half-lane to either side of the centre.
          for (const side of sides) {
            if (n.getX(i) * side.x + n.getZ(i) * side.z > -0.99999) continue;
            const depth = half - x * side.x - z * side.z;
            if (depth > 0 && depth < 0.04 && Math.abs(x * side.z - z * side.x) < half - 0.001) {
              intrusions.add(`${layout.def.id}/${room.def.id}`);
            }
          }
        }
      }
    }
  }
  expect([...intrusions]).toEqual([]);
});

it('preserves a patch and its soft edge when fitting it to either end of a wall', () => {
  for (const [x, radius, left, right] of [[-5, 1, -6, -4], [-7, 1, -7, -5], [-2, 1, -4, -2], [-3, 4, -7, -2]]) {
    const patch = wallWash(radius, 0.5, x, 2, 1.985, [1, 1, 1], 3, { strength: 0.6 });
    const weights = patch.getAttribute('aWash').array.slice();
    fitWallPatch(patch, -7, -2);
    patch.computeBoundingBox();
    const { min, max } = patch.boundingBox!;
    expect([min.x, max.x, min.y, max.y]).toEqual([left, right, 1.5, 2.5]);
    expect(min.z).toBeCloseTo(1.985);
    expect(max.z).toBeCloseTo(1.985);
    expect(patch.getAttribute('aWash').array).toEqual(weights);
  }
});

/** 2026-12-23: a stain has no edge only while it wears what the wall wears: drawn with the room's dressed stone, the damp on the Waites' wallpaper was a disc of grey rock. */
it('draws a stain in the very texture of the wall it is in', () => {
  const d = worldLayout().dungeons.find((q) => q.layout.def.id === 'waite_house')!;
  const parlour = d.layout.rooms.find((r) => r.def.id === 'parlour')!;
  const job = dungeonPieces(d, []);
  let step = job.next();
  while (!step.done) step = job.next();
  const wall = kitOfRoom(d.layout, parlour).wall;
  expect(wall).toBe('paper');
  const here = (step.value.get(`${wall}+`) ?? []).filter((g) => { g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()); return Math.abs(c.x - parlour.x) < 2 && Math.abs(c.z - parlour.z) < 2; });
  expect(here.length).toBeGreaterThan(0); // (its damp, all the way round it)
});
