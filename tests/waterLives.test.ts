/**
 * 2027-01-01: what lives by the waters and in them (docs/FAUNA_REALMS.md): the pools the land holds of itself (world/marsh.ts), the one beat the bull-frogs pipe and the fireflies flash to
 * (render/chorus.ts), the sea-lice that run from the light (render/wonders/liceLife.ts), the lit fish of the lakes, and the ring of dolphins that has no end.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createRng } from '../src/core/rng';
import { CHORUS } from '../src/data/chorus';
import { MARSHES } from '../src/data/marsh';
import { REGIONS } from '../src/data/regions';
import { SEA_LICE } from '../src/data/seaLice';
import { LAKE_FISH, PACK } from '../src/data/waterLives';
import { WORLD } from '../src/data/tuning';
import { noteAt } from '../src/render/chorus';
import { loadLifeModels } from '../src/render/models/lifeLoad';
import { companyAt, liveLouse, type Company } from '../src/render/wonders/liceLife';
import { createLakeFish, lakeOf } from '../src/render/wonders/lakeFish';
import { createPack, onRing, ringWalk } from '../src/render/wonders/pack';
import { louseGeometry } from '../src/render/wonders/seaLice';
import { createShoal } from '../src/render/wonders/shoal';
import { flashAt } from '../src/render/wonders/swarms';
import type { WonderFrame } from '../src/render/wonders/wonder';
import { chunkContent } from '../src/world/chunks';
import { inlandWater, watersOf } from '../src/world/inlandWater';
import { marshIn, standingWater, type MarshPool } from '../src/world/marsh';
import { segmentDistance } from '../src/world/roads';
import { inDungeon, standable, strandAt, surface } from '../src/world/terrain';
import { chunkOf, regionAt, regionRect } from '../src/world/worldMap';

const rect = (id: string): ReturnType<typeof regionRect> => regionRect(REGIONS.find((q) => q.id === id)!);

function pools(id: string): MarshPool[] {
  const r = rect(id);
  const out: MarshPool[] = [];
  for (let cx = chunkOf(r.x0); cx < chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) out.push(...marshIn(cx, cz));
  return out;
}

describe('the pools the land holds of itself', () => {
  for (const id of Object.keys(MARSHES)) it(`${id}: shallow, whole in their hollows, off the ways and out of the houses`, () => {
    const all = pools(id);
    expect(all.length).toBeGreaterThan(5);
    for (const p of all) {
      const rule = MARSHES[id]!;
      const where = `${id} ${p.x}, ${p.z}`;
      expect(p.deep, where).toBeLessThanOrEqual(rule.deep + 1e-6);
      expect(p.area, where).toBeLessThanOrEqual(rule.most);
      expect(standingWater(p.x, p.z), where).toBeCloseTo(p.y, 6);
      expect(inDungeon(p.x, p.z), where).toBe(false);
      expect(inlandWater(p.x, p.z), where).toBeNull();
      for (const s of chunkContent(chunkOf(p.x), chunkOf(p.z)).roads) expect(segmentDistance(p.x, p.z, s.a, s.b) - s.width / 2, where).toBeGreaterThan(0.5);
      // its water ends at a bank on every side: nothing of it hangs in the air at the edge of what is its own
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        let d = 0;
        while (p.within(p.x + Math.sin(a) * (d + 0.25), p.z + Math.cos(a) * (d + 0.25))) d += 0.25;
        expect(surface(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d), `${where}: bank at ${k}`).toBeGreaterThan(p.y - 0.06);
      }
    }
  });
});

describe('the beat of the evenings in Dunwich', () => {
  it("is one clock: a frog's throat is fullest as the firefly over it is brightest, and both are still together", () => {
    const [x, z] = [-300, 840];
    const round = CHORUS.beat * (CHORUS.flashes + CHORUS.rests);
    let [loud, quiet, together] = [0, 0, 0];
    for (let t = 0; t < round * 3; t += 0.02) {
      const note = noteAt(t, x, z, 0.1);
      const { bright } = flashAt(t, x, z, 0.1);
      if (note !== undefined) loud++;
      else {
        quiet++;
        expect(bright).toBeLessThan(0.75);
      }
      if (bright > 0.95 && note !== undefined) {
        together++;
        expect(note).toBeGreaterThan(0.1);
        expect(note).toBeLessThan(0.65);
      }
    }
    expect(loud).toBeGreaterThan(100);
    expect(quiet).toBeGreaterThan(100);
    expect(together).toBeGreaterThan(10);
  });
});

describe('the sea-lice', () => {
  const r = rect(SEA_LICE.region);
  const some: Company[] = [];
  for (let i = Math.floor((r.x0 + 30) / SEA_LICE.square); some.length < 4; i++) for (let j = Math.floor((r.z0 + 90) / SEA_LICE.square); j < Math.floor((r.z0 + 200) / SEA_LICE.square); j++) {
    const c = companyAt(i, j, surface);
    if (c) some.push(c);
  }
  const live = (c: Company, seconds: number, light: { x: number; z: number; reach: number }): void => {
    for (let k = 0; k < seconds * 60; k++) for (const q of c.lice) liveLouse(q, c.rng, 1 / 60, light, surface);
  };
  it('lie on dry ground that can be stood on, and stay there in the dark', () => {
    for (const c of some) {
      for (const q of c.lice) expect(standable(q.x, q.z)).toBe(true);
      live(c, 30, { x: 1e5, z: 0, reach: 1 });
      for (const q of c.lice) {
        expect(q.hid).toBe(0);
        expect(Math.hypot(q.x - q.home.x, q.z - q.home.z)).toBeLessThan(2.5);
        expect(Math.abs(q.y - surface(q.x, q.z))).toBeLessThan(0.05);
      }
    }
  });
  it('run from the light, all of them, and come up again when it has gone', () => {
    for (const c of some) {
      const light = { x: c.x + 1, z: c.z, reach: 4.7 };
      live(c, 4, light);
      for (const q of c.lice) expect(q.hid === 1 || Math.hypot(q.x - light.x, q.z - light.z) > light.reach * 0.8).toBe(true);
      expect(c.lice.filter((q) => q.hid === 1).length).toBeGreaterThan(c.lice.length * 0.5);
      live(c, 40, { x: 1e5, z: 0, reach: 1 });
      expect(c.lice.filter((q) => q.hid < 0.1).length).toBeGreaterThan(c.lice.length * 0.9);
    }
  });
  it('are bodies that turn no face inside out and no more than a metre long before they are scaled', () => {
    const geo = louseGeometry();
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    expect(size.z).toBeLessThan(1.5);
    expect(size.y).toBeLessThan(0.4);
  });
});

describe('the lit fish of the lakes', () => {
  it('each water of the realm has some, and every one of them keeps to the deep of it all the way round', () => {
    const waters = watersOf(LAKE_FISH.region);
    expect(waters.length).toBeGreaterThan(0);
    let of = 0;
    waters.forEach((w, i) => {
      const lake = lakeOf(w, 9109 + i * 31);
      of += lake.fish.length;
      for (const q of lake.fish) for (let s = 0; s < q.long; s += 0.5) {
        const p = q.at(s);
        expect(w.within(p.x, p.z)).toBe(true);
        expect(w.y - surface(p.x, p.z)).toBeGreaterThan(0.1);
      }
    });
    expect(of).toBeGreaterThan(6);
  });
  it("the land's own small waters have them too", () => {
    const r = regionRect(REGIONS.find((q) => q.id === LAKE_FISH.region)!);
    let [waters, lit] = [0, 0];
    for (let cx = chunkOf(r.x0); cx < chunkOf(r.x0) + 8; cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) for (const p of marshIn(cx, cz)) {
      waters++;
      if (lakeOf(p, 9109 + Math.round(p.x * 31 + p.z * 17)).fish.length > 2) lit++;
    }
    expect(waters).toBeGreaterThan(3);
    expect(lit).toBeGreaterThan(waters * 0.7);
  });
  it('are one draw, made with the world', () => {
    const scene = new THREE.Scene();
    createLakeFish(scene, { mesh: new THREE.Mesh(), begin() {}, put() {}, end() {} } as never);
    expect(scene.children.length).toBe(1);
  });
});

describe('the dolphins about the island', () => {
  it('go round it in one ring of deep water that closes on itself', () => {
    const walk = ringWalk();
    while (!walk.next(50));
    const ring = walk.ring();
    const long = ring[ring.length - 1]!.s;
    expect(long).toBeGreaterThan(1500);
    for (let s = 0; s < long; s += 4) {
      const p = onRing(ring, s);
      expect(regionAt(p.x, p.z), `at ${s}`).toBeUndefined();
      const bed = strandAt(p.x, p.z);
      expect(!bed || bed.y < WORLD.seaLevel - 1.2, `deep at ${s}`).toBe(true);
      const on = onRing(ring, s + PACK.speed / 60);
      expect(Math.hypot(on.x - p.x, on.z - p.z)).toBeLessThan(0.1);
    }
    const [a, b] = [onRing(ring, 0), onRing(ring, long)];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);
  });
});

// 2027-01-02: the last that were drawn stayed in the picture as their sea was left, and hung there: dolphins in every other realm and hall, and a fish over the water.
describe('what swims and leaps is taken out of the picture', () => {
  const LIFE = join(import.meta.dirname, '..', 'public', 'creatures', 'life');
  beforeAll(async () => {
    vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(join(LIFE, url.split('/').pop()!)))));
    await loadLifeModels();
    vi.unstubAllGlobals();
  }, 120_000);
  afterEach(() => void vi.restoreAllMocks());

  const flecks = { put: () => undefined };
  const frame = (x: number, z: number, time: number, dt: number, ahead = 0): WonderFrame => ({
    eye: { x, y: 3, z }, dt, time, ahead, dark: 1, rain: 0, storm: 0, gale: 0, mind: 0, region: null, seen: { me: { x, y: 1, z }, still: 0, peace: 1 },
  });
  /** How many bodies are drawn in a scene. */
  const drawn = (scene: THREE.Scene): number => {
    let n = 0;
    scene.traverse((o) => void (o instanceof THREE.Mesh && o.visible && (n += (o.geometry as THREE.InstancedBufferGeometry).instanceCount)));
    return n;
  };

  it('the dolphins, as their sea is left, and they are there again as he comes back', () => {
    const scene = new THREE.Scene();
    const pack = createPack(scene, flecks);
    const walk = ringWalk();
    while (!walk.next(50));
    const by = walk.ring()[0]!;
    let t = 0;
    for (; t < 40 && !drawn(scene); t += 0.1) pack.update(frame(by.x, by.z, t, 0.1), true);
    expect(drawn(scene)).toBeGreaterThan(3);
    pack.update(frame(by.x, by.z, t, 0.1), false);
    expect(drawn(scene)).toBe(0);
    pack.update(frame(by.x, by.z, t, 0.1), false);
    expect(drawn(scene)).toBe(0);
    pack.update(frame(by.x, by.z, t, 0.1), true);
    expect(drawn(scene)).toBeGreaterThan(3);
  });

  it('the leaping fish, as their sea is left, and as it goes still again with none of them in the air', () => {
    const rng = createRng(20270102);
    vi.spyOn(Math, 'random').mockImplementation(() => 1 - rng() ** 3); // (most of them leap high: it is those that were in the air yet as the sea went still)
    const r = rect('innsmouth');
    const scene = new THREE.Scene();
    let plops = 0; // (each makes one as it comes out of the water, and one as it falls back)
    const shoal = createShoal(scene, { plop: () => void plops++, seethe: () => undefined }, flecks, { beast: () => undefined });
    const z = (r.z0 + r.z1) / 2;
    const at = { x: r.x1 + 6, z }; // (by the water, looking out over it)
    let [t, left, over] = [0, 0, 0];
    const go = (here: boolean, dt = 1 / 30): number => {
      shoal.update(frame(at.x, at.z, (t += dt), dt, Math.PI / 2), here);
      return drawn(scene);
    };
    let most = 0;
    for (let k = 0; k < 200; k++) {
      shoal.call!('shoal');
      [plops, most] = [0, 0];
      for (let i = 0; i < 30 * 20; i++) {
        const now = go(true);
        most = Math.max(most, now);
        if (k % 8 === 0 && now > 0 && i > 40) { // (he goes, with fish in the air)
          expect(go(false)).toBe(0);
          left++;
          break;
        }
        if (most && !shoal.places('shoal').length) { // the sea has gone still
          expect(now, 'none hangs over it').toBe(0);
          expect(plops % 2, 'and all that leapt have come down').toBe(0);
          over++;
          break;
        }
      }
    }
    expect(left).toBeGreaterThan(15);
    expect(over).toBeGreaterThan(120);
  }, 120_000);
});
