/**
 * The lamps the dungeons' rooms are lit by (2026-12-23; render/lampForms.ts): lanterns, pendants, gasoliers and chandeliers were solid lumps of light with no flame, and
 * lit nothing. Each is its metal, clear glass and a flame on a wick, hung in one call with the light it gives, and what swings carries its flame.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { burnsAt, footOf, heartOf } from '../src/render/fireSeat';
import { LAMP_FORMS, lampLight, unlit, type Lamp } from '../src/render/lampForms';
import { SHAPES } from '../src/render/lore/lairsAHound';
import { movedPoint } from '../src/render/motion';
import { propJob } from '../src/render/propMeshes';
import { dungeonPieces } from '../src/render/siteMeshes';
import type { LightSpot } from '../src/render/worldLights';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';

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
      expect(seen([...l.metal, ...(l.lit ?? [])], [x, y + 0.45 * tall, z])).toBeGreaterThanOrEqual(11); // (a bar here and there is before it; coloured glass would hide it)
      const down = new THREE.Raycaster(new THREE.Vector3(x + 0.002, y + 0.02, z + 0.001), new THREE.Vector3(0, -1, 0), 0, 0.05);
      expect(down.intersectObjects(meshOf([...l.metal, ...l.wax])).length, 'something under its foot').toBeGreaterThan(0);
      if (l.glass.length) expect(seen(l.glass, [x, y + 0.45 * tall, z]), 'within its glass').toBe(0);
      const up = new THREE.Raycaster(new THREE.Vector3(x, y + 0.02, z), new THREE.Vector3(0, 1, 0), 0, tall - 0.02);
      expect(up.intersectObjects(meshOf([...l.metal, ...l.glass, ...(l.lit ?? [])])).length, 'nothing across it').toBe(0);
    }
  });

  it.each(forms.filter(([, l]) => !l.coals))('%s: its glow hangs about its flames, wherever its light is cast from', (_id, l: Lamp) => { // (a gasolier's and a great lantern's light stands under them, and the glow hung there with it)
    const heart = heartOf(lampLight(l, ([x, y, z]) => ({ x, y, z }))).y;
    const feet = l.wicks.map(([, y]) => y);
    expect(heart).toBeGreaterThan(Math.min(...feet));
    expect(heart).toBeLessThan(Math.max(...feet) + 0.22 * l.flame);
  });

  it('gone out: it burns nowhere and shines nowhere', () => {
    for (const make of Object.values(LAMP_FORMS)) {
      const [lit, out] = [make(), unlit(make())];
      expect([out.wicks.length, out.lit?.length ?? 0]).toEqual([0, 0]);
      expect(out.metal.length).toBe(lit.metal.length + (lit.lit?.length ?? 0)); // (its coloured glass is still there)
    }
  });

  it('is built of numbers, tinted, each part with its normals', () => {
    for (const [id, l] of forms) for (const g of [...l.metal, ...l.glass, ...l.wax, ...(l.lit ?? [])]) {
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

  it.each([['munoz_rooms', 3], ['akeley', 2], ['old_man_house', 5], ['red_hook_vaults', 4], ['waite_house', 2], ['whateley_farm', 1], ['hound_churchyard', 2], ['shunned_cellar', 1], ['outsider_crypt', 3], ['alchemist_cellars', 2], ['library', 3], ['tsath', 8]] as const)(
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

  it("Tsath's burn blue, over its streets", () => { // (2026-12-23: seven balls of blue light on their chains, that lit nothing)
    const { lamps } = lampsOf('tsath');
    expect(new Set(lamps.map((s) => s.hue))).toEqual(new Set(['cold']));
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

describe("the museum's winged daemon", () => {
  it('vomits fire from its grin, orange and green, and nothing solid', () => { // (2026-12-23: a solid cone of orange hung from its mouth)
    const pieces = SHAPES.hnd_daemon!({ kind: 'set', x: 0, y: 0, z: 0, yaw: 0, w: 0.8, d: 0.95, h: 3.2, seed: 4, set: { id: 'hnd_daemon' } } as Prop, [1, 1, 1]);
    const fires = pieces.filter((p) => p.light && p.flame !== 0);
    expect(new Set(fires.map((p) => p.hue ?? 'warm'))).toEqual(new Set(['warm', 'sickly']));
    const stone = meshOf(pieces.filter((p) => p.geo && p.mat === 'rock').map((p) => p.geo!));
    const muzzle = Math.max(...stone.map((m) => new THREE.Box3().setFromObject(m).max.z));
    for (const p of pieces.filter((q) => q.geo && q.mat === 'glow')) expect(new THREE.Box3().setFromBufferAttribute(p.geo!.getAttribute('position') as THREE.BufferAttribute).max.z).toBeLessThan(muzzle);
    for (const f of fires) {
      expect(f.leans, 'out of its mouth, not up over its face').toBeDefined();
      expect(f.leans![2]).toBeGreaterThan(0.7);
      expect(Math.hypot(...f.leans!)).toBeCloseTo(1, 5);
      expect(f.wicks!.length).toBeGreaterThan(1);
      const [x, y, z] = f.at!;
      const heart = heartOf({ ...f, glass: undefined, x, y, z, kind: f.light! });
      expect(heart.y, 'its glow lies in the fire, not over its brow').toBeLessThan(2.35);
      expect(heart.z).toBeGreaterThan(Math.max(...f.wicks!.map((w) => w[2])));
    }
    expect(fires.filter((p) => p.light === 'lamp')).toHaveLength(1); // (one lamp to rest by, as it was)
  });

  it('is turned with what it is on: its flames go the way it faces', () => {
    const lights: LightSpot[] = [];
    const p = { kind: 'set', x: 5, y: 0, z: 5, yaw: Math.PI / 2, w: 0.8, d: 0.95, h: 3.2, seed: 4, built: true, set: { id: 'hnd_daemon' } } as Prop;
    for (const _ of propJob([p], REGIONS[0]!, (_m, l) => void lights.push(...l))) void _;
    const fires = lights.filter((l) => l.leans);
    expect(fires.length).toBeGreaterThan(1);
    for (const f of fires) expect(f.leans![0]).toBeGreaterThan(0.7); // (yaw 0 faces +z; a quarter turn, +x)
  });
});
