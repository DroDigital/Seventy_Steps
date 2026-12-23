/**
 * The lamps the dungeons' rooms are lit by (2026-12-23; render/lampForms.ts): lanterns, pendants, gasoliers and chandeliers were solid lumps of light with no flame, and
 * lit nothing. Each is its metal, clear glass and a flame on a wick, hung in one call with the light it gives, and what swings carries its flame.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { burnsAt, footOf } from '../src/render/fireSeat';
import { LAMP_FORMS, type Lamp } from '../src/render/lampForms';
import { movedPoint } from '../src/render/motion';
import { dungeonPieces } from '../src/render/siteMeshes';
import type { LightSpot } from '../src/render/worldLights';
import { worldLayout } from '../src/world/placements';

const forms = Object.entries(LAMP_FORMS).map(([id, make]) => [id, make()] as const);
const meshOf = (geos: readonly THREE.BufferGeometry[]): THREE.Mesh[] => geos.map((g) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
/** From how many of sixteen sides the point is seen past `geos`. */
function seen(geos: readonly THREE.BufferGeometry[], [x, y, z]: readonly [number, number, number]): number {
  const ray = new THREE.Raycaster();
  return [...Array(16).keys()].filter((k) => {
    const a = (k / 16) * Math.PI * 2 + 0.07;
    ray.set(new THREE.Vector3(x, y, z), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
    ray.far = 1;
    return !ray.intersectObjects(meshOf(geos)).length;
  }).length;
}

describe('a lamp', () => {
  it('a censer: its coals lie at its rim, seen between the ribs of its lid, and on its bowl', () => {
    const l = LAMP_FORMS.censer!();
    const [x, y, z] = l.wicks[0]!;
    expect(l.flame).toBe(0);
    expect(seen(l.metal, [x, y + 0.03, z])).toBeGreaterThanOrEqual(8);
    expect(new THREE.Raycaster(new THREE.Vector3(x + 0.03, y, z + 0.01), new THREE.Vector3(0, -1, 0), 0, 0.2).intersectObjects(meshOf(l.metal)).length).toBeGreaterThan(0);
  });

  it.each(forms.filter(([, l]) => !l.coals))('%s: its flame stands on its wick, within clear glass, seen from nearly every side', (_id, l: Lamp) => {
    const tall = 0.22 * l.flame;
    for (const [x, y, z] of l.wicks) {
      expect(seen(l.metal, [x, y + 0.45 * tall, z])).toBeGreaterThanOrEqual(11); // (a bar here and there is before it)
      const down = new THREE.Raycaster(new THREE.Vector3(x + 0.002, y + 0.02, z + 0.001), new THREE.Vector3(0, -1, 0), 0, 0.05);
      expect(down.intersectObjects(meshOf([...l.metal, ...l.wax])).length, 'something under its foot').toBeGreaterThan(0);
      if (l.glass.length) expect(seen(l.glass, [x, y + 0.45 * tall, z]), 'within its glass').toBe(0);
      const up = new THREE.Raycaster(new THREE.Vector3(x, y + 0.02, z), new THREE.Vector3(0, 1, 0), 0, tall - 0.02);
      expect(up.intersectObjects(meshOf([...l.metal, ...l.glass])).length, 'nothing across it').toBe(0);
    }
  });

  it('is built of numbers, tinted, each part with its normals', () => {
    for (const [id, l] of forms) for (const g of [...l.metal, ...l.glass, ...l.wax]) {
      expect(g.getAttribute('color'), id).toBeDefined();
      expect(g.getAttribute('normal'), id).toBeDefined();
      expect(Array.from(g.getAttribute('position').array).every(Number.isFinite), id).toBe(true);
    }
  });
});

describe('the lamps of the rooms', () => {
  const lampsOf = (id: string): { lamps: LightSpot[]; groups: Map<string, THREE.BufferGeometry[]> } => {
    const d = worldLayout().dungeons.find((q) => q.layout.def.id === id)!;
    const spots: LightSpot[] = [];
    const gen = dungeonPieces({ ...d, decor: [] }, spots);
    let r = gen.next();
    while (!r.done) r = gen.next();
    return { lamps: spots.filter((s) => s.kind === 'lamp'), groups: r.value as Map<string, THREE.BufferGeometry[]> };
  };

  it.each([['munoz_rooms', 3], ['akeley', 2], ['old_man_house', 5], ['red_hook_vaults', 4], ['waite_house', 2], ['whateley_farm', 1], ['hound_churchyard', 2], ['shunned_cellar', 1], ['outsider_crypt', 3], ['alchemist_cellars', 2]] as const)(
    '%s: every one burns on a wick, and mends no mind', (id, least) => {
      const { lamps } = lampsOf(id);
      expect(lamps.length).toBeGreaterThanOrEqual(least);
      for (const s of lamps) {
        if (!s.bed) expect(burnsAt(s), `${id}: a lamp with no flame`).toBe('wick'); // (a censer's is coals)
        expect(s.mendsSanity, id).toBe(false); // (they were no lights: what mends the mind in a dungeon is as it was)
      }
    }, 30_000);

  it.each([['whateley_farm', 'kitchen', 'fire'], ['whateley_farm', 'upstairs', 'fire'], ['old_man_house', 'kitchen', 'fire'], ['rue_dauseil', 'garret', 'lamp']] as const)('%s: what is laid to burn in its %s burns, and mends no mind', (id, room, kind) => {
    const d = worldLayout().dungeons.find((q) => q.layout.def.id === id)!;
    const r = d.layout.rooms.find((q) => q.def.id === room)!;
    expect(r, `${id} has a ${room}`).toBeDefined();
    const spots: LightSpot[] = [];
    for (const _ of dungeonPieces({ ...d, decor: [] }, spots)) void _;
    const here = spots.filter((s) => s.kind === kind && Math.abs(s.x - r.x) <= r.half && Math.abs(s.z - r.z) <= r.half);
    expect(here.length).toBeGreaterThan(0);
    for (const s of here) {
      expect(burnsAt(s)).not.toBe(null);
      expect(s.mendsSanity).toBe(false);
    }
  }, 30_000);

  it('go as their lamps swing: the wick stays in its glass', () => {
    const { lamps, groups } = lampsOf('old_man_house');
    const glass = [...groups].filter(([k]) => k.startsWith('glassware') && k.endsWith('~')).flatMap(([, g]) => g);
    expect(glass.length).toBeGreaterThan(0);
    for (const s of lamps) {
      expect(s.swings).toBeDefined();
      let near = Infinity;
      for (const g of glass) {
        const [p, pv, ax, mv] = ['position', 'aPivot', 'aAxis', 'aMove'].map((n) => g.getAttribute(n)!);
        for (let i = 0; i < p!.count; i += 3) {
          if (Math.hypot(p!.getX(i) - s.x, p!.getY(i) - s.y, p!.getZ(i) - s.z) > 0.4) continue;
          const m = { pivot: [pv!.getX(i), pv!.getY(i), pv!.getZ(i)] as const, axis: [ax!.getX(i), ax!.getY(i), ax!.getZ(i)] as const, swing: mv!.getY(i), rate: mv!.getZ(i), phase: mv!.getW(i) };
          const [a, b] = [movedPoint([p!.getX(i), p!.getY(i), p!.getZ(i)], m, 7.3), movedPoint([s.x, footOf(s), s.z], s.swings!, 7.3)];
          const apart = Math.hypot(a[0] - b[0], a[2] - b[2]);
          near = Math.min(near, Math.abs(apart - Math.hypot(p!.getX(i) - s.x, p!.getZ(i) - s.z)));
        }
      }
      expect(near).toBeLessThan(0.02);
    }
  }, 30_000);
});
