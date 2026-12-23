/**
 * A secret doorway's frame and the wall it stands in (2026-12-22; a recording showed the frame's jambs and lintel bitten away in streaks as
 * the view moved). The jambs' inner faces stood at the very edge of the opening and the lintel's underside at its head, in the planes
 * where the wall is cut for the door: two faces of different stone in one plane, and the depth buffer cannot tell them apart. No face of a
 * frame or of its slab shares a plane with the wall, the floor or the roof it stands in, shut, half open or open.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DUNGEON } from '../src/data/tuning';
import { doorKit } from '../src/render/passageShapes';
import { worldLayout } from '../src/world/placements';
import { planeFights, soup, type Eye, type Soup } from './planeAudit';

const world = worldLayout();
const doors = world.pieces.filter((p) => p.door && !p.door.style);

/** The walls, floors and roofs within three metres of a doorway, as their boxes. */
function about(x: number, y: number, z: number): Soup[] {
  const d = world.dungeons.find(({ layout: { rect: r } }) => x > r.x0 - 1 && x < r.x1 + 1 && z > r.z0 - 1 && z < r.z1 + 1)!;
  return d.parts.flatMap((q) => {
    if (q.shape !== 'box' || q.look === 'inlay' || q.look === 'none' || q.max.x < x - 3 || q.min.x > x + 3 || q.max.z < z - 3 || q.min.z > z + 3 || q.max.y < y - 1 || q.min.y > y + 5) return [];
    const g = new THREE.BoxGeometry(q.max.x - q.min.x, q.max.y - q.min.y, q.max.z - q.min.z).translate((q.min.x + q.max.x) / 2, (q.min.y + q.max.y) / 2, (q.min.z + q.max.z) / 2);
    return [soup(q.look, `kit:${q.look}`, g)];
  });
}

describe('a secret doorway stands clear of the wall it is cut in', () => {
  it('has hidden doorways to look at', () => expect(doors.length).toBeGreaterThan(15));

  it.each(doors.map((p) => [`${p.name ?? '?'} at ${p.x.toFixed(0)},${p.z.toFixed(0)}`, p] as const))('%s', (_, p) => {
    const { y, alongX, width, height, thick } = p.door!;
    const kit = doorKit(p);
    const turn = new THREE.Matrix4().makeRotationY(alongX ? 0 : Math.PI / 2).setPosition(p.x, y, p.z);
    const here = about(p.x, y, p.z);
    expect(here.length).toBeGreaterThan(2);
    const from: Eye[] = []; // before it and behind it, near and far, low and high
    for (const side of [-1, 1]) for (const off of [0.9, 2.2, 4]) for (const u of [-1.2, 0, 1.2]) for (const h of [0.5, 1.7, 3]) {
      const v = new THREE.Vector3(u, h, side * (thick / 2 + off)).applyMatrix4(turn);
      from.push([v.x, v.y, v.z]);
    }
    for (const u of [-0.6, 0, 0.6]) for (const h of [0.4, 1.7, 3]) { const v = new THREE.Vector3(u, h, 0).applyMatrix4(turn); from.push([v.x, v.y, v.z]); } // and in the doorway itself
    const stone = soup('frame', 'passage', kit.stone, turn);
    const opts = { apart: 0.012, least: 0.002, name: () => 'the doorway' };
    const found = planeFights([...here, stone], from, opts);
    expect(found.map((f) => `${f.key} ${f.area.toFixed(2)} m² at ${f.at}`)).toEqual([]);
    for (const open of [0.25, 0.6]) { // the slab on its way into the wall
      const slab = soup('slab', 'passage', kit.slab, turn.clone().multiply(new THREE.Matrix4().makeTranslation(open * (width + 0.45), 0, 0).scale(new THREE.Vector3(1, 1, 0.9))));
      const moving = planeFights([...here, stone, slab], from, opts);
      expect(moving.map((f) => `${f.key} ${f.area.toFixed(2)} m² at ${f.at}`), `open ${open}`).toEqual([]);
    }
    expect(height).toBeLessThan(DUNGEON.height);
  });
});
