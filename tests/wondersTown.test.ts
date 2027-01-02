import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/core/geom';
import { getRegion } from '../src/data/regions';
import { FLOCK, THRONG } from '../src/data/wondersTown';
import { ANOMALY_HUES, rgbToHsv, type Rgb } from '../src/render/palette';
import { createFlecks } from '../src/render/wonders/flecks';
import { parseModel } from '../src/render/models/modelFormat';
import { sculptTold } from '../src/render/wonders/sculpts';
import { birdGeometry, roostAt } from '../src/render/wonders/flock';
import { fly, makeOff, newFlock, type Flock, type Sky } from '../src/render/wonders/flockLife';
import { createGlowLights } from '../src/render/wonders/glowLights';
import { createThrong } from '../src/render/wonders/throng';
import { createBodies, type Build, type Stance } from '../src/render/wonders/throngBodies';
import { throngForm } from '../src/render/wonders/throngForm';
import { shareAt, STEP, townOf, type Way } from '../src/render/wonders/throngWays';
import { moonDir } from '../src/render/nightFx';
import { regionPlan } from '../src/world/regionPlan';
import { ground } from '../src/world/terrain';

// 2027-01-01: the flock over the university and the throng of Kingsport (data/wondersTown.ts): that they keep to what the tales say of them, and out of the way of the game.

const hueOff = (a: number, b: number): number => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));

describe('their colours', () => {
  it('none reads as an anomaly', () => {
    const all: [string, readonly number[]][] = [['bird', FLOCK.skin], ['bar', FLOCK.bar], ['lantern', THRONG.lamp.tint], ['death-fire', THRONG.fires.tint], ...[...THRONG.cloaks, ...THRONG.sculpt.cloths].map((c, i): [string, readonly number[]] => [`cloth ${i}`, c])];
    const wrong = all.filter(([, c]) => {
      const [h, s] = rgbToHsv(c as unknown as Rgb);
      return s > 0.25 && ANOMALY_HUES.some((a) => hueOff(a, h) < 0.1);
    });
    expect(wrong).toEqual([]);
  });
});

describe('the flock', () => {
  const roost = roostAt()!;
  /** The Quad's sign, and two other places of the university he may see them from. */
  const EYES = [[256, 217], [205, 236], [318, 250]] as const;
  const cases = EYES.flatMap(([x, z], i) => [0.12, 0.35, 0.6].map((phase, k) => ({ x, z, phase, seed: 11 + i * 7 + k * 3 })));

  const through = (c: (typeof cases)[number], each: (f: Flock, sky: Sky) => void, at = Infinity): Flock => {
    const moon = moonDir(c.phase, new THREE.Vector3());
    const sky: Sky = { eye: { x: c.x, y: ground(c.x, c.z) + 2.4, z: c.z }, moon: { x: moon.x, y: moon.y, z: moon.z } };
    const f = newFlock(roost.home, roost.land, c.seed);
    for (let k = 0; k < 90 * 30; k++) {
      if (f.t > at) makeOff(f);
      if (!fly(f, 1 / 30, sky)) break;
      each(f, sky);
    }
    return f;
  };

  it('sits over the library', () => {
    expect(Math.hypot(roost.home.x - 250, roost.home.z - 330)).toBeLessThan(45);
    expect(roost.home.y).toBeGreaterThan(9.1); // (the tops of its walls)
  });

  it('goes up, crosses the moon, and is gone; never through a roof, and none of it ever still', () => {
    for (const c of cases) {
      let crossed = 0;
      let low = Infinity;
      let slow = Infinity;
      let lost = false;
      const f = through(c, (now, sky) => {
        let before = 0;
        for (let i = 0; i < now.n; i++) {
          if (now.starts[i]! > now.t) continue;
          const [x, y, z] = [now.at[i * 3]!, now.at[i * 3 + 1]!, now.at[i * 3 + 2]!];
          if (!Number.isFinite(x + y + z + now.bank[i]!)) lost = true;
          low = Math.min(low, y - roost.land);
          if (now.t - now.starts[i]! > 2.5) slow = Math.min(slow, Math.hypot(now.go[i * 3]!, now.go[i * 3 + 1]!, now.go[i * 3 + 2]!));
          const [dx, dy, dz] = [x - sky.eye.x, y - sky.eye.y, z - sky.eye.z];
          if ((dx * sky.moon.x + dy * sky.moon.y + dz * sky.moon.z) / Math.hypot(dx, dy, dz) > Math.cos(0.04)) before++;
        }
        if (before >= 5) crossed += 1 / 30;
      });
      const who = JSON.stringify(c);
      expect(lost, who).toBe(false);
      expect(crossed, `${who}: seconds with five or more before the moon`).toBeGreaterThan(2);
      expect(low, `${who}: the lowest of them over the land`).toBeGreaterThan(FLOCK.roof);
      expect(slow, `${who}: the slowest`).toBeGreaterThan(5);
      expect(f.t, `${who}: how long it lasted`).toBeGreaterThan(18);
      expect(f.t, `${who}: how long it lasted`).toBeLessThan(60);
    }
  }, 60_000);

  it('makes off when a fight begins under it', () => {
    const whole = through(cases[0]!, () => undefined);
    const scared = through(cases[0]!, () => undefined, 7);
    expect(scared.t).toBeLessThan(whole.t - 5);
  }, 30_000);

  it('a bird has two wings and a body, and nothing of it is NaN', () => {
    const g = birdGeometry();
    const part = g.getAttribute('aPart');
    const outs = Array.from({ length: part.count }, (_, i) => part.getX(i));
    expect([Math.min(...outs), Math.max(...outs)]).toEqual([-1, 1]);
    expect(Array.from(g.getAttribute('position').array).every(Number.isFinite)).toBe(true);
  });
});

describe('the throng', () => {
  const town = townOf()!;
  const streets = town.ways.filter((w) => !w.door);
  const doors = town.ways.filter((w) => w.door);
  const roads = regionPlan(getRegion(THRONG.region)!).roads.filter((r) => r.street);
  const offRoad = (x: number, z: number): number => Math.min(...roads.flatMap((r) => r.pts.slice(1).map((b, i) => {
    const a = r.pts[i]!;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const k = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - a.x - dx * k, z - a.z - dz * k);
  })));

  it('goes up its streets and out of its doors to the church on the hill', () => {
    expect(streets.length).toBe(THRONG.ways.length);
    expect(doors.length).toBeGreaterThan(4);
    for (const w of town.ways) {
      const end = w.n - 1;
      expect(Math.hypot(w.x[end]! - town.door.x, w.z[end]! - town.door.z)).toBeLessThan(1.2);
      expect(w.long).toBeCloseTo(end * STEP, 3);
    }
    for (const w of streets) for (let i = 0; i < w.n - 24; i++) expect(offRoad(w.x[i]!, w.z[i]!), `${w.x[i]}, ${w.z[i]}`).toBeLessThan(4);
  });

  it('keeps off walls, lamps and stones, and never leaps', () => {
    const inside = (w: Way): number[] => Array.from({ length: w.n }, (_, i) => i).filter((i) => i > (w.door ? 6 : 1) && i < w.n - 6 && w.room[i]! < 0.3);
    expect(town.ways.flatMap((w) => inside(w).map((i) => [w.x[i], w.z[i], w.room[i]]))).toEqual([]);
    for (const w of town.ways) for (let i = 1; i < w.n; i++) {
      expect(Math.hypot(w.x[i]! - w.x[i - 1]!, w.z[i]! - w.z[i - 1]!)).toBeLessThan(STEP * 1.05);
      expect(Math.abs(w.y[i]! - w.y[i - 1]!)).toBeLessThan(0.35);
    }
  });

  const stage = (): { run(seconds: number, each?: () => void): void; there(): (V3 & { gone: number; burns: number })[]; me: V3; here: boolean; peace: number; eye: V3 } => {
    const scene = new THREE.Group();
    const [lights, flecks] = [createGlowLights(200), createFlecks(2600)];
    const wonder = createThrong(scene, flecks, lights);
    const geo = (scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
    let time = 900;
    const s = {
      me: { x: 968, y: 6, z: 160 }, eye: { x: 968, y: 8, z: 162 }, here: true, peace: 1,
      run(seconds: number, each?: () => void): void {
        for (let k = 0; k < seconds * 20; k++) {
          time += 1 / 20;
          lights.begin();
          flecks.begin();
          wonder.update({ eye: s.eye, dt: 1 / 20, time, seen: { me: s.me, still: 0, peace: s.peace }, ahead: 0, dark: 1, rain: 0, storm: 0, gale: 0, mind: 0, region: THRONG.region }, s.here);
          flecks.end();
          lights.end();
          each?.();
        }
      },
      there(): (V3 & { gone: number; burns: number })[] {
        const [at, look] = [geo.getAttribute('aAt'), geo.getAttribute('aLook')];
        return Array.from({ length: geo.instanceCount }, (_, i) => ({ x: at.getX(i), y: at.getY(i), z: at.getZ(i), gone: look.getX(i), burns: look.getY(i) }));
      },
    };
    return s;
  };

  it('is a throng, and no two of it go through one another', () => {
    const s = stage();
    s.run(20);
    const counts: number[] = [];
    let least = Infinity;
    let within = 0;
    s.run(150, () => {
      const all = s.there().filter((p) => p.gone < 0.5);
      counts.push(all.length);
      all.forEach((p, i) => {
        for (let k = 0; k < i; k++) {
          const d = Math.hypot(p.x - all[k]!.x, p.z - all[k]!.z);
          least = Math.min(least, d);
          if (d < 0.45) within++;
        }
      });
    });
    expect(counts.reduce((a, b) => a + b) / counts.length).toBeGreaterThan(14);
    expect(Math.max(...counts)).toBeLessThan(70);
    expect(within / counts.length, `the nearest two: ${least.toFixed(2)} m`).toBeLessThan(0.05);
  }, 60_000);

  it('puts out its lanterns and is mist to whoever comes near, and is there again after', () => {
    const s = stage();
    s.run(30);
    const beside = town.ways[0]!;
    const i = Math.floor(beside.n * 0.55);
    const spot = { x: beside.x[i]!, y: beside.y[i]!, z: beside.z[i]! };
    s.eye = { x: spot.x, y: spot.y + 3, z: spot.z + 4 };
    s.run(40);
    const near = (): number => s.there().filter((p) => Math.hypot(p.x - spot.x, p.z - spot.z) < 9 && p.gone < 0.5).length;
    let passed = 0;
    s.run(20, () => void (passed += near()));
    expect(passed).toBeGreaterThan(0);
    s.me = spot;
    s.run(4);
    s.run(20, () => expect(near()).toBe(0));
    s.me = { x: 1060, y: 6, z: 160 };
    s.run(12);
    passed = 0;
    s.run(20, () => void (passed += near()));
    expect(passed).toBeGreaterThan(0);
  }, 60_000);

  it('is not there in a fight, nor in another land', () => {
    const s = stage();
    s.run(30);
    expect(s.there().length).toBeGreaterThan(5);
    s.peace = 0;
    s.run(4);
    expect(s.there()).toEqual([]);
    s.peace = 1;
    s.run(12);
    expect(s.there().length).toBeGreaterThan(5);
    s.here = false;
    s.run(0.1);
    expect(s.there()).toEqual([]);
  }, 30_000);

  it('is most in the deep of the night', () => {
    expect(shareAt(0.4)).toBeGreaterThan(shareAt(0.02));
    expect(shareAt(0.4)).toBeGreaterThan(shareAt(0.97));
  });

  it('has a hood with nothing in it, and no feet', () => {
    const g = throngForm();
    const [pos, part] = [g.getAttribute('position'), g.getAttribute('aPart')];
    expect(Array.from(pos.array).every(Number.isFinite)).toBe(true);
    const face = Array.from({ length: pos.count }, (_, i) => i).filter((i) => part.getX(i) === 0 && pos.getY(i) > 0.81 && pos.getY(i) < 0.9 && pos.getZ(i) < 0.07 && Math.abs(pos.getX(i)) < 0.035 && pos.getZ(i) > -0.03);
    expect(face.length).toBeGreaterThan(3);
    for (const i of face) expect(part.getZ(i), 'the dark of the hood').toBeLessThan(0.15);
  });

  it('the celebrant sculpted for it bears a lantern before it, with room in that for a flame', () => {
    const file = readFileSync('public/wonders/celebrant.s7m');
    const model = parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
    const { ring, lantern } = sculptTold('celebrant', model);
    const [half, high, up] = THRONG.sculpt.flame;
    const [x0, y0, z0, x1, y1, z1] = lantern!;
    expect(ring![2], 'before it').toBeGreaterThan(0.15);
    expect(half * 2, 'the flame is narrower than the lantern').toBeLessThan(Math.min(x1 - x0, z1 - z0));
    expect(y0 + (y1 - y0) * up - high / 2).toBeGreaterThan(y0);
    expect(y0 + (y1 - y0) * up + high / 2).toBeLessThan(ring![1]);
    expect(model.lods.length).toBeGreaterThan(1);
    for (const l of model.lods.slice(0, 2)) expect(new Set(l.part), 'the body, and the lantern').toEqual(new Set([0, 1]));
  });

  it('its flame is where its lantern hangs, before it and on the side of the hand that bears it', () => {
    const bodies = createBodies(new THREE.Group());
    const out = { x: 0, y: 0, z: 0 };
    for (const side of [1, -1] as const) for (const tall of THRONG.tall) for (let wave = 0; wave < 12; wave += 0.5) {
      const b: Build = { tall, stout: 1, stoop: 0.5, side, high: 0.5, cloth: 0, lamp: true, seed: 0.3 };
      const s: Stance = { x: 10, y: 5, z: -4, yaw: Math.PI / 2, turning: 0, wave, gone: 0, flame: 1, fore: 0.15, over: 0.1 };
      bodies.flameOf(b, s, out);
      expect(out.x - s.x, 'before it (it goes along +x)').toBeGreaterThan(0.2);
      expect(Math.hypot(out.x - s.x, out.z - s.z)).toBeLessThan(0.8);
      expect((out.y - s.y) / tall).toBeGreaterThan(0.25);
      expect((out.y - s.y) / tall).toBeLessThan(0.65);
      expect(Math.sign(s.z - out.z), 'the side').toBe(side);
    }
  });
});
