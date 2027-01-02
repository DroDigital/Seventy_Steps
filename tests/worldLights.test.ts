import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { LAMP_SHADOWS, LIGHTS, SANITY } from '../src/data/tuning';
import { housePieces } from '../src/render/houseMesh';
import { propJob } from '../src/render/propMeshes';
import { setPieces } from '../src/render/setShapes';
import { LAMP_SLOTS } from '../src/render/shaders/world';
import { dungeonJob } from '../src/render/siteMeshes';
import { createWorldLights, type LightSpot } from '../src/render/worldLights';
import { worldUniforms } from '../src/render/worldMaterial';
import { DUNGEON_LOOKS } from '../src/data/dungeonLooks';
import { BARROWS } from '../src/data/dungeonShells';
import { worldLayout } from '../src/world/placements';
import type { CollisionWorld } from '../src/world/colliders';
import type { Prop } from '../src/world/props';

const eye = new THREE.Vector3();
const lamps = worldUniforms.uLamps.value;
const lit = (): number => lamps.filter((l) => l.w > 0).length;
const glow = (i: number): number => worldUniforms.uLampColors.value[i].length();
const halos = (l: ReturnType<typeof createWorldLights>): number => (l.halos.geometry as THREE.InstancedBufferGeometry).instanceCount;
const row = (n: number, kind: LightSpot['kind'], step = 2): LightSpot[] => Array.from({ length: n }, (_, i) => ({ x: step * (i + 1), y: 0, z: 0, kind }));
const centre = (g: THREE.BufferGeometry): THREE.Vector3 => (g.computeBoundingBox(), g.boundingBox!.getCenter(new THREE.Vector3()));
const finish = (job: Generator<void, void>): void => {
  while (!job.next().done);
};

describe('how well lit the ground is, for the mind to mend by (round 22)', () => {
  it('is whole at the foot of a lamp, falls away with distance, and counts a fire, a torch and a window less or more', () => {
    const lights = createWorldLights();
    const spot = (kind: LightSpot['kind'], x = 0): LightSpot => ({ x, y: 3.5, z: 0, kind });
    lights.add(1, [spot('lamp')]);
    expect(lights.lightAt(0, 0, 0, 0)).toBeCloseTo(SANITY.mend.light.lamp, 1);
    let last = 2;
    for (const d of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const lit = lights.lightAt(d, 0, 0, 0);
      expect(lit).toBeLessThanOrEqual(last);
      last = lit;
    }
    expect(lights.lightAt(LIGHTS.kinds.lamp.range * SANITY.mend.reach + 0.5, 0, 0, 0)).toBe(0);
    for (const kind of ['fire', 'torch', 'window'] as const) {
      const one = createWorldLights();
      one.add(1, [spot(kind)]);
      expect(one.lightAt(0, 0, 0, 0), kind).toBeCloseTo(SANITY.mend.light[kind], 1);
    }
    expect(SANITY.mend.light.window).toBeLessThan(SANITY.mend.light.lamp);
  });

  it("does not count an Elder Sign's glow, and lights add up but never past whole", () => {
    const lights = createWorldLights();
    lights.add(1, [{ x: 0, y: 1, z: 0, kind: 'sigil' }]);
    expect(lights.lightAt(0, 0, 0, 0)).toBe(0);
    lights.add(2, row(6, 'lamp', 0.5));
    expect(lights.lightAt(1, 0, 0, 0)).toBe(1);
    lights.remove(2);
    expect(lights.lightAt(0.5, 0, 0, 0)).toBe(0); // a chunk's lights go with it
  });

  it('uses decorative lights in the renderer without adding sanity recovery', () => {
    const lights = createWorldLights();
    lights.add(1, [{ x: 2, y: 3.6, z: 0, kind: 'fire', mendsSanity: false }]);
    lights.update(eye, 0, null);
    expect(glow(0)).toBeGreaterThan(0);
    expect(lights.lightAt(2, 0, 0, 0)).toBe(0);
  });

  it('follows a window as it is put out', () => {
    const lights = createWorldLights();
    lights.add(1, [{ x: 0, y: 1.5, z: 0, kind: 'window', pane: 0.13 }]);
    const seen = new Set<number>();
    for (let t = 0; t < 400; t += 3) seen.add(Math.round(lights.lightAt(0, 0, 0, t) * 100));
    expect(seen.size).toBeGreaterThan(1); // it is not always lit
  });
});

describe("the world's lights (render/worldLights.ts)", () => {
  it('keeps a room lit when an orbiting camera loses sight of a flame behind a pillar, while hiding its halo', () => {
    const pillar: CollisionWorld = { colliders: [{ kind: 'box', min: { x: 0.5, y: -5, z: 1 }, max: { x: 1.5, y: 8, z: 3 } }], off: new Set(), ground: () => -100, contain: () => undefined };
    const lights = createWorldLights(() => pillar);
    const reference = createWorldLights(() => pillar);
    const torch: LightSpot = { x: 3, y: 2, z: 0, kind: 'torch' };
    lights.add(1, [torch]);
    reference.add(1, [torch]);
    const at = { x: 0, y: 1.25, z: 0 };
    const clearEye = new THREE.Vector3(0, 1.7, -4);
    const blockedEye = new THREE.Vector3(0, 1.7, 4);
    for (let frame = 0; frame <= 120; frame++) {
      const time = frame / 60;
      reference.update(clearEye, time, null, at);
      const expected = { position: lamps[0].toArray(), color: worldUniforms.uLampColors.value[0].toArray(), key: reference.casters[0]?.key };
      lights.update(frame <= 60 ? clearEye : blockedEye, time, null, at);
      expect(lamps[0].toArray()).toEqual(expected.position);
      expect(worldUniforms.uLampColors.value[0].toArray()).toEqual(expected.color);
      expect(lights.casters[0]?.key).toBe(expected.key);
    }
    expect(glow(0)).toBeGreaterThan(0.5);
    expect(halos(reference)).toBe(1);
    expect(halos(lights)).toBe(0);
  });

  it('chooses the same lamps and shadow casters throughout a camera orbit around a stationary investigator', () => {
    const lights = createWorldLights();
    lights.add(1, row(20, 'lamp'));
    lights.update(eye, 0, null, eye);
    const initial = lamps.map((l, i) => [l.toArray(), worldUniforms.uLampColors.value[i].toArray()]);
    const casters = [...lights.casters];
    for (const x of [-5, 5]) {
      lights.update(new THREE.Vector3(x, 2, 4), 0, null, eye);
      expect(lamps.map((l, i) => [l.toArray(), worldUniforms.uLampColors.value[i].toArray()])).toEqual(initial);
      expect(lights.casters).toEqual(casters);
    }
  });

  it("what casts a shadow burns higher under a room's roof, eased in at the door, and nothing else does (2026-12-28)", () => {
    const at = (kind: 'lamp' | 'window', slight?: true): number[] => {
      const lights = createWorldLights();
      lights.add(1, [{ ...row(1, kind)[0], ...(slight && { slight }) }]);
      const given = [glow(0)];
      for (const [time, room] of [[1, false], [1 + 1 / 60, true], [30, true], [60, true], [60 + 1 / 60, false], [90, false]] as const) {
        lights.update(eye, time, null, eye, 0, room);
        given.push(glow(0));
      }
      return given.slice(1);
    };
    const flicker = LIGHTS.kinds.lamp.flicker;
    LIGHTS.kinds.lamp.flicker = 0; // (its own waver is another matter)
    const [out, first, , within, leaving, again] = at('lamp');
    const [slight, window] = [at('lamp', true), at('window')];
    LIGHTS.kinds.lamp.flicker = flicker;
    expect(LAMP_SHADOWS.rooms).toBeGreaterThan(1);
    expect(within / out).toBeCloseTo(LAMP_SHADOWS.rooms, 5);
    expect(first / out).toBeGreaterThan(1);
    expect(first / out).toBeLessThan(1 + (LAMP_SHADOWS.rooms - 1) * 0.1); // (no step in the light as the door is passed)
    expect(leaving / within).toBeGreaterThan(0.98);
    expect(again).toBeCloseTo(out, 5);
    for (const given of [slight, window]) for (const g of given) expect(g).toBeCloseTo(given[0], 5);
  });

  it('the nearest spots light the world, the last of them fading out as the next comes into line', () => {
    const lights = createWorldLights();
    lights.add(1, row(20, 'window'));
    lights.update(eye, 0, null);
    expect(lamps.map((l) => l.x)).toEqual(row(LAMP_SLOTS, 'window').map((s) => s.x)); // nearest first
    const k = LIGHTS.kinds.window;
    expect(lamps[0].w).toBe(k.range);
    expect(glow(0)).toBeCloseTo(new THREE.Vector3(...k.color).length() * k.strength); // whole up close...
    expect(glow(LAMP_SLOTS - 1)).toBeGreaterThan(0);
    expect(glow(LAMP_SLOTS - 1)).toBeLessThan(glow(0) * 0.25); // ...the last nearly out, as the thirteenth would stand at nothing
    for (let i = 1; i < LAMP_SLOTS; i++) expect(glow(i)).toBeLessThanOrEqual(glow(i - 1) + 1e-9);
  });

  // 2026-12-25, the review: a monument's moon was chosen by its true distance and faded by a longer one, so that it went out at its whole strength as a thirteenth nearer light came into line, and came on so at 120 m.
  it('a wide light comes and goes by degrees, however far it is lit from and however many lamps are nearer', () => {
    const moon: LightSpot = { x: 0, y: 6, z: 0, kind: 'moon', wide: 3.6 };
    const all = LIGHTS.kinds.moon.strength * new THREE.Vector3(...LIGHTS.kinds.moon.color).length();
    for (const lampsBy of [0, 40]) {
      const lights = createWorldLights();
      lights.add(1, [moon, ...Array.from({ length: lampsBy }, (_, i): LightSpot => ({ x: -4 + (i % 5) * 2, y: 3, z: 2 + i * 0.9, kind: 'lamp' }))]);
      let last = 0, most = 0, brightest = 0, time = 0;
      for (let z = 170; z >= 0; z -= 0.2) {
        const at = { x: 0, y: 1.25, z };
        lights.update(new THREE.Vector3(0, 1.25, z), (time += 0.05), null, at); // (four metres a second)
        const slot = lamps.findIndex((l) => l.w > 0 && l.x === moon.x && l.y === moon.y && l.z === moon.z);
        const now = slot < 0 ? 0 : glow(slot);
        most = Math.max(most, Math.abs(now - last));
        brightest = Math.max(brightest, now);
        last = now;
      }
      expect(brightest, `${lampsBy} lamps by it`).toBeCloseTo(all);
      expect(most / all, `${lampsBy} lamps by it: the most it changes in a hand's breadth`).toBeLessThan(0.1);
      expect(last / all, `${lampsBy} lamps by it: from under it`).toBeGreaterThan(0.9);
    }
  });

  it('lights beyond reach stay dark but still glow; a chunk’s lights go with it; the lantern wears a halo', () => {
    const lights = createWorldLights();
    lights.add(1, [{ x: 5, y: 0, z: 0, kind: 'lamp' }, { x: 0, y: 0, z: LIGHTS.reach + 1, kind: 'lamp' }]);
    lights.add(2, row(3, 'fire', 10));
    lights.add(3, []);
    lights.update(eye, 0, null);
    expect(lit()).toBe(4);
    expect(halos(lights)).toBe(5);
    lights.update(eye, 0, new THREE.Vector3(0, 1, 0));
    expect(halos(lights)).toBe(6);
    lights.remove(2);
    lights.update(eye, 0, null);
    expect(lit()).toBe(1);
    expect(halos(lights)).toBe(2);
    lights.add(4, [{ x: 0, y: 0, z: LIGHTS.haloReach + 1, kind: 'fire' }]);
    lights.update(eye, 0, null);
    expect(halos(lights)).toBe(2); // too far to see
  });

  it('flames waver; windows and lamps burn steady', () => {
    const lights = createWorldLights();
    lights.add(1, [{ x: 2, y: 0, z: 0, kind: 'window' }, { x: 0, y: 0, z: 3, kind: 'fire' }, { x: 0, y: 0, z: -4, kind: 'lamp' }]);
    const seen = [0, 1, 2].map(() => [] as number[]);
    for (let t = 0; t < 3; t += 0.1) {
      lights.update(eye, t, null);
      seen.forEach((s, i) => s.push(glow(i)));
    }
    const spread = (s: number[]): number => Math.max(...s) / Math.min(...s);
    const flicker = (kind: LightSpot['kind']): number => (1 + LIGHTS.kinds[kind].flicker) / (1 - LIGHTS.kinds[kind].flicker);
    expect(spread(seen[0])).toBe(1);
    expect(spread(seen[1])).toBeGreaterThan(1.1);
    expect(spread(seen[1])).toBeLessThanOrEqual(flicker('fire'));
    expect(spread(seen[2])).toBeLessThanOrEqual(flicker('lamp'));
  });

  it('puts out a window\'s light and halo together with its pane, then lights both again', () => {
    const lights = createWorldLights();
    lights.add(1, [{ x: 0, y: 2, z: 2.52, glass: { x: 0, y: 2, z: 2 }, kind: 'window', pane: 0.13 }]);
    const at = new THREE.Vector3(0, 1.7, 4);
    lights.update(at, 0, null);
    expect(glow(0)).toBeGreaterThan(0.5);
    expect(halos(lights)).toBe(1);
    lights.update(at, 25, null); // this pane is put out for a spell
    expect(glow(0)).toBe(0);
    expect(halos(lights)).toBe(0);
    lights.update(at, 60, null);
    expect(glow(0)).toBeGreaterThan(0.5);
    expect(halos(lights)).toBe(1);
  });

  it('clears a window\'s outward plane when a street lamp takes its shader slot', () => {
    const lights = createWorldLights();
    lights.add(1, [{ x: 0, y: 2, z: 2.52, glass: { x: 0, y: 2, z: 2 }, kind: 'window' }]);
    lights.update(eye, 0, null);
    expect(worldUniforms.uLampPlane.value[0].toArray()).toEqual([0, 0, 1, -2]);
    lights.remove(1);
    lights.add(2, [{ x: 0, y: 2, z: 2.52, kind: 'lamp' }]);
    lights.update(eye, 1, null);
    expect(worldUniforms.uLampPlane.value[0].toArray()).toEqual([0, 0, 0, 0]);
    expect(glow(0)).toBeGreaterThan(0.5);
  });
});

describe('what reports a light', () => {
  it('a street lamp shines from its glass, a fire pit above its embers, a lit window half a metre out in front of it', () => {
    const house = (seed: number): Prop => ({ kind: 'house', x: 20, y: 0.5, z: 18, w: 4, d: 3.5, h: 6, yaw: 1.1, seed });
    const home = house([...Array(50).keys()].find((s) => housePieces(house(s), [1, 1, 1], REGIONS[0].id).filter((p) => p.light).length >= 2)!); // in the region's look, as propJob builds it (round 111)
    const lamp: Prop = { kind: 'lamp', x: 10, y: 2, z: -5, w: 0.1, d: 0, h: 3.2, yaw: 0.7, seed: 1 };
    const pit: Prop = { kind: 'firepit', x: -4, y: 1, z: 3, w: 0.8, d: 0, h: 0.5, yaw: 0.3, seed: 2 };
    let spots: LightSpot[] = [];
    finish(propJob([lamp, pit, home], REGIONS[0], (_, l) => (spots = l)));
    const where = (s: LightSpot): number[] => [s.x, s.y, s.z].map((v) => Math.round(v * 1000) / 1000);
    expect(spots[0].kind).toBe('lamp');
    expect(where(spots[0])).toEqual([10, 5.3, -5]); // the glass, 0.25 m above the post's 3.2 on ground sunk 0.15
    expect(spots[1].kind).toBe('fire');
    expect(where(spots[1])).toEqual([-4, 1.45, 3]);
    const windows = spots.slice(2);
    const glass = housePieces(home, [1, 1, 1], REGIONS[0].id)
      .filter((p) => p.light === 'window')
      .map((p) => centre(p.geo.rotateY(home.yaw).translate(home.x, home.y - 0.15, home.z)));
    expect(windows.length).toBe(glass.length);
    windows.forEach((s, i) => {
      const g = glass[i];
      expect(s.kind).toBe('window');
      const off = Math.hypot(s.x - g.x, s.y - g.y, s.z - g.z); // turned with the house, as its glass was: 0.52 m out from the wall's face, and the glass is set back in the wall by its reveal now (2026-12-12: render/houseDetail.ts `glassDepth`)
      expect(off).toBeGreaterThan(0.52 - 1e-4);
      expect(off).toBeLessThan(0.52 + 0.3);
      expect(Math.hypot(s.x - home.x, s.z - home.z)).toBeGreaterThan(Math.hypot(g.x - home.x, g.z - home.z)); // outside, not in the wall
    });
  });

  // (2026-12-23: each dungeon a case of its own. All in one, every dungeon built whole and twice under the one limit, it was raised from 20 s to 60 and then took CI 65.)
  let total = 0;
  it.each(worldLayout().dungeons.map((d) => [d.layout.def.id, d] as const))("a legacy dungeon's every sconce flame is a torch, its braziers fires: %s", (id, d) => {
    const lightsOf = (p: Prop): number => (p.kind === 'firepit' ? 1 : p.kind === 'set' ? setPieces(p, [0.5, 0.5, 0.5]).filter((x) => !!x.light).length : 0);
    let spots: LightSpot[] = [];
    finish(dungeonJob({ ...d, decor: d.decor.filter((p) => !lightsOf(p)) }, (_, l) => (spots = l))); // the walls, and the set's pieces that give no light (2026-11-27: no torch hangs by a case of books, and a brazier steps clear of one)
    const [torches, fires] = [spots.filter((s) => s.kind === 'torch').length, spots.filter((s) => s.kind === 'fire').length]; // wall torches, and braziers standing in the halls (round 30)
    const lamps = spots.filter((s) => s.kind === 'lamp'); // (2026-12-23: a room's own lanterns and candles, that lit nothing before: tests/roomLamps.test.ts)
    const panes = spots.filter((s) => s.kind === 'moon'); // (2026-12-31: the moon at a house's windows, render/roomWindows.ts: no flame, and no comfort)
    expect(panes.every((s) => !!s.pour), id).toBe(true);
    expect(panes.length > 0, id).toBe(!!DUNGEON_LOOKS[id]?.windows || id === 'starry_wisdom'); // (the church has its own: lore/roomsStarryWisdom.ts)
    expect(torches + fires + lamps.length + panes.length, id).toBe(spots.length);
    expect(lamps.filter((s) => s.mendsSanity !== false).length, id).toBe(BARROWS[id]?.lamp ? 1 : 0); // (but the lantern beside a barrow's way in, which hangs in the open: render/hillWorks.ts)
    total += torches;
    let dressed: LightSpot[] = [];
    finish(dungeonJob(d, (_, l) => (dressed = l)));
    expect(dressed.length - spots.length, id).toBe(d.decor.reduce((n, p) => n + lightsOf(p), 0)); // and the boss room's braziers (round 13) and the lit pieces of its set (round 62: a hall's candles and lamps; round 122: the Cavern of Flame's rift, a fire and its three tongues)
  }, 30_000);

  it('and there are torches in them', () => {
    expect(total).toBeGreaterThan(10);
  });
});
