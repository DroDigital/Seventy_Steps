/** What is seen on the sea and in it (2026-12-31; docs/HORIZON.md): what comes, where it goes, how it holds itself, and when. */
import * as THREE from 'three';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { FAR } from '../src/data/farLooks';
import { getRegion, REGIONS } from '../src/data/regions';
import { REALM_SIGHTS, SIGHT_BODY, SIGHT_TIMES, SIGHTS, type SightId } from '../src/data/seaSights';
import { RENDER, WORLD } from '../src/data/tuning';
import { FAR_ORDER } from '../src/render/far/curtain';
import { createSeaSights, chooseSight, openSea, type SightDeps, type SightScene } from '../src/render/seaSights';
import { ARM, armLine, armState, armThick, armTime, FRAME, type ArmLife } from '../src/render/sights/armLine';
import { createArmBody, SIDES } from '../src/render/sights/armBody';
import { armsAt } from '../src/render/sights/arms';
import { PASSER, passerAt } from '../src/render/sights/below';
import { backAt, BLACK_GALLEY, blackGalley, bridgeLit, browAt, DERELICT, derelict, GALLEYS, galley, LEVIATHAN, WHITE_SHIP, whiteShip, type Sailing } from '../src/render/sights/courses';
import { placed, type SightPlace } from '../src/render/sights/kit';
import { HEADS, headsAt } from '../src/render/sights/watchers';
import { SEA_BELOW } from '../src/render/shaders/seaBelow';
import { farFiles, keepAllFar } from './farDisk';

const HERE: SightPlace = { region: 'innsmouth', x: 100, z: -40, yaw: 0.7, side: 1, seed: 5 };
const sea = (): boolean => true;
beforeAll(() => keepAllFar());
afterEach(() => vi.restoreAllMocks());

describe('what comes (data/seaSights.ts)', () => {
  it('belongs to realms that have a sea, and each realm has something out on it and something before its shore', () => {
    for (const [region, list] of Object.entries(REALM_SIGHTS)) {
      expect(getRegion(region)!.biome.sea, region).toBe(true);
      const reaches = Object.keys(list).map((id) => SIGHTS[id as SightId].reach);
      expect(new Set(reaches), region).toEqual(new Set(['far', 'near']));
    }
    const seen = new Set(Object.values(REALM_SIGHTS).flatMap((l) => Object.keys(l)));
    expect(seen).toEqual(new Set(Object.keys(SIGHTS))); // none is made that never comes
  });

  it('is chosen by its weight, of the reach asked, and never the same twice running where there is another', () => {
    const count: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) {
      const id = chooseSight('innsmouth', 'near', (i + 0.5) / 1000, null, () => true)!;
      expect(SIGHTS[id].reach).toBe('near');
      count[id] = (count[id] ?? 0) + 1;
    }
    expect(count.watchers!).toBeGreaterThan(count.arms!);
    for (let i = 0; i < 50; i++) expect(chooseSight('innsmouth', 'near', i / 50, 'watchers', () => true)).not.toBe('watchers');
    expect(chooseSight('arkham', 'far', 0.5, 'leviathan', () => true)).toBe('leviathan'); // (it has no other)
    expect(chooseSight('hub', 'far', 0.5, null, () => false)).toBeNull();
    expect(chooseSight('nowhere', 'near', 0, null, () => true)).toBe('arms');
  });

  it('needs the water open all the way before the eye', () => {
    expect(openSea(0, 0, 0, 34, 132, (_x, z) => z > 20)).toBe(true);
    expect(openSea(0, 0, Math.PI, 34, 132, (_x, z) => z > 20)).toBe(false);
    expect(openSea(0, 0, 0, 34, 132, (_x, z) => z > 20 && Math.abs(z - 90) > 8)).toBe(false); // a spit of land across it
  });
});

describe('the courses (render/sights/courses.ts)', () => {
  const ALL: [string, number, (age: number) => Sailing][] = [
    ['the White Ship', WHITE_SHIP.whole, (a) => whiteShip(a, 1)],
    ['the first galley', GALLEYS.whole, (a) => galley(a, 0, -1)],
    ['the last galley', GALLEYS.whole, (a) => galley(a, GALLEYS.count - 1, 1)],
    ['the black galley', BLACK_GALLEY.whole, (a) => blackGalley(a, 1)],
    ['the derelict', DERELICT.whole, (a) => derelict(a, -1)],
  ];
  it.each(ALL)('%s keeps out where the far sea is drawn, sails bows first, and comes and goes with the mist', (_, whole, f) => {
    let was = f(0);
    expect(was.there).toBeLessThan(0.02);
    expect(f(whole).there).toBeLessThan(0.02);
    expect(f(whole / 2).there).toBe(1);
    for (let t = 0.1; t < whole; t += 0.1) {
      const s = f(t);
      if (s.there > 0.02) {
        expect(Math.hypot(s.x, s.z), `at ${t}`).toBeGreaterThan(RENDER.far + 12);
        expect(Math.hypot(s.x - was.x, s.y - was.y, s.z - was.z), `at ${t}`).toBeLessThan(2.4);
        const turn = Math.atan2(Math.sin(s.heading - was.heading), Math.cos(s.heading - was.heading));
        expect(Math.abs(turn), `at ${t}`).toBeLessThan(0.02); // no ship spins
        expect(Math.abs(s.roll)).toBeLessThan(0.2);
      }
      was = s;
    }
  });

  it('the White Ship stands broadside before the shore while its bridge of moonbeams lies on the water, and no longer', () => {
    for (let t = 0; t < WHITE_SHIP.whole; t += 0.5) {
      const s = whiteShip(t, 1);
      if (bridgeLit(t) > 0.5) {
        expect(Math.hypot(s.x, s.z)).toBeLessThan(WHITE_SHIP.near + 90);
        expect(Math.abs(Math.sin(s.heading))).toBeGreaterThan(0.8);
      }
    }
    expect(bridgeLit(WHITE_SHIP.bridge[0])).toBe(0);
    expect(bridgeLit(WHITE_SHIP.bridge[1])).toBe(0);
    expect(whiteShip(WHITE_SHIP.whole - 5, 1).z).toBeGreaterThan(whiteShip(70, 1).z + 150); // and it goes away
  });

  it('the galleys sail on the sea, and then up from it, one after another', () => {
    expect(Math.abs(galley(GALLEYS.lift - 4, 0, 1).y)).toBeLessThan(1);
    const [first, second] = [galley(90, 0, 1), galley(90, 1, 1)];
    expect(first.y).toBeGreaterThan(80);
    expect(first.y).toBeGreaterThan(second.y + 10);
    expect(first.pitch).toBeGreaterThan(0.2);
  });

  it("a long back goes over where its own fore part went, is out of the water in two places at once, and is under it before and after", () => {
    const above = (age: number): number => {
      let [n, was] = [0, false];
      for (let k = 0; k <= 200; k++) {
        const up = backAt(browAt(age) - (k / 200) * LEVIATHAN.long, age) > -5;
        if (up && !was) n++;
        was = up;
      }
      return n;
    };
    expect(above(0)).toBe(0);
    expect(above(LEVIATHAN.whole - 0.5)).toBe(0);
    expect(Math.max(...[14, 18, 22].map(above))).toBeGreaterThanOrEqual(2);
    for (let t = 1; t < LEVIATHAN.whole; t += 1) for (let u = -80; u < 200; u += 20) expect(Math.abs(backAt(u, t + 0.05) - backAt(u, t))).toBeLessThan(1);
  });

  it('what goes by under the water passes near, and before the eye', () => {
    const p = { ...HERE, x: 0, z: 0, yaw: 0 };
    const mid = passerAt(p, PASSER.whole / 2 - 3);
    expect(Math.hypot(mid.x, mid.z)).toBeLessThan(40);
    expect(mid.z).toBeGreaterThan(8);
    const [a, b] = [passerAt(p, 15), passerAt(p, 15.1)];
    expect(Math.atan2(b.x - a.x, b.z - a.z)).toBeCloseTo(Math.atan2(Math.sin(a.yaw), Math.cos(a.yaw)), 0); // it goes the way it faces
  });
});

describe('an arm out of the deep (render/sights/armLine.ts)', () => {
  const life: ArmLife = { length: 24, up: 5, hold: 8, end: 'sink', seed: 3.3, lean: 0.4 };
  const frames = new Float32Array((ARM.rings + 1) * FRAME);
  const at = (i: number): number[] => [...frames.slice(i * FRAME, i * FRAME + 3)];
  const top = (): number => Math.max(...Array.from({ length: ARM.rings + 1 }, (_, i) => at(i)[1]!));

  it('is all under the water at first and at last, and comes up tip first, rolled, opening as it rises', () => {
    armLine(life, 0, frames);
    expect(top()).toBeLessThan(0.05);
    expect(armState(life, 1.5).roll).toBeGreaterThan(0.95);
    armLine(life, 9, frames);
    expect(top()).toBeGreaterThan(9);
    expect(armState(life, 11).roll).toBeLessThan(0.7);
    armLine(life, armTime(life), frames);
    expect(top()).toBeLessThan(0.6);
    expect(armState(life, armTime(life)).out).toBeCloseTo(0, 6);
  });

  it('is never longer or shorter than it is, stands on its frames, and never jumps', () => {
    for (const end of ['sink', 'fall'] as const) {
      const a = { ...life, end };
      const was = new Float32Array(frames.length);
      armLine(a, 0, was);
      for (let t = 0; t < armTime(a); t += 1 / 30) {
        armLine(a, t, frames);
        let long = 0;
        for (let i = 1; i <= ARM.rings; i++) long += Math.hypot(...at(i).map((v, k) => v - at(i - 1)[k]!));
        expect(long).toBeGreaterThan((life.length + ARM.root) * 0.9);
        expect(long).toBeLessThan((life.length + ARM.root) * 1.1);
        for (let i = 0; i <= ARM.rings; i += 5) {
          const [T, N] = [frames.slice(i * FRAME + 3, i * FRAME + 6), frames.slice(i * FRAME + 6, i * FRAME + 9)];
          expect(Math.hypot(...T)).toBeCloseTo(1, 4);
          expect(Math.hypot(...N)).toBeCloseTo(1, 4);
        }
        for (let i = 0; i <= ARM.rings; i++) expect(Math.hypot(...at(i).map((v, k) => v - was[i * FRAME + k]!)), `${end} at ${t.toFixed(2)}, ring ${i}`).toBeLessThan(2.6);
        was.set(frames);
      }
    }
  });

  it('falls along the water when it falls, and meets it once', () => {
    const a = { ...life, end: 'fall' as const };
    const s = armLine(a, a.up + a.hold + ARM.fall + 0.6, frames);
    expect(s.fallen).toBe(1);
    expect(s.struck).toBeCloseTo(0.6, 6);
    expect(top()).toBeLessThan(6);
    expect(at(ARM.rings)[0]).toBeGreaterThan(11);
    for (let seed = 0; seed < 40; seed++) { // and it does not start as it lets go: it is at first just as it was held
      const b = { ...a, seed: seed / 4 };
      armLine(b, b.up + b.hold, frames);
      const held = frames.slice();
      armLine(b, b.up + b.hold + 1e-4, frames);
      for (let i = 0; i <= ARM.rings; i++) expect(Math.hypot(...at(i).map((v, k) => v - held[i * FRAME + k]!)), `seed ${b.seed}, ring ${i}`).toBeLessThan(0.02);
    }
  });

  it('is drawn out to a tip, its cups on the side it closes toward, all of it finite', () => {
    expect(armThick(0, 20, 1)).toBeLessThan(0.06);
    expect(armThick(20, 20, 1)).toBeCloseTo(1, 6);
    const body = createArmBody(ARM.rings);
    armLine(life, 9, frames);
    body.pose(frames, (i) => armThick((life.length + ARM.root) * (1 - i / ARM.rings), life.length, 1.4), new THREE.Vector3(3, WORLD.seaLevel, 4), 0.6);
    const { position, normal } = body.mesh.geometry.attributes as Record<string, THREE.BufferAttribute>;
    expect([...position!.array, ...normal!.array].every(Number.isFinite)).toBe(true);
    const n = new THREE.Vector3();
    for (let i = 0; i < normal!.count; i++) expect(n.fromBufferAttribute(normal!, i).length()).toBeCloseTo(1, 3);
    // every face of its tube looks out of it
    const [a, b, c, mid, f] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
    const index = body.mesh.geometry.index!;
    let inward = 0;
    for (let t = 0; t < ARM.rings * SIDES * 6; t += 3) {
      [a, b, c].forEach((v, k) => v!.fromBufferAttribute(position!, index.getX(t + k)));
      f!.crossVectors(b!.sub(a!), c!.sub(a!));
      mid!.fromBufferAttribute(normal!, index.getX(t));
      if (f!.dot(mid!) < 0) inward++;
    }
    expect(inward).toBeLessThan(ARM.rings * SIDES * 2 * 0.04);
  });

  it('those of a ring stand round one middle and lean away from it', () => {
    const all = armsAt(HERE, true);
    expect(all.length).toBeGreaterThanOrEqual(6);
    const [mx, mz] = [0, 1].map((k) => all.reduce((s, a) => s + (k ? a.z : a.x), 0) / all.length) as [number, number];
    for (const a of all) {
      expect(Math.hypot(a.x - mx, a.z - mz)).toBeLessThan(12);
      expect(Math.sin(a.yaw) * (a.x - mx) + Math.cos(a.yaw) * (a.z - mz)).toBeGreaterThan(0);
      expect(armTime(a.life)).toBeLessThan(40);
    }
    expect(armsAt(HERE, false).length).toBeLessThanOrEqual(3);
  });
});

describe('the heads that come up to look', () => {
  it('stand apart in water deep enough to hide them, before whoever watches, and none is near', () => {
    const shore = (_x: number, z: number): boolean => z > 6; // land, and then the sea
    const p = { ...HERE, x: 0, z: 0, yaw: 0 };
    for (let seed = 1; seed < 30; seed++) {
      const heads = headsAt({ ...p, seed }, shore);
      expect(heads.length).toBeGreaterThanOrEqual(HEADS.count[0]);
      expect(heads.length).toBeLessThanOrEqual(HEADS.count[1]);
      for (const h of heads) {
        expect(shore(h.x, h.z)).toBe(true);
        expect(Math.hypot(h.x, h.z)).toBeGreaterThanOrEqual(HEADS.near - 1e-6);
      }
      heads.forEach((h, i) => heads.slice(i + 1).forEach((o) => expect(Math.hypot(h.x - o.x, h.z - o.z)).toBeGreaterThan(0.8)));
    }
  });
});

describe('when they come (render/seaSights.ts)', () => {
  const eyeAt = (x: number, z: number, yaw: number): THREE.Camera => {
    const c = new THREE.PerspectiveCamera(58, 16 / 9);
    c.position.set(x, 2, z);
    c.lookAt(x + Math.sin(yaw), 2, z + Math.cos(yaw));
    c.updateMatrixWorld(true);
    return c;
  };
  const deps = (over: Partial<SightDeps> = {}): SightDeps => ({ ground: () => -9, stands: () => false, spawn: () => undefined, sound: () => undefined, ...over });
  const scene = (over: Partial<SightScene> = {}): SightScene => ({ region: 'innsmouth', camera: eyeAt(1000, 700, Math.PI / 2), hidden: false, calm: true, madness: 0, overcast: 0, phase: 0.35, ...over });
  /** Runs it for `seconds`; how many began of each. */
  function run(s: SightScene, seconds: number, d = deps()): Record<string, number> {
    const sights = createSeaSights(new THREE.Scene(), d);
    const begun: Record<string, number> = {};
    let was: readonly SightId[] = [];
    for (let t = 0; t < seconds; t += 0.1) {
      sights.update(t, s);
      for (const id of sights.now) if (!was.includes(id)) begun[id] = (begun[id] ?? 0) + 1;
      was = sights.now;
    }
    return begun;
  }

  it('to one who looks out over open water a while: one far out and one near, in the realm\'s own kinds, each heard as it comes', () => {
    const sound = vi.fn();
    const begun = run(scene(), 420, deps({ sound }));
    const ids = Object.keys(begun) as SightId[];
    expect(ids.length).toBeGreaterThanOrEqual(3);
    for (const id of ids) expect(REALM_SIGHTS.innsmouth![id], id).toBeGreaterThan(0);
    expect(new Set(ids.map((i) => SIGHTS[i].reach)).size).toBe(2);
    expect(sound).toHaveBeenCalled();
    expect(run(scene(), SIGHT_TIMES.first.far - 1)).toEqual({}); // and nothing at once
  });

  it('never in a fight, indoors, over land, in a realm without them, or where a far body stands in the way of what sails', () => {
    expect(run(scene({ calm: false }), 200)).toEqual({});
    expect(run(scene({ hidden: true }), 200)).toEqual({});
    expect(run(scene(), 200, deps({ ground: () => 3 }))).toEqual({});
    expect(run(scene({ region: null }), 200)).toEqual({});
    for (const { id } of REGIONS.filter((r) => !r.biome.sea)) expect(run(scene({ region: id }), 90), id).toEqual({}); // (past the border of a realm with no sea the ground lies as deep as a sea's)
    const near = Object.keys(run(scene(), 300, deps({ stands: () => true })));
    expect(near.length).toBeGreaterThan(0);
    for (const id of near) expect(['watchers', 'city_below']).toContain(id); // (they come up where they are)
  });

  it('the oftener the less sound the mind is', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.4);
    const n = (madness: number): number => Object.values(run(scene({ madness }), 1500)).reduce((a, b) => a + b, 0);
    expect(n(1)).toBeGreaterThan(n(0));
  });

  it('a ship that is hardly there yet is drawn after what stands behind her, and shows it, not a hole; and once she hides it, before it', () => {
    const three = new THREE.Scene();
    const sights = createSeaSights(three, deps());
    sights.call('derelict', 0);
    const order = new Map<boolean, Set<number>>([[true, new Set()], [false, new Set()]]);
    for (let t = 0; t < 30; t += 0.1) {
      sights.update(t, scene({ calm: false }));
      const ship = three.children.find((o) => o.name === 'derelict') as THREE.Mesh | undefined;
      if (ship?.visible) order.get((ship.material as THREE.ShaderMaterial).uniforms.uAlpha!.value < FAR.starCover)!.add(ship.renderOrder);
    }
    expect([...order.get(false)!]).toEqual([FAR_ORDER.body]);
    expect(order.get(true)!.size).toBe(1);
    expect([...order.get(true)!][0]).toBeGreaterThan(FAR_ORDER.veil);
    expect([...order.get(true)!][0]).toBeLessThan(FAR_ORDER.curtain);
  });

  it('each can be called up, lives its life and leaves nothing drawn; it is seen to its end by one who walks over into the next realm, and goes at once with a journey', () => {
    for (const id of Object.keys(SIGHTS) as SightId[]) {
      const three = new THREE.Scene();
      SEA_BELOW.uCity.value.w = SEA_BELOW.uGoing.value.w = 0;
      const sights = createSeaSights(three, deps());
      const s = scene({ calm: false });
      const drawn = (): number => {
        let n = SEA_BELOW.uCity.value.w + SEA_BELOW.uGoing.value.w > 0 ? 1 : 0;
        three.traverseVisible((o) => void (n += o instanceof THREE.Mesh ? 1 : 0));
        return n;
      };
      sights.call(id, 8);
      for (let t = 0; t < 1; t += 0.05) sights.update(t, s);
      expect(sights.now, id).toEqual([id]);
      expect(drawn(), id).toBeGreaterThan(0);
      for (let t = 1; t < 170 && sights.now.length; t += 0.1) sights.update(t, s);
      expect(sights.now, id).toEqual([]);
      expect(drawn(), id).toBe(0);
      sights.call(id, 8);
      sights.update(400, s);
      sights.update(400.1, s);
      expect(drawn(), id).toBeGreaterThan(0);
      sights.update(400.2, { ...s, region: 'arkham' });
      expect(drawn(), id).toBeGreaterThan(0);
      sights.update(400.3, { ...s, region: 'arkham', camera: eyeAt(1400, 700, Math.PI / 2) });
      expect(drawn(), id).toBe(0);
    }
  });

  it('the bodies they are, are in public/far', () => {
    expect(Object.values(SIGHT_BODY).filter((id) => !farFiles().includes(id))).toEqual([]);
  });

  it('are set out to one\'s right and ahead', () => {
    expect(placed({ ...HERE, x: 0, z: 0, yaw: 0 }, 0, 10)).toEqual([0, 10]);
    expect(placed({ ...HERE, x: 0, z: 0, yaw: 0 }, 5, 0)[0]).toBeCloseTo(-5, 9); // (right is -x when one looks along +z)
    expect(sea()).toBe(true);
  });
});
