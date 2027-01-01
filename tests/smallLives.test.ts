/**
 * 2026-12-31: the small lives in bodies of their own (docs/FAUNA_MODELS.md; data/lifeModels.ts), and where they sit. Each has its model, with every clip
 * it is asked for, whole; a cat has something under all four feet, on a wall, on a scene's pillar or on the ground; what a scene has in it is set down on
 * what is drawn there; no rat or cat goes through a wall, and one on a wall comes down off it; a bird leaves its perch at the height it sat at.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { CAT_COATS, LIFE_MODELS, type Coat } from '../src/data/lifeModels';
import { CRITTER_IDS, CRITTERS, ROOM, SKY_VISITORS, type CritterId } from '../src/data/fauna';
import { REGIONS } from '../src/data/regions';
import { getEntity } from '../src/data/registry';
import { BEDS, seatOf } from '../src/render/beds';
import { birth, live, startle, type Life } from '../src/render/critterLife';
import { loadFlora } from '../src/render/floraData';
import { loadModels } from '../src/render/modelKit';
import { ClipPlay } from '../src/render/models/clipPlay';
import { createActs, onLegs, onPerch, onWing } from '../src/render/models/lifeActs';
import { createLifeBodies } from '../src/render/models/lifeBodies';
import { coated, furry } from '../src/render/models/lifeCoats';
import { createGaze, follow } from '../src/render/models/lifeGaze';
import { lifeAssets, lifeModel, lifeShown, loadLifeModels } from '../src/render/models/lifeLoad';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createPose } from '../src/render/models/modelPose';
import { drawnOf, under } from '../src/render/perches';
import { roomLives } from '../src/render/roomLives';
import { dungeonPieces } from '../src/render/siteMeshes';
import { courseAt } from '../src/render/skyCourse';
import { createRng } from '../src/core/rng';
import { growBirdTree } from '../src/world/birdTree';
import { nestsOf, type Nest } from '../src/world/haunts';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';
import { propsUnder, sceneLivesOf } from '../src/world/sceneLives';
import { surface } from '../src/world/terrain';
import { wayClear } from '../src/world/wayClear';
import { chunkOf, regionRect } from '../src/world/worldMap';

const PUBLIC = join(import.meta.dirname, '..', 'public');
const FAR = { x: 1e5, y: 0, z: 1e5 };
const DT = 1 / 60;

const DEER = ['stand', 'browse', 'graze', 'alert', 'stamp', 'walk', 'run'];
const BUOPOTH = ['stand', 'peer', 'alert', 'kneel', 'drink', 'rise', 'shake', 'walk', 'run'];
const CLIPS: Readonly<Record<string, readonly string[]>> = {
  crow_perch: ['sit', 'call', 'spring'], gull_perch: ['sit', 'call', 'spring'], whippoorwill_perch: ['sit', 'call', 'spring'],
  crow_fly: ['flap', 'glide', 'rise'], gull_fly: ['flap', 'glide', 'rise'], whippoorwill_fly: ['flap', 'glide', 'rise'],
  bat: ['flap'],
  bat_hang: ['hang'],
  rabbit: ['sit', 'graze', 'alert', 'walk', 'run'],
  rabbit_far: ['sit', 'graze', 'alert', 'walk', 'run'],
  fox: ['stand', 'look', 'listen', 'pounce', 'sit', 'scratch', 'down', 'up', 'glanceL', 'glanceR', 'walk', 'trot', 'run'],
  moth: ['flap'],
  rat: ['sit', 'walk', 'run'],
  cat: ['sit', 'stand', 'lie', 'walk', 'run', 'down', 'up', 'leap'],
  heron_perch: ['sit', 'graze', 'alert', 'walk', 'call', 'spring'],
  heron_fly: ['flap', 'glide', 'rise'],
  bullfrog: ['sit', 'pipe', 'alert', 'leap', 'dive'],
  crab: ['sit', 'graze', 'alert', 'walk', 'run', 'dig'],
  crab_pale: ['sit', 'graze', 'alert', 'walk', 'run', 'dig'],
  fish: ['swim', 'leap', 'gasp'],
  dolphin: ['swim', 'glide'],
  pigeon_perch: ['sit', 'graze', 'alert', 'walk', 'bow', 'call', 'spring'],
  pigeon_fly: ['flap', 'glide', 'rise'],
  magah_perch: ['sit', 'sing', 'alert', 'spring'],
  magah_fly: ['flap', 'glide', 'rise'],
  penguin: ['sit', 'alert', 'call', 'huddle', 'walk', 'run', 'shuffle', 'drop', 'coast', 'sled', 'rise'],
  deer: DEER,
  deer_buck: DEER,
  deer_young: DEER,
  kangaroo: ['stand', 'alert', 'graze', 'walk', 'run'],
  lizard: ['bask', 'bob', 'cock', 'alert', 'run'],
  seal: ['sleep', 'wake', 'alert', 'leap', 'dive'],
  grazer: ['graze', 'sit', 'walk', 'shut', 'open'],
  buopoth: BUOPOTH,
  buopoth_young: BUOPOTH,
};

function read(path: string): CreatureModel {
  const b = readFileSync(join(PUBLIC, path));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
}

/** Every one of `kind` that keeps about region `id`, by where the haunts have it. */
function nestsIn(id: string, kind: CritterId, of: (cx: number, cz: number) => readonly Nest[] = nestsOf): Nest[] {
  const r = regionRect(REGIONS.find((q) => q.id === id)!);
  const out: Nest[] = [];
  for (let cx = chunkOf(r.x0); cx < chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) out.push(...of(cx, cz).filter((n) => n.critter === kind));
  return out;
}

/** What a job that is done bit by bit comes to. */
function exhaust<T>(job: Generator<void, T>): T {
  for (;;) {
    const step = job.next();
    if (step.done) return step.value;
  }
}

const run = (l: Life, seconds: number, each: (t: number) => void = () => {}): void => {
  for (let i = 1; i <= seconds * 60; i++) {
    live(l, DT, i * DT, FAR, 0);
    each(i * DT);
  }
};

beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => {
    const b = readFileSync(join(PUBLIC, url.replace(/^\//, '')));
    return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
  });
  await Promise.all([loadModels(), loadFlora(), loadLifeModels()]);
});

describe('their bodies', () => {
  it('every critter but the firefly has its own, whole, with every clip it is asked for, and no bone or weight astray', () => {
    for (const id of CRITTER_IDS) expect(!!LIFE_MODELS[id], id).toBe(id !== 'firefly');
    expect([...lifeAssets()].sort()).toEqual(Object.keys(CLIPS).sort());
    for (const asset of lifeAssets()) {
      const m = lifeModel(asset)!;
      expect(m, asset).toBeDefined();
      for (const clip of CLIPS[asset]) expect(m.clips.has(clip), `${asset}: ${clip}`).toBe(true);
      expect(m.lods.length, asset).toBe(3);
      for (const lod of m.lods) {
        expect(Math.max(...lod.bones), asset).toBeLessThan(m.bones.length);
        for (let v = 0; v < lod.verts; v++) expect(lod.weights[v * 4] + lod.weights[v * 4 + 1] + lod.weights[v * 4 + 2] + lod.weights[v * 4 + 3]).toBe(255);
      }
    }
    for (const id of CRITTER_IDS) expect(lifeShown(id), id).toBe(id !== 'firefly');
  });

  it("the cat's coats turn its fur alone: its collar, its nose and its eyes are the sculpt's, and only its eyes shine", () => {
    const cat = lifeModel('cat')!;
    const own = cat.pages[cat.skins.base[0]].rgba;
    for (const [name, coat] of Object.entries(CAT_COATS) as [string, Coat | 'own'][]) {
      const page = coated(cat, coat, name).pages[0].rgba;
      let [turned, kept, shine] = [0, 0, 0];
      for (let i = 0; i < own.length; i += 4) {
        const [r, g, b] = [own[i] / 255, own[i + 1] / 255, own[i + 2] / 255];
        const same = page[i] === own[i] && page[i + 1] === own[i + 1] && page[i + 2] === own[i + 2];
        if (!furry(r, g, b)) expect(same, `${name}: what is not fur, turned`).toBe(true);
        if (same) kept++;
        else turned++;
        if (page[i + 3] > 0) {
          expect(same, `${name}: an eye, turned`).toBe(true);
          shine++;
        }
      }
      expect(kept, name).toBeGreaterThan(200);
      expect(shine, name).toBeGreaterThan(20);
      expect(shine / (own.length / 4), name).toBeLessThan(0.02);
      if (coat === 'own') expect(turned, name).toBe(0);
      else expect(turned / (own.length / 4), name).toBeGreaterThan(0.5);
    }
  });

  it('a bird leaves its perch in the body that flies at the height it sat at, and a flock rides and beats by turns', () => {
    for (const id of ['crow', 'gull', 'whippoorwill'] as const) {
      const life = LIFE_MODELS[id]!;
      const [still, wing] = [lifeModel(life.still!)!, lifeModel(life.wing!)!];
      const nest: Nest = { critter: id, x: 0, y: 10, z: 0, seed: 11 };
      const l = birth(nest);
      const [sat, flown] = [new ClipPlay(still), new ClipPlay(wing)];
      const [acts, pose, open] = [createActs(createRng(3)), createPose(still.bones.length), createPose(wing.bones.length)];
      const seen = new Set<string>();
      startle(l, { x: 5, y: 9, z: 0 });
      run(l, 6, (t) => {
        if (l.t < 0) sat.step(DT, onPerch(l, acts, sat), pose);
        else flown.step(DT, onWing(l, acts, flown, life, t), open);
        seen.add(l.t < 0 ? sat.name : flown.name);
      });
      for (const clip of ['spring', 'rise', 'flap']) expect(seen.has(clip), `${id}: ${clip}`).toBe(true);
      expect(seen.has('glide'), id).toBe(true);
    }
  });

  it('drawn: one body of the two at a time, at its feet as it sits and about its middle as it flies', () => {
    const scene = new THREE.Scene();
    const bodies = createLifeBodies(scene, { value: 1 });
    const l = birth({ critter: 'crow', x: 0, y: 10, z: 0, seed: 5 });
    const count = (asset: string): number => {
      let n = 0;
      scene.traverse((o) => {
        const m = o as THREE.Mesh<THREE.InstancedBufferGeometry>;
        if (m.isMesh && m.name === `creature:${asset}:base` && m.visible) n += m.geometry.instanceCount;
      });
      return n;
    };
    const frame = (t: number): void => {
      bodies.begin(new THREE.Vector3(0, 11, 3));
      bodies.draw(l, DT, t, FAR);
      bodies.finish();
    };
    frame(DT);
    expect([count('crow_perch'), count('crow_fly')]).toEqual([1, 0]);
    startle(l, { x: 5, y: 9, z: 0 });
    run(l, 1, (t) => frame(t + 1));
    expect([count('crow_perch'), count('crow_fly')]).toEqual([0, 1]);
  });

  it('a head goes round after whoever is near, as far as a neck allows, and lets them go behind its back', () => {
    const g = createGaze();
    for (let i = 0; i < 120; i++) follow(g, { yaw: 1.2, pitch: 0.2 }, { most: 1.9, jerks: true }, DT, i * DT, 0.3);
    expect(g.yaw).toBeCloseTo(1.2, 1);
    expect(g.heed).toBeGreaterThan(0.95);
    for (let i = 0; i < 240; i++) follow(g, { yaw: 2.9, pitch: 0 }, { most: 1.9, jerks: true }, DT, 2 + i * DT, 0.3);
    expect(g.heed).toBeLessThan(0.05);
  });

  it('a cat gets up before it walks and lets itself down after; what runs has its feet at the pace of the ground', () => {
    const cat = lifeModel('cat')!;
    const nest = nestsIn('dreamlands', 'cat').find((n) => !n.on)!;
    const l = birth(nest);
    const [play, acts, pose] = [new ClipPlay(cat), createActs(createRng(9)), createPose(cat.bones.length)];
    const order: string[] = [];
    const still = { x: l.x, z: l.z };
    run(l, 90, () => {
      play.step(DT, onLegs(l, acts, play, 1), pose);
      if (order.at(-1) !== play.name) order.push(play.name);
      if (play.name === 'up' && play.frame < 20) expect(Math.hypot(l.x - still.x, l.z - still.z), 'it slides as it gets up').toBeLessThan(1e-6);
      if (l.mode === 'rest') Object.assign(still, { x: l.x, z: l.z });
    });
    expect(order).toContain('walk');
    for (let i = 1; i < order.length; i++) if (order[i] === 'sit') expect(['down', 'lie', 'stand']).toContain(order[i - 1]);
    const rat = lifeModel('rat')!;
    const runs = new ClipPlay(rat);
    const clip = rat.clips.get('run')!;
    const r = { ...birth({ critter: 'rat', x: 0, y: 0, z: 0, seed: 1 }), mode: 'move' as const, t: 1, vx: 3.2, vz: 0 };
    const rate = onLegs(r, createActs(createRng(1)), runs, 1);
    expect((rate * 60 * clip.stride) / clip.frames).toBeCloseTo(3.2, 3);
  });
});

describe('where they are', () => {
  it('a cat of the Dreamlands has its wall or its roof under all four feet, and lies the way it runs', () => {
    let beds = 0;
    const cats = nestsIn('dreamlands', 'cat').filter((n) => n.on);
    expect(cats.length).toBeGreaterThan(30);
    for (const n of cats) {
      const s = seatOf(n, 'dreamlands')!;
      const d = drawnOf(s.on!, 'dreamlands');
      const top = under(d, s.x, s.z, s.y, false, { below: 0.02, above: 0.02 });
      expect(top, `on a ${s.on!.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`).not.toBeNull();
      const [dx, dz] = [Math.sin(s.yaw!) * BEDS.reach, Math.cos(s.yaw!) * BEDS.reach];
      const rise = Math.tan(s.slope ?? 0) * BEDS.reach;
      const feet = [1, -1].map((e) => under(d, s.x + dx * e, s.z + dz * e, s.y + rise * e, false, { below: 0.09, above: 0.09 }));
      if (feet.every((f) => f !== null)) beds++;
    }
    expect(beds / cats.length, 'the share of them that has a bed').toBeGreaterThan(0.9);
  });

  it('no two that share a thing sit in one place, not even where more have come back to it', () => {
    const near: string[] = [];
    let [asked, sat] = [0, 0];
    for (const [region, kind] of [['innsmouth', 'gull'], ['arkham', 'crow'], ['dunwich', 'whippoorwill'], ['dreamlands', 'cat']] as const) {
      const on = new Map<Prop, Nest[]>();
      for (const n of nestsIn(region, kind)) if (n.on) on.set(n.on, [...(on.get(n.on) ?? []), n]);
      for (const [p, nests] of [...on].slice(0, 40)) {
        const taken: Nest[] = [];
        for (const n of [...nests, ...nests.map((q) => ({ ...q, seed: q.seed + 7919 }))]) {
          asked++;
          const s = seatOf(n, region, taken);
          if (!s) continue;
          sat++;
          for (const o of taken) if (Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) < ROOM[kind]! - 1e-6) near.push(`${kind} on a ${p.kind}`);
          expect(under(drawnOf(p, region), s.x, s.z, s.y, true, { below: 0.02, above: 0.02 }), `${kind} on a ${p.kind}`).not.toBeNull();
          taken.push(s);
        }
      }
    }
    expect(near).toEqual([]);
    expect(sat / asked, 'the share of them that finds room').toBeGreaterThan(0.6);
  });

  it('what a scene has in it is set down on what is drawn there: its cats, its rows of whippoorwills, and the tree of them', () => {
    let [cats, birds, high] = [0, 0, 0];
    for (const { id } of REGIONS) {
      for (const kind of ['cat', 'whippoorwill'] as const) for (const n of nestsIn(id, kind, sceneLivesOf)) {
        const s = seatOf(n, id);
        if (!s) throw new Error(`${id}: a ${kind} at ${n.x.toFixed(1)}, ${n.z.toFixed(1)} has nothing to sit on`);
        if (s.set!.exact) continue;
        if (kind === 'cat') cats++;
        else birds++;
        const tops = propsUnder(s.x, s.z).flatMap((p) => [false, kind === 'whippoorwill'].map((moss) => under(drawnOf(p, id), s.x, s.z, s.y, moss, { below: 0.02, above: 0.02 }))).filter((h) => h !== null); // (a stone's cap of moss is drawn as leaves are)
        const ground = surface(s.x, s.z);
        if (s.y > ground + 0.3) high++;
        const gap = Math.min(...[ground, ...tops].map((h) => Math.abs(s.y - h)));
        expect(gap, `${id}: a ${kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}, ${(s.y - ground).toFixed(2)} m up`).toBeLessThan(0.021);
      }
    }
    expect(cats).toBe(33);
    expect(birds).toBeGreaterThan(60);
    expect(high).toBeGreaterThan(60);
  });

  it('the birds of the dead tree lie along its boughs as they climb, and none in another', () => {
    for (const seed of [11, 4021, 77777]) {
      const { limbs, perches } = growBirdTree({ h: 7.5, w: 0.42, seed });
      expect(perches.length).toBeGreaterThan(40);
      for (const b of perches) {
        const [x, y, z] = [Math.sin(b.turn) * Math.cos(b.slope), Math.sin(b.slope), Math.cos(b.turn) * Math.cos(b.slope)]; // the way it lies, head first
        const off = (at: readonly number[], l: (typeof limbs)[number]): number => {
          const way = l.to.map((v, i) => v - l.from[i]);
          const t = Math.max(0, Math.min(1, way.reduce((sum, v, i) => sum + v * (at[i] - l.from[i]), 0) / way.reduce((sum, v) => sum + v * v, 0)));
          return Math.hypot(...way.map((v, i) => l.from[i] + v * t - at[i]));
        };
        const bough = limbs.reduce((best, l) => (off(b.at, l) < off(b.at, best) ? l : best));
        expect(off(b.at, bough)).toBeLessThan(1e-6);
        const len = Math.hypot(...bough.to.map((v, i) => v - bough.from[i]));
        const [ux, uy, uz] = bough.to.map((v, i) => (v - bough.from[i]) / len);
        const level = Math.hypot(ux, uz);
        const runs = (Math.sin(b.turn) * ux + Math.cos(b.turn) * uz) / level; // how far it faces along the bough
        expect(Math.abs(y / Math.hypot(x, z) - (uy / level) * runs)).toBeLessThan(1e-6);
        if (Math.asin(uy) > 0.7) expect(runs, 'across a bough too steep for it').toBeGreaterThan(0.999);
      }
    }
  });

  it("a room's cats sit on its walls where they are level, in none of the blocks that stand higher, and its birds on its beams", () => {
    const off: string[] = [];
    let many = 0;
    for (const id of ['ulthar_kadath', 'whateley_farm']) {
      const d = worldLayout().dungeons.find((q) => q.layout.def.id === id)!;
      const built = [...exhaust(dungeonPieces(d, [])).values()].flat().map((g) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
      for (const [room, nests] of roomLives()) {
        if (!room.startsWith(`${id}/`)) continue;
        const lives = nests.filter((n) => n.critter === 'cat' || n.critter === 'whippoorwill');
        const near = built.filter((m) => lives.some((n) => (m.geometry.boundingBox ?? (m.geometry.computeBoundingBox(), m.geometry.boundingBox!)).distanceToPoint(new THREE.Vector3(n.x, n.y, n.z)) < 1));
        for (const n of lives) {
          const yaw = n.yaw ?? 0;
          many++;
          const feet: readonly (readonly [number, number])[] = n.critter === 'cat' ? ([[0, 0], [0, 0.22], [0, -0.22], [0.08, 0], [-0.08, 0]] as const) : ([[0, 0]] as const);
          for (const [a, b] of feet) {
            const [x, z] = [n.x + a * Math.cos(yaw) + b * Math.sin(yaw), n.z - a * Math.sin(yaw) + b * Math.cos(yaw)];
            const hit = new THREE.Raycaster(new THREE.Vector3(x, n.y + 0.5, z), new THREE.Vector3(0, -1, 0), 0, 1).intersectObjects(near)[0];
            const gap = hit ? n.y - hit.point.y : Infinity;
            if (Math.abs(gap) > 0.03) off.push(`${room} ${n.critter} at ${n.x.toFixed(1)}, ${n.z.toFixed(1)}: ${gap.toFixed(2)}`);
          }
        }
      }
    }
    expect(many).toBeGreaterThan(8);
    expect(off).toEqual([]);
  });

  it('no rat or cat runs through a wall, and a cat on one comes down to the ground in a leap and is gone', () => {
    for (const [id, kind] of [['arkham', 'rat'], ['dreamlands', 'cat']] as const) for (const n of nestsIn(id, kind).filter((q) => !q.on).slice(0, 12)) {
      const l = birth(n);
      let from = { x: l.x, z: l.z };
      let was: string = l.mode;
      run(l, 30, () => {
        if (was !== 'move' && l.mode === 'move') expect(wayClear(from.x, from.z, l.to!.x, l.to!.z), `${id}: a ${kind}`).toBe(true);
        if (l.mode === 'rest') from = { x: l.x, z: l.z };
        was = l.mode;
        expect(Math.abs(l.y - surface(l.x, l.z))).toBeLessThan(0.05);
      });
    }
    let leapt = 0;
    for (const n of nestsIn('dreamlands', 'cat').filter((q) => q.on).slice(0, 25)) {
      const l = birth(seatOf(n, 'dreamlands')!);
      if (!l.high || !startle(l, { x: l.x + 1, y: l.y, z: l.z })) continue;
      leapt++;
      let last = l.y;
      let landed = false;
      run(l, 4, () => {
        if (l.mode !== 'flee' || l.t < 0) return;
        expect(l.y, 'under the ground').toBeGreaterThan(surface(l.x, l.z) - 0.02);
        expect(Math.abs(l.y - last), 'it drops like a stone').toBeLessThan(0.35);
        last = l.y;
        landed ||= l.y < surface(l.x, l.z) + 0.02;
      });
      expect(landed).toBe(true);
      expect(l.mode).toBe('gone');
    }
    expect(leapt).toBeGreaterThan(3);
  });
});

describe('what crosses the sky', () => {
  it('each great winged thing has a beat of its own to cross it by, and keeps to its way: out of one side of the dark, into the other', () => {
    const shapes = new Set(Object.values(SKY_VISITORS).flat().flatMap((v) => (v.shape ? [v.shape] : [])));
    expect(shapes.size).toBeGreaterThan(2);
    for (const id of shapes) {
      const def = getEntity(id)!;
      expect(read(`creatures/models/${def.model!.asset}.s7m`).clips.get('fly')?.loop, id).toBe(true);
    }
    for (const v of Object.values(SKY_VISITORS).flat()) {
      if (v.flock) expect(CRITTERS[v.flock].habit).toBe('perch');
      if (!v.wander) continue;
      const c = { from: { x: 0, y: 10, z: 0 }, yaw: 0.7, speed: v.speed, wander: v.wander, phase: 1.3 };
      const [a, b] = [courseAt(c, 4, { x: 0, y: 0, z: 0, yaw: 0, climb: 0, bank: 0 }), courseAt(c, 4 + DT, { x: 0, y: 0, z: 0, yaw: 0, climb: 0, bank: 0 })];
      expect(Math.atan2(b.x - a.x, b.z - a.z), v.shape).toBeCloseTo((a.yaw + b.yaw) / 2, 1); // it looks where it goes
      const far = courseAt(c, 10, a);
      expect(Math.hypot(far.x - Math.sin(0.7) * v.speed * 10, far.z - Math.cos(0.7) * v.speed * 10)).toBeLessThan(2 * v.wander.side + 0.01);
    }
  });
});
