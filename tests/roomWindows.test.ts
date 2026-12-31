/**
 * The moon through the windows of the houses one goes into (2026-12-31; render/roomWindows.ts, shaders/windowLight.ts): every house has some, each in an outer wall, clear of
 * its room's doorways and of all that is built there, and the light of each comes in over the floor of its own room.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DUNGEON_LOOKS } from '../src/data/dungeonLooks';
import { MOON_KEY, MOON_PANE } from '../src/data/moonlight';
import { DUNGEON } from '../src/data/tuning';
import { moonIn } from '../src/render/moonIn';
import { pourOf } from '../src/render/roomWindows';
import { dungeonPieces } from '../src/render/siteMeshes';
import { layBeam, pourWay, type LightSpot } from '../src/render/worldLights';
import { worldLayout } from '../src/world/placements';

const HOUSES = Object.entries(DUNGEON_LOOKS).filter(([, l]) => l.windows).map(([id]) => id);

/** A house's windows with the moon in them, and the rooms they are in. */
function windowsOf(id: string) {
  const d = worldLayout().dungeons.find((q) => q.layout.def.id === id)!;
  const spots: LightSpot[] = [];
  for (const _ of dungeonPieces({ ...d, decor: [] }, spots)) void _;
  return { d: d.layout, panes: spots.filter((s) => s.pour).map((s) => ({ s, pour: s.pour!, r: d.layout.rooms.find((r) => Math.abs(s.x - r.x) <= r.half && Math.abs(s.z - r.z) <= r.half)! })) };
}

describe('the windows of the houses one goes into', () => {
  it.each(HOUSES)('%s: the moon comes in, by windows in its outer walls, clear of its doorways', (id) => {
    const { d, panes } = windowsOf(id);
    expect(new Set(panes.map((p) => p.r?.def.id)).size, `${id}: rooms with the moon in them`).toBeGreaterThanOrEqual(2);
    for (const { s, pour, r } of panes) {
      const where = `${id}/${r?.def.id} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`;
      expect(r, where).toBeDefined();
      expect(Math.hypot(...pour.in), where).toBeCloseTo(1, 6);
      const [nx, nz] = pour.in;
      const out = r.half + 1.5 + ((s.x - r.x) * nx + (s.z - r.z) * nz); // (past the room's own square: a passage's walls stand well within it)
      const [behind, before] = [{ x: s.x - nx * out, z: s.z - nz * out }, { x: s.x + nx * 1.5, z: s.z + nz * 1.5 }];
      const holds = (p: { x: number; z: number }) => d.rooms.find((q) => Math.abs(p.x - q.x) < q.half && Math.abs(p.z - q.z) < q.half);
      expect(holds(before), `${where}: looks into its room`).toBe(r);
      if (id !== 'library') expect(holds(behind), `${where}: a room behind it`).toBeUndefined(); // (the reading room's own, on its way on, were there before: render/lore/wakingALibrary.ts)
      for (const o of [...d.doors, ...d.windows].filter((q) => q.a === r || q.b === r)) {
        const [dx, dz] = [o.x - s.x, o.z - s.z];
        if (Math.abs(dx * nx + dz * nz) > 1.2) continue; // (in another wall)
        expect(Math.abs(-dx * nz + dz * nx), `${where}: a doorway`).toBeGreaterThan(pour.half[0] + DUNGEON.door / 2);
      }
      const foot = s.y - pour.half[1] - r.level;
      expect(foot, `${where}: its sill`).toBeGreaterThan(0.6);
      expect(s.mendsSanity ?? false).toBe(false);
    }
  }, 30_000);

  it('stand before no picture, shelf or clock, and nothing is laid before them after', () => {
    const { d, panes } = windowsOf('waite_house');
    const spots: LightSpot[] = [];
    const site = worldLayout().dungeons.find((q) => q.layout === d)!;
    const gen = dungeonPieces({ ...site, decor: [] }, spots);
    let r = gen.next();
    while (!r.done) r = gen.next();
    const before = [...r.value].filter(([k]) => !k.startsWith('faint') && !k.startsWith('shine')).flatMap(([, g]) => g);
    const ray = new THREE.Raycaster();
    const seen = new THREE.Vector3();
    for (const { s, pour: { in: [nx, nz], half } } of panes) for (const [e, f] of [[0.5, 0.45], [-0.5, 0.45], [0.5, -0.45], [-0.5, -0.45]] as const) { // a point of each quarter of the panes, looked at from two metres off
      const to = new THREE.Vector3(s.x - nz * e * half[0], s.y + f * half[1], s.z + nx * e * half[0]);
      seen.set(to.x + nx * 1.6, to.y, to.z + nz * 1.6);
      ray.set(seen, to.clone().sub(seen).normalize());
      ray.far = 1.6;
      const near = before.filter((g) => {
        g.boundingSphere ?? g.computeBoundingSphere();
        return ray.ray.intersectsSphere(g.boundingSphere!);
      });
      expect(ray.intersectObjects(near.map((g) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))).length, `at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`).toBe(0);
    }
  }, 60_000);
});

describe('how the moon comes in at a window', () => {
  const { azimuth } = MOON_KEY.room;
  const goes = [-Math.sin(azimuth), -Math.cos(azimuth)] as const;

  it('comes whole where the moon stands before it, and as the sky\'s share where it does not', () => {
    const [facing, away] = [pourOf(goes, [0.6, 1], false), pourOf([-goes[0], -goes[1]], [0.6, 1], false)];
    expect(facing.share).toBeCloseTo(1, 6);
    expect(facing.aside).toBeCloseTo(0, 6);
    expect(away.share).toBeCloseTo(MOON_PANE.away, 6);
  });

  it('goes over the floor the way the moon goes, and never flatter along the wall than its most', () => {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const pour = pourOf([Math.sin(a), Math.cos(a)], [0.6, 1], false);
      expect(Math.abs(pour.aside)).toBeLessThanOrEqual(MOON_PANE.aside + 1e-9);
      const way = pourWay(pour);
      expect(Math.hypot(way.x, way.y, way.z)).toBeCloseTo(1, 6);
      expect(way.y).toBeLessThan(0);
      expect(way.x * Math.sin(a) + way.z * Math.cos(a), 'into the room').toBeGreaterThan(0.5);
      if (Math.abs(pour.aside) > 0.02) expect((way.x * goes[0] + way.z * goes[1]) * 1, 'no more against the moon than its wall is').toBeGreaterThanOrEqual(Math.sin(a) * goes[0] * 0.76 + Math.cos(a) * goes[1] * 0.76 - 0.2);
    }
  });

  it('is told to the shader as what no other light is: its size under -1.5, its boards under -11, its round head under 0', () => {
    const at = (round: boolean, slats: boolean) => layBeam({ x: 0, y: 2, z: 0, kind: 'moon', pour: pourOf(goes, [0.7, 1.2], round, slats) }, new THREE.Vector4());
    expect(at(false, false).toArray().map((v) => +v.toFixed(4))).toEqual([0, MOON_PANE.falls, 0.7, -3.2]);
    expect(at(true, false).z).toBeCloseTo(-0.7, 6);
    expect(at(false, true).w).toBeCloseTo(-13.2, 6);
  });

  it('breathes with the clouds, is shut out by a storm, and thrown in by its lightning', () => {
    const clear = Array.from({ length: 400 }, (_, k) => moonIn(k * 0.25, 0, 0));
    expect(Math.min(...clear)).toBeGreaterThanOrEqual(MOON_PANE.cloud[0] - 1e-9);
    expect(Math.max(...clear)).toBeLessThanOrEqual(1 + 1e-9);
    expect(Math.max(...clear) - Math.min(...clear)).toBeGreaterThan(0.2);
    for (let k = 1; k < clear.length; k++) expect(Math.abs(clear[k]! - clear[k - 1]!), 'no blink').toBeLessThan(0.05);
    expect(moonIn(3, 1, 0)).toBeLessThan(0.35 * moonIn(3, 0, 0));
    expect(moonIn(3, 1, 1)).toBeGreaterThan(2.5);
  });
});
