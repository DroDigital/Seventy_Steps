/**
 * What the light of expedition petrol does to the foe that stands in it (2026-12-28; render/searFx.ts): each time it bites, places catch
 * one after another on the skin that faces the lantern, stay on the limb they burn, and outlast the wait for the next; a great body has more and taller
 * ones; and a body drawn without a model, one that is gone, and one too far away are thought of.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRng } from '../src/core/rng';
import { SEARED } from '../src/data/lanternSmoke';
import { createLooseFires, putOutLooseFires } from '../src/render/looseFires';
import { createBodyPoints, type BodyPoints, type Posed } from '../src/render/models/bodyPoints';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { MORPHS_MOST, morphOffsets } from '../src/render/models/modelMorphs';
import { chiefOf, litPlace, placeBeside, placeNow } from '../src/render/models/modelPlaces';
import { boneMatrices, createPose, createScratch, hiddenBy, sampleClip } from '../src/render/models/modelPose';
import type { Particles, ParticleSpec } from '../src/render/particles';
import { createSearFx, tongueAt } from '../src/render/searFx';
import type { V3 } from '../src/core/geom';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';
import { flameAt } from '../src/systems/lanternLight';

const EVERY = 0.5; // seconds between two bites

type Skin = Pick<BodyPoints, 'skin' | 'beside' | 'on'>;
const BARE: Skin = { skin: () => undefined, beside: () => undefined, on: () => undefined }; // a body drawn without a model

function stage(what: string, points: Skin = BARE) {
  const g = createWorldGame();
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const id = spawnCreature(g, what, { x: me.x + 2.4, z: me.z + 1.8, yaw: 0 })!;
  const at = g.ecs.c.transform.get(id)!.pos;
  const born: ParticleSpec[] = [];
  const sear = createSearFx(g, { spawn: (p: ParticleSpec) => void born.push(p) } as unknown as Particles, points);
  const scene = new THREE.Scene();
  const fires = createLooseFires(scene);
  const geo = (scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
  const eye = new THREE.Vector3(me.x, me.y + 1.7, me.z - 3);
  const bite = (light = true): void => void g.events.emit('Hit', { attacker: g.player.id, target: id, outcome: 'hit', damage: 2, lingering: true, ...(light && { light }) } as never);
  const see = (time: number, from = eye): { x: number; y: number; z: number; h: number }[] => {
    sear.update(from, time);
    fires.update(from, time);
    const f = geo.getAttribute('aFlame');
    return Array.from({ length: geo.instanceCount }, (_, i) => ({ x: f.getX(i), y: f.getY(i), z: f.getZ(i), h: f.getW(i) }));
  };
  return { g, me, id, at, born, bite, see, eye };
}

const models = new Map<string, CreatureModel>();
function modelOf(asset: string): CreatureModel {
  const known = models.get(asset);
  if (known) return known;
  const b = readFileSync(`public/creatures/models/${asset}.s7m`);
  const model = parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  models.set(asset, model);
  return model;
}

function pose(body: Posed, [x, y, z]: readonly [number, number, number], clip: string, frame: number): void {
  const n = body.model.bones.length, p = createPose(n);
  sampleClip(body.model.clips.get(clip)!, frame, p);
  boneMatrices(body.model, p, { x, y, z, yaw: 0, scale: body.scale }, createScratch(n), body.mats, 0);
}

function posedAt(model: CreatureModel, at: readonly [number, number, number], clip: string, frame: number): Posed {
  const body: Posed = { model, mats: new Float32Array(model.bones.length * 12), scale: 1 };
  pose(body, at, clip, frame);
  return body;
}

/** How far `to` is from the nearest point of the body's mesh as the picture skins it, metres. */
function gap({ model, mats }: Posed, to: V3): number {
  const lod = model.lods[0]!;
  let least = Infinity;
  for (let v = 0; v < lod.verts; v++) {
    const at = [0, 1, 2].map((row) => {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        const o = lod.bones[v * 4 + k]! * 12 + row * 4;
        sum += (lod.weights[v * 4 + k]! / 255) * (mats[o]! * lod.pos[v * 3]! + mats[o + 1]! * lod.pos[v * 3 + 1]! + mats[o + 2]! * lod.pos[v * 3 + 2]! + mats[o + 3]!);
      }
      return sum;
    });
    least = Math.min(least, Math.hypot(at[0]! - to.x, at[1]! - to.y, at[2]! - to.z));
  }
  return least;
}

describe('a foe in the light of petrol (2026-12-28)', () => {
  afterEach(putOutLooseFires);

  it('burns where it faces the lantern: each bite lights it anew, it is never quite out while it stays there, and soon after it is', () => {
    const s = stage('ghoul');
    expect(s.see(1)).toEqual([]);
    const { radius, height } = s.g.ecs.c.body.get(s.id)!;
    const flame = flameAt(s.g);
    const [dx, dz] = [flame.x - s.at.x, flame.z - s.at.z], far = Math.hypot(dx, dz);
    let most = 0;
    for (let k = 0; k < 20; k++) {
      s.bite();
      s.see(2 + k * EVERY);
      for (const t of [0.05, 0.15, 0.25, 0.35, 0.45]) {
        const lit = s.see(2 + k * EVERY + t);
        most = Math.max(most, lit.length);
        if (k || t > SEARED.tongues.within) expect(lit.length, `bite ${k}, ${t} s on`).toBeGreaterThan(0);
        for (const f of lit) {
          expect(((f.x - s.at.x) * dx + (f.z - s.at.z) * dz) / far, 'toward the lantern').toBeGreaterThan(radius * 0.5);
          expect(f.y).toBeGreaterThan(s.at.y);
          expect(f.y).toBeLessThan(s.at.y + height);
          expect(f.h).toBeLessThan(height * 0.3);
        }
      }
    }
    expect(most / 2).toBeLessThanOrEqual(SEARED.tongues.each[0] * 2); // (a patch and a lick to each place; a man is not wrapped in it: what he does stays plain)
    expect(s.see(2 + 20 * EVERY + 1.2)).toEqual([]);
    expect(tongueAt(-0.01)).toBe(0);
    expect(tongueAt(SEARED.tongues.rises)).toBe(1);
    expect(tongueAt(1)).toBeLessThan(0.1);
  });

  it('it lies on its own skin, turned to the lantern, and stays on the limb it burns, wherever that goes', () => {
    for (const [what, clip] of [['ghoul', 'ghoul_rake'], ['gug', 'gug_talons']] as const) {
      const model = modelOf(what), body = posedAt(model, [0, 0, 0], clip, 0);
      const s = stage(what, createBodyPoints(() => body));
      const stand = (frame: number, aside = 0): void => pose(body, [s.at.x + aside, s.at.y, s.at.z], clip, frame);
      body.scale = s.g.ecs.c.body.get(s.id)!.height / model.height;
      stand(0);
      s.bite();
      // A random bite can land entirely on skin that barely moves during the strike.
      const random = vi.spyOn(Math, 'random').mockImplementation(createRng(1479));
      try {
        s.see(1);
      } finally {
        random.mockRestore();
      }
      const seen = (): ReturnType<typeof s.see> => s.see(1.4).sort((a, b) => a.h - b.h); // (all of a bite's have caught; they are drawn the farthest first, and each has its own height)
      const was = seen();
      expect(was.length, what).toBeGreaterThan(0);
      const off = (fires: typeof was): number => Math.max(...fires.map((f) => gap(body, { x: f.x, y: f.y + f.h * 0.17, z: f.z })));
      expect(off(was), `${what}: metres off its skin`).toBeLessThan(0.05 * body.scale * model.height * 0.4);
      stand(0, 0.7);
      const now = seen();
      expect(now).toHaveLength(was.length);
      now.forEach((f, i) => expect(f.x - was[i]!.x).toBeCloseTo(0.7, 4));
      stand(24); // (its blow: its arms have gone elsewhere)
      const struck = seen();
      expect(Math.max(...struck.map((f, i) => Math.hypot(f.x - was[i]!.x, f.y - was[i]!.y, f.z - was[i]!.z)))).toBeGreaterThan(0.03);
      expect(off(struck), `${what}, striking`).toBeLessThan(0.05 * body.scale * model.height * 0.4);
    }
  });

  it('a place on the skin faces the light it is lit by; the one beside it is a hand away on the same side; one of a swarm is on any of those that bite', () => {
    const body = posedAt(modelOf('gug'), [10, 2, -4], 'gug_talons', 0), light = { x: 10, y: 3, z: 2 };
    const verts = body.model.lods[0]!.verts;
    const middle = { x: 10, y: 2 + body.model.height / 2, z: -4 };
    for (let n = 0; n < 60; n++) {
      const spot = litPlace(body, { ...middle, y: 2 + Math.random() * body.model.height, z: 0 }, light)!;
      expect(spot.vertex).toBeLessThan(verts);
      const at = placeNow(body, spot)!;
      const next = placeNow(body, placeBeside(body, spot, 0.2))!;
      expect(Math.hypot(at.x - next.x, at.y - next.y, at.z - next.z)).toBeLessThan(0.45);
      expect(at.z, 'on the side toward the light, or no farther than its middle').toBeGreaterThan(middle.z - body.model.radius * 0.8);
    }
    const [a, b] = [posedAt(modelOf('rat_swarm'), [0, 0, 0], 'rats_devour', 0), posedAt(modelOf('rat_swarm'), [3, 0, 0], 'rats_devour', 0)];
    const swarm = { ...a, pack: [b.mats] };
    const seen = new Set(Array.from({ length: 40 }, () => placeNow(swarm, litPlace(swarm, { x: 1.5, y: 0, z: 2 }, { x: 1.5, y: 1, z: 4 })!)!.x > 1.5));
    expect(seen.size, 'both of them burn').toBe(2);
    const spot = litPlace(body, middle, light)!;
    expect(placeNow({ ...body, model: modelOf('ghoul') }, spot), 'a body that has become another').toBeUndefined();
    expect(createBodyPoints(() => ({ ...body, model: modelOf('ghoul') })).beside(1, spot, 0.2)).toBeUndefined();
  });

  it('a part that its body has put away is never the place that burns: the moon-beast\'s javelin, which it has drawn in', () => {
    const body = posedAt(modelOf('moon_beast'), [0, 0, 0], 'idle', 0);
    const lod = body.model.lods[0]!, away = hiddenBy(body.model);
    expect(away.some(Boolean)).toBe(true);
    const at = { x: 0, y: body.model.height * 0.5, z: 1 };
    for (let n = 0; n < 200; n++) {
      const spot = litPlace(body, at, { x: 0, y: 2, z: 6 })!;
      expect(away[chiefOf(lod, spot.vertex)], `vertex ${spot.vertex}`).toBeFalsy();
    }
  });

  it('a soft body that sinks by its own shapes takes with it what lies on its skin (the shoggoth: what sat on it hung in the air over it)', () => {
    const body = posedAt(modelOf('shoggoth'), [0, 0, 0], 'idle', 0);
    const by = morphOffsets(body.model, 0);
    const [shape, vertex] = by.flatMap((moves, k) => Array.from({ length: moves.length / 3 }, (_, v) => [k, v] as const)).reduce((a, b) => (by[b[0]]![b[1] * 3 + 1]! < by[a[0]]![a[1] * 3 + 1]! ? b : a));
    const spot = { model: body.model, vertex, member: 0 };
    const morph = new Float32Array(MORPHS_MOST);
    const stood = placeNow({ ...body, morph }, spot)!;
    expect(stood).toEqual(placeNow(body, spot));
    morph[shape] = 1;
    const sunk = placeNow({ ...body, morph }, spot)!;
    expect(stood.y - sunk.y).toBeGreaterThan(0.15);
    expect(stood.y - sunk.y).toBeCloseTo(-by[shape]![vertex * 3 + 1]! * body.scale, 1);
  });

  it('no other hurt lights it: not his blade, and not a pool of oil', () => {
    const s = stage('ghoul');
    s.bite(false);
    expect(s.see(1)).toEqual([]);
    expect(s.see(1.4)).toEqual([]);
    expect(s.born).toEqual([]);
  });

  it('sparks fall from it and a little black smoke goes up, a handful and no more', () => {
    const s = stage('ghoul');
    s.bite();
    for (let t = 1; t < 2.2; t += 1 / 30) s.see(t);
    const [sparks, smoke] = [s.born.filter((p) => p.glow), s.born.filter((p) => !p.glow)];
    expect(sparks.length).toBeGreaterThan(0);
    expect(sparks.length).toBeLessThanOrEqual(4);
    expect(smoke.length).toBeGreaterThan(0);
    for (const p of smoke) expect(Math.max(...p.color)).toBeLessThan(0.2);
    for (const p of smoke) expect(p.vy).toBeGreaterThan(0);
  });

  it('a great body has more of it, and taller; what is gone or far away has none', () => {
    const count = (what: string): { n: number; tall: number } => {
      const s = stage(what);
      let [n, tall] = [0, 0];
      for (let k = 0; k < 8; k++) {
        s.bite();
        s.see(1 + k * 3);
        const lit = s.see(1.4 + k * 3);
        n += lit.length;
        tall = Math.max(tall, ...lit.map((f) => f.h));
      }
      return { n, tall };
    };
    const [man, great] = [count('ghoul'), count('gug')];
    expect(great.n).toBeGreaterThan(man.n);
    expect(great.tall).toBeGreaterThan(man.tall);
    const s = stage('ghoul');
    s.bite();
    expect(s.see(1, new THREE.Vector3(s.at.x + 200, 0, s.at.z))).toEqual([]);
    s.bite();
    s.see(2);
    expect(s.see(2.4).length).toBeGreaterThan(0);
    s.g.ecs.c.dead.set(s.id, 1 as never);
    expect(s.see(2.42)).toEqual([]);
  });
});
