/**
 * The clan that answers the old general of Ulthar (2026-12-24, Phase 21b; marked ground with the look `cats`, data/moves.ts): "They would
 * leap seven strong at the throat of an almost-human" ("The Dream-Quest of Unknown Kadath"). A cat for each mark: out of the dark beyond
 * the ring, over the ground in one leap that is at throat height as the mark strikes, and down on the far side and gone. They are the
 * cats of the Dreamlands' streets, in the same bodies (2026-12-31: models/clanBodies.ts); as they were first drawn (sprites/clanCats.ts, with the
 * creatures' sprite shader) with `?models=off`. Render only.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import type { Game } from '../systems/components';
import { SIM } from '../data/tuning';
import { createClanBodies, type ClanBodies } from './models/clanBodies';
import { lifeShown } from './models/lifeLoad';
import { SPRITE_FRAG, SPRITE_VERT } from './shaders/sprite';
import { clanAtlas, CLAN_COATS, LEAP_FRAMES } from './sprites/clanCats';
import { CRITTER_CELL } from './sprites/critters';
import { worldUniforms } from './worldMaterial';

export const CLAN = {
  pool: 24,
  size: [0.62, 0.82] as const, // metres, the least and the greatest: "cats large and small"...
  body: 0.7, // ...and what a cat of the streets is among them
  before: 26, // frames it is in the air before its mark strikes...
  after: 20, // ...and after
  speed: 0.125, // metres a frame along the ground
  throat: 1.05, // metres up it is as its mark strikes, to its feet
  fade: 7, // frames it takes to come out of the dark, and to go back into it
} as const;

/** Where a leap is `f` frames from its mark's strike (negative: before it): metres along its line past the mark, metres up, how plain it is. */
export function leapAt(f: number): { along: number; up: number; seen: number } {
  const k = f < 0 ? f / CLAN.before : f / CLAN.after;
  return {
    along: f * CLAN.speed,
    up: CLAN.throat * Math.max(0, 1 - k * k),
    seen: Math.max(0, Math.min(1, (f + CLAN.before) / CLAN.fade, (CLAN.after - f) / CLAN.fade)),
  };
}

interface Leaper { at: V3; dx: number; dz: number; f: number; struck: boolean; coat: number; size: number }

export interface ClanCats {
  update(camera: THREE.Camera, alpha: number): void;
  /** Those in the air now (for a test). */
  readonly count: () => number;
}

export function createClanCats(scene: THREE.Scene, g: Game): ClanCats {
  const leapers = new Map<Entity, Leaper>();
  let bodies: ClanBodies | undefined;
  let batch: THREE.InstancedMesh | undefined; // made when the first is called, not as the world loads
  let [cells, info]: (THREE.InstancedBufferAttribute | undefined)[] = [];
  let [width, last] = [1, g.frame];

  const make = (): THREE.InstancedMesh => {
    const atlas = clanAtlas();
    width = atlas.width;
    const tex = new THREE.DataTexture(atlas.data, atlas.width, atlas.height);
    [tex.magFilter, tex.minFilter, tex.generateMipmaps, tex.needsUpdate] = [THREE.NearestFilter, THREE.NearestFilter, false, true];
    const material = new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, uAtlas: { value: tex }, uReviewed: { value: 0 } }, vertexShader: SPRITE_VERT, fragmentShader: SPRITE_FRAG });
    const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const attr = (): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(new Float32Array(CLAN.pool * 4), 4).setUsage(THREE.DynamicDrawUsage);
    [cells, info] = [attr(), attr()];
    geo.setAttribute('aCell', cells);
    geo.setAttribute('aInfo', info);
    for (const name of ['aFx', 'aWound', 'aGlint', 'aTone']) geo.setAttribute(name, attr()); // (none wears, bleeds, glints or is recoloured: fauna.ts)
    const mesh = new THREE.InstancedMesh(geo, material, CLAN.pool);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    return mesh;
  };

  /** A cat for a mark newly laid: from beyond the ring, along a line of its own (the golden angle parts one from the next). */
  const called = (id: Entity, owner: Entity, at: V3): Leaper => {
    const turn = (id * 2.399) % (Math.PI * 2);
    const from = g.ecs.c.transform.get(owner)?.pos ?? at;
    const home = Math.atan2(at.x - from.x, at.z - from.z); // they come from his side of it, and from both flanks, never through the back
    const a = home + Math.sin(turn) * 1.35;
    const share = ((id * 0.618) % 1 + 1) % 1;
    return { at: { ...at }, dx: Math.sin(a), dz: Math.cos(a), f: -Infinity, struck: false, coat: id % CLAN_COATS.length, size: CLAN.size[0] + (CLAN.size[1] - CLAN.size[0]) * share };
  };

  /** Draws each in its own body, `frames` on from the last picture. */
  const embodied = (eye: THREE.Vector3, alpha: number, frames: number): void => {
    bodies ??= createClanBodies(scene, CLAN.pool);
    bodies.begin(eye);
    for (const [id, cat] of leapers) {
      const f = cat.f + alpha;
      const { along, up, seen } = leapAt(f);
      if (seen <= 0.02) continue;
      const [x, z] = [cat.at.x + cat.dx * along, cat.at.z + cat.dz * along];
      bodies.draw({ id, x, y: g.world.ground(x, z, cat.at.y) + up, z, yaw: Math.atan2(cat.dx, cat.dz), f, size: cat.size / CLAN.body, seen }, frames / SIM.hz, (g.frame + alpha) / SIM.hz);
    }
    bodies.finish();
  };

  const m4 = new THREE.Matrix4();
  const right = new THREE.Vector3();
  return {
    count: () => leapers.size,
    update(camera, alpha) {
      const steps = Math.max(0, g.frame - last);
      last = g.frame;
      for (const [id, mark] of g.ecs.c.mark) {
        if (mark.look !== 'cats' || mark.delay > CLAN.before) continue;
        const at = g.ecs.c.transform.get(id)?.pos;
        if (!at) continue;
        if (!leapers.has(id)) leapers.set(id, called(id, mark.owner, at));
        leapers.get(id)!.f = -mark.delay;
      }
      for (const [id, cat] of leapers) {
        if (g.ecs.c.mark.has(id) && !cat.struck) continue;
        cat.f = cat.struck ? cat.f + steps : 0; // its mark has struck: it goes on over
        cat.struck = true;
        if (cat.f > CLAN.after) leapers.delete(id);
      }
      if (!leapers.size && !batch && !bodies) return;
      if (lifeShown('cat')) return embodied(camera.position, alpha, steps);
      batch ??= make();
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      let n = 0;
      for (const cat of leapers.values()) {
        if (n >= CLAN.pool) break;
        const { along, up, seen } = leapAt(cat.f + alpha);
        if (seen <= 0.02) continue;
        const [x, z] = [cat.at.x + cat.dx * along, cat.at.z + cat.dz * along];
        const cell = cat.coat * LEAP_FRAMES + (cat.f < -4 ? 0 : 1);
        cells!.setXYZW(n, (cell * CRITTER_CELL) / width, 0, ((cell + 1) * CRITTER_CELL) / width, 1);
        info!.setXYZW(n, 0, seen, cat.dx * right.x + cat.dz * right.z < 0 ? 1 : 0, 0);
        batch.setMatrixAt(n++, m4.makeScale(cat.size, cat.size, 1).setPosition(x, g.world.ground(x, z, cat.at.y) + up, z));
      }
      batch.count = n;
      batch.visible = n > 0;
      cells!.needsUpdate = true;
      info!.needsUpdate = true;
      batch.instanceMatrix.needsUpdate = true;
    },
  };
}
