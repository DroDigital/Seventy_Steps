/**
 * The living wonders of the ice, the basalt city and blue-lit K'n-yan (2026-12-31; docs/SKIES.md, Part II; data/wondersFar.ts): they keep off walls and off whoever walks there, they give way to a
 * fight, they end, they are only of their own land, and nothing of them wears an anomaly's hue.
 */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { createRng } from '../src/core/rng';
import { FX } from '../src/data/tuning';
import { CITY_MEMORY, DISPERSED, SNOW_DEVILS } from '../src/data/wondersFar';
import { type CreatureModel, parseModel } from '../src/render/models/modelFormat';
import { createModelPlayer } from '../src/render/models/modelPlayer';
import { boneMatrices, createScratch } from '../src/render/models/modelPose';
import { anomalyNear } from '../src/render/shaders/lightKeep';
import { type Devil, devilAt, placeFor, walk } from '../src/render/wonders/devilLife';
import { pass, type Shade, shadesAt } from '../src/render/wonders/dispersedLife';
import { gapAt } from '../src/render/wonders/footing';
import { createGait } from '../src/render/wonders/ghostGait';
import { createGhosts, flakedGeometry, type Ghost } from '../src/render/wonders/ghosts';
import { remember, type Vision, visionAt } from '../src/render/wonders/memoryLife';
import { boundGeometry, grainGeometry } from '../src/render/wonders/snowDevils';
import { signPlace } from '../src/systems/checkpoints';
import { createWorldGame } from '../src/systems/game';
import { chunkContent } from '../src/world/chunks';
import { segmentDistance } from '../src/world/roads';
import { chunkOf, regionAt } from '../src/world/worldMap';

const g = createWorldGame();
const W = g.world;
const DT = 1 / 30;
const WIND = { x: 0.89, z: 0.45 };
/** Somebody who stands still at (x, z) in peace. */
const seenAt = (x: number, z: number, peace = 1): { me: { x: number; y: number; z: number }; still: number; peace: number } => ({ me: { x, y: W.ground(x, z), z }, still: 99, peace });
/** Places to stand in a realm: about one of its signs, on a ring. */
const about = (sign: string, r: number, n: number): { x: number; z: number }[] => {
  const s = signPlace(sign)!;
  return Array.from({ length: n }, (_, k) => ({ x: s.x + Math.sin((k / n) * 6.283) * r, z: s.z + Math.cos((k / n) * 6.283) * r }));
};

describe('their colours', () => {
  it('are no anomaly\'s', () => {
    const all = {
      low: SNOW_DEVILS.aurora.low, high: SNOW_DEVILS.aurora.high, snow: SNOW_DEVILS.snow,
      cool: CITY_MEMORY.look.cool, warm: CITY_MEMORY.look.warm, gardenCool: CITY_MEMORY.garden.look.cool, gardenWarm: CITY_MEMORY.garden.look.warm, memory: CITY_MEMORY.light.tint,
      blue: DISPERSED.look.cool, pale: DISPERSED.look.warm, motes: DISPERSED.motes.tint, light: DISPERSED.light.tint,
    };
    for (const [name, c] of Object.entries(all)) expect([name, anomalyNear(c)]).toEqual([name, 0]);
    // nor is anything between the two ends of a ghost's film
    for (const look of [CITY_MEMORY.look, CITY_MEMORY.garden.look, DISPERSED.look]) for (let k = 0; k <= 10; k++) {
      const c = look.cool.map((v, i) => v + (look.warm[i]! - v) * (k / 10)) as unknown as [number, number, number];
      if (1 - Math.min(...c) / Math.max(...c) > FX.minSaturation) expect(anomalyNear(c)).toBe(0); // (duller than that, the picture takes it for a grey)
    }
  });
});

describe('the snow devils', () => {
  const places = about('mountains_camp', 30, 6);
  const raised = (me: { x: number; z: number }, seed: number): Devil | null => {
    const rng = createRng(seed);
    for (let k = 0; k < 400; k++) {
      const at = placeFor(rng, W, me, []);
      if (at) return devilAt(rng, at.x, at.z, rng());
    }
    return null;
  };

  it('get up on the open ice, walk it, keep off its walls and off who stands there, and drop to nothing', () => {
    let walked = 0;
    for (const [i, me] of places.entries()) {
      const d = raised(me, 100 + i);
      expect(d).not.toBeNull();
      const rng = createRng(i);
      const from = { x: d!.x, z: d!.z };
      let [seconds, torn, near] = [0, 0, Infinity];
      while (walk(d!, DT, W, seenAt(me.x, me.z), WIND, 1, rng)) {
        seconds += DT;
        torn = Math.max(torn, d!.torn);
        near = Math.min(near, Math.hypot(d!.x - me.x, d!.z - me.z));
        expect(regionAt(d!.x, d!.z)?.id).toBe('mountains');
        if (d!.falls < 0) expect(gapAt(W, d!.x, d!.z, 1).room).toBeGreaterThan(0);
        expect(Math.hypot(d!.vx, d!.vz)).toBeLessThan(9);
        expect(d!.torn).toBeLessThanOrEqual(1);
      }
      walked += Math.hypot(d!.x - from.x, d!.z - from.z);
      expect(near).toBeGreaterThan(SNOW_DEVILS.shy * 0.6);
      expect(seconds).toBeLessThan(SNOW_DEVILS.stays[1] + SNOW_DEVILS.falls + 1);
      if (seconds > SNOW_DEVILS.breaks[1] + 5) expect(torn).toBeGreaterThan(0.9); // (its column parts, and is made again)
    }
    expect(walked / places.length).toBeGreaterThan(12);
  });

  it('are small, one in three, and those run twenty metres and fall', () => {
    const me = places[0]!;
    const rng = createRng(21);
    const at = raised(me, 21)!;
    const d = devilAt(rng, at.x, at.z, 0.5, true);
    expect(d.high).toBeLessThan(SNOW_DEVILS.high[0]);
    let seconds = 0;
    while (walk(d, DT, W, seenAt(me.x, me.z), WIND, 1, rng)) seconds += DT;
    expect(d.went).toBeLessThan(SNOW_DEVILS.small.runs + 16);
    expect(seconds).toBeGreaterThan(SNOW_DEVILS.forms);
    expect(seconds).toBeLessThan(40);
  });

  it('are never two of them near', () => {
    const me = places[0]!;
    const rng = createRng(8);
    const one = raised(me, 5)!;
    [one.x, one.z] = [me.x + 30, me.z];
    for (let k = 0; k < 600; k++) {
      const at = placeFor(rng, W, me, [one]);
      if (at) expect(Math.hypot(at.x - me.x, at.z - me.z)).toBeGreaterThan(SNOW_DEVILS.apart);
    }
  });

  it('are gone in two seconds when there is a fight', () => {
    const d = raised(places[0]!, 7)!;
    const rng = createRng(3);
    for (let t = 0; t < 12; t += DT) walk(d, DT, W, seenAt(places[0]!.x, places[0]!.z), WIND, 1, rng);
    let t = 0;
    while (walk(d, DT, W, seenAt(places[0]!.x, places[0]!.z, 0.5), WIND, 1, rng)) t += DT;
    expect(t).toBeLessThan(2);
  });

  it('are in no other land', () => {
    const rng = createRng(1);
    const s = signPlace('pnakotus_camp')!;
    for (let k = 0; k < 200; k++) expect(placeFor(rng, W, s, [])).toBeNull();
  });

  it('are of whole triangles', () => {
    for (const [geo, name] of [[boundGeometry(5), 'aRing'], [grainGeometry(40), 'aGrain']] as const) {
      const n = geo.getAttribute(name).count;
      expect(geo.index!.count % 3).toBe(0);
      expect(Math.max(...(geo.index!.array as unknown as number[]))).toBe(n - 1);
      expect(geo.getAttribute('position').count).toBe(n); // (kindsAhead.ts makes the programs of what has one)
    }
  });
});

describe('the city\'s memory', () => {
  const places = [...about('pnakotus_camp', 30, 6), ...about('pnakotus_camp', 90, 6)];
  const found = (me: { x: number; z: number }, seed: number, tries = 400): { v: Vision; tries: number } | null => {
    const rng = createRng(seed);
    for (let k = 0; k < tries; k++) {
      const v = visionAt(rng, W, me, rng() * 6.283);
      if (v) return { v, tries: k + 1 };
    }
    return null;
  };

  it('finds room between the ruins, for three to six of them, clear of the walls and of one another', () => {
    const all = places.map((me, i) => found(me, i));
    expect(all.filter((a) => a).length).toBeGreaterThan(places.length * 0.7);
    for (const [i, a] of all.entries()) {
      if (!a) continue;
      const { v } = a;
      const me = places[i]!;
      const seen = seenAt(me.x, me.z);
      expect(v.walkers.length).toBeGreaterThanOrEqual(CITY_MEMORY.least);
      expect(v.walkers.length).toBeLessThanOrEqual(CITY_MEMORY.most);
      let [seconds, shown, looked] = [0, 0, false];
      const was = v.walkers.map((o) => ({ x: o.x, z: o.z, yaw: o.yaw }));
      while (remember(v, DT, seen)) {
        seconds += DT;
        v.walkers.forEach((o, k) => {
          shown = Math.max(shown, o.shown);
          looked ||= o.looks;
          expect(gapAt(W, o.x, o.z, 1.4).room).toBeGreaterThan(0.6);
          expect(o.y).toBeCloseTo(W.ground(o.x, o.z), 0);
          if (seconds > 1) expect(Math.hypot(o.x - was[k]!.x, o.z - was[k]!.z) / DT).toBeLessThan(CITY_MEMORY.pace[1] * 1.4); // (it glides: nothing of it leaps)
          expect(Math.abs(Math.atan2(Math.sin(o.yaw - was[k]!.yaw), Math.cos(o.yaw - was[k]!.yaw))) / DT).toBeLessThan(0.7);
          was[k] = { x: o.x, z: o.z, yaw: o.yaw };
          for (const p of v.walkers) if (p !== o && o.shown > 0.3 && p.shown > 0.3) expect(Math.hypot(p.x - o.x, p.z - o.z)).toBeGreaterThan(1.3);
        });
      }
      expect(shown).toBeGreaterThan(0.9);
      expect(looked).toBe(true);
      expect(seconds).toBeLessThan(CITY_MEMORY.stays[1] + CITY_MEMORY.goes + 1);
    }
  });

  it('is gone before one of them is reached, and in a fight', () => {
    const { v } = found(places[0]!, 2)!;
    for (let t = 0; t < 14; t += DT) remember(v, DT, seenAt(places[0]!.x, places[0]!.z));
    const it = v.walkers.reduce((p, q) => (q.shown > p.shown ? q : p));
    expect(it.shown).toBeGreaterThan(0.9);
    remember(v, DT, seenAt(it.x + CITY_MEMORY.shy[0] - 0.1, it.z));
    expect(it.shown).toBe(0);
    let t = 0;
    while (remember(v, DT, seenAt(places[0]!.x, places[0]!.z, 0))) t += DT;
    expect(t).toBeLessThan(CITY_MEMORY.goes / 2);
  });
});

describe('the dispersed', () => {
  const s = signPlace('knyan_serpents')!;
  const all: { o: Shade[]; me: { x: number; z: number } }[] = [];
  for (const r of [10, 60, 120]) for (const me of about('knyan_serpents', r, 8)) {
    const rng = createRng(r + all.length);
    for (let k = 0; k < 400; k++) {
      const o = shadesAt(rng, W, me, rng() * 6.283, [], 3);
      if (!o.length) continue;
      all.push({ o, me });
      break;
    }
  }

  it('are gathered on the paved ways, go along them, and fray', () => {
    expect(all.length).toBeGreaterThan(8);
    for (const { o, me } of all) for (const one of o) {
      let [whole, seconds, went] = [0, 0, 0];
      while (pass(one, DT, seenAt(me.x, me.z), 0)) {
        seconds += DT;
        whole = Math.max(whole, 1 - one.fray);
        went = one.went;
        const roads = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => [...chunkContent(chunkOf(one.x) + i, chunkOf(one.z) + j).roads]));
        expect(Math.min(...roads.map((q) => segmentDistance(one.x, one.z, q.a, q.b) - q.width / 2))).toBeLessThan(3.5); // (it may go off the end of a bend by a few steps)
        expect(gapAt(W, one.x, one.z, 1).room).toBeGreaterThan(0);
        if (Math.hypot(one.x - me.x, one.z - me.z) < DISPERSED.never) expect(one.shown).toBe(0);
      }
      expect(whole).toBe(1);
      expect(went).toBeGreaterThan(2);
      expect(seconds).toBeLessThan(DISPERSED.gathers + DISPERSED.walks[1] + DISPERSED.frays + 2);
    }
  });

  it('are never near: whoever runs at one sees it go to pieces first', () => {
    for (const { o: [one], me } of all.slice(0, 8)) {
      const at = { ...me };
      const o = { ...one!, x: one!.ox, z: one!.oz, age: 0, frays: -1, fray: 1, way: -1, went: 0, speed: 0, haste: 1, shown: 1 };
      for (let t = 0; t < DISPERSED.gathers + 1; t += DT) pass(o, DT, seenAt(at.x, at.z), 0);
      for (let t = 0; t < 12; t += DT) {
        const [dx, dz] = [o.x - at.x, o.z - at.z];
        const d = Math.hypot(dx, dz) || 1;
        [at.x, at.z] = [at.x + (dx / d) * 7 * DT, at.z + (dz / d) * 7 * DT];
        if (!pass(o, DT, seenAt(at.x, at.z), 7)) break;
        if (d < DISPERSED.never) expect(o.shown).toBe(0);
      }
      expect(Math.hypot(o.x - at.x, o.z - at.z)).toBeGreaterThan(DISPERSED.never - 0.6);
      expect(o.fray).toBeGreaterThan(0.2);
    }
  });

  it('are gone in a fight, and in no other land', () => {
    const o = { ...all[0]!.o[0]!, age: 6, fray: 0, frays: -1, way: 1, haste: 1 };
    let t = 0;
    while (pass(o, DT, seenAt(all[0]!.me.x, all[0]!.me.z, 0.5), 0)) t += DT;
    expect(t).toBeLessThan(1.6);
    const rng = createRng(4);
    const away = signPlace('pnakotus_camp')!;
    for (let k = 0; k < 200; k++) expect(shadesAt(rng, W, away, 0, [], 3)).toEqual([]);
    expect(s).toBeTruthy();
  });
});

const modelOf = (asset: string): CreatureModel => {
  const b = readFileSync(`public/creatures/models/${asset}.s7m`);
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};

describe('the walk of the dispersed', () => {
  it('goes through the whole body: the shoulders against the legs, the head after them, and all of it settles when they stand', () => {
    const model = modelOf(DISPERSED.asset);
    const [player, gait, s, mats] = [createModelPlayer(model), createGait(model, DISPERSED.gait), createScratch(model.bones.length), new Float32Array(model.bones.length * 12)];
    const bone = (name: string): number => model.bones.findIndex((b) => b.name === name);
    /** Which way a bone faces, radians about the upright. */
    const facing = (b: number): number => {
      const [x, y, z, w] = [s.wq[b * 4]!, s.wq[b * 4 + 1]!, s.wq[b * 4 + 2]!, s.wq[b * 4 + 3]!];
      return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
    };
    const at = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
    const row: { chest: number; head: number; legs: number }[] = [];
    for (let k = 0; k < 600; k++) {
      const pace = k < 420 ? DISPERSED.pace : 0;
      at.z += pace / 60;
      const pose = gait(player.update({ time: k / 60, dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled: pace / 60, turned: 0, seed: 0.3 }), 1 / 60, 0, 0);
      boneMatrices(model, pose, at, s, mats, 0);
      row.push({ chest: facing(bone('chest')), head: facing(bone('head')), legs: s.wp[bone('footL') * 3 + 2]! - s.wp[bone('footR') * 3 + 2]! });
    }
    const walked = row.slice(180, 420);
    const range = (v: readonly number[]): number => Math.max(...v) - Math.min(...v);
    expect(range(walked.map((r) => r.chest)) * 57.3).toBeGreaterThan(6);
    expect(range(walked.map((r) => r.head)) * 57.3).toBeGreaterThan(0.8);
    expect(range(walked.map((r) => r.head))).toBeLessThan(range(walked.map((r) => r.chest))); // (it looks where it goes)
    const mean = (f: (r: (typeof row)[number]) => number): number => walked.reduce((a, r) => a + f(r), 0) / walked.length;
    const [c, l] = [mean((r) => r.chest), mean((r) => r.legs)];
    expect(mean((r) => (r.chest - c) * (r.legs - l))).toBeGreaterThan(0); // the left foot before: the left shoulder (+x) turned back
    expect(range(row.slice(540).map((r) => r.chest)) * 57.3).toBeLessThan(1.5);
    expect(row.every((r) => Number.isFinite(r.chest + r.head))).toBe(true);
  });
});

describe('a ghost\'s body', () => {
  afterAll(() => void vi.unstubAllGlobals());

  it('is made when its land is entered, a piece in a frame, and let go of when it is left', async () => {
    vi.stubGlobal('fetch', async (url: string) => {
      const b = readFileSync(`public/${url.slice(url.indexOf('creatures/'))}`);
      return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
    });
    const scene = new THREE.Scene();
    const ghosts = createGhosts(scene, DISPERSED.asset, 2, DISPERSED.look, DISPERSED.without, 0);
    const meshes = scene.children as THREE.Mesh[];
    const stand = meshes[0]!.geometry;
    expect(meshes.every((m) => !m.visible && m.geometry === stand)).toBe(true);
    const one: Ghost = { x: 3, y: 1, z: 4, yaw: 0.5, size: 1, shown: 1, fray: 0.3, way: 1, seed: 0.4, bright: 1 };
    ghosts.draw([one, null], { x: 0, y: 2, z: 0 }, WIND, DT, 1); // (nothing of it is there yet: nothing is drawn)
    expect(meshes.some((m) => m.visible)).toBe(false);
    for (let k = 0; k < 400 && !ghosts.ready(); k++) {
      ghosts.wake();
      await new Promise((r) => setTimeout(r, 5));
    }
    expect(ghosts.ready()).toBe(true);
    ghosts.begin(0);
    for (let k = 0; k < 5; k++) ghosts.draw([one, null], { x: 0, y: 2, z: 0 }, WIND, DT, 1 + k * DT);
    const near = meshes.filter((m) => m.visible);
    expect(near.length).toBe(3); // (its depth, its light, its depth in the mist)
    expect((near[0]!.geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(1);
    const bones = ((near[0]!.material as THREE.ShaderMaterial).uniforms.uBones!.value as THREE.DataTexture).image.data as unknown as Float32Array;
    expect([...bones.slice(0, 3)]).toEqual([3, 1, 4]);
    expect(bones.every((v) => Number.isFinite(v))).toBe(true);
    let gone = 0;
    for (const geo of new Set(meshes.map((m) => m.geometry))) geo.addEventListener('dispose', () => gone++);
    ghosts.rest();
    expect(gone).toBe(2);
    expect(meshes.every((m) => !m.visible && m.geometry === stand)).toBe(true);
    expect((near[0]!.material as THREE.ShaderMaterial).uniforms.uBones!.value).toBeNull();
    expect(ghosts.ready()).toBe(false);
  });

  it('is the creature\'s own, in flakes that share no point, without what it is not to have', () => {
    for (const [asset, without] of [[CITY_MEMORY.asset, CITY_MEMORY.without], [DISPERSED.asset, DISPERSED.without]] as const) {
      const model = modelOf(asset);
      for (const name of without) expect(model.parts.map((p) => p.name)).toContain(name);
      for (const clip of ['idle', 'walk', 'turn']) expect(model.clips.has(clip)).toBe(true);
      const whole = flakedGeometry(model, 1, []);
      const geo = flakedGeometry(model, 1, without);
      expect(whole.getAttribute('position').count).toBe(model.lods[1]!.index.length);
      expect(geo.getAttribute('position').count).toBeLessThan(whole.getAttribute('position').count);
      const [p, flake] = [geo.getAttribute('position'), geo.getAttribute('aFlake')];
      const mid = new THREE.Vector3();
      for (let t = 0; t < p.count; t += 300) {
        mid.set(0, 0, 0);
        for (let k = 0; k < 3; k++) mid.add(new THREE.Vector3(p.getX(t + k), p.getY(t + k), p.getZ(t + k)).divideScalar(3));
        expect(mid.distanceTo(new THREE.Vector3(flake.getX(t), flake.getY(t), flake.getZ(t)))).toBeLessThan(1e-4);
      }
    }
  });
});
