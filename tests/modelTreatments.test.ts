/**
 * What a creature's picture had that its model now has too (2026-12-02, docs/CREATURE_MODELS.md "Treatments"): a failing mind's small
 * slips of a real body, by the picture's own numbers; the wavering under the sea, its colour and its foam line, in the picture's own GLSL;
 * the rain breaking on its own head; its dust and its rings on the water where its clips set a hand or a foot down, from the same feed its
 * prints and its footfalls read (render/models/modelSteps.ts), each reader once. The pictures keep theirs as they were.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MIND_SLIP } from '../src/data/creatureFx';
import { BODY_MATTER } from '../src/data/bodyLight';
import { getEntity } from '../src/data/registry';
import { REGIONS } from '../src/data/regions';
import { BODY_AIR } from '../src/data/fxTuning';
import { SIM } from '../src/data/tuning';
import { createBodyWeather } from '../src/render/bodyWeather';
import { createCreatureAir } from '../src/render/creatureAir';
import { createCreatureTracks } from '../src/render/creatureTracks';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';
import { layContacts, MODEL_STEPS } from '../src/render/models/modelSteps';
import { artTexel, headAnchor, headOf } from '../src/render/models/modelWeather';
import type { Particles, ParticleSpec } from '../src/render/particles';
import { WAVER_GLSL, WADE_GLSL, BODY_MATTER_GLSL } from '../src/render/shaders/bodyMatter';
import { RIPPLES } from '../src/render/seaRipples';
import { SKIN_FRAG_APPLY, SKIN_VERT } from '../src/render/shaders/skin';
import { SPRITE_FRAG } from '../src/render/shaders/sprite';
import { WORLD_FRAG } from '../src/render/shaders/world';
import { createWading, type Wading } from '../src/render/wading';
import { waterOver } from '../src/systems/wet';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';

const file = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', 'ghoul.s7m'));
const ghoul: CreatureModel = parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const n = (v: number): string => v.toFixed(4);

describe("a failing mind's slips and the sea, in the model's shader", () => {
  it("slips a real body's bands by the picture's own numbers, a texel of its drawn art at a time, and leaves the phantom's slip as it was", () => {
    for (const text of [SKIN_VERT, SPRITE_FRAG]) {
      expect(text).toContain(`${n(MIND_SLIP.beat[0])} + ${n(MIND_SLIP.beat[1])} * uMind`);
      expect(text).toContain(`1.0 - ${n(MIND_SLIP.chance)} * uMind`);
      expect(text).toContain(`(${n(MIND_SLIP.spread[0])} + ${n(MIND_SLIP.spread[1])} * uMind)`);
      expect(text).toContain(`-${n(MIND_SLIP.most)}, ${n(MIND_SLIP.most)})`);
    }
    expect(SKIN_VERT).toMatch(/if \(weird > 0\.0\) \{[\s\S]*\} else if \(uMind > 0\.0\) \{[\s\S]*wp \+= across \* on \* shift \* own\.w;/); // (what was never there slips as before; only a real body takes the mind's)
    expect(artTexel(getEntity('ghoul')!, ghoul.height)).toBeCloseTo(2.2 / MIND_SLIP.cell, 6); // a texel of its 64 x 64 picture: 3.4 cm
  });

  it('wavers under the sea, takes its colour and foams at its line, as the picture does', () => {
    expect(SKIN_VERT).toContain(WAVER_GLSL.trim());
    expect(SKIN_VERT).toMatch(/if \(wp\.y < vSea\) wp \+= across \* bodyWaverTexels\(wp\.y\) \* own\.w;/);
    expect(BODY_MATTER_GLSL).toContain(WAVER_GLSL.trim());
    expect(BODY_MATTER_GLSL).toContain('bodyWaverTexels(vWorld.y)');
    expect(BODY_MATTER_GLSL).toContain(WADE_GLSL.trim());
    expect(BODY_MATTER_GLSL).toContain('col = wadeColour(col, light, vGround.x, vWorld);');
    expect(WORLD_FRAG).toContain(WADE_GLSL.trim());
    expect(SKIN_FRAG_APPLY).toContain('col = wadeColour(col, lit, vSea, vWorld);');
    expect(WADE_GLSL).toContain(n(BODY_MATTER.foam));
  });
});

/** The ghoul drawn as its model somewhere in the world, and a pose of its walk to lay contacts from. */
function setup(texture: string) {
  const g = createWorldGame();
  g.overworld!.region = REGIONS.find((r) => r.biome.texture === texture)!.id as never;
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const id = spawnCreature(g, 'ghoul', { x: me.x + 3, z: me.z, yaw: 0 })!;
  const mats = new Float32Array(ghoul.bones.length * 12);
  const pose = createPose(ghoul.bones.length);
  sampleClip(ghoul.clips.get('run')!, 0, pose);
  /** Its body at (x, z), moving `speed` m/s along +z, its bones set there. */
  const at = (x: number, z: number, speed: number): void => {
    const tr = g.ecs.c.transform.get(id)!;
    tr.pos = { x, y: g.world.ground(x, z), z };
    tr.prev = { ...tr.pos, z: z - speed / SIM.hz };
    boneMatrices(ghoul, pose, { x, y: tr.pos.y, z, yaw: 0, scale: 1 }, createScratch(ghoul.bones.length), mats, 0);
  };
  const puffs: ParticleSpec[] = [];
  const particles = { spawn: (p: ParticleSpec) => void puffs.push(p) } as unknown as Particles;
  return { g, me, id, mats, at, puffs, particles };
}

describe('a body drawn as its model, in the weather and the water', () => {
  it('the rain breaks on its own head', () => {
    const { g, id, mats, at, puffs, particles } = setup('grass');
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    at(me.x + 3, me.z, 0);
    const head = headOf(ghoul, mats)!;
    expect(headAnchor(ghoul)?.name).toBe('brow');
    expect(head.y).toBeGreaterThan(1.2); // (a hunched body's brow, well up)
    Object.assign(g.overworld!.weather, { kind: 'rain', amount: 1 });
    const weather = createBodyWeather(g, particles, (who) => (who === id ? { bottom: 0, top: 1.7 } : undefined), new Map([[id, 1.2]]), (who) => (who === id ? head : undefined));
    for (let t = 0; t < 40; t += 0.05) weather.update(t, { x: me.x, z: me.z }, false);
    expect(puffs.length).toBeGreaterThan(10);
    for (const p of puffs) expect(Math.hypot(p.x - head.x, p.z - head.z, p.y - head.y - 0.05), 'on its head, not a billboard\'s top').toBeLessThanOrEqual(0.121);
  });

  it('rings the water where a hand or a foot of its own comes down in it, and not by the ground its middle covers, as the picture does', () => {
    const { g, id, mats, at } = setup('grass');
    const depth = (x: number, z: number): number => (waterOver(g, x, z) ?? -Infinity) - g.world.ground(x, z);
    let sea: { x: number; z: number } | null = null; // the shallows nearest the start, wide enough to walk in
    for (let r = 40; r < 3000 && !sea; r += 20) {
      for (let a = 0; a < 24 && !sea; a++) {
        const [x, z] = [257 + Math.cos((a * Math.PI) / 12) * r, 225 + Math.sin((a * Math.PI) / 12) * r];
        if ([0, 0.8, 1.6, 2.4].every((d) => depth(x, z + d) > 0.3 && depth(x, z + d) < 1.2)) sea = { x, z };
      }
    }
    expect(sea).not.toBeNull();
    for (const q of RIPPLES.value) q.set(0, 0, -100, 0);
    const rings = (): THREE.Vector4[] => RIPPLES.value.filter((q) => q.w > 0).sort((a, b) => a.z - b.z);
    const eye = { ...sea!, y: 0 };
    /** Walks two seconds at a metre a second. */
    const walk = (wading: Wading): void => {
      for (let t = 0; t < 2; t += 0.05) {
        at(sea!.x, sea!.z + t, 1);
        wading.update(eye, t, t);
      }
    };
    const wading = createWading(g);
    MODEL_STEPS.own.add(id);
    walk(wading);
    expect(rings(), 'as it is first seen there, a faint one; none by its middle as it goes').toHaveLength(1);
    layContacts(ghoul, ['palmL', 'hoofR'], mats, { id, yaw: 0, scale: 1, time: 2.05 });
    wading.update(eye, 2.05, 2.05);
    expect(rings(), 'one for the hand and the foot that come down together').toHaveLength(2);
    const foot = { x: 0, y: 0, z: 0 };
    const hoof = ghoul.anchors.find((a) => a.name === 'hoofR')!;
    pointOn(mats, 0, hoof.bone, hoof.at, foot);
    expect([rings()[1]!.x, rings()[1]!.y]).toEqual([foot.x, foot.z]); // (x, z, the time, its strength)
    MODEL_STEPS.own.delete(id);
    for (const q of RIPPLES.value) q.set(0, 0, -100, 0);
    walk(createWading(g));
    expect(rings().length, 'its picture rings the water by the ground it covers').toBeGreaterThan(2);
  });

  it('raises its dust where it sets a hand or a foot down running hard, its prints there too: one contact, each reader once', () => {
    const { g, id, mats, at, puffs, particles } = setup('sand');
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const scene = new THREE.Scene();
    const prints = createCreatureTracks(scene, g);
    const air = createCreatureAir(g, particles);
    MODEL_STEPS.own.add(id);
    for (let t = 0; t < 2; t += 0.1) {
      at(me.x + 3, me.z + t, BODY_AIR.dustSpeed + 1);
      air.update(new THREE.Vector3(me.x, me.y, me.z), t, 1, false);
    }
    expect(puffs, 'none by the clock').toEqual([]);
    layContacts(ghoul, ['hoofL', 'hoofR'], mats, { id, yaw: 0, scale: 1, time: 2 });
    air.update(new THREE.Vector3(me.x, me.y, me.z), 2, 1, false);
    prints.update({ x: me.x, z: me.z }, 2, 1, false);
    expect(puffs).toHaveLength(2);
    const hoof = ghoul.anchors.find((a) => a.name === 'hoofL')!;
    const foot = { x: 0, y: 0, z: 0 };
    pointOn(mats, 0, hoof.bone, hoof.at, foot);
    expect([puffs[0].x, puffs[0].z]).toEqual([foot.x, foot.z]);
    expect((scene.children[0] as THREE.InstancedMesh).count, 'and its prints, from the same contacts').toBe(2);
    air.update(new THREE.Vector3(me.x, me.y, me.z), 2.02, 1, false);
    expect(puffs, 'each contact once').toHaveLength(2);
    at(me.x + 3, me.z + 2, 1.2); // walking: no dust
    layContacts(ghoul, ['hoofL'], mats, { id, yaw: 0, scale: 1, time: 2.1 });
    air.update(new THREE.Vector3(me.x, me.y, me.z), 2.1, 1, false);
    expect(puffs).toHaveLength(2);
    MODEL_STEPS.own.delete(id);
  });
});
